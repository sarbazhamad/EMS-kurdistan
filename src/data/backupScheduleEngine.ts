import {
  AppLanguage,
  getLanguageDir,
  getLanguageHtmlLang,
  localizeBuiltInText,
} from '../i18n/translations';
import { BACKUP_MANAGER_COPY } from '../i18n/backupManagerCopy';
import {
  AbsenceImpactItem,
  BackupManagerState,
  ExamContingencyOverride,
  ScheduleBackupSnapshot,
  SubstituteCandidate,
  SubstitutionEntry,
} from '../types/backupSchedule';
import { ExamScheduleState } from '../types/examSchedule';
import { ProctoringState, Teacher } from '../types/proctoring';
import { formatKurdishDate, getWeekday } from '../utils/exportHelpers';
import { createInitialProctoringState } from './sampleData';

export const PROCTORING_STORAGE_KEY = 'zend_proctoring_scheduler_v2';
export const EXAM_SCHEDULE_STORAGE_KEY = 'zend_exam_schedule_builder_v1';
export const BACKUP_MANAGER_STORAGE_KEY = 'zend_backup_contingency_v1';

export function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function createInitialBackupManagerState(): BackupManagerState {
  return {
    reservesByDay: {},
    reserveCountPerDay: 3,
    substitutions: [],
    examContingencies: [],
    snapshots: [],
    paperSize: 'A4',
    orientation: 'landscape',
  };
}

export function loadBackupManagerState(): BackupManagerState {
  try {
    const raw = localStorage.getItem(BACKUP_MANAGER_STORAGE_KEY);
    if (!raw) return createInitialBackupManagerState();
    const parsed = JSON.parse(raw) as Partial<BackupManagerState>;
    return {
      ...createInitialBackupManagerState(),
      ...parsed,
      reservesByDay:
        parsed.reservesByDay && typeof parsed.reservesByDay === 'object'
          ? parsed.reservesByDay
          : {},
      reserveCountPerDay:
        typeof parsed.reserveCountPerDay === 'number' && parsed.reserveCountPerDay >= 1
          ? Math.min(8, Math.round(parsed.reserveCountPerDay))
          : 3,
      substitutions: Array.isArray(parsed.substitutions) ? parsed.substitutions : [],
      examContingencies: Array.isArray(parsed.examContingencies) ? parsed.examContingencies : [],
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
      paperSize: parsed.paperSize === 'A3' ? 'A3' : 'A4',
      orientation: parsed.orientation === 'portrait' ? 'portrait' : 'landscape',
    };
  } catch {
    return createInitialBackupManagerState();
  }
}

export function saveBackupManagerState(state: BackupManagerState): void {
  try {
    localStorage.setItem(BACKUP_MANAGER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function readLiveProctoringState(lang: AppLanguage = 'ckb'): ProctoringState {
  try {
    const raw = localStorage.getItem(PROCTORING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProctoringState;
      if (parsed && parsed.header && Array.isArray(parsed.teachers)) {
        return {
          ...parsed,
          days: Array.isArray(parsed.days) ? parsed.days : [],
          halls: Array.isArray(parsed.halls) ? parsed.halls : [],
          assignments: parsed.assignments ?? {},
          proctorsPerHall:
            typeof parsed.proctorsPerHall === 'number' && parsed.proctorsPerHall >= 1
              ? parsed.proctorsPerHall
              : 2,
        };
      }
    }
  } catch {
    // fallback below
  }
  return createInitialProctoringState(lang);
}

export function writeLiveProctoringState(next: ProctoringState): void {
  try {
    localStorage.setItem(PROCTORING_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('zend-schedule-updated', { detail: { target: 'proctoring' } }));
  } catch {
    // ignore storage errors
  }
}

export function readLiveExamScheduleState(): ExamScheduleState | null {
  try {
    const raw = localStorage.getItem(EXAM_SCHEDULE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamScheduleState;
    if (parsed && Array.isArray(parsed.rows) && Array.isArray(parsed.gradeColumns)) {
      return parsed;
    }
  } catch {
    // ignore invalid JSON
  }
  return null;
}

export function writeLiveExamScheduleState(next: ExamScheduleState): void {
  try {
    localStorage.setItem(EXAM_SCHEDULE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('zend-schedule-updated', { detail: { target: 'exam-schedule' } }));
  } catch {
    // ignore storage errors
  }
}

export interface ProctoringDutyIndex {
  shiftsByTeacherId: Record<string, number>;
  assignedByDay: Record<string, Set<string>>;
  hallsVisitedByTeacher: Record<string, Set<string>>;
}

export function buildProctoringDutyIndex(proctoring: ProctoringState): ProctoringDutyIndex {
  const shiftsByTeacherId: Record<string, number> = {};
  const assignedByDay: Record<string, Set<string>> = {};
  const hallsVisitedByTeacher: Record<string, Set<string>> = {};

  proctoring.teachers.forEach((t) => {
    shiftsByTeacherId[t.id] = 0;
    hallsVisitedByTeacher[t.id] = new Set<string>();
  });

  const teacherSet = new Set(proctoring.teachers.map((t) => t.id));

  proctoring.days
    .filter((d) => !d.isOff)
    .forEach((day) => {
      const todaySet = new Set<string>();
      assignedByDay[day.id] = todaySet;

      proctoring.halls.forEach((hall) => {
        const slots = proctoring.assignments?.[day.id]?.[hall.id] ?? [];
        for (let i = 0; i < proctoring.proctorsPerHall; i++) {
          const tid = slots[i];
          if (tid && teacherSet.has(tid)) {
            todaySet.add(tid);
            shiftsByTeacherId[tid] = (shiftsByTeacherId[tid] ?? 0) + 1;
            hallsVisitedByTeacher[tid]?.add(hall.id);
          }
        }
      });
    });

  return { shiftsByTeacherId, assignedByDay, hallsVisitedByTeacher };
}

export function getFreeTeachersForDay(
  proctoring: ProctoringState,
  dayId: string,
  dutyIndex?: ProctoringDutyIndex
): Teacher[] {
  const idx = dutyIndex ?? buildProctoringDutyIndex(proctoring);
  const assignedToday = idx.assignedByDay[dayId] ?? new Set<string>();
  return proctoring.teachers.filter(
    (t) => !t.absentDayIds.includes(dayId) && !assignedToday.has(t.id)
  );
}

export function detectAbsenceImpacts(
  proctoring: ProctoringState,
  lang: AppLanguage = 'ckb'
): AbsenceImpactItem[] {
  const teacherMap = new Map(proctoring.teachers.map((t) => [t.id, t]));
  const items: AbsenceImpactItem[] = [];
  const hasAnyAssignments = Object.values(proctoring.assignments ?? {}).some((byHall) =>
    Object.values(byHall ?? {}).some((slots) => slots.some(Boolean))
  );

  proctoring.days
    .filter((d) => !d.isOff)
    .forEach((day) => {
      const dayTitle = day.date
        ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
        : localizeBuiltInText(day.title, lang);

      proctoring.halls.forEach((hall) => {
        const hallName = localizeBuiltInText(hall.name, lang);
        const slots = proctoring.assignments?.[day.id]?.[hall.id] ?? [];

        for (let slotIndex = 0; slotIndex < proctoring.proctorsPerHall; slotIndex++) {
          const tid = slots[slotIndex] ?? '';
          const teacher = tid ? teacherMap.get(tid) : undefined;

          if (teacher && teacher.absentDayIds.includes(day.id)) {
            items.push({
              key: `${day.id}::${hall.id}::${slotIndex}`,
              dayId: day.id,
              dayTitle,
              dayDate: day.date,
              session: localizeBuiltInText(day.session, lang),
              hallId: hall.id,
              hallName,
              slotIndex,
              absentTeacherId: teacher.id,
              absentTeacherName: teacher.name,
              impactType: 'absent-teacher',
            });
          } else if (hasAnyAssignments && (!tid || !teacher)) {
            items.push({
              key: `${day.id}::${hall.id}::${slotIndex}`,
              dayId: day.id,
              dayTitle,
              dayDate: day.date,
              session: localizeBuiltInText(day.session, lang),
              hallId: hall.id,
              hallName,
              slotIndex,
              absentTeacherId: tid || '',
              absentTeacherName: '',
              impactType: 'empty-slot',
            });
          }
        }
      });
    });

  return items;
}

export function getSubstituteCandidates(
  proctoring: ProctoringState,
  reservesByDay: Record<string, string[]>,
  dayId: string,
  hallId: string,
  excludeTeacherId?: string,
  extraBusyTeacherIds?: Set<string>,
  dutyIndex?: ProctoringDutyIndex
): SubstituteCandidate[] {
  const idx = dutyIndex ?? buildProctoringDutyIndex(proctoring);
  const assignedToday = idx.assignedByDay[dayId] ?? new Set<string>();
  const dayReserves = reservesByDay[dayId] ?? [];
  const noRepeat = proctoring.noRepeatInSameHall ?? true;

  const candidates: SubstituteCandidate[] = [];

  for (const teacher of proctoring.teachers) {
    if (teacher.id === excludeTeacherId) continue;
    if (teacher.absentDayIds.includes(dayId)) continue;

    const alreadyAssignedToday =
      assignedToday.has(teacher.id) || (extraBusyTeacherIds?.has(teacher.id) ?? false);
    const reserveOrder = dayReserves.indexOf(teacher.id);
    const isDesignatedReserve = reserveOrder >= 0;
    const sameHallRepeat =
      noRepeat && (idx.hallsVisitedByTeacher[teacher.id]?.has(hallId) ?? false);
    const currentShifts = idx.shiftsByTeacherId[teacher.id] ?? 0;
    const overMax =
      typeof teacher.maxShifts === 'number' && currentShifts >= teacher.maxShifts;

    let tier: 1 | 2 | 3 | 4 = 4;
    if (!alreadyAssignedToday) {
      if (isDesignatedReserve && !sameHallRepeat && !overMax) {
        tier = 1;
      } else if (!sameHallRepeat && !teacher.reducedDuty && !overMax) {
        tier = 2;
      } else {
        tier = 3;
      }
    }

    candidates.push({
      teacherId: teacher.id,
      teacherName: teacher.name,
      currentShifts,
      maxShifts: teacher.maxShifts,
      reducedDuty: teacher.reducedDuty,
      isDesignatedReserve,
      reserveOrder,
      sameHallRepeat,
      alreadyAssignedToday,
      tier,
    });
  }

  candidates.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (a.tier === 1 && a.reserveOrder !== b.reserveOrder) {
      return a.reserveOrder - b.reserveOrder;
    }
    if (a.sameHallRepeat !== b.sameHallRepeat) return a.sameHallRepeat ? 1 : -1;
    if (a.currentShifts !== b.currentShifts) return a.currentShifts - b.currentShifts;
    return a.teacherName.localeCompare(b.teacherName);
  });

  return candidates;
}

export function autoPopulateReservePools(
  proctoring: ProctoringState,
  countPerDay: number
): Record<string, string[]> {
  const activeDays = proctoring.days.filter((d) => !d.isOff);
  const dutyIndex = buildProctoringDutyIndex(proctoring);
  const reserveDutyCounts: Record<string, number> = {};
  proctoring.teachers.forEach((t) => {
    reserveDutyCounts[t.id] = 0;
  });

  const nextReserves: Record<string, string[]> = {};

  activeDays.forEach((day) => {
    const freeTeachers = getFreeTeachersForDay(proctoring, day.id, dutyIndex);

    const ranked = [...freeTeachers].sort((a, b) => {
      const aReserveCount = reserveDutyCounts[a.id] ?? 0;
      const bReserveCount = reserveDutyCounts[b.id] ?? 0;
      if (aReserveCount !== bReserveCount) return aReserveCount - bReserveCount;

      const aShifts = dutyIndex.shiftsByTeacherId[a.id] ?? 0;
      const bShifts = dutyIndex.shiftsByTeacherId[b.id] ?? 0;
      if (a.reducedDuty !== b.reducedDuty) return a.reducedDuty ? 1 : -1;
      if (aShifts !== bShifts) return aShifts - bShifts;

      return a.name.localeCompare(b.name);
    });

    const selected = ranked.slice(0, countPerDay).map((t) => t.id);
    selected.forEach((tid) => {
      reserveDutyCounts[tid] = (reserveDutyCounts[tid] ?? 0) + 1;
    });
    nextReserves[day.id] = selected;
  });

  return nextReserves;
}

export function autoAssignSubstitutes(
  proctoring: ProctoringState,
  reservesByDay: Record<string, string[]>,
  existingSubstitutions: SubstitutionEntry[],
  lang: AppLanguage = 'ckb'
): {
  substitutions: SubstitutionEntry[];
  assignedCount: number;
  unresolvableCount: number;
} {
  const impacts = detectAbsenceImpacts(proctoring, lang);
  const dutyIndex = buildProctoringDutyIndex(proctoring);
  const extraBusyByDay: Record<string, Set<string>> = {};

  const existingByKey = new Map<string, SubstitutionEntry>();
  existingSubstitutions.forEach((sub) => {
    const key = `${sub.dayId}::${sub.hallId}::${sub.slotIndex}`;
    existingByKey.set(key, sub);
    if (sub.status === 'planned' && sub.substituteTeacherId) {
      extraBusyByDay[sub.dayId] = extraBusyByDay[sub.dayId] ?? new Set<string>();
      extraBusyByDay[sub.dayId].add(sub.substituteTeacherId);
    }
  });

  const updatedByKey = new Map<string, SubstitutionEntry>(existingByKey);
  let assignedCount = 0;
  let unresolvableCount = 0;

  for (const impact of impacts) {
    const existing = updatedByKey.get(impact.key);
    if (existing && existing.substituteTeacherId && existing.status === 'planned') {
      continue;
    }

    extraBusyByDay[impact.dayId] = extraBusyByDay[impact.dayId] ?? new Set<string>();
    const candidates = getSubstituteCandidates(
      proctoring,
      reservesByDay,
      impact.dayId,
      impact.hallId,
      impact.absentTeacherId || undefined,
      extraBusyByDay[impact.dayId],
      dutyIndex
    );

    const best = candidates.find((c) => !c.alreadyAssignedToday) ?? candidates[0];
    if (!best) {
      unresolvableCount++;
      continue;
    }

    extraBusyByDay[impact.dayId].add(best.teacherId);
    assignedCount++;

    updatedByKey.set(impact.key, {
      id: existing?.id ?? uid('sub'),
      dayId: impact.dayId,
      hallId: impact.hallId,
      slotIndex: impact.slotIndex,
      absentTeacherId: impact.absentTeacherId,
      absentTeacherName: impact.absentTeacherName,
      substituteTeacherId: best.teacherId,
      substituteTeacherName: best.teacherName,
      reason:
        existing?.reason ||
        (impact.impactType === 'absent-teacher'
          ? BACKUP_MANAGER_COPY[lang].coverage.absentOnLeaveLabel
          : BACKUP_MANAGER_COPY[lang].coverage.emptySlotLabel),
      status: 'planned',
      updatedAt: new Date().toISOString(),
    });
  }

  return {
    substitutions: Array.from(updatedByKey.values()),
    assignedCount,
    unresolvableCount,
  };
}

export function createSnapshotRecord(
  label: string,
  reason: string,
  proctoring: ProctoringState | null,
  examSchedule: ExamScheduleState | null
): ScheduleBackupSnapshot {
  return {
    id: uid('snap'),
    label,
    reason,
    createdAt: new Date().toISOString(),
    teacherCount: proctoring?.teachers.length ?? 0,
    dayCount: proctoring?.days.filter((d) => !d.isOff).length ?? 0,
    hallCount: proctoring?.halls.length ?? 0,
    examRowCount: examSchedule?.rows.length ?? 0,
    proctoringState: proctoring ? deepClone(proctoring) : null,
    examScheduleState: examSchedule ? deepClone(examSchedule) : null,
  };
}

export function applySubstitutionsToLiveProctoring(
  proctoring: ProctoringState,
  entriesToApply: SubstitutionEntry[]
): ProctoringState {
  const next = deepClone(proctoring);
  if (!next.assignments) next.assignments = {};

  entriesToApply.forEach((sub) => {
    if (!sub.substituteTeacherId) return;
    if (!next.assignments[sub.dayId]) {
      next.assignments[sub.dayId] = {};
    }
    if (!next.assignments[sub.dayId][sub.hallId]) {
      next.assignments[sub.dayId][sub.hallId] = Array(next.proctorsPerHall).fill('');
    }
    const slots = [...next.assignments[sub.dayId][sub.hallId]];
    while (slots.length <= sub.slotIndex) {
      slots.push('');
    }
    slots[sub.slotIndex] = sub.substituteTeacherId;
    next.assignments[sub.dayId][sub.hallId] = slots;
  });

  writeLiveProctoringState(next);
  return next;
}

export function applyContingencyToLiveExamSchedule(
  examSchedule: ExamScheduleState,
  override: ExamContingencyOverride,
  lang: AppLanguage = 'ckb'
): ExamScheduleState {
  const next = deepClone(examSchedule);
  next.rows = next.rows.map((row) => {
    if (row.id !== override.examRowId) return row;
    const nextDate = override.backupDate || row.date;
    const nextDayName = nextDate
      ? getWeekday(nextDate, lang) || override.backupDayName || row.dayName
      : row.dayName;

    const noteParts = [row.optionalNote?.trim(), override.backupSupervisorName ? `${override.backupSupervisorName}` : '', override.reason?.trim()]
      .filter(Boolean);

    return {
      ...row,
      date: nextDate,
      dayName: nextDayName,
      optionalNote: Array.from(new Set(noteParts)).join(' · '),
    };
  });

  writeLiveExamScheduleState(next);
  return next;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportBackupManagerJson(
  state: BackupManagerState,
  proctoring: ProctoringState,
  examSchedule: ExamScheduleState | null
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    backupManager: state,
    liveProctoring: proctoring,
    liveExamSchedule: examSchedule,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  downloadBlob(blob, 'backup-schedule-roster.json');
}

export function exportBackupRosterCSV(
  proctoring: ProctoringState,
  backupState: BackupManagerState,
  lang: AppLanguage = 'ckb'
): void {
  const copy = BACKUP_MANAGER_COPY[lang];
  const teacherMap = new Map(proctoring.teachers.map((t) => [t.id, t.name]));
  const hallMap = new Map(proctoring.halls.map((h) => [h.id, localizeBuiltInText(h.name, lang)]));
  const dayMap = new Map(proctoring.days.map((d) => [d.id, d]));

  const escapeCSV = (val: string) => `"${(val ?? '').replace(/"/g, '""')}"`;

  const lines: string[][] = [
    [localizeBuiltInText(proctoring.header.directorate, lang)],
    [localizeBuiltInText(proctoring.header.schoolName, lang)],
    [backupState.sheetTitle || copy.sheet.defaultTitle],
    [],
    [copy.sheet.reserveTableTitle],
    [
      copy.sheet.dayCol,
      copy.sheet.dateCol,
      copy.sheet.sessionCol,
      copy.sheet.reservesCol,
    ],
  ];

  proctoring.days
    .filter((d) => !d.isOff)
    .forEach((day) => {
      const dayTitle = day.date
        ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
        : localizeBuiltInText(day.title, lang);
      const reserveNames = (backupState.reservesByDay[day.id] ?? [])
        .map((id) => teacherMap.get(id) ?? '')
        .filter(Boolean)
        .join(' / ');

      lines.push([
        dayTitle,
        day.date,
        localizeBuiltInText(day.session, lang),
        reserveNames || '—',
      ]);
    });

  if (backupState.substitutions.length > 0) {
    lines.push([]);
    lines.push([copy.sheet.substitutionTableTitle]);
    lines.push([
      copy.sheet.dayCol,
      copy.sheet.hallCol,
      copy.sheet.absentCol,
      copy.sheet.replacementCol,
      copy.coverage.columns.reason,
      copy.sheet.statusCol,
    ]);

    backupState.substitutions.forEach((sub) => {
      const day = dayMap.get(sub.dayId);
      const dayTitle = day
        ? day.date
          ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
          : localizeBuiltInText(day.title, lang)
        : sub.dayId;
      lines.push([
        `${dayTitle} (${sub.dayId})`,
        hallMap.get(sub.hallId) ?? sub.hallId,
        sub.absentTeacherName || copy.coverage.emptySlotLabel,
        sub.substituteTeacherName || copy.coverage.statusUncovered,
        sub.reason,
        sub.status === 'applied' ? copy.coverage.statusApplied : copy.coverage.statusPlanned,
      ]);
    });
  }

  const csvContent =
    '\uFEFF' + lines.map((line) => line.map(escapeCSV).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, 'reserve-supervisors-roster.csv');
}

export function exportBackupRosterExcel(
  proctoring: ProctoringState,
  backupState: BackupManagerState,
  lang: AppLanguage = 'ckb'
): void {
  const copy = BACKUP_MANAGER_COPY[lang];
  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const teacherMap = new Map(proctoring.teachers.map((t) => [t.id, t.name]));
  const hallMap = new Map(proctoring.halls.map((h) => [h.id, localizeBuiltInText(h.name, lang)]));
  const dayMap = new Map(proctoring.days.map((d) => [d.id, d]));

  const esc = (s: string) =>
    (s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const reserveRowsHtml = proctoring.days
    .filter((d) => !d.isOff)
    .map((day, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const dayTitle = day.date
        ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
        : localizeBuiltInText(day.title, lang);
      const reserveNames = (backupState.reservesByDay[day.id] ?? [])
        .map((id, i) => {
          const name = teacherMap.get(id);
          return name ? `${i + 1}. ${esc(name)}` : '';
        })
        .filter(Boolean)
        .join(' &nbsp;|&nbsp; ');

      return `
        <tr>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;font-weight:bold;text-align:center;">${esc(dayTitle)}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;text-align:center;">${esc(formatKurdishDate(day.date, lang))}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;text-align:center;">${esc(localizeBuiltInText(day.session, lang))}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;">${reserveNames || '—'}</td>
        </tr>
      `;
    })
    .join('');

  const subRowsHtml = backupState.substitutions
    .map((sub, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      const day = dayMap.get(sub.dayId);
      const dayTitle = day
        ? day.date
          ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
          : localizeBuiltInText(day.title, lang)
        : sub.dayId;
      return `
        <tr>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;text-align:center;">${esc(dayTitle)}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;text-align:center;">${esc(hallMap.get(sub.hallId) ?? sub.hallId)}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;">${esc(sub.absentTeacherName || copy.coverage.emptySlotLabel)}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;font-weight:bold;">${esc(sub.substituteTeacherName || '—')}</td>
          <td style="background:${bg};padding:8px;border:1px solid #cbd5e1;">${esc(sub.reason)}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" dir="${dir}" lang="${htmlLang}">
    <head><meta charset="UTF-8" /></head>
    <body style="font-family:Tahoma, Arial, sans-serif; direction:${dir};">
      <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;direction:${dir};">
        <tr>
          <td colspan="4" style="text-align:center;font-size:14pt;font-weight:bold;background:#0f1e38;color:#ffffff;padding:10px;">
            ${esc(localizeBuiltInText(proctoring.header.schoolName, lang))} — ${esc(backupState.sheetTitle || copy.sheet.defaultTitle)}
          </td>
        </tr>
        <tr>
          <th style="background:#f1f5f9;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.dayCol)}</th>
          <th style="background:#f1f5f9;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.dateCol)}</th>
          <th style="background:#f1f5f9;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.sessionCol)}</th>
          <th style="background:#f1f5f9;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.reservesCol)}</th>
        </tr>
        ${reserveRowsHtml}
      </table>
      ${
        backupState.substitutions.length > 0
          ? `
        <br/>
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;direction:${dir};">
          <tr>
            <td colspan="5" style="font-weight:bold;background:#fef3c7;padding:8px;">${esc(copy.sheet.substitutionTableTitle)}</td>
          </tr>
          <tr>
            <th style="background:#0f1e38;color:#ffffff;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.dayCol)}</th>
            <th style="background:#0f1e38;color:#ffffff;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.hallCol)}</th>
            <th style="background:#0f1e38;color:#ffffff;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.absentCol)}</th>
            <th style="background:#0f1e38;color:#ffffff;padding:8px;border:1px solid #cbd5e1;">${esc(copy.sheet.replacementCol)}</th>
            <th style="background:#0f1e38;color:#ffffff;padding:8px;border:1px solid #cbd5e1;">${esc(copy.coverage.columns.reason)}</th>
          </tr>
          ${subRowsHtml}
        </table>
      `
          : ''
      }
    </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  downloadBlob(blob, 'reserve-supervisors-roster.xls');
}
