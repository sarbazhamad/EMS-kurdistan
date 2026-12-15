import {
  AppLanguage,
  formatDigits,
  LOCALIZED_DEFAULTS,
  TRANSLATIONS,
} from '../i18n/translations';
import {
  DailyHandoverPage,
  DailyHandoverRow,
  ExamFormColorSettings,
  ExamFormId,
  ExamFormPrintTheme,
  ExamFormsState,
  SectorAbsencePage,
  SectorAbsenceRow,
} from '../types/examForms';
import { ExamScheduleState } from '../types/examSchedule';
import { ProctoringState } from '../types/proctoring';
import { getWeekday } from '../utils/exportHelpers';
import { createInitialProctoringState, createPresetSchedule } from './sampleData';

const PROCTORING_STORAGE_KEY = 'zend_proctoring_scheduler_v2';
const EXAM_SCHEDULE_STORAGE_KEY = 'zend_exam_schedule_builder_v1';

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

const FORM_IDS: ExamFormId[] = [
  'audit',
  'booklet-proctor',
  'booklet-teacher',
  'absences',
  'daily-handover',
  'questions',
  'cover',
];

export function getExamFormMeta(lang: AppLanguage = 'ckb'): Array<{
  id: ExamFormId;
  letter: string;
  shortTitle: string;
  fullTitle: string;
  subtitle: string;
}> {
  const fm = TRANSLATIONS[lang].examForms.formMeta;
  return FORM_IDS.map((id) => ({
    id,
    letter: fm[id].letter,
    shortTitle: fm[id].shortTitle,
    fullTitle: fm[id].fullTitle,
    subtitle: fm[id].subtitle,
  }));
}

export const EXAM_FORM_META = getExamFormMeta('ckb');

export function getExamFormColumns(lang: AppLanguage = 'ckb'): Record<ExamFormId, string[]> {
  const f = TRANSLATIONS[lang].examForms.forms;
  const numCol = TRANSLATIONS[lang].common.numberSign;
  return {
    audit: [
      f.audit.fields.subject,
      f.audit.fields.gradeLevel,
      f.audit.fields.auditorTeacher,
      f.audit.fields.wrongQuestion,
      f.audit.fields.wrongScore,
      f.audit.fields.correctedScore,
      f.audit.fields.errorType,
      f.audit.fields.auditorSign,
    ],
    'booklet-proctor': [
      f.bookletProctor.fields.subjectTeacherName,
      f.bookletProctor.fields.subject,
      f.bookletProctor.fields.grade,
      f.bookletProctor.fields.givenBookletCount,
      f.bookletProctor.fields.receiveDate,
      f.bookletProctor.fields.receiverSign,
      f.bookletProctor.fields.giverCommitteeName,
      f.bookletProctor.fields.giverCommitteeSign,
      f.bookletProctor.fields.returnedBookletCount,
      f.bookletProctor.fields.returnDate,
      f.bookletProctor.fields.returnReceiverSign,
    ],
    'booklet-teacher': [
      numCol,
      f.bookletTeacher.fields.teacherName,
      f.bookletTeacher.fields.subject,
      f.bookletTeacher.fields.gradeStage,
      f.bookletTeacher.fields.bookletCount,
      f.bookletTeacher.fields.givenDateTime,
      f.bookletTeacher.fields.teacherSign,
      f.bookletTeacher.fields.returnDateTime,
      f.bookletTeacher.fields.returnedCount,
      f.bookletTeacher.fields.absentStudentCount,
      f.bookletTeacher.fields.committeeSign,
    ],
    absences: [
      f.absences.fields.gradeSection,
      f.absences.fields.subject,
      f.absences.fields.examDate,
      f.absences.fields.studentFullName,
      f.absences.fields.absenceReason,
      f.absences.fields.sectorProctor,
      f.absences.fields.signature,
    ],
    'daily-handover': [
      f.dailyHandover.fields.sector,
      f.dailyHandover.fields.subject,
      f.dailyHandover.fields.grade,
      f.dailyHandover.fields.givenQuestionsAndBooklets,
      f.dailyHandover.fields.proctorNameAndSignGive,
      f.dailyHandover.fields.absentStudents,
      f.dailyHandover.fields.returnedBooklets,
      f.dailyHandover.fields.proctorSignReturn,
    ],
    questions: [
      f.questions.fields.subject,
      f.questions.fields.stage,
      f.questions.fields.grade,
      f.questions.fields.questionAuthor,
      f.questions.fields.firstRoundSubmitDate,
      f.questions.fields.secondRoundSubmitDate,
      f.questions.fields.teacherSign,
    ],
    cover: [],
  };
}

export const EXAM_FORM_COLUMNS: Record<ExamFormId, string[]> = getExamFormColumns('ckb');

export interface ResolvedFormPalette {
  primary: string;
  accent: string;
  headerBg: string;
  headerText: string;
  subTitleColor: string;
  thBg: string;
  thText: string;
  evenRowBg: string;
  oddRowBg: string;
  rowText: string;
  border: string;
  strongBorder: string;
  softBg: string;
  boxBg: string;
}

export function getPresetFormPalette(theme: ExamFormPrintTheme): ResolvedFormPalette {
  switch (theme) {
    case 'lapis-slate':
      return {
        primary: '#1e3a8a',
        accent: '#3b82f6',
        headerBg: '#1e3a8a',
        headerText: '#ffffff',
        subTitleColor: '#dbeafe',
        thBg: '#1e293b',
        thText: '#ffffff',
        evenRowBg: '#ffffff',
        oddRowBg: '#f8fafc',
        rowText: '#0f172a',
        border: '#cbd5e1',
        strongBorder: '#1e3a8a',
        softBg: '#eff6ff',
        boxBg: '#f8fafc',
      };
    case 'emerald-official':
      return {
        primary: '#065f46',
        accent: '#10b981',
        headerBg: '#064e3b',
        headerText: '#ffffff',
        subTitleColor: '#d1fae5',
        thBg: '#065f46',
        thText: '#ffffff',
        evenRowBg: '#ffffff',
        oddRowBg: '#ecfdf5',
        rowText: '#0f172a',
        border: '#a7f3d0',
        strongBorder: '#064e3b',
        softBg: '#ecfdf5',
        boxBg: '#f0fdf4',
      };
    case 'royal-purple':
      return {
        primary: '#4c1d95',
        accent: '#8b5cf6',
        headerBg: '#3b0764',
        headerText: '#ffffff',
        subTitleColor: '#ede9fe',
        thBg: '#4c1d95',
        thText: '#ffffff',
        evenRowBg: '#ffffff',
        oddRowBg: '#f5f3ff',
        rowText: '#0f172a',
        border: '#ddd6fe',
        strongBorder: '#3b0764',
        softBg: '#f5f3ff',
        boxBg: '#faf5ff',
      };
    case 'formal-bw':
      return {
        primary: '#0f172a',
        accent: '#475569',
        headerBg: '#ffffff',
        headerText: '#0f172a',
        subTitleColor: '#0f172a',
        thBg: '#e2e8f0',
        thText: '#0f172a',
        evenRowBg: '#ffffff',
        oddRowBg: '#f8fafc',
        rowText: '#0f172a',
        border: '#94a3b8',
        strongBorder: '#1e293b',
        softBg: '#f1f5f9',
        boxBg: '#f8fafc',
      };
    case 'navy-gold':
    default:
      return {
        primary: '#0f1e38',
        accent: '#b4832e',
        headerBg: '#0f1e38',
        headerText: '#ffffff',
        subTitleColor: '#fde68a',
        thBg: '#0f1e38',
        thText: '#ffffff',
        evenRowBg: '#ffffff',
        oddRowBg: '#f8fafc',
        rowText: '#0f172a',
        border: '#cbd5e1',
        strongBorder: '#0f1e38',
        softBg: '#fefce8',
        boxBg: '#f8fafc',
      };
  }
}

export function createDefaultColorSettings(
  theme: ExamFormPrintTheme = 'navy-gold'
): ExamFormColorSettings {
  const p = getPresetFormPalette(theme);
  return {
    useCustomColors: false,
    headerBg: p.headerBg,
    headerText: p.headerText,
    columnHeaderBg: p.thBg,
    columnHeaderText: p.thText,
    evenRowBg: p.evenRowBg,
    oddRowBg: p.oddRowBg,
    rowTextColor: p.rowText,
    borderColor: p.border,
    accentColor: p.accent,
    columnColors: {},
    rowColors: {},
  };
}

export function loadSavedExamScheduleForForms(lang: AppLanguage = 'ckb'): ExamScheduleState {
  try {
    const raw = localStorage.getItem(EXAM_SCHEDULE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ExamScheduleState;
      if (parsed && Array.isArray(parsed.rows) && Array.isArray(parsed.gradeColumns)) {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return createPresetSchedule('highschool', undefined, lang);
}

export function loadSavedProctoringForForms(lang: AppLanguage = 'ckb'): ProctoringState {
  try {
    const raw = localStorage.getItem(PROCTORING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ProctoringState;
      if (parsed && Array.isArray(parsed.teachers) && Array.isArray(parsed.days)) {
        return parsed;
      }
    }
  } catch {
    // Fallback
  }
  return createInitialProctoringState(lang);
}

export interface ExamScheduleEntry {
  id: string;
  subject: string;
  grade: string;
  stage: string;
  date: string;
  dayName: string;
}

export interface ExamScheduleDaySummary {
  date: string;
  dayName: string;
  subjectsSummary: string;
  gradesSummary: string;
  items: Array<{ grade: string; subject: string }>;
}

export interface ExamScheduleCatalog {
  stageName: string;
  stageOptions: string[];
  grades: string[];
  subjects: string[];
  entries: ExamScheduleEntry[];
  days: ExamScheduleDaySummary[];
}

export function getPresetStageName(
  preset: ExamScheduleState['activePreset'],
  lang: AppLanguage = 'ckb'
): string {
  const map: Record<ExamScheduleState['activePreset'], Record<AppLanguage, string>> = {
    basic: {
      ckb: 'بنەڕەتی',
      badini: 'بنەڕەتی',
      ar: 'الأساسية',
      en: 'Basic',
    },
    university: {
      ckb: 'زانکۆ / پەیمانگا',
      badini: 'زانکۆ / پەیمانگەهـ',
      ar: 'الجامعة / المعهد',
      en: 'University / Institute',
    },
    highschool: {
      ckb: 'ئامادەیی',
      badini: 'ئامادەهی',
      ar: 'الإعدادية',
      en: 'High School',
    },
  };
  return (map[preset] ?? map.highschool)[lang];
}

export function extractExamScheduleCatalog(lang: AppLanguage = 'ckb'): ExamScheduleCatalog {
  const exam = loadSavedExamScheduleForForms(lang);
  const stageName = getPresetStageName(exam.activePreset, lang);

  const stageSet = new Set<string>([stageName]);
  if (exam.header.stageLabel?.trim()) {
    stageSet.add(exam.header.stageLabel.trim());
  }
  stageSet.add(getPresetStageName('basic', lang));
  stageSet.add(getPresetStageName('highschool', lang));
  stageSet.add(getPresetStageName('university', lang));

  const grades = Array.from(
    new Set(exam.gradeColumns.map((c) => c.label.trim()).filter(Boolean))
  );

  const subjectSet = new Set<string>();
  const entryMap = new Map<string, ExamScheduleEntry>();
  const days: ExamScheduleDaySummary[] = [];

  exam.rows
    .filter((r) => !r.isOff)
    .forEach((row) => {
      const dayItems: Array<{ grade: string; subject: string }> = [];
      exam.gradeColumns.forEach((col) => {
        const grade = col.label.trim();
        const subject = (row.subjects[col.id] ?? '').trim();
        if (!subject || subject === '—' || subject === '-') return;

        subjectSet.add(subject);
        if (grade) {
          dayItems.push({ grade, subject });
        }

        const key = `${subject}||${grade}`;
        if (!entryMap.has(key)) {
          entryMap.set(key, {
            id: `${row.id}_${col.id}`,
            subject,
            grade,
            stage: stageName,
            date: row.date ?? '',
            dayName: row.dayName || getWeekday(row.date, lang),
          });
        }
      });

      days.push({
        date: row.date ?? '',
        dayName: row.dayName || getWeekday(row.date, lang),
        subjectsSummary: dayItems.map((i) => i.subject).join(' / '),
        gradesSummary: dayItems.map((i) => i.grade).join(' / '),
        items: dayItems,
      });
    });

  return {
    stageName,
    stageOptions: Array.from(stageSet),
    grades,
    subjects: Array.from(subjectSet),
    entries: Array.from(entryMap.values()),
    days,
  };
}


export type DailyHandoverSyncMode = 'per-hall-per-subject' | 'per-subject-only';

function normalizeDigits(val: string): string {
  return val
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
}

export function normalizeDateKey(val: string): string {
  const cleaned = normalizeDigits(val)
    .replace(/[/.]/g, '-')
    .replace(/\s*-\s*/g, '-')
    .trim();
  const match = cleaned.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return cleaned;
  const [, yyyy, m, d] = match;
  return `${yyyy}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function normalizeCompareText(val: string): string {
  return normalizeDigits(val)
    .replace(/[يیى]/g, 'ی')
    .replace(/[كک]/g, 'ک')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function stripHallPrefix(val: string): string {
  return normalizeCompareText(val)
    .replace(/^(?:هۆڵی|هۆڵ|کەرتی|کەرت|قاعة|قاعه|قطاع|hall|sector|room)\s*[-:#]?\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getAllWeekdayVariants(dateString: string): string[] {
  if (!dateString) return [];
  const norm = normalizeDateKey(dateString);
  const langs: AppLanguage[] = ['ckb', 'badini', 'ar', 'en'];
  return Array.from(
    new Set(
      langs
        .map((l) => normalizeCompareText(getWeekday(norm, l)))
        .filter(Boolean)
    )
  );
}

function matchProctoringHall<T extends { name: string }>(
  halls: T[],
  sectorName: string
): T | undefined {
  const normTarget = normalizeCompareText(sectorName);
  if (!normTarget) return undefined;

  const exactMatch = halls.find((h) => normalizeCompareText(h.name) === normTarget);
  if (exactMatch) return exactMatch;

  const strippedTarget = stripHallPrefix(sectorName);
  if (strippedTarget) {
    const strippedMatch = halls.find((h) => stripHallPrefix(h.name) === strippedTarget);
    if (strippedMatch) return strippedMatch;
  }

  const sectorNumMatch = normTarget.match(/\d+/);
  const sectorNum = sectorNumMatch ? sectorNumMatch[0] : '';
  if (!sectorNum) return undefined;

  const numericMatches = halls.filter((h) => {
    const hMatch = normalizeDigits(h.name).match(/\d+/);
    return hMatch ? hMatch[0] === sectorNum : false;
  });
  if (numericMatches.length === 1) {
    return numericMatches[0];
  }
  if (numericMatches.length > 1 && /^\d+$/.test(strippedTarget)) {
    return numericMatches[0];
  }
  return undefined;
}

export function resolveProctorsForDayAndSector(
  proctoring: ProctoringState,
  date: string,
  dayName: string,
  dayIdx: number,
  sectorName: string,
  separator = '\n',
  exam?: ExamScheduleState
): string {
  const teacherMap = new Map(proctoring.teachers.map((t) => [t.id, t.name.trim()]));
  const activeProcDays = proctoring.days.filter((d) => !d.isOff);
  if (activeProcDays.length === 0 || proctoring.halls.length === 0) return '';

  const normDate = date ? normalizeDateKey(date) : '';
  const normDayInput = normalizeCompareText(dayName);
  const derivedWeekdays = normDate ? getAllWeekdayVariants(normDate) : [];

  let matchingProcDay = normDate
    ? activeProcDays.find((d) => normalizeDateKey(d.date) === normDate)
    : undefined;

  if (!matchingProcDay) {
    const examData = exam ?? (normDate ? loadSavedExamScheduleForForms() : undefined);
    const activeExamRows = examData ? examData.rows.filter((r) => !r.isOff) : [];
    const procDateSet = new Set(
      activeProcDays.map((d) => normalizeDateKey(d.date)).filter(Boolean)
    );
    const hasExamProcDateOverlap = activeExamRows.some((r) => {
      const k = normalizeDateKey(r.date ?? '');
      return Boolean(k && procDateSet.has(k));
    });

    const effectiveDayIdx =
      dayIdx >= 0
        ? dayIdx
        : normDate && activeExamRows.length > 0
        ? activeExamRows.findIndex((r) => normalizeDateKey(r.date ?? '') === normDate)
        : -1;

    if (hasExamProcDateOverlap && normDate) {
      if (
        effectiveDayIdx >= 0 &&
        activeProcDays[effectiveDayIdx] &&
        !normalizeDateKey(activeProcDays[effectiveDayIdx].date)
      ) {
        matchingProcDay = activeProcDays[effectiveDayIdx];
      }
    } else {
      if (effectiveDayIdx >= 0 && activeProcDays[effectiveDayIdx]) {
        matchingProcDay = activeProcDays[effectiveDayIdx];
      } else {
        const dayCandidates = new Set(
          [normDayInput, ...derivedWeekdays].filter(Boolean)
        );
        if (dayCandidates.size > 0) {
          const titleMatches = activeProcDays.filter((d) => {
            const procDayNorm = normalizeCompareText(d.title);
            const procDateNorm = normalizeDateKey(d.date);
            const procWeekdays = procDateNorm ? getAllWeekdayVariants(procDateNorm) : [];
            return (
              (procDayNorm && dayCandidates.has(procDayNorm)) ||
              procWeekdays.some((wd) => dayCandidates.has(wd))
            );
          });
          if (titleMatches.length === 1) {
            matchingProcDay = titleMatches[0];
          } else if (titleMatches.length > 1 && effectiveDayIdx < 0 && !normDate) {
            matchingProcDay = titleMatches[0];
          }
        }
      }
    }
  }

  if (!matchingProcDay) return '';

  const matchingHall = matchProctoringHall(proctoring.halls, sectorName);
  if (!matchingHall) return '';

  const rawSlots = proctoring.assignments[matchingProcDay.id]?.[matchingHall.id] ?? [];
  const maxSlots =
    proctoring.proctorsPerHall && proctoring.proctorsPerHall > 0
      ? proctoring.proctorsPerHall
      : undefined;
  const slotIds = maxSlots ? rawSlots.slice(0, maxSlots) : rawSlots;

  return slotIds
    .map((id) => (id ? teacherMap.get(id) ?? '' : ''))
    .filter(Boolean)
    .join(separator);
}

export function resolveProctorsForSectorAndDate(
  proctoring: ProctoringState,
  date: string,
  sectorName: string,
  separator = ' / ',
  exam?: ExamScheduleState
): string {
  if (!sectorName.trim()) return '';
  const derivedDay = date ? getWeekday(normalizeDateKey(date), 'ckb') : '';
  return resolveProctorsForDayAndSector(
    proctoring,
    date,
    derivedDay,
    -1,
    sectorName,
    separator,
    exam
  );
}

export function parseGradeInputList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[،,/\n+]+|\s+[-–—]\s+/)
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export function toggleGradeInString(
  currentValue: string,
  grade: string,
  separator = ' / '
): string {
  const cleanGrade = grade.trim();
  if (!cleanGrade) return currentValue;
  const parts = parseGradeInputList(currentValue);
  const normTarget = normalizeDigits(cleanGrade).toLowerCase();
  const exists = parts.some((p) => normalizeDigits(p).toLowerCase() === normTarget);
  const next = exists
    ? parts.filter((p) => normalizeDigits(p).toLowerCase() !== normTarget)
    : [...parts, cleanGrade];
  return next.join(separator);
}

function matchGradeColumn(
  gradeColumns: ExamScheduleState['gradeColumns'],
  gradeSection: string
) {
  const normInput = normalizeDigits(gradeSection).toLowerCase();
  if (!normInput) return undefined;
  return (
    gradeColumns.find((c) => normalizeDigits(c.label).toLowerCase() === normInput) ||
    gradeColumns.find((c) => {
      const colNorm = normalizeDigits(c.label).toLowerCase();
      return colNorm && (normInput.includes(colNorm) || colNorm.includes(normInput));
    })
  );
}

function matchGradeColumnsMulti(
  gradeColumns: ExamScheduleState['gradeColumns'],
  gradeSection: string
) {
  const parts = parseGradeInputList(gradeSection);
  const matched = parts
    .map((part) => matchGradeColumn(gradeColumns, part))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  if (matched.length > 0) {
    return Array.from(new Map(matched.map((c) => [c.id, c])).values());
  }
  const single = matchGradeColumn(gradeColumns, gradeSection);
  return single ? [single] : [];
}

export function resolveSubjectForDateAndGrade(
  exam: ExamScheduleState,
  date: string,
  gradeSection: string
): string {
  const cols = matchGradeColumnsMulti(exam.gradeColumns, gradeSection);
  if (cols.length === 0) return '';
  const normDate = normalizeDateKey(date);
  const activeRows = exam.rows.filter((r) => !r.isOff);
  const matchingRow = normDate
    ? activeRows.find((r) => normalizeDateKey(r.date ?? '') === normDate)
    : activeRows[0];
  if (!matchingRow) return '';
  const subjects = Array.from(
    new Set(
      cols
        .map((col) => (matchingRow.subjects[col.id] ?? '').trim())
        .filter((subj) => subj && subj !== '—' && subj !== '-')
    )
  );
  return subjects.join(' / ');
}

export function resolveDateForSubjectAndGrade(
  exam: ExamScheduleState,
  subject: string,
  gradeSection?: string
): string {
  const normSubj = normalizeDigits(subject).toLowerCase();
  if (!normSubj) return '';
  const activeRows = exam.rows.filter((r) => !r.isOff);
  const cols = gradeSection ? matchGradeColumnsMulti(exam.gradeColumns, gradeSection) : [];
  const subjParts = parseGradeInputList(subject).map((s) => normalizeDigits(s).toLowerCase());
  for (const row of activeRows) {
    if (cols.length > 0) {
      for (const col of cols) {
        const cellSubj = normalizeDigits(row.subjects[col.id] ?? '').toLowerCase();
        if ((cellSubj === normSubj || subjParts.includes(cellSubj)) && row.date) {
          return row.date;
        }
      }
    } else {
      for (const c of exam.gradeColumns) {
        const cellSubj = normalizeDigits(row.subjects[c.id] ?? '').toLowerCase();
        if ((cellSubj === normSubj || subjParts.includes(cellSubj)) && row.date) {
          return row.date;
        }
      }
    }
  }
  return '';
}

export function findHallKeyMatch(
  hallGrades: Record<string, string[]> | undefined,
  hallName: string
): string | undefined {
  if (!hallGrades) return undefined;
  const normTarget = normalizeCompareText(hallName);
  if (!normTarget) return undefined;
  if (hallGrades[hallName]) return hallName;
  const keys = Object.keys(hallGrades);
  const exact = keys.find((k) => normalizeCompareText(k) === normTarget);
  if (exact) return exact;
  const strippedTarget = stripHallPrefix(hallName);
  if (strippedTarget) {
    const strippedMatch = keys.find((k) => stripHallPrefix(k) === strippedTarget);
    if (strippedMatch) return strippedMatch;
  }
  const targetNum = normTarget.match(/\d+/)?.[0];
  if (targetNum) {
    const numMatches = keys.filter((k) => normalizeDigits(k).match(/\d+/)?.[0] === targetNum);
    if (numMatches.length === 1 || (numMatches.length > 1 && /^\d+$/.test(strippedTarget))) {
      return numMatches[0];
    }
  }
  return undefined;
}

export function getGradesForHall(
  hallName: string,
  absencesHallGrades?: Record<string, string[]>,
  proctoring?: ProctoringState
): string[] {
  const matchedKey = findHallKeyMatch(absencesHallGrades, hallName);
  const fromForms = matchedKey ? absencesHallGrades?.[matchedKey] ?? [] : [];

  const procHall = proctoring ? matchProctoringHall(proctoring.halls, hallName) : undefined;
  const fromProc = procHall?.grades ?? [];

  return Array.from(new Set([...fromForms, ...fromProc].map((g) => g.trim()).filter(Boolean)));
}

export function syncHallGradesToProctoringStorage(
  hallName: string,
  grades: string[]
): void {
  try {
    const raw = localStorage.getItem(PROCTORING_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as ProctoringState;
    if (!parsed || !Array.isArray(parsed.halls)) return;
    const matchedHall = matchProctoringHall(parsed.halls, hallName);
    if (!matchedHall) return;
    const nextHalls = parsed.halls.map((h) =>
      h.id === matchedHall.id ? { ...h, grades } : h
    );
    localStorage.setItem(PROCTORING_STORAGE_KEY, JSON.stringify({ ...parsed, halls: nextHalls }));
  } catch {
    // Ignore storage errors
  }
}

export function buildAbsenceRowsFromSchedules(options?: {
  targetDate?: string;
  hallGrades?: Record<string, string[]>;
  existingRows?: SectorAbsenceRow[];
}): SectorAbsenceRow[] {
  const exam = loadSavedExamScheduleForForms();
  const proctoring = loadSavedProctoringForForms();

  const halls =
    proctoring.halls.length > 0
      ? proctoring.halls
      : [
          { id: 'h1', name: 'هۆڵی ١' },
          { id: 'h2', name: 'هۆڵی ٢' },
          { id: 'h3', name: 'هۆڵی ٣' },
          { id: 'h4', name: 'هۆڵی ٤' },
          { id: 'h5', name: 'هۆڵی ٥' },
        ];

  const activeExamRows = exam.rows.filter((r) => !r.isOff);
  const selectedRows =
    options?.targetDate === 'ALL'
      ? activeExamRows
      : options?.targetDate
      ? activeExamRows.filter(
          (r) => normalizeDigits(r.date ?? '') === normalizeDigits(options.targetDate ?? '')
        )
      : activeExamRows.slice(0, 1);

  const examRowsToUse =
    selectedRows.length > 0 ? selectedRows : activeExamRows.length > 0 ? [activeExamRows[0]] : [];

  const rows: SectorAbsenceRow[] = [];
  const usedExistingIds = new Set<string>();

  const claimExistingMatches = (
    hallName: string,
    gradeName: string,
    examDate: string,
    subjectName?: string
  ) => {
    if (!options?.existingRows) return [];
    const matches = options.existingRows.filter(
      (r) =>
        !usedExistingIds.has(r.id) &&
        normalizeDigits(r.sectorOrHall) === normalizeDigits(hallName) &&
        normalizeDigits(r.gradeSection) === normalizeDigits(gradeName) &&
        (!r.examDate.trim() ||
          normalizeDigits(r.examDate) === normalizeDigits(examDate)) &&
        (!subjectName ||
          !r.subject.trim() ||
          normalizeDigits(r.subject) === normalizeDigits(subjectName))
    );
    matches.forEach((m) => usedExistingIds.add(m.id));
    return matches;
  };

  if (examRowsToUse.length === 0) {
    halls.forEach((hall) => {
      const configuredGrades = getGradesForHall(hall.name, options?.hallGrades, proctoring);
      const gradeList = configuredGrades.length > 0 ? configuredGrades : [''];
      gradeList.forEach((grade) => {
        rows.push({
          id: uid('sa'),
          sectorOrHall: hall.name,
          studentFullName: '',
          gradeSection: grade,
          subject: '',
          examDate: '',
          absenceReason: '',
          sectorProctor: '',
          signature: '',
        });
      });
    });
    return rows;
  }

  examRowsToUse.forEach((examRow) => {
    const dayItems = exam.gradeColumns
      .map((col) => ({
        grade: col.label.trim(),
        subject: (examRow.subjects[col.id] ?? '').trim(),
      }))
      .filter((item) => item.subject && item.subject !== '—' && item.subject !== '-');

    halls.forEach((hall) => {
      const proctorNames = resolveProctorsForSectorAndDate(
        proctoring,
        examRow.date,
        hall.name,
        ' / ',
        exam
      );
      const configuredGrades = getGradesForHall(hall.name, options?.hallGrades, proctoring);

      if (configuredGrades.length > 0) {
        const activeHallGrades = configuredGrades.filter((gradeName) => {
          const matchedCol = matchGradeColumn(exam.gradeColumns, gradeName);
          if (!matchedCol) return true;
          return Boolean(resolveSubjectForDateAndGrade(exam, examRow.date, gradeName));
        });
        const gradesToRender =
          activeHallGrades.length > 0
            ? activeHallGrades
            : dayItems.length === 0
            ? configuredGrades
            : [];

        gradesToRender.forEach((gradeName) => {
          const subject = resolveSubjectForDateAndGrade(exam, examRow.date, gradeName);
          const matches = claimExistingMatches(hall.name, gradeName, examRow.date, subject);
          if (matches.length > 0) {
            matches.forEach((existingMatch) => {
              rows.push({
                id: existingMatch.id,
                sectorOrHall: hall.name,
                studentFullName: existingMatch.studentFullName ?? '',
                gradeSection: gradeName,
                subject: subject || existingMatch.subject || '',
                examDate: examRow.date || existingMatch.examDate || '',
                absenceReason: existingMatch.absenceReason ?? '',
                sectorProctor: proctorNames || existingMatch.sectorProctor || '',
                signature: existingMatch.signature ?? '',
              });
            });
          } else {
            rows.push({
              id: uid('sa'),
              sectorOrHall: hall.name,
              studentFullName: '',
              gradeSection: gradeName,
              subject,
              examDate: examRow.date,
              absenceReason: '',
              sectorProctor: proctorNames,
              signature: '',
            });
          }
        });
      } else if (dayItems.length > 0) {
        dayItems.forEach((item) => {
          const matches = claimExistingMatches(hall.name, item.grade, examRow.date, item.subject);
          if (matches.length > 0) {
            matches.forEach((existingMatch) => {
              rows.push({
                id: existingMatch.id,
                sectorOrHall: hall.name,
                studentFullName: existingMatch.studentFullName ?? '',
                gradeSection: item.grade,
                subject: item.subject,
                examDate: examRow.date || existingMatch.examDate || '',
                absenceReason: existingMatch.absenceReason ?? '',
                sectorProctor: proctorNames || existingMatch.sectorProctor || '',
                signature: existingMatch.signature ?? '',
              });
            });
          } else {
            rows.push({
              id: uid('sa'),
              sectorOrHall: hall.name,
              studentFullName: '',
              gradeSection: item.grade,
              subject: item.subject,
              examDate: examRow.date,
              absenceReason: '',
              sectorProctor: proctorNames,
              signature: '',
            });
          }
        });
      } else {
        rows.push({
          id: uid('sa'),
          sectorOrHall: hall.name,
          studentFullName: '',
          gradeSection: '',
          subject: '',
          examDate: examRow.date,
          absenceReason: '',
          sectorProctor: proctorNames,
          signature: '',
        });
      }
    });
  });

  // Preserve any additional user-entered rows with student names that weren't matched
  if (options?.existingRows) {
    options.existingRows.forEach((r) => {
      if (!usedExistingIds.has(r.id) && r.studentFullName.trim()) {
        rows.push(r);
      }
    });
  }

  return rows;
}

export function buildRowsForSingleHall(options: {
  hallName: string;
  hallGrades?: Record<string, string[]>;
  existingRows?: SectorAbsenceRow[];
  exam?: ExamScheduleState;
  proctoring?: ProctoringState;
}): SectorAbsenceRow[] {
  const exam = options.exam ?? loadSavedExamScheduleForForms();
  const proctoring = options.proctoring ?? loadSavedProctoringForForms();
  const activeExamRows = exam.rows.filter((r) => !r.isOff);
  const configuredGrades = getGradesForHall(
    options.hallName,
    options.hallGrades,
    proctoring
  );

  const rows: SectorAbsenceRow[] = [];
  const usedExistingIds = new Set<string>();

  const claimExistingMatches = (gradeName: string, examDate: string, subjectName?: string) => {
    if (!options.existingRows) return [];
    const matches = options.existingRows.filter(
      (r) =>
        !usedExistingIds.has(r.id) &&
        normalizeDigits(r.gradeSection) === normalizeDigits(gradeName) &&
        (!r.examDate.trim() ||
          normalizeDateKey(r.examDate) === normalizeDateKey(examDate)) &&
        (!subjectName ||
          !r.subject.trim() ||
          normalizeDigits(r.subject) === normalizeDigits(subjectName))
    );
    matches.forEach((m) => usedExistingIds.add(m.id));
    return matches;
  };

  if (activeExamRows.length === 0) {
    const gradeList = configuredGrades.length > 0 ? configuredGrades : [''];
    gradeList.forEach((gradeName) => {
      rows.push({
        id: uid('sa'),
        sectorOrHall: options.hallName,
        studentFullName: '',
        gradeSection: gradeName,
        subject: '',
        examDate: '',
        absenceReason: '',
        sectorProctor: '',
        signature: '',
      });
    });
    return rows;
  }

  activeExamRows.forEach((examRow) => {
    const dayItems = exam.gradeColumns
      .map((col) => ({
        grade: col.label.trim(),
        subject: (examRow.subjects[col.id] ?? '').trim(),
      }))
      .filter((item) => item.subject && item.subject !== '—' && item.subject !== '-');

    const proctorNames = resolveProctorsForSectorAndDate(
      proctoring,
      examRow.date,
      options.hallName,
      ' / ',
      exam
    );

    if (configuredGrades.length > 0) {
      const activeHallGrades = configuredGrades.filter((gradeName) => {
        const matchedCol = matchGradeColumn(exam.gradeColumns, gradeName);
        if (!matchedCol) return true;
        return Boolean(resolveSubjectForDateAndGrade(exam, examRow.date, gradeName));
      });
      const gradesToRender =
        activeHallGrades.length > 0
          ? activeHallGrades
          : dayItems.length === 0
          ? configuredGrades
          : [];

      gradesToRender.forEach((gradeName) => {
        const subject = resolveSubjectForDateAndGrade(exam, examRow.date, gradeName);
        const matches = claimExistingMatches(gradeName, examRow.date, subject);
        if (matches.length > 0) {
          matches.forEach((existingMatch) => {
            rows.push({
              id: existingMatch.id,
              sectorOrHall: options.hallName,
              studentFullName: existingMatch.studentFullName ?? '',
              gradeSection: gradeName,
              subject: subject || existingMatch.subject || '',
              examDate: examRow.date || existingMatch.examDate || '',
              absenceReason: existingMatch.absenceReason ?? '',
              sectorProctor: proctorNames || existingMatch.sectorProctor || '',
              signature: existingMatch.signature ?? '',
            });
          });
        } else {
          rows.push({
            id: uid('sa'),
            sectorOrHall: options.hallName,
            studentFullName: '',
            gradeSection: gradeName,
            subject,
            examDate: examRow.date,
            absenceReason: '',
            sectorProctor: proctorNames,
            signature: '',
          });
        }
      });
    } else if (dayItems.length > 0) {
      dayItems.forEach((item) => {
        const matches = claimExistingMatches(item.grade, examRow.date, item.subject);
        if (matches.length > 0) {
          matches.forEach((existingMatch) => {
            rows.push({
              id: existingMatch.id,
              sectorOrHall: options.hallName,
              studentFullName: existingMatch.studentFullName ?? '',
              gradeSection: item.grade,
              subject: item.subject,
              examDate: examRow.date || existingMatch.examDate || '',
              absenceReason: existingMatch.absenceReason ?? '',
              sectorProctor: proctorNames || existingMatch.sectorProctor || '',
              signature: existingMatch.signature ?? '',
            });
          });
        } else {
          rows.push({
            id: uid('sa'),
            sectorOrHall: options.hallName,
            studentFullName: '',
            gradeSection: item.grade,
            subject: item.subject,
            examDate: examRow.date,
            absenceReason: '',
            sectorProctor: proctorNames,
            signature: '',
          });
        }
      });
    } else {
      rows.push({
        id: uid('sa'),
        sectorOrHall: options.hallName,
        studentFullName: '',
        gradeSection: '',
        subject: '',
        examDate: examRow.date,
        absenceReason: '',
        sectorProctor: proctorNames,
        signature: '',
      });
    }
  });

  if (options.existingRows) {
    options.existingRows.forEach((r) => {
      if (!usedExistingIds.has(r.id) && r.studentFullName.trim()) {
        const resolved = r.examDate.trim()
          ? resolveProctorsForSectorAndDate(proctoring, r.examDate, options.hallName, ' / ', exam)
          : '';
        rows.push({
          ...r,
          sectorOrHall: options.hallName,
          sectorProctor: resolved || r.sectorProctor,
        });
      }
    });
  }

  return rows;
}

export function buildAbsencePagesFromSchedules(
  options?: {
    hallGrades?: Record<string, string[]>;
    existingPages?: SectorAbsencePage[];
    existingRows?: SectorAbsenceRow[];
  },
  lang: AppLanguage = 'ckb'
): SectorAbsencePage[] {
  const exam = loadSavedExamScheduleForForms(lang);
  const proctoring = loadSavedProctoringForForms(lang);
  const hw = LOCALIZED_DEFAULTS[lang].hallWord;

  const halls =
    proctoring.halls.length > 0
      ? proctoring.halls
      : [1, 2, 3, 4, 5].map((num) => ({
          id: `h${num}`,
          name: `${hw} ${formatDigits(num, lang)}`,
        }));

  return halls.map((hall) => {
    const normHall = normalizeCompareText(hall.name);
    const strippedHall = stripHallPrefix(hall.name);
    const matchesHallName = (candidate: string) => {
      const cNorm = normalizeCompareText(candidate);
      if (cNorm && cNorm === normHall) return true;
      const cStripped = stripHallPrefix(candidate);
      return Boolean(strippedHall && cStripped && cStripped === strippedHall);
    };
    const existingPage = options?.existingPages?.find((p) => matchesHallName(p.sectorOrHall));
    const matchingLegacyRows = options?.existingRows?.filter((r) =>
      matchesHallName(r.sectorOrHall)
    );
    const existingRowsForHall = existingPage?.rows ?? matchingLegacyRows;

    return {
      id: existingPage?.id || uid('sa_page'),
      sectorOrHall: hall.name,
      note: existingPage?.note ?? '',
      rows: buildRowsForSingleHall({
        hallName: hall.name,
        hallGrades: options?.hallGrades,
        existingRows: existingRowsForHall,
        exam,
        proctoring,
      }),
    };
  });
}

export function autoCompleteAbsenceRows(
  rows: SectorAbsenceRow[],
  hallGrades?: Record<string, string[]>,
  options?: {
    fallbackHall?: string;
    exam?: ExamScheduleState;
    proctoring?: ProctoringState;
  }
): SectorAbsenceRow[] {
  const exam = options?.exam ?? loadSavedExamScheduleForForms();
  const proctoring = options?.proctoring ?? loadSavedProctoringForForms();
  const firstActiveDate = exam.rows.find((r) => !r.isOff)?.date ?? '';

  return rows.map((row) => {
    const effectiveHall = row.sectorOrHall.trim() || options?.fallbackHall?.trim() || '';
    let gradeSection = row.gradeSection.trim();
    if (!gradeSection && effectiveHall) {
      const configured = getGradesForHall(effectiveHall, hallGrades, proctoring);
      if (configured.length === 1) {
        gradeSection = configured[0];
      }
    }

    let subject = row.subject.trim();
    let lookupDate = row.examDate.trim();
    if (!lookupDate && subject) {
      lookupDate = resolveDateForSubjectAndGrade(exam, subject, gradeSection);
    }
    if (!lookupDate && firstActiveDate) {
      lookupDate = firstActiveDate;
    }
    if (!subject && lookupDate && gradeSection) {
      subject = resolveSubjectForDateAndGrade(exam, lookupDate, gradeSection);
    }
    if (subject) {
      lookupDate = resolveDateForSubjectAndGrade(exam, subject, gradeSection) || lookupDate;
    }

    let sectorProctor = row.sectorProctor.trim();
    if (effectiveHall && lookupDate) {
      const resolvedProctor = resolveProctorsForSectorAndDate(
        proctoring,
        lookupDate,
        effectiveHall,
        ' / ',
        exam
      );
      if (resolvedProctor) {
        sectorProctor = resolvedProctor;
      }
    }

    return {
      ...row,
      sectorOrHall: effectiveHall || row.sectorOrHall,
      gradeSection: gradeSection || row.gradeSection,
      subject: subject || row.subject,
      examDate: lookupDate || row.examDate,
      sectorProctor: sectorProctor || row.sectorProctor,
    };
  });
}

export function buildDailyHandoverPagesFromSchedules(
  existingPages?: DailyHandoverPage[],
  mode: DailyHandoverSyncMode = 'per-hall-per-subject',
  lang: AppLanguage = 'ckb'
): DailyHandoverPage[] {
  const examSchedule = loadSavedExamScheduleForForms(lang);
  const proctoring = loadSavedProctoringForForms(lang);
  const hw = LOCALIZED_DEFAULTS[lang].hallWord;
  const sw = LOCALIZED_DEFAULTS[lang].sectorWord;

  const activeExamRows = examSchedule.rows.filter((r) => !r.isOff);
  const halls =
    proctoring.halls.length > 0
      ? proctoring.halls
      : [1, 2, 3, 4, 5].map((num) => ({
          id: `h${num}`,
          name: `${hw} ${formatDigits(num, lang)}`,
        }));

  if (activeExamRows.length === 0) {
    return [
      {
        id: uid('dh_page'),
        dayName: TRANSLATIONS[lang].weekdays[6],
        date: '',
        note: '',
        rows: halls.map((hall) => ({
          id: uid('dh_row'),
          sector: hall.name,
          subject: '',
          grade: '',
          givenQuestionsAndBooklets: '',
          proctorNameAndSignGive: '',
          absentStudents: '',
          returnedBooklets: '',
          proctorSignReturn: '',
        })),
      },
    ];
  }

  return activeExamRows.map((examRow, dayIdx) => {
    const existingPage = existingPages?.find(
      (p) => (examRow.date && p.date === examRow.date) || p.dayName === examRow.dayName
    );
    const pageDayName = examRow.dayName || getWeekday(examRow.date, lang);

    const subjectsList = examSchedule.gradeColumns
      .map((col) => ({
        grade: col.label.trim(),
        subject: (examRow.subjects[col.id] ?? '').trim(),
      }))
      .filter((s) => s.subject && s.subject !== '—' && s.subject !== '-');

    const rows: DailyHandoverRow[] = [];

    if (mode === 'per-subject-only') {
      const items = subjectsList.length > 0 ? subjectsList : [{ grade: '', subject: '' }];
      items.forEach((item, idx) => {
        const existingMatch = existingPage?.rows.find(
          (r) => r.subject === item.subject && r.grade === item.grade
        );
        const sectorName = existingMatch?.sector ?? halls[idx]?.name ?? '';
        const proctorNames = resolveProctorsForDayAndSector(
          proctoring,
          examRow.date,
          pageDayName,
          dayIdx,
          sectorName
        );
        rows.push({
          id: existingMatch?.id || uid('dh_row'),
          sector: sectorName,
          subject: item.subject,
          grade: item.grade,
          givenQuestionsAndBooklets: existingMatch?.givenQuestionsAndBooklets ?? '',
          proctorNameAndSignGive:
            proctorNames || existingMatch?.proctorNameAndSignGive || '',
          absentStudents: existingMatch?.absentStudents ?? '',
          returnedBooklets: existingMatch?.returnedBooklets ?? '',
          proctorSignReturn: existingMatch?.proctorSignReturn ?? '',
        });
      });
    } else {
      halls.forEach((hall, hallIdx) => {
        const hallName = hall.name || `${sw} ${formatDigits(hallIdx + 1, lang)}`;
        const proctorNames = resolveProctorsForDayAndSector(
          proctoring,
          examRow.date,
          pageDayName,
          dayIdx,
          hallName
        );

        const items = subjectsList.length > 0 ? subjectsList : [{ grade: '', subject: '' }];
        items.forEach((item) => {
          const existingMatch = existingPage?.rows.find(
            (r) =>
              r.sector === hallName &&
              r.subject === item.subject &&
              r.grade === item.grade
          );

          rows.push({
            id: existingMatch?.id || uid('dh_row'),
            sector: hallName,
            subject: item.subject,
            grade: item.grade,
            givenQuestionsAndBooklets: existingMatch?.givenQuestionsAndBooklets ?? '',
            proctorNameAndSignGive:
              proctorNames || existingMatch?.proctorNameAndSignGive || '',
            absentStudents: existingMatch?.absentStudents ?? '',
            returnedBooklets: existingMatch?.returnedBooklets ?? '',
            proctorSignReturn: existingMatch?.proctorSignReturn ?? '',
          });
        });
      });
    }

    return {
      id: existingPage?.id || uid('dh_page'),
      dayName: pageDayName,
      date: examRow.date,
      note: existingPage?.note ?? '',
      rows,
    };
  });
}

export function createInitialExamFormsState(lang: AppLanguage = 'ckb'): ExamFormsState {
  const d = LOCALIZED_DEFAULTS[lang];
  const savedExam = loadSavedExamScheduleForForms(lang);
  const savedProc = loadSavedProctoringForForms(lang);
  const dailyPages = buildDailyHandoverPagesFromSchedules(undefined, 'per-hall-per-subject', lang);
  const initialHallGrades = Object.fromEntries(
    savedProc.halls
      .filter((h) => Array.isArray(h.grades) && h.grades.length > 0)
      .map((h) => [h.name, h.grades!])
  );
  const absencePages = buildAbsencePagesFromSchedules({ hallGrades: initialHallGrades }, lang);

  const fallbackSubjects =
    lang === 'en'
      ? ['Kurdish Language', 'History', 'Arabic Language']
      : lang === 'ar'
      ? ['اللغة الكردية', 'التاريخ', 'اللغة العربية']
      : lang === 'badini'
      ? ['زمانێ کوردی', 'مێژوو', 'زمانێ عەرەبی']
      : ['زمانی کوردی', 'مێژوو', 'زمانی عەرەبی'];

  const sampleSubjects = savedExam.gradeColumns.slice(0, 3).map((col, idx) => {
    const firstRow = savedExam.rows.find((r) => !r.isOff);
    const subj = firstRow ? (firstRow.subjects[col.id] ?? '').trim() : '';
    return {
      grade: col.label,
      subject: subj || fallbackSubjects[idx] || fallbackSubjects[0],
    };
  });

  const auditMembersByLang: Record<AppLanguage, string[]> = {
    ckb: ['ئەندامی ووردبینی یەکەم', 'ئەندامی ووردبینی دووەم', 'ئەندامی ووردبینی سێیەم'],
    badini: ['ئەندامێ وردبینیا ئێکێ', 'ئەندامێ وردبینیا دووێ', 'ئەندامێ وردبینیا سێیێ'],
    ar: ['عضو لجنة التدقيق الأول', 'عضو لجنة التدقيق الثاني', 'عضو لجنة التدقيق الثالث'],
    en: ['Audit Member 1', 'Audit Member 2', 'Audit Member 3'],
  };

  return {
    activeForm: 'audit',
    printTheme: 'navy-gold',
    orientation: 'landscape',
    fontSize: 12,
    rowPadding: 9,
    minBlankWriteHeight: 34,
    header: {
      directorate: savedExam.header.directorate || savedProc.header.directorate || d.directorate,
      schoolName: savedExam.header.institutionName || savedProc.header.schoolName || d.schoolName,
      academicYear: savedExam.header.academicYear || savedProc.header.academicYear || d.academicYear,
      examCycle: d.examCycle,
      principalName: savedExam.signatures.directorName || savedProc.header.principalName || d.principalName,
      committeeChairName: savedExam.signatures.committeeChairLabel || TRANSLATIONS[lang].common.committeeChair,
      subHeaderNote: d.subHeaderNote,
    },
    customTitles: {},
    logo: {
      dataUrl: savedExam.logo?.dataUrl ?? null,
      show: Boolean(savedExam.logo?.show && savedExam.logo?.dataUrl),
      position: savedExam.logo?.position ?? 'right',
      size: savedExam.logo?.size ?? 58,
    },
    colorSettings: createDefaultColorSettings('navy-gold'),

    /* أ. تۆماری لیژنەی ووردبینی */
    audit: {
      chairName: TRANSLATIONS[lang].examForms.forms.audit.chairLabel,
      members: auditMembersByLang[lang],
      note: d.auditNote,
      rows: [
        ...Array.from({ length: 6 }, (_, i) => ({
          id: `au_${i + 1}`,
          subject: i === 0 ? sampleSubjects[0]?.subject ?? '' : '',
          gradeLevel: i === 0 ? sampleSubjects[0]?.grade ?? '' : '',
          auditorTeacher: '',
          wrongQuestion: '',
          wrongScore: '',
          correctedScore: '',
          errorType: '',
          auditorSign: '',
        })),
      ],
    },

    /* ب. تۆماری وەرگرتن و پێدانی تیانووس بە مامۆستای بابەت لەلایەن لیژنەی ووردبینی */
    bookletProctor: {
      noAutoDateMigrated: true,
      note: d.bookletProctorNote,
      rows: Array.from({ length: 6 }, (_, i) => ({
        id: `bp_${i + 1}`,
        subjectTeacherName: '',
        subject: i < sampleSubjects.length ? sampleSubjects[i].subject : '',
        grade: i < sampleSubjects.length ? sampleSubjects[i].grade : '',
        givenBookletCount: '',
        receiveDate: '',
        receiverSign: '',
        giverCommitteeName: '',
        giverCommitteeSign: '',
        returnedBookletCount: '',
        returnDate: '',
        returnReceiverSign: '',
      })),
    },

    /* ج. تۆماری وەرگرتن و پێدانی تیانووس بە مامۆستای بابەت */
    bookletTeacher: {
      note: d.bookletTeacherNote,
      rows: Array.from({ length: 6 }, (_, i) => ({
        id: `bt_${i + 1}`,
        teacherName: '',
        subject: i < sampleSubjects.length ? sampleSubjects[i].subject : '',
        gradeStage: i < sampleSubjects.length ? sampleSubjects[i].grade : '',
        bookletCount: '',
        givenDateTime: '',
        teacherSign: '',
        returnDateTime: '',
        returnedCount: '',
        absentStudentCount: '',
        committeeSign: '',
      })),
    },

    /* د. تۆماری خوێندکارانی نەهاتووی کەرتەکان (لاپەڕەیەک بۆ هەر هۆڵ/کەرتێک) */
    absences: {
      activePageId: absencePages[0]?.id ?? '',
      printAllPages: false,
      combineAllHallsOnOnePage: false,
      mirrorFromFirstHall: true,
      noAutoDateMigrated: true,
      scheduleDateRestoredMigrated: true,
      pages: absencePages,
      hallGrades: initialHallGrades,
      committeeRepName: TRANSLATIONS[lang].examForms.forms.absences.committeeRepLabel,
      note: d.absencesNote,
      rows: absencePages[0]?.rows ?? [],
    },

    /* هـ. فۆڕمی پێدان و وەرگرتنەوەی تیانووسی تاقیکردنەوەکان (ڕۆژ بە ڕۆژ) */
    dailyHandover: {
      activePageId: dailyPages[0]?.id ?? '',
      printAllPages: false,
      pages: dailyPages,
    },

    /* و. تۆماری وەرگرتنی پرسیارەکانی خولی یەکەم و خولی دووەم */
    questions: {
      receiverCommitteeName: TRANSLATIONS[lang].examForms.sheet.questionsReceiverTitle,
      note: d.questionsNote,
      rows: Array.from({ length: 7 }, (_, i) => ({
        id: `qr_${i + 1}`,
        subject: i < sampleSubjects.length ? sampleSubjects[i].subject : '',
        stage: i < sampleSubjects.length ? getPresetStageName(savedExam.activePreset, lang) : '',
        grade: i < sampleSubjects.length ? sampleSubjects[i].grade : '',
        questionAuthor: '',
        firstRoundSubmitDate: '',
        secondRoundSubmitDate: '',
        teacherSign: '',
      })),
    },

    /* ز. بەرگی فۆڕمەکان */
    cover: (() => {
      const defaultsByLang: Record<
        AppLanguage,
        {
          ministry: string;
          generalDirectorate: string;
          directorate: string;
          schoolName: string;
          formName: string;
        }
      > = {
        ckb: {
          ministry: 'وەزارەتی پەروەردە',
          generalDirectorate: 'بەڕێوەبەرایەتی پەروەردەی گشتی ........',
          directorate: 'بەڕێوەبەرێتی پەروەردەی ........',
          schoolName: 'خوێندنگەی ئامادەیی ........',
          formName: TRANSLATIONS.ckb.examForms.formMeta.audit.fullTitle,
        },
        badini: {
          ministry: 'وەزارەتا پەروەردێ',
          generalDirectorate: 'رێڤەبەریا گشتی یا پەروەردێ ........',
          directorate: 'رێڤەبەریا پەروەردا ........',
          schoolName: 'ئامادەهیا ........',
          formName: TRANSLATIONS.badini.examForms.formMeta.audit.fullTitle,
        },
        ar: {
          ministry: 'وزارة التربية',
          generalDirectorate: 'المديرية العامة للتربية في ........',
          directorate: 'مديرية تربية ........',
          schoolName: 'إعدادية ........',
          formName: TRANSLATIONS.ar.examForms.formMeta.audit.fullTitle,
        },
        en: {
          ministry: 'Ministry of Education',
          generalDirectorate: 'General Directorate of Education ........',
          directorate: 'Directorate of Education ........',
          schoolName: 'High School ........',
          formName: TRANSLATIONS.en.examForms.formMeta.audit.fullTitle,
        },
      };
      const dc = defaultsByLang[lang];
      const rawInst =
        savedExam.header.institutionName?.trim() || savedProc.header.schoolName?.trim() || '';
      const resolvedSchool =
        rawInst && rawInst !== dc.ministry && rawInst !== 'وەزارەتی پەروەردە'
          ? rawInst
          : dc.schoolName;
      return {
        ministry: dc.ministry,
        generalDirectorate: dc.generalDirectorate,
        directorate: dc.directorate,
        schoolName: resolvedSchool,
        formName: dc.formName,
        subtitle: d.examCycle,
        academicYear:
          savedExam.header.academicYear || savedProc.header.academicYear || d.academicYear,
        footerNote: '',
        logoDataUrl: savedExam.logo?.dataUrl ?? null,
        showLogo: Boolean(savedExam.logo?.show && savedExam.logo?.dataUrl),
        logoSize: 88,
        logoPlacement: 'top',
        borderStyle: 'double-classic',
        accentColor: '#0f172a',
      };
    })(),
  };
}

export function normalizeExamFormsState(
  raw: Partial<ExamFormsState> | null | undefined,
  lang: AppLanguage = 'ckb'
): ExamFormsState {
  const base = createInitialExamFormsState(lang);
  if (!raw || typeof raw !== 'object') return base;

  const validFormIds = new Set<ExamFormId>(EXAM_FORM_META.map((m) => m.id));
  const safeActiveForm: ExamFormId =
    raw.activeForm && validFormIds.has(raw.activeForm) ? raw.activeForm : 'audit';

  const rawPages =
    raw.dailyHandover?.pages && Array.isArray(raw.dailyHandover.pages) && raw.dailyHandover.pages.length > 0
      ? raw.dailyHandover.pages
      : null;

  const hasOnlyLegacyMergedRows =
    rawPages !== null &&
    rawPages.some((p) =>
      p.rows.some((r) => r.subject.includes(' / ') && r.grade.includes(' / '))
    ) &&
    rawPages.every((p) =>
      p.rows.every(
        (r) =>
          !r.givenQuestionsAndBooklets &&
          !r.absentStudents &&
          !r.returnedBooklets &&
          !r.proctorSignReturn
      )
    );

  const validPages =
    rawPages && !hasOnlyLegacyMergedRows ? rawPages : base.dailyHandover.pages;

  const activePageId =
    raw.dailyHandover?.activePageId &&
    validPages.some((p) => p.id === raw.dailyHandover?.activePageId)
      ? raw.dailyHandover.activePageId
      : validPages[0]?.id ?? '';

  return {
    ...base,
    ...raw,
    activeForm: safeActiveForm,
    fontSize:
      typeof raw.fontSize === 'number' && Number.isFinite(raw.fontSize)
        ? Math.max(8, Math.min(20, raw.fontSize))
        : base.fontSize,
    header: {
      ...base.header,
      ...(raw.header || {}),
    },
    customTitles: raw.customTitles ?? {},
    logo: {
      ...base.logo,
      ...(raw.logo || {}),
    },
    colorSettings: {
      ...base.colorSettings,
      ...(raw.colorSettings || {}),
      columnColors: raw.colorSettings?.columnColors ?? {},
      rowColors: raw.colorSettings?.rowColors ?? {},
    },
    audit: {
      ...base.audit,
      ...(raw.audit || {}),
      rows: Array.isArray(raw.audit?.rows) ? raw.audit.rows : base.audit.rows,
      members: Array.isArray(raw.audit?.members) ? raw.audit.members : base.audit.members,
    },
    bookletProctor: (() => {
      const legacyBookletProctorNotes = new Set([
        'چاودێر بەرپرسە لە تەواوی ژمارەی تیانووسە وەرگیراوەکان تا ڕادەستکردنەوەی بە لیژنەی تاقیکردنەوەکان.',
        'چاڤدێر بەرپرسە ژ تەمامیا هەژمارا تیانووسێن وەرگرتی هەتا رادەستکرنەڤەیا وان بۆ لیژنا ئەزموونان.',
        'المراقب مسؤول عن كامل عدد الدفاتر المستلمة لحين إعادتها إلى اللجنة الامتحانية.',
        'Proctors are responsible for all issued booklets until returned and signed off by the exam committee.',
      ]);
      const rawNote = raw.bookletProctor?.note;
      const migratedNote =
        typeof rawNote === 'string' && legacyBookletProctorNotes.has(rawNote.trim())
          ? base.bookletProctor.note
          : rawNote ?? base.bookletProctor.note;
      const shouldClearLegacyBookletProctorDates = !raw.bookletProctor?.noAutoDateMigrated;
      const rawProctorRows = Array.isArray(raw.bookletProctor?.rows)
        ? raw.bookletProctor.rows
        : base.bookletProctor.rows;
      const migratedProctorRows = shouldClearLegacyBookletProctorDates
        ? rawProctorRows.map((r) => ({ ...r, receiveDate: '', returnDate: '' }))
        : rawProctorRows;
      return {
        ...base.bookletProctor,
        ...(raw.bookletProctor || {}),
        noAutoDateMigrated: true,
        note: migratedNote,
        rows: migratedProctorRows,
      };
    })(),
    bookletTeacher: {
      ...base.bookletTeacher,
      ...(raw.bookletTeacher || {}),
      rows: Array.isArray(raw.bookletTeacher?.rows)
        ? raw.bookletTeacher.rows
        : base.bookletTeacher.rows,
    },
    absences: (() => {
      const mergedHallGrades = raw.absences?.hallGrades ?? base.absences.hallGrades ?? {};
      const rawAbsencePages =
        raw.absences?.pages && Array.isArray(raw.absences.pages) && raw.absences.pages.length > 0
          ? raw.absences.pages
          : null;
      const validAbsencePages =
        rawAbsencePages ??
        buildAbsencePagesFromSchedules({
          hallGrades: mergedHallGrades,
          existingRows: Array.isArray(raw.absences?.rows) ? raw.absences.rows : undefined,
        });
      const activeAbsencePageId =
        raw.absences?.activePageId &&
        validAbsencePages.some((p) => p.id === raw.absences?.activePageId)
          ? raw.absences.activePageId
          : validAbsencePages[0]?.id ?? '';

      const shouldRestoreScheduleDates = !raw.absences?.scheduleDateRestoredMigrated;
      const savedExamForDates = shouldRestoreScheduleDates
        ? loadSavedExamScheduleForForms(lang)
        : null;
      const savedProcForDates = shouldRestoreScheduleDates
        ? loadSavedProctoringForForms(lang)
        : null;
      const fillMissingScheduleDate = (r: SectorAbsenceRow, fallbackHall?: string): SectorAbsenceRow => {
        if (!savedExamForDates || r.examDate.trim()) return r;
        const resolvedDate = r.subject.trim()
          ? resolveDateForSubjectAndGrade(savedExamForDates, r.subject, r.gradeSection)
          : '';
        if (!resolvedDate) return r;
        const hallName = r.sectorOrHall.trim() || fallbackHall || '';
        const resolvedProctor =
          !r.sectorProctor.trim() && savedProcForDates && hallName
            ? resolveProctorsForSectorAndDate(
                savedProcForDates,
                resolvedDate,
                hallName,
                ' / ',
                savedExamForDates
              )
            : '';
        return {
          ...r,
          examDate: resolvedDate,
          sectorProctor: resolvedProctor || r.sectorProctor,
        };
      };

      const migratedAbsencePages = shouldRestoreScheduleDates
        ? validAbsencePages.map((p) => ({
            ...p,
            rows: p.rows.map((r) => fillMissingScheduleDate(r, p.sectorOrHall)),
          }))
        : validAbsencePages;
      const rawAbsenceRows = Array.isArray(raw.absences?.rows)
        ? raw.absences.rows
        : base.absences.rows;
      const migratedAbsenceRows = shouldRestoreScheduleDates
        ? rawAbsenceRows.map((r) => fillMissingScheduleDate(r))
        : rawAbsenceRows;

      const rawSelectedAbsIds = Array.isArray(raw.absences?.selectedPageIds)
        ? raw.absences.selectedPageIds.filter((id) =>
            migratedAbsencePages.some((p) => p.id === id)
          )
        : [];
      const absPrintAll = Boolean(raw.absences?.printAllPages);
      const absScopeMode: 'single' | 'selected' | 'all' =
        raw.absences?.pageScopeMode === 'single' ||
        raw.absences?.pageScopeMode === 'selected' ||
        raw.absences?.pageScopeMode === 'all'
          ? raw.absences.pageScopeMode
          : absPrintAll
          ? 'all'
          : 'single';
      const absSelectedIds =
        rawSelectedAbsIds.length > 0
          ? Array.from(new Set(rawSelectedAbsIds))
          : activeAbsencePageId
          ? [activeAbsencePageId]
          : [];

      const rawSelectedDailyIds = Array.isArray(raw.dailyHandover?.selectedPageIds)
        ? raw.dailyHandover.selectedPageIds.filter((id) =>
            validPages.some((p) => p.id === id)
          )
        : [];
      const dailyPrintAll = Boolean(raw.dailyHandover?.printAllPages);
      const dailyScopeMode: 'single' | 'selected' | 'all' =
        raw.dailyHandover?.pageScopeMode === 'single' ||
        raw.dailyHandover?.pageScopeMode === 'selected' ||
        raw.dailyHandover?.pageScopeMode === 'all'
          ? raw.dailyHandover.pageScopeMode
          : dailyPrintAll
          ? 'all'
          : 'single';
      const dailySelectedIds =
        rawSelectedDailyIds.length > 0
          ? Array.from(new Set(rawSelectedDailyIds))
          : activePageId
          ? [activePageId]
          : [];

      return {
        ...base.absences,
        ...(raw.absences || {}),
        hallGrades: mergedHallGrades,
        activePageId: activeAbsencePageId,
        printAllPages: absScopeMode === 'all',
        pageScopeMode: absScopeMode,
        selectedPageIds: absSelectedIds,
        combineAllHallsOnOnePage: Boolean(raw.absences?.combineAllHallsOnOnePage),
        mirrorFromFirstHall: raw.absences?.mirrorFromFirstHall ?? true,
        noAutoDateMigrated: true,
        scheduleDateRestoredMigrated: true,
        pages: migratedAbsencePages,
        rows: migratedAbsenceRows,
      };
    })(),
    dailyHandover: {
      ...base.dailyHandover,
      ...(raw.dailyHandover || {}),
      activePageId,
      printAllPages:
        raw.dailyHandover?.pageScopeMode === 'all' ||
        (!raw.dailyHandover?.pageScopeMode && Boolean(raw.dailyHandover?.printAllPages)),
      pageScopeMode:
        raw.dailyHandover?.pageScopeMode === 'single' ||
        raw.dailyHandover?.pageScopeMode === 'selected' ||
        raw.dailyHandover?.pageScopeMode === 'all'
          ? raw.dailyHandover.pageScopeMode
          : Boolean(raw.dailyHandover?.printAllPages)
          ? 'all'
          : 'single',
      selectedPageIds:
        Array.isArray(raw.dailyHandover?.selectedPageIds) &&
        raw.dailyHandover.selectedPageIds.some((id) => validPages.some((p) => p.id === id))
          ? Array.from(
              new Set(
                raw.dailyHandover.selectedPageIds.filter((id) =>
                  validPages.some((p) => p.id === id)
                )
              )
            )
          : activePageId
          ? [activePageId]
          : [],
      pages: validPages,
    },
    questions: {
      ...base.questions,
      ...(raw.questions || {}),
      rows: Array.isArray(raw.questions?.rows) ? raw.questions.rows : base.questions.rows,
    },
    cover: {
      ...base.cover,
      ...(raw.cover || {}),
    },
  };
}

export function resolveExamFormPageScopeMode(section: {
  printAllPages: boolean;
  pageScopeMode?: 'single' | 'selected' | 'all';
}): 'single' | 'selected' | 'all' {
  if (
    section.pageScopeMode === 'single' ||
    section.pageScopeMode === 'selected' ||
    section.pageScopeMode === 'all'
  ) {
    return section.pageScopeMode;
  }
  return section.printAllPages ? 'all' : 'single';
}

export function resolveSelectedSectionPages<T extends { id: string }>(section: {
  pages: T[];
  activePageId: string;
  printAllPages: boolean;
  pageScopeMode?: 'single' | 'selected' | 'all';
  selectedPageIds?: string[];
}): T[] {
  const pages = section.pages ?? [];
  if (pages.length === 0) return [];
  const mode = resolveExamFormPageScopeMode(section);
  if (mode === 'all') return pages;
  if (mode === 'selected') {
    const pickedSet = new Set(section.selectedPageIds ?? []);
    const matched = pages.filter((p) => pickedSet.has(p.id));
    if (matched.length > 0) return matched;
  }
  const active = pages.find((p) => p.id === section.activePageId) ?? pages[0];
  return active ? [active] : [];
}

