import { formatDigits, LOCALIZED_DEFAULTS } from '../i18n/translations';
import { ExamScheduleRow, ExamScheduleState, GradeColumn } from '../types/examSchedule';
import { SeatingHall, StudentSeatingState } from '../types/studentSeating';
import { normalizeExamScheduleState } from './sampleData';
import { normalizeStudentSeatingState, parsePlacementKey } from './studentSeatingEngine';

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

  try {
    const raw = localStorage.getItem(SEATING_STORAGE_KEY);
    if (!raw) {
      return {
        hasStudents: false,
        hasPlacements: false,
        schoolName: defaults.schoolName,
        directorate: defaults.directorate,
        examCycle: defaults.examCycle,
        academicYear: defaults.academicYear,
        logoDataUrl: null,
        showLogo: false,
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
      const cols = Math.max(1, hall.columns);
      const row = Math.floor(parsed.slotIndex / cols) + 1;
      const column = (parsed.slotIndex % cols) + 1;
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

    return {
      hasStudents: state.students.length > 0,
      hasPlacements: placementByStudent.size > 0,
      schoolName: state.header.schoolName?.trim() || defaults.schoolName,
      directorate: state.header.directorate?.trim() || defaults.directorate,
      examCycle: state.header.examCycle?.trim() || defaults.examCycle,
      academicYear: state.header.academicYear?.trim() || defaults.academicYear,
      logoDataUrl: state.logo?.dataUrl ?? null,
      showLogo: Boolean(state.logo?.show && state.logo?.dataUrl),
      records,
    };
  } catch {
    return {
      hasStudents: false,
      hasPlacements: false,
      schoolName: defaults.schoolName,
      directorate: defaults.directorate,
      examCycle: defaults.examCycle,
      academicYear: defaults.academicYear,
      logoDataUrl: null,
      showLogo: false,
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
