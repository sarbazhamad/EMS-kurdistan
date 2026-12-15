import { formatDigits, LOCALIZED_DEFAULTS } from '../i18n/translations';
import { ExamScheduleRow, ExamScheduleState, GradeColumn } from '../types/examSchedule';
import { SeatingHall, StudentSeatingState } from '../types/studentSeating';
import { normalizeExamScheduleState } from './sampleData';
import {
  getDoorRelativeRowCol,
  loadSharedSchoolSetup,
  normalizeStudentSeatingState,
  parsePlacementKey,
} from './studentSeatingEngine';

export const SEATING_STORAGE_KEY = 'zend_student_seating_v2';
export const SCHEDULE_STORAGE_KEY = 'zend_exam_schedule_builder_v1';

export interface StudentLookupRecord {
  id: string;
  fullName: string;
  normalizedName: string;
  grade: string;
  branch: string;
  isPlaced: boolean;
  hallId?: string;
  hallName?: string;
  row?: number;
  column?: number;
  deskNumber?: number;
}

export interface PublishedSeatingData {
  hasStudents: boolean;
  hasPlacements: boolean;
  schoolName: string;
  directorate: string;
  examCycle: string;
  academicYear: string;
  logoDataUrl: string | null;
  showLogo: boolean;
  records: StudentLookupRecord[];
}

export interface PublishedScheduleData {
  hasSchedule: boolean;
  title: string;
  examTimeBadge: string;
  gradeColumns: GradeColumn[];
  rows: ExamScheduleRow[];
}

/**
 * Smart Kurdish / Arabic character normalization for forgiving search:
 * - Unifies ی / ي / ى -> ی
 * - Unifies ک / ك -> ک
 * - Unifies ە / ه / هـ / ة -> ه (strips tatweel ـ and ZWNJ)
 * - Unifies أ / إ / آ / ٱ -> ا
 * - Removes Arabic diacritics and collapses extra whitespace
 */
export function normalizeKurdishSearchText(input: string): string {
  return String(input ?? '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\u0640/g, '') // tatweel (ـ in هـ)
    .replace(/[\u200B-\u200F\uFEFF]/g, '')
    .replace(/[\u064A\u0649]/g, '\u06CC') // ي / ى -> ی
    .replace(/\u0643/g, '\u06A9') // ك -> ک
    .replace(/[\u06D5\u0629]/g, '\u0647') // ە / ة -> ه
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627') // آ أ إ ٱ -> ا
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function loadPublishedSeatingData(): PublishedSeatingData {
  const defaults = LOCALIZED_DEFAULTS.ckb;
  const sharedSetup = loadSharedSchoolSetup('ckb');

  try {
    const raw = localStorage.getItem(SEATING_STORAGE_KEY);
    if (!raw) {
      const fallbackLogo = sharedSetup.logo;
      return {
        hasStudents: false,
        hasPlacements: false,
        schoolName: sharedSetup.header.schoolName?.trim() || defaults.schoolName,
        directorate: sharedSetup.header.directorate?.trim() || defaults.directorate,
        examCycle: sharedSetup.header.examCycle?.trim() || defaults.examCycle,
        academicYear: sharedSetup.header.academicYear?.trim() || defaults.academicYear,
        logoDataUrl: fallbackLogo?.dataUrl ?? null,
        showLogo: Boolean(fallbackLogo?.dataUrl && fallbackLogo?.show !== false),
        records: [],
      };
    }

    const state: StudentSeatingState = normalizeStudentSeatingState(
      JSON.parse(raw),
      'ckb'
    );

    const hallMap = new Map<string, SeatingHall>();
    const hallOffsetMap = new Map<string, number>();
    let runningOffset = 0;

    for (const hall of state.halls) {
      hallMap.set(hall.id, hall);
      hallOffsetMap.set(hall.id, runningOffset);
      runningOffset += Math.max(1, hall.rows) * Math.max(1, hall.columns);
    }

    const placementByStudent = new Map<
      string,
      { hall: SeatingHall; slotIndex: number; row: number; column: number; deskNumber: number }
    >();

    for (const [key, studentId] of Object.entries(state.placements)) {
      const parsed = parsePlacementKey(key);
      if (!parsed) continue;
      const hall = hallMap.get(parsed.hallId);
      if (!hall) continue;
      const rows = Math.max(1, hall.rows);
      const cols = Math.max(1, hall.columns);
      const { row, column } = getDoorRelativeRowCol(
        parsed.slotIndex,
        rows,
        cols,
        hall.doorPosition ?? 'right',
        true
      );
      const offset = hallOffsetMap.get(hall.id) ?? 0;
      const deskNumber = state.continuousDeskNumbering
        ? offset + parsed.slotIndex + 1
        : parsed.slotIndex + 1;

      placementByStudent.set(studentId, {
        hall,
        slotIndex: parsed.slotIndex,
        row,
        column,
        deskNumber,
      });
    }

    const records: StudentLookupRecord[] = state.students.map((student) => {
      const seat = placementByStudent.get(student.id);
      return {
        id: student.id,
        fullName: student.fullName,
        normalizedName: normalizeKurdishSearchText(student.fullName),
        grade: student.grade,
        branch: student.branch,
        isPlaced: Boolean(seat),
        hallId: seat?.hall.id,
        hallName: seat?.hall.name,
        row: seat?.row,
        column: seat?.column,
        deskNumber: seat?.deskNumber,
      };
    });

    const fallbackLogo = sharedSetup.logo;
    const resolvedLogoDataUrl = state.logo?.dataUrl || fallbackLogo?.dataUrl || null;
    const resolvedShowLogo = state.logo?.dataUrl
      ? Boolean(state.logo.show)
      : Boolean(fallbackLogo?.dataUrl && fallbackLogo?.show !== false);

    return {
      hasStudents: state.students.length > 0,
      hasPlacements: placementByStudent.size > 0,
      schoolName: state.header.schoolName?.trim() || defaults.schoolName,
      directorate: state.header.directorate?.trim() || defaults.directorate,
      examCycle: state.header.examCycle?.trim() || defaults.examCycle,
      academicYear: state.header.academicYear?.trim() || defaults.academicYear,
      logoDataUrl: resolvedLogoDataUrl,
      showLogo: resolvedShowLogo,
      records,
    };
  } catch {
    const fallbackLogo = sharedSetup.logo;
    return {
      hasStudents: false,
      hasPlacements: false,
      schoolName: sharedSetup.header.schoolName?.trim() || defaults.schoolName,
      directorate: sharedSetup.header.directorate?.trim() || defaults.directorate,
      examCycle: sharedSetup.header.examCycle?.trim() || defaults.examCycle,
      academicYear: sharedSetup.header.academicYear?.trim() || defaults.academicYear,
      logoDataUrl: fallbackLogo?.dataUrl ?? null,
      showLogo: Boolean(fallbackLogo?.dataUrl && fallbackLogo?.show !== false),
      records: [],
    };
  }
}

export function searchStudentLookupRecords(
  records: StudentLookupRecord[],
  query: string
): StudentLookupRecord[] {
  const normQuery = normalizeKurdishSearchText(query);
  if (!normQuery) return [];

  const tokens = normQuery.split(' ').filter(Boolean);
  if (tokens.length === 0) return [];

  const scored: Array<{ record: StudentLookupRecord; rank: number }> = [];

  for (const record of records) {
    const name = record.normalizedName;
    if (!name) continue;

    let rank = -1;
    if (name === normQuery) {
      rank = 0;
    } else if (name.startsWith(normQuery)) {
      rank = 1;
    } else if (name.includes(normQuery)) {
      rank = 2;
    } else if (tokens.every((tok) => name.includes(tok))) {
      rank = 3;
    }

    if (rank >= 0) {
      scored.push({ record, rank });
    }
  }

  scored.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return a.record.fullName.localeCompare(b.record.fullName, 'ckb');
  });

  return scored.map((item) => item.record);
}

export function loadPublishedExamSchedule(): PublishedScheduleData {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) {
      return {
        hasSchedule: false,
        title: '',
        examTimeBadge: '',
        gradeColumns: [],
        rows: [],
      };
    }

    const state: ExamScheduleState = normalizeExamScheduleState(
      JSON.parse(raw),
      'ckb'
    );
    const activeRows = state.rows.filter((row) => !row.isOff);

    if (activeRows.length === 0 || state.gradeColumns.length === 0) {
      return {
        hasSchedule: false,
        title: '',
        examTimeBadge: '',
        gradeColumns: [],
        rows: [],
      };
    }

    return {
      hasSchedule: true,
      title: state.header.examTitle?.trim() || LOCALIZED_DEFAULTS.ckb.scheduleTitle,
      examTimeBadge: state.header.examTimeBadge?.trim() || '',
      gradeColumns: state.gradeColumns,
      rows: activeRows,
    };
  } catch {
    return {
      hasSchedule: false,
      title: '',
      examTimeBadge: '',
      gradeColumns: [],
      rows: [],
    };
  }
}

export function formatKurdishNumber(num: number | string): string {
  return formatDigits(num, 'ckb');
}

export function formatKurdishDateDisplay(dateStr: string): string {
  if (!dateStr) return '—';
  return formatDigits(dateStr.replace(/-/g, '/'), 'ckb');
}

interface CompactSharePayloadV1 {
  v: 1;
  s: string; // schoolName
  c: string; // examCycle
  y: string; // academicYear
  h: string[]; // unique hall names
  g: string[]; // unique grades
  b: string[]; // unique branches
  // [fullName, gradeIdx, branchIdx, hallIdx, row, column]
  u: Array<[string, number, number, number, number, number]>;
  t?: {
    t: string; // title
    b: string; // examTimeBadge
    c: Array<[string, string]>; // [colId, colLabel]
    r: Array<[string, string, string[]]>; // [dayName, date, subjects]
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const cleaned = str.replace(/[^A-Za-z0-9\-_]/g, '');
  const padded =
    cleaned.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((cleaned.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressUtf8(text: string): Promise<string> {
  const rawBytes = new TextEncoder().encode(text);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const stream = new Blob([new Uint8Array(rawBytes)])
        .stream()
        .pipeThrough(new CompressionStream('deflate-raw'));
      const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
      return `z1.${bytesToBase64Url(compressed)}`;
    } catch {
      // Fallback to raw UTF-8 base64url if stream fails
    }
  }
  return `u1.${bytesToBase64Url(rawBytes)}`;
}

async function decompressUtf8(token: string): Promise<string> {
  const normalized = token.trim();
  if (normalized.startsWith('z1.')) {
    const bytes = base64UrlToBytes(normalized.slice(3));
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('DecompressionStream unavailable');
    }
    const stream = new Blob([new Uint8Array(bytes)])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    const out = await new Response(stream).arrayBuffer();
    return new TextDecoder().decode(out);
  }
  if (normalized.startsWith('u1.')) {
    const bytes = base64UrlToBytes(normalized.slice(3));
    return new TextDecoder().decode(bytes);
  }
  throw new Error('Unsupported share token format');
}

function getOrInsertIndex(list: string[], map: Map<string, number>, val: string): number {
  if (!val) return -1;
  const existing = map.get(val);
  if (existing !== undefined) return existing;
  const idx = list.length;
  list.push(val);
  map.set(val, idx);
  return idx;
}

export async function encodeCompactShareToken(
  seating: PublishedSeatingData,
  schedule?: PublishedScheduleData
): Promise<string> {
  const halls: string[] = [];
  const hallMap = new Map<string, number>();
  const grades: string[] = [];
  const gradeMap = new Map<string, number>();
  const branches: string[] = [];
  const branchMap = new Map<string, number>();

  const users: CompactSharePayloadV1['u'] = seating.records.map((rec) => {
    const gradeIdx = getOrInsertIndex(grades, gradeMap, rec.grade || '');
    const branchIdx = getOrInsertIndex(branches, branchMap, rec.branch || '');
    const hallIdx =
      rec.isPlaced && rec.hallName
        ? getOrInsertIndex(halls, hallMap, rec.hallName)
        : -1;
    const row = rec.isPlaced && typeof rec.row === 'number' ? rec.row : 0;
    const column = rec.isPlaced && typeof rec.column === 'number' ? rec.column : 0;
    return [rec.fullName, gradeIdx, branchIdx, hallIdx, row, column];
  });

  const payload: CompactSharePayloadV1 = {
    v: 1,
    s: seating.schoolName,
    c: seating.examCycle,
    y: seating.academicYear,
    h: halls,
    g: grades,
    b: branches,
    u: users,
  };

  if (schedule && schedule.hasSchedule && schedule.rows.length > 0 && schedule.gradeColumns.length > 0) {
    payload.t = {
      t: schedule.title,
      b: schedule.examTimeBadge,
      c: schedule.gradeColumns.map((col) => [col.id, col.label]),
      r: schedule.rows.map((row) => [
        row.dayName,
        row.date,
        schedule.gradeColumns.map((col) => row.subjects[col.id] || ''),
      ]),
    };
  }

  return compressUtf8(JSON.stringify(payload));
}

export async function decodeCompactShareToken(
  token: string
): Promise<{ seating: PublishedSeatingData; schedule: PublishedScheduleData } | null> {
  if (!token) return null;
  try {
    const json = await decompressUtf8(token.trim());
    const data = JSON.parse(json) as Partial<CompactSharePayloadV1>;
    if (!data || data.v !== 1 || !Array.isArray(data.u)) return null;

    const defaults = LOCALIZED_DEFAULTS.ckb;
    const halls = Array.isArray(data.h) ? data.h : [];
    const grades = Array.isArray(data.g) ? data.g : [];
    const branches = Array.isArray(data.b) ? data.b : [];

    let placedCount = 0;
    const records: StudentLookupRecord[] = data.u.map((item, idx) => {
      const fullName = typeof item[0] === 'string' ? item[0] : '';
      const gradeIdx = typeof item[1] === 'number' ? item[1] : -1;
      const branchIdx = typeof item[2] === 'number' ? item[2] : -1;
      const hallIdx = typeof item[3] === 'number' ? item[3] : -1;
      const row = typeof item[4] === 'number' ? item[4] : 0;
      const column = typeof item[5] === 'number' ? item[5] : 0;

      const hallName = hallIdx >= 0 ? halls[hallIdx] : undefined;
      const isPlaced = Boolean(hallName && row > 0 && column > 0);
      if (isPlaced) placedCount += 1;

      return {
        id: `shared_stu_${idx}`,
        fullName,
        normalizedName: normalizeKurdishSearchText(fullName),
        grade: gradeIdx >= 0 ? grades[gradeIdx] || '' : '',
        branch: branchIdx >= 0 ? branches[branchIdx] || '' : '',
        isPlaced,
        hallId: hallIdx >= 0 ? `shared_hall_${hallIdx}` : undefined,
        hallName,
        row: isPlaced ? row : undefined,
        column: isPlaced ? column : undefined,
      };
    });

    // If opened on the same browser that has the school logo cached, display it cleanly
    let localLogo: string | null = null;
    let localShowLogo = false;
    try {
      const localSeating = loadPublishedSeatingData();
      if (
        localSeating.showLogo &&
        localSeating.logoDataUrl &&
        localSeating.schoolName === (data.s || defaults.schoolName)
      ) {
        localLogo = localSeating.logoDataUrl;
        localShowLogo = true;
      }
    } catch {
      // ignore local logo lookup issues
    }

    const seating: PublishedSeatingData = {
      hasStudents: records.length > 0,
      hasPlacements: placedCount > 0,
      schoolName: (typeof data.s === 'string' && data.s.trim()) || defaults.schoolName,
      directorate: defaults.directorate,
      examCycle: (typeof data.c === 'string' && data.c.trim()) || defaults.examCycle,
      academicYear: (typeof data.y === 'string' && data.y.trim()) || defaults.academicYear,
      logoDataUrl: localLogo,
      showLogo: localShowLogo,
      records,
    };

    let schedule: PublishedScheduleData = {
      hasSchedule: false,
      title: '',
      examTimeBadge: '',
      gradeColumns: [],
      rows: [],
    };

    if (data.t && Array.isArray(data.t.c) && Array.isArray(data.t.r)) {
      const gradeColumns: GradeColumn[] = data.t.c.map(([id, label], cIdx) => ({
        id: String(id || `col_${cIdx}`),
        label: String(label || ''),
      }));
      const rows: ExamScheduleRow[] = data.t.r.map(([dayName, date, subjectsArr], rIdx) => {
        const subjects: Record<string, string> = {};
        gradeColumns.forEach((col, cIdx) => {
          const val = Array.isArray(subjectsArr) ? subjectsArr[cIdx] : '';
          if (val) subjects[col.id] = String(val);
        });
        return {
          id: `shared_row_${rIdx}`,
          dayName: String(dayName || ''),
          date: String(date || ''),
          subjects,
          optionalNote: '',
          isOff: false,
        };
      });
      schedule = {
        hasSchedule: rows.length > 0 && gradeColumns.length > 0,
        title: String(data.t.t || defaults.scheduleTitle),
        examTimeBadge: String(data.t.b || ''),
        gradeColumns,
        rows,
      };
    }

    return { seating, schedule };
  } catch {
    return null;
  }
}

export function extractShareTokenFromLocation(): string | null {
  if (typeof window === 'undefined') return null;
  const rawHash = window.location.hash.replace(/^#/, '');
  if (rawHash) {
    if (rawHash.startsWith('z1.') || rawHash.startsWith('u1.')) {
      return rawHash;
    }
    const hashParams = new URLSearchParams(rawHash);
    const fromHash = hashParams.get('d');
    if (fromHash) return fromHash;
  }
  const searchParams = new URLSearchParams(window.location.search);
  const fromSearch = searchParams.get('d');
  if (fromSearch) return fromSearch;

  const decodedHref = (() => {
    try {
      return decodeURIComponent(window.location.href);
    } catch {
      return window.location.href;
    }
  })();
  const match = /(?:^|[#?&])d=([zu]1\.[A-Za-z0-9_-]+)/.exec(decodedHref);
  return match ? match[1] : null;
}

export async function buildShareableStudentLookupUrl(
  seatingOverride?: PublishedSeatingData,
  scheduleOverride?: PublishedScheduleData
): Promise<string> {
  const seating = seatingOverride ?? loadPublishedSeatingData();
  const schedule = scheduleOverride ?? loadPublishedExamSchedule();
  const baseUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?student=1`
      : '?student=1';

  if (!seating.hasStudents && !seating.hasPlacements) {
    return baseUrl;
  }

  const token = await encodeCompactShareToken(seating, schedule);
  return `${baseUrl}#d=${token}`;
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
