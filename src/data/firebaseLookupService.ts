import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { LOCALIZED_DEFAULTS } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ExamScheduleRow, GradeColumn } from '../types/examSchedule';
import {
  normalizeKurdishSearchText,
  PublishedScheduleData,
  PublishedSeatingData,
  StudentLookupRecord,
} from './studentLookupEngine';

const SHARE_ID_REGEX = /^[a-zA-Z0-9_-]{10,64}$/;
const BATCH_SIZE = 100;
const MAX_BATCHES = 50;
const MAX_LOGO_DATA_URL_LENGTH = 145000;
const VALID_LOGO_DATA_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const SHARE_ID_CACHE_PREFIX = 'zend_cloud_share_id_v1_';

interface CloudBatchItem {
  n: string;
  g: string;
  b: string;
  h: string;
  r: number;
  c: number;
}

export function isValidCloudShareId(shareId: string | null | undefined): shareId is string {
  return Boolean(shareId && SHARE_ID_REGEX.test(shareId));
}

export function extractCloudShareIdFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const s = params.get('s') || params.get('school');
  return isValidCloudShareId(s) ? s : null;
}

export function buildCloudShareUrl(shareId: string): string {
  if (typeof window === 'undefined') {
    return `?s=${encodeURIComponent(shareId)}`;
  }
  const cleanPath = window.location.pathname === '/' ? '/' : window.location.pathname;
  return `${window.location.origin}${cleanPath}?s=${encodeURIComponent(shareId)}`;
}

export function getCachedShareIdForUser(uid: string): string | null {
  try {
    const val = localStorage.getItem(`${SHARE_ID_CACHE_PREFIX}${uid}`);
    return isValidCloudShareId(val) ? val : null;
  } catch {
    return null;
  }
}

function setCachedShareIdForUser(uid: string, shareId: string): void {
  try {
    localStorage.setItem(`${SHARE_ID_CACHE_PREFIX}${uid}`, shareId);
  } catch {
    // ignore storage limits
  }
}

function generateShareId(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = '';
  for (let i = 0; i < bytes.length; i++) {
    token += alphabet[bytes[i] % alphabet.length];
  }
  return token;
}

async function compressLogoForCloud(dataUrl: string): Promise<string | null> {
  const trimmed = dataUrl.trim();
  if (!trimmed.startsWith('data:image/')) return null;

  if (
    trimmed.length >= 22 &&
    trimmed.length <= MAX_LOGO_DATA_URL_LENGTH &&
    VALID_LOGO_DATA_URL_REGEX.test(trimmed)
  ) {
    return trimmed;
  }

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Logo image load failed'));
      el.src = trimmed;
    });

    const maxDim = 192;
    const w = Math.max(1, img.naturalWidth || img.width || maxDim);
    const h = Math.max(1, img.naturalHeight || img.height || maxDim);
    const scale = Math.min(1, maxDim / Math.max(w, h));
    const targetW = Math.max(1, Math.round(w * scale));
    const targetH = Math.max(1, Math.round(h * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const candidates = [
      canvas.toDataURL('image/webp', 0.85),
      canvas.toDataURL('image/png'),
      canvas.toDataURL('image/jpeg', 0.82),
    ];

    for (const candidate of candidates) {
      if (
        candidate.length >= 22 &&
        candidate.length <= MAX_LOGO_DATA_URL_LENGTH &&
        VALID_LOGO_DATA_URL_REGEX.test(candidate)
      ) {
        return candidate;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function getExistingSchoolShareId(user: User): Promise<string | null> {
  const path = `school_accounts/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'school_accounts', user.uid));
    if (snap.exists()) {
      const shareId = String(snap.data()?.shareId || '');
      if (isValidCloudShareId(shareId)) {
        setCachedShareIdForUser(user.uid, shareId);
        return shareId;
      }
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function ensureSchoolAccountShareId(
  user: User,
  schoolName: string
): Promise<string> {
  const accountPath = `school_accounts/${user.uid}`;
  const accountRef = doc(db, 'school_accounts', user.uid);
  const clippedName = (schoolName || LOCALIZED_DEFAULTS.ckb.schoolName).slice(0, 200);

  let existingSnap;
  try {
    existingSnap = await getDoc(accountRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, accountPath);
  }

  if (existingSnap.exists()) {
    const existingShareId = String(existingSnap.data()?.shareId || '');
    if (isValidCloudShareId(existingShareId)) {
      if (existingSnap.data()?.schoolName !== clippedName) {
        try {
          await updateDoc(accountRef, {
            schoolName: clippedName,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, accountPath);
        }
      }
      setCachedShareIdForUser(user.uid, existingShareId);
      return existingShareId;
    }
  }

  const newShareId = generateShareId();
  try {
    await setDoc(accountRef, {
      ownerId: user.uid,
      shareId: newShareId,
      schoolName: clippedName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, accountPath);
  }

  setCachedShareIdForUser(user.uid, newShareId);
  return newShareId;
}

export async function publishSchoolLookupToCloud(
  user: User,
  seating: PublishedSeatingData,
  schedule?: PublishedScheduleData
): Promise<{ shareId: string; shareUrl: string }> {
  const defaults = LOCALIZED_DEFAULTS.ckb;
  const schoolName = (seating.schoolName?.trim() || defaults.schoolName).slice(0, 200);
  const examCycle = (seating.examCycle?.trim() || defaults.examCycle).slice(0, 120);
  const academicYear = (seating.academicYear?.trim() || defaults.academicYear).slice(0, 60);

  const shareId = await ensureSchoolAccountShareId(user, schoolName);

  const cappedRecords = seating.records.slice(0, BATCH_SIZE * MAX_BATCHES);
  const placedCount = cappedRecords.reduce((acc, r) => acc + (r.isPlaced ? 1 : 0), 0);

  const chunks: CloudBatchItem[][] = [];
  for (let i = 0; i < cappedRecords.length; i += BATCH_SIZE) {
    const slice = cappedRecords.slice(i, i + BATCH_SIZE).map((rec) => ({
      n: (rec.fullName || '').slice(0, 120),
      g: (rec.grade || '').slice(0, 60),
      b: (rec.branch || '').slice(0, 60),
      h: rec.isPlaced && rec.hallName ? rec.hallName.slice(0, 80) : '',
      r: rec.isPlaced && typeof rec.row === 'number' ? rec.row : 0,
      c: rec.isPlaced && typeof rec.column === 'number' ? rec.column : 0,
    }));
    chunks.push(slice);
  }

  const hasSchedule = Boolean(
    schedule &&
      schedule.hasSchedule &&
      schedule.rows.length > 0 &&
      schedule.gradeColumns.length > 0
  );

  // 1. Write or update parent lookup doc first (required before subcollection writes)
  const lookupPath = `published_lookups/${shareId}`;
  const lookupRef = doc(db, 'published_lookups', shareId);
  let lookupSnap;
  try {
    lookupSnap = await getDoc(lookupRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, lookupPath);
  }

  if (lookupSnap.exists()) {
    try {
      await updateDoc(lookupRef, {
        schoolName,
        examCycle,
        academicYear,
        studentCount: cappedRecords.length,
        placedCount,
        batchCount: chunks.length,
        hasSchedule,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, lookupPath);
    }
  } else {
    try {
      await setDoc(lookupRef, {
        ownerId: user.uid,
        shareId,
        schoolName,
        examCycle,
        academicYear,
        studentCount: cappedRecords.length,
        placedCount,
        batchCount: chunks.length,
        hasSchedule,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, lookupPath);
    }
  }

  // 2. Sync bounded student batches
  const batchesPath = `published_lookups/${shareId}/batches`;
  let existingBatchesSnap;
  try {
    existingBatchesSnap = await getDocs(
      query(collection(db, 'published_lookups', shareId, 'batches'), limit(MAX_BATCHES))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, batchesPath);
  }

  const existingBatchIds = new Set<string>(existingBatchesSnap.docs.map((d) => d.id));
  const batchWrite = writeBatch(db);

  for (let i = 0; i < chunks.length; i++) {
    const batchId = `batch_${i}`;
    const batchDocRef = doc(db, 'published_lookups', shareId, 'batches', batchId);
    if (existingBatchIds.has(batchId)) {
      batchWrite.update(batchDocRef, {
        items: chunks[i],
        updatedAt: serverTimestamp(),
      });
    } else {
      batchWrite.set(batchDocRef, {
        ownerId: user.uid,
        shareId,
        batchIndex: i,
        items: chunks[i],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  for (const existingDoc of existingBatchesSnap.docs) {
    const match = /^batch_(\d+)$/.exec(existingDoc.id);
    const idx = match ? Number(match[1]) : -1;
    if (idx < 0 || idx >= chunks.length) {
      batchWrite.delete(existingDoc.ref);
    }
  }

  try {
    await batchWrite.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, batchesPath);
  }

  // 3. Sync or clean up optional exam schedule
  const schedulePath = `published_lookups/${shareId}/schedule/current`;
  const scheduleRef = doc(db, 'published_lookups', shareId, 'schedule', 'current');
  let scheduleSnap;
  try {
    scheduleSnap = await getDoc(scheduleRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, schedulePath);
  }

  if (hasSchedule && schedule) {
    const cols = schedule.gradeColumns.slice(0, 12).map((col) => ({
      id: String(col.id || '').slice(0, 60),
      label: String(col.label || '').slice(0, 80),
    }));
    const rows = schedule.rows.slice(0, 31).map((row) => {
      const compactSubjects: Record<string, string> = {};
      for (const col of cols) {
        const sub = row.subjects[col.id];
        if (sub && sub.trim()) {
          compactSubjects[col.id] = sub.trim().slice(0, 100);
        }
      }
      return {
        dayName: String(row.dayName || '').slice(0, 60),
        date: String(row.date || '').slice(0, 40),
        subjects: compactSubjects,
      };
    });

    const title = (schedule.title?.trim() || defaults.scheduleTitle).slice(0, 200);
    const examTimeBadge = (schedule.examTimeBadge?.trim() || '').slice(0, 120);

    if (scheduleSnap.exists()) {
      try {
        await updateDoc(scheduleRef, {
          title,
          examTimeBadge,
          cols,
          rows,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, schedulePath);
      }
    } else {
      try {
        await setDoc(scheduleRef, {
          ownerId: user.uid,
          shareId,
          title,
          examTimeBadge,
          cols,
          rows,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, schedulePath);
      }
    }
  } else if (scheduleSnap.exists()) {
    try {
      await deleteDoc(scheduleRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, schedulePath);
    }
  }

  // 4. Sync or clean up optional school logo asset
  const logoPath = `published_lookups/${shareId}/assets/logo`;
  const logoRef = doc(db, 'published_lookups', shareId, 'assets', 'logo');
  const compactLogo =
    seating.showLogo && seating.logoDataUrl
      ? await compressLogoForCloud(seating.logoDataUrl)
      : null;

  let logoSnap;
  try {
    logoSnap = await getDoc(logoRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, logoPath);
  }

  if (compactLogo) {
    if (logoSnap.exists()) {
      if (logoSnap.data()?.dataUrl !== compactLogo) {
        try {
          await updateDoc(logoRef, {
            dataUrl: compactLogo,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, logoPath);
        }
      }
    } else {
      try {
        await setDoc(logoRef, {
          ownerId: user.uid,
          shareId,
          dataUrl: compactLogo,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, logoPath);
      }
    }
  } else if (logoSnap.exists()) {
    try {
      await deleteDoc(logoRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, logoPath);
    }
  }

  return {
    shareId,
    shareUrl: buildCloudShareUrl(shareId),
  };
}

export async function loadCloudLookupByShareId(
  shareId: string
): Promise<{ seating: PublishedSeatingData; schedule: PublishedScheduleData } | null> {
  if (!isValidCloudShareId(shareId)) return null;

  const defaults = LOCALIZED_DEFAULTS.ckb;
  const lookupPath = `published_lookups/${shareId}`;
  let lookupSnap;
  try {
    lookupSnap = await getDoc(doc(db, 'published_lookups', shareId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, lookupPath);
  }

  if (!lookupSnap.exists()) {
    return null;
  }

  const meta = lookupSnap.data();
  const batchCount = Math.max(0, Math.min(MAX_BATCHES, Number(meta.batchCount) || 0));

  const [batchSnaps, logoSnap] = await Promise.all([
    Promise.all(
      Array.from({ length: batchCount }, (_, i) => {
        const batchPath = `published_lookups/${shareId}/batches/batch_${i}`;
        return getDoc(doc(db, 'published_lookups', shareId, 'batches', `batch_${i}`)).catch(
          (error) => handleFirestoreError(error, OperationType.GET, batchPath)
        );
      })
    ),
    getDoc(doc(db, 'published_lookups', shareId, 'assets', 'logo')).catch(() => null),
  ]);

  const records: StudentLookupRecord[] = [];
  let placedCount = 0;

  for (let bIdx = 0; bIdx < batchSnaps.length; bIdx++) {
    const snap = batchSnaps[bIdx];
    if (!snap.exists()) continue;
    const items = Array.isArray(snap.data()?.items) ? (snap.data().items as CloudBatchItem[]) : [];
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const fullName = typeof item.n === 'string' ? item.n : '';
      const hallName = typeof item.h === 'string' && item.h.trim() ? item.h.trim() : undefined;
      const row = typeof item.r === 'number' ? item.r : 0;
      const column = typeof item.c === 'number' ? item.c : 0;
      const isPlaced = Boolean(hallName && row > 0 && column > 0);
      if (isPlaced) placedCount += 1;

      records.push({
        id: `cloud_${bIdx}_${i}`,
        fullName,
        normalizedName: normalizeKurdishSearchText(fullName),
        grade: typeof item.g === 'string' ? item.g : '',
        branch: typeof item.b === 'string' ? item.b : '',
        isPlaced,
        hallName,
        row: isPlaced ? row : undefined,
        column: isPlaced ? column : undefined,
      });
    }
  }

  const rawLogoUrl =
    logoSnap && logoSnap.exists() && typeof logoSnap.data()?.dataUrl === 'string'
      ? logoSnap.data().dataUrl
      : null;

  const seating: PublishedSeatingData = {
    hasStudents: records.length > 0,
    hasPlacements: placedCount > 0,
    schoolName: (typeof meta.schoolName === 'string' && meta.schoolName.trim()) || defaults.schoolName,
    directorate: defaults.directorate,
    examCycle: (typeof meta.examCycle === 'string' && meta.examCycle.trim()) || defaults.examCycle,
    academicYear:
      (typeof meta.academicYear === 'string' && meta.academicYear.trim()) || defaults.academicYear,
    logoDataUrl: rawLogoUrl,
    showLogo: Boolean(rawLogoUrl),
    records,
  };

  let schedule: PublishedScheduleData = {
    hasSchedule: false,
    title: '',
    examTimeBadge: '',
    gradeColumns: [],
    rows: [],
  };

  if (meta.hasSchedule) {
    const schedulePath = `published_lookups/${shareId}/schedule/current`;
    let scheduleSnap;
    try {
      scheduleSnap = await getDoc(
        doc(db, 'published_lookups', shareId, 'schedule', 'current')
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, schedulePath);
    }

    if (scheduleSnap.exists()) {
      const sData = scheduleSnap.data();
      const colsRaw = Array.isArray(sData.cols) ? sData.cols : [];
      const rowsRaw = Array.isArray(sData.rows) ? sData.rows : [];
      const gradeColumns: GradeColumn[] = colsRaw.map(
        (col: { id?: string; label?: string }, idx: number) => ({
          id: String(col?.id || `col_${idx}`),
          label: String(col?.label || ''),
        })
      );
      const rows: ExamScheduleRow[] = rowsRaw.map(
        (
          row: { dayName?: string; date?: string; subjects?: Record<string, string> },
          idx: number
        ) => ({
          id: `cloud_row_${idx}`,
          dayName: String(row?.dayName || ''),
          date: String(row?.date || ''),
          subjects:
            row?.subjects && typeof row.subjects === 'object' ? row.subjects : {},
          optionalNote: '',
          isOff: false,
        })
      );

      schedule = {
        hasSchedule: gradeColumns.length > 0 && rows.length > 0,
        title: (typeof sData.title === 'string' && sData.title.trim()) || defaults.scheduleTitle,
        examTimeBadge: typeof sData.examTimeBadge === 'string' ? sData.examTimeBadge : '',
        gradeColumns,
        rows,
      };
    }
  }

  return { seating, schedule };
}
