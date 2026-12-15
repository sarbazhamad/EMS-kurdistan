import {
  AppLanguage,
  formatDigits,
  getLanguageDir,
  getLanguageHtmlLang,
  LOCALIZED_DEFAULTS,
  TRANSLATIONS,
} from '../i18n/translations';
import { ExamFormLogoConfig, ExamFormPrintTheme } from '../types/examForms';
import {
  HallComputedSummary,
  HallStageBreakdown,
  SeatingColorSettings,
  SeatingDistributionMode,
  SeatingDoorPosition,
  SeatingHall,
  SeatingHallScopeMode,
  SeatingHeaderConfig,
  SeatingPlacements,
  SeatingStudent,
  StudentSeatingState,
} from '../types/studentSeating';
import { getPresetFormPalette } from './examFormsData';

/**
 * Computes physical Row and Column numbers where Row 1 & Column 1 start at the hall's door side.
 * The Board & Door sit at the bottom edge of the hall grid (`rIdx = rows - 1`).
 */
export function getDoorRelativeRowCol(
  slotIndex: number,
  rows: number,
  columns: number,
  doorPosition: SeatingDoorPosition = 'right',
  isRtl = true
): { row: number; column: number } {
  const safeRows = Math.max(1, rows);
  const safeCols = Math.max(1, columns);
  const clampedSlot = Math.max(0, Math.min(safeRows * safeCols - 1, slotIndex));
  const rIdx = Math.floor(clampedSlot / safeCols);
  const cIdx = clampedSlot % safeCols;

  // Door & Board are at the bottom -> Row 1 is closest to door (bottom row), counting upward
  const row = safeRows - rIdx;

  // Column 1 starts on the door side:
  // - In RTL (ckb/badini/ar): cIdx 0 is visual RIGHT, cIdx (cols-1) is visual LEFT.
  // - In LTR (en): cIdx 0 is visual LEFT, cIdx (cols-1) is visual RIGHT.
  let column = cIdx + 1;
  if (isRtl) {
    column = doorPosition === 'left' ? safeCols - cIdx : cIdx + 1;
  } else {
    column = doorPosition === 'right' ? safeCols - cIdx : cIdx + 1;
  }

  return { row, column };
}

export function resolveSeatingHallScope(
  state: Pick<StudentSeatingState, 'hallSelectionMode' | 'printAllHalls'>
): SeatingHallScopeMode {
  if (
    state.hallSelectionMode === 'single' ||
    state.hallSelectionMode === 'selected' ||
    state.hallSelectionMode === 'all'
  ) {
    return state.hallSelectionMode;
  }
  return state.printAllHalls ? 'all' : 'single';
}

export function resolveSelectedHalls(state: StudentSeatingState): SeatingHall[] {
  const mode = resolveSeatingHallScope(state);
  if (mode === 'all') {
    return state.halls;
  }
  if (mode === 'selected') {
    const pickedSet = new Set(state.selectedHallIds ?? []);
    const matched = state.halls.filter((h) => pickedSet.has(h.id));
    if (matched.length > 0) return matched;
  }
  const active = state.halls.filter((h) => h.id === state.activeHallId);
  return active.length > 0 ? active : state.halls.slice(0, 1);
}

export function makePlacementKey(hallId: string, slotIndex: number): string {
  return `${hallId}::${slotIndex}`;
}

export function parsePlacementKey(
  key: string
): { hallId: string; slotIndex: number } | null {
  const sep = key.lastIndexOf('::');
  if (sep <= 0) return null;
  const hallId = key.slice(0, sep);
  const slotIndex = Number(key.slice(sep + 2));
  if (!Number.isInteger(slotIndex) || slotIndex < 0) return null;
  return { hallId, slotIndex };
}

export function normalizeDisabledSlots(
  raw: unknown,
  rows: number,
  columns: number
): number[] {
  if (!Array.isArray(raw)) return [];
  const cap = Math.max(1, rows) * Math.max(1, columns);
  const unique = new Set<number>();
  for (const item of raw) {
    const num = Number(item);
    if (Number.isInteger(num) && num >= 0 && num < cap) {
      unique.add(num);
    }
  }
  return Array.from(unique).sort((a, b) => a - b);
}

export function getHallDisabledSet(hall: SeatingHall): Set<number> {
  return new Set(normalizeDisabledSlots(hall.disabledSlots, hall.rows, hall.columns));
}

export function getHallActiveCapacity(hall: SeatingHall): number {
  const cap = Math.max(1, hall.rows) * Math.max(1, hall.columns);
  return Math.max(0, cap - getHallDisabledSet(hall).size);
}

export function normalizeTextKey(val: string): string {
  return (val ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();
}

export function createDefaultSeatingColors(
  theme: ExamFormPrintTheme = 'navy-gold'
): SeatingColorSettings {
  const p = getPresetFormPalette(theme);
  return {
    useCustomColors: false,
    headerBg: p.headerBg,
    headerText: p.headerText,
    columnHeaderBg: p.thBg,
    columnHeaderText: p.thText,
    cellBg: '#ffffff',
    emptyCellBg: p.boxBg,
    cellTextColor: p.rowText,
    borderColor: p.border,
    accentColor: p.accent,
  };
}

export function loadSharedSchoolSetup(lang: AppLanguage = 'ckb'): {
  header: Partial<SeatingHeaderConfig>;
  logo?: ExamFormLogoConfig;
  halls?: SeatingHall[];
} {
  const result: {
    header: Partial<SeatingHeaderConfig>;
    logo?: ExamFormLogoConfig;
    halls?: SeatingHall[];
  } = { header: {} };

  try {
    const legacyDir = 'بەڕێوەبەرایەتی پەروەردەی گشتی / سلێمانی';
    const formsRaw = localStorage.getItem('zend_exam_forms_v2');
    if (formsRaw) {
      const parsed = JSON.parse(formsRaw);
      if (parsed?.header) {
        const rawDir = parsed.header.directorate ?? '';
        result.header = {
          directorate: rawDir === legacyDir ? LOCALIZED_DEFAULTS[lang].directorate : rawDir,
          schoolName: parsed.header.schoolName ?? '',
          examCycle: parsed.header.examCycle ?? '',
          academicYear: parsed.header.academicYear ?? '',
          principalName: parsed.header.principalName ?? '',
          committeeChairName: parsed.header.committeeChairName ?? '',
        };
      }
      if (parsed?.logo?.dataUrl) {
        result.logo = parsed.logo;
      }
    }
  } catch {
    // ignore storage read error
  }

  try {
    const legacyDir = 'بەڕێوەبەرایەتی پەروەردەی گشتی / سلێمانی';
    const procRaw = localStorage.getItem('zend_proctoring_scheduler_v2');
    if (procRaw) {
      const parsed = JSON.parse(procRaw);
      if (parsed?.header) {
        const procDir = parsed.header.directorate === legacyDir ? '' : (parsed.header.directorate ?? '');
        result.header = {
          directorate: result.header.directorate || procDir || '',
          schoolName: result.header.schoolName || parsed.header.schoolName || '',
          examCycle: result.header.examCycle || parsed.header.examType || '',
          academicYear: result.header.academicYear || parsed.header.academicYear || '',
          principalName: result.header.principalName || parsed.header.principalName || '',
          committeeChairName:
            result.header.committeeChairName || LOCALIZED_DEFAULTS[lang].committeeChairName,
        };
      }
      if (!result.logo?.dataUrl && parsed?.logo?.dataUrl) {
        result.logo = parsed.logo;
      }
      if (Array.isArray(parsed?.halls) && parsed.halls.length > 0) {
        result.halls = parsed.halls.map((h: { id?: string; name?: string }, idx: number) => ({
          id: h.id || `hall_imp_${idx + 1}`,
          name: h.name || `${lang === 'en' ? 'Hall' : 'هۆڵی'} ${formatDigits(idx + 1, lang)}`,
          rows: 4,
          columns: 5,
        }));
      }
    }
  } catch {
    // ignore storage read error
  }

  if (!result.logo?.dataUrl) {
    try {
      const schedRaw = localStorage.getItem('zend_exam_schedule_builder_v1');
      if (schedRaw) {
        const parsed = JSON.parse(schedRaw);
        if (parsed?.logo?.dataUrl) {
          result.logo = parsed.logo;
        }
      }
    } catch {
      // ignore storage read error
    }
  }

  return result;
}

export function createSampleSeatingStudents(lang: AppLanguage = 'ckb'): SeatingStudent[] {
  const byLang: Record<
    AppLanguage,
    Array<{ fullName: string; grade: string; branch: string }>
  > = {
    ckb: [
      { fullName: 'ئارام کەریم محەمەد', grade: 'دەیەم', branch: 'زانستی - أ' },
      { fullName: 'سارا ئازاد عەبدوڵڵا', grade: 'دەیەم', branch: 'زانستی - أ' },
      { fullName: 'هێمن عوسمان قادر', grade: 'دەیەم', branch: 'زانستی - أ' },
      { fullName: 'نەرمین جەلال ئەحمەد', grade: 'دەیەم', branch: 'زانستی - أ' },
      { fullName: 'دیار سالار حەسەن', grade: 'دەیەم', branch: 'زانستی - ب' },
      { fullName: 'ئاڤان فەرهاد ڕەشید', grade: 'دەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'ژیار کۆسرەت تاهیر', grade: 'دەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'پەیام ڕێبوار سەعید', grade: 'دەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'بەڵێن شێرزاد فەتاح', grade: 'یازدەیەم', branch: 'زانستی - أ' },
      { fullName: 'هانا بەختیار مستەفا', grade: 'یازدەیەم', branch: 'زانستی - أ' },
      { fullName: 'کاروان نەوزاد ئیبراهیم', grade: 'یازدەیەم', branch: 'زانستی - أ' },
      { fullName: 'لاڤە دڵشاد عەلی', grade: 'یازدەیەم', branch: 'زانستی - ب' },
      { fullName: 'ڕێبین کامەران ساڵح', grade: 'یازدەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'شنیار سەردار حەمید', grade: 'یازدەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'توانا یاسین مەجید', grade: 'یازدەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'شنۆ مەحمود غەفور', grade: 'یازدەیەم', branch: 'وێژەیی - ب' },
      { fullName: 'مەڕوان عەتا عومەر', grade: 'دوازدەیەم', branch: 'زانستی - أ' },
      { fullName: 'دڵنیا فوئاد بایز', grade: 'دوازدەیەم', branch: 'زانستی - أ' },
      { fullName: 'زامدار هادی سابر', grade: 'دوازدەیەم', branch: 'زانستی - أ' },
      { fullName: 'ئەڤین تارق وەلی', grade: 'دوازدەیەم', branch: 'زانستی - ب' },
      { fullName: 'هەڵۆ وریا جەبار', grade: 'دوازدەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'چرا سەلام نەجم', grade: 'دوازدەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'پێشەوا زانا ڕەزا', grade: 'دوازدەیەم', branch: 'وێژەیی - أ' },
      { fullName: 'سازان عارف خورشید', grade: 'دوازدەیەم', branch: 'وێژەیی - ب' },
    ],
    badini: [
      { fullName: 'ئارام کەریم محەمەد', grade: 'دەھێ', branch: 'زانستی - أ' },
      { fullName: 'سارا ئازاد عەبدوڵڵا', grade: 'دەھێ', branch: 'زانستی - أ' },
      { fullName: 'هێمن عوسمان قادر', grade: 'دەھێ', branch: 'زانستی - أ' },
      { fullName: 'نەرمین جەلال ئەحمەد', grade: 'دەھێ', branch: 'وێژەیی - أ' },
      { fullName: 'دیار سالار حەسەن', grade: 'دەھێ', branch: 'وێژەیی - أ' },
      { fullName: 'ئاڤان فەرهاد ڕەشید', grade: 'دەھێ', branch: 'وێژەیی - أ' },
      { fullName: 'ژیار کۆسرەت تاهیر', grade: 'یازدەھێ', branch: 'زانستی - أ' },
      { fullName: 'پەیام ڕێبوار سەعید', grade: 'یازدەھێ', branch: 'زانستی - أ' },
      { fullName: 'بەڵێن شێرزاد فەتاح', grade: 'یازدەھێ', branch: 'وێژەیی - أ' },
      { fullName: 'هانا بەختیار مستەفا', grade: 'یازدەھێ', branch: 'وێژەیی - أ' },
      { fullName: 'کاروان نەوزاد ئیبراهیم', grade: 'دوازدەھێ', branch: 'زانستی - أ' },
      { fullName: 'لاڤە دڵشاد عەلی', grade: 'دوازدەھێ', branch: 'زانستی - أ' },
      { fullName: 'ڕێبین کامەران ساڵح', grade: 'دوازدەھێ', branch: 'وێژەیی - أ' },
      { fullName: 'شنیار سەردار حەمید', grade: 'دوازدەھێ', branch: 'وێژەیی - أ' },
    ],
    ar: [
      { fullName: 'أحمد كريم محمد', grade: 'العاشر', branch: 'العلمي - أ' },
      { fullName: 'سارة علي عبدالله', grade: 'العاشر', branch: 'العلمي - أ' },
      { fullName: 'يوسف حسن قادر', grade: 'العاشر', branch: 'العلمي - أ' },
      { fullName: 'مريم جلال أحمد', grade: 'العاشر', branch: 'الأدبي - أ' },
      { fullName: 'مصطفى طارق سعيد', grade: 'العاشر', branch: 'الأدبي - أ' },
      { fullName: 'نور فؤاد رشيد', grade: 'الحادي عشر', branch: 'العلمي - أ' },
      { fullName: 'عمر خالد ابراهيم', grade: 'الحادي عشر', branch: 'العلمي - أ' },
      { fullName: 'زينب عادل صالح', grade: 'الحادي عشر', branch: 'الأدبي - أ' },
      { fullName: 'زين العابدين حميد', grade: 'الحادي عشر', branch: 'الأدبي - أ' },
      { fullName: 'هدى سلمان مجيد', grade: 'الثاني عشر', branch: 'العلمي - أ' },
      { fullName: 'علي نزار عمر', grade: 'الثاني عشر', branch: 'العلمي - أ' },
      { fullName: 'فاطمة صابر ولي', grade: 'الثاني عشر', branch: 'الأدبي - أ' },
    ],
    en: [
      { fullName: 'Aram Kareem Mohammed', grade: 'Grade 10', branch: 'Science - A' },
      { fullName: 'Sara Azad Abdullah', grade: 'Grade 10', branch: 'Science - A' },
      { fullName: 'Hemn Othman Qadir', grade: 'Grade 10', branch: 'Literary - A' },
      { fullName: 'Narmin Jalal Ahmed', grade: 'Grade 10', branch: 'Literary - A' },
      { fullName: 'Dyar Salar Hassan', grade: 'Grade 11', branch: 'Science - A' },
      { fullName: 'Avan Farhad Rashid', grade: 'Grade 11', branch: 'Science - A' },
      { fullName: 'Zhyar Kosrat Tahir', grade: 'Grade 11', branch: 'Literary - A' },
      { fullName: 'Payam Rebwar Saeed', grade: 'Grade 11', branch: 'Literary - A' },
      { fullName: 'Belen Sherzad Fatah', grade: 'Grade 12', branch: 'Science - A' },
      { fullName: 'Hana Bakhtyar Mustafa', grade: 'Grade 12', branch: 'Science - A' },
      { fullName: 'Karwan Nawzad Ibrahim', grade: 'Grade 12', branch: 'Literary - A' },
      { fullName: 'Lava Dlshad Ali', grade: 'Grade 12', branch: 'Literary - A' },
    ],
  };

  return byLang[lang].map((item, idx) => ({
    id: `seat_stu_${idx + 1}`,
    fullName: item.fullName,
    grade: item.grade,
    branch: item.branch,
  }));
}

export interface StageCellColorTheme {
  bg: string;
  border: string;
  accent: string;
  text: string;
}

export const STAGE_CELL_PALETTE: StageCellColorTheme[] = [
  { bg: '#e0f2fe', border: '#0284c7', accent: '#0369a1', text: '#0c4a6e' }, // Sky Blue
  { bg: '#dcfce7', border: '#16a34a', accent: '#15803d', text: '#14532d' }, // Emerald Green
  { bg: '#fef3c7', border: '#d97706', accent: '#b45309', text: '#78350f' }, // Amber Gold
  { bg: '#f3e8ff', border: '#9333ea', accent: '#7e22ce', text: '#581c87' }, // Violet Purple
  { bg: '#ffe4e6', border: '#e11d48', accent: '#be123c', text: '#881337' }, // Rose Pink
  { bg: '#ccfbf1', border: '#0d9488', accent: '#0f766e', text: '#134e4a' }, // Teal
  { bg: '#ffedd5', border: '#ea580c', accent: '#c2410c', text: '#7c2d12' }, // Orange
  { bg: '#e0e7ff', border: '#4f46e5', accent: '#4338ca', text: '#312e81' }, // Indigo
];

export function buildGradeColorMap(
  students: SeatingStudent[]
): Map<string, StageCellColorTheme> {
  const map = new Map<string, StageCellColorTheme>();
  let idx = 0;
  for (const s of students) {
    const key = normalizeTextKey(s.grade);
    if (!key || map.has(key)) continue;
    map.set(key, STAGE_CELL_PALETTE[idx % STAGE_CELL_PALETTE.length]);
    idx += 1;
  }
  return map;
}

export function createInitialStudentSeatingState(
  lang: AppLanguage = 'ckb'
): StudentSeatingState {
  const d = LOCALIZED_DEFAULTS[lang];
  const shared = loadSharedSchoolSetup(lang);
  const halls: SeatingHall[] =
    shared.halls && shared.halls.length > 0
      ? shared.halls.map((h) => ({ ...h, doorPosition: h.doorPosition ?? 'right' }))
      : [
          {
            id: 'hall_1',
            name: lang === 'en' ? 'Hall 1' : lang === 'ar' ? 'القاعة ١' : 'هۆڵی ١',
            rows: 4,
            columns: 4,
            doorPosition: 'right',
          },
          {
            id: 'hall_2',
            name: lang === 'en' ? 'Hall 2' : lang === 'ar' ? 'القاعة ٢' : 'هۆڵی ٢',
            rows: 4,
            columns: 3,
            doorPosition: 'right',
          },
        ];

  return {
    students: [],
    halls,
    placements: {},
    activeHallId: halls[0].id,
    printAllHalls: true,
    hallSelectionMode: 'all',
    selectedHallIds: halls.map((h) => h.id),
    avoidSameGradeAdjacent: true,
    continuousDeskNumbering: false,
    colorByGrade: true,
    printTheme: 'navy-gold',
    paperSize: 'a4',
    orientation: 'landscape',
    fontSize: 11.5,
    cellPadding: 8,
    header: {
      directorate: shared.header.directorate || d.directorate,
      schoolName: shared.header.schoolName || d.schoolName,
      examCycle: shared.header.examCycle || TRANSLATIONS[lang].examForms.cycles[0],
      academicYear: shared.header.academicYear || d.academicYear,
      principalName: shared.header.principalName || d.principalName,
      committeeChairName: shared.header.committeeChairName || d.committeeChairName,
      subHeaderNote: '',
    },
    logo: shared.logo ?? {
      dataUrl: null,
      show: true,
      position: 'right',
      size: 56,
    },
    colorSettings: createDefaultSeatingColors('navy-gold'),
  };
}

/**
 * Cleans invalid or duplicate placements:
 * - Removes placements pointing to nonexistent halls, out-of-range slots, or deleted students.
 * - Ensures every studentId appears AT MOST ONCE across all halls.
 */
export function sanitizePlacements(
  placements: SeatingPlacements,
  students: SeatingStudent[],
  halls: SeatingHall[]
): SeatingPlacements {
  const validStudentIds = new Set(students.map((s) => s.id));
  const hallCapMap = new Map(
    halls.map((h) => [h.id, Math.max(1, h.rows) * Math.max(1, h.columns)])
  );
  const hallDisabledMap = new Map(halls.map((h) => [h.id, getHallDisabledSet(h)]));
  const seenStudents = new Set<string>();
  const cleaned: SeatingPlacements = {};

  for (const [key, studentId] of Object.entries(placements)) {
    const parsed = parsePlacementKey(key);
    if (!parsed) continue;
    const cap = hallCapMap.get(parsed.hallId);
    if (!cap || parsed.slotIndex >= cap) continue;
    if (hallDisabledMap.get(parsed.hallId)?.has(parsed.slotIndex)) continue;
    if (!validStudentIds.has(studentId)) continue;
    if (seenStudents.has(studentId)) continue;
    seenStudents.add(studentId);
    cleaned[key] = studentId;
  }

  return cleaned;
}

export function normalizeStudentSeatingState(
  raw: unknown,
  lang: AppLanguage = 'ckb'
): StudentSeatingState {
  const fallback = createInitialStudentSeatingState(lang);
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<StudentSeatingState>;

  const halls: SeatingHall[] =
    Array.isArray(obj.halls) && obj.halls.length > 0
      ? obj.halls.map((h, idx) => {
          const rows = Math.max(1, Math.min(30, Number(h.rows) || 4));
          const columns = Math.max(1, Math.min(10, Number(h.columns) || 4));
          return {
            id: typeof h.id === 'string' && h.id ? h.id : `hall_${idx + 1}`,
            name:
              typeof h.name === 'string' && h.name.trim()
                ? h.name.trim()
                : `${lang === 'en' ? 'Hall' : 'هۆڵی'} ${formatDigits(idx + 1, lang)}`,
            rows,
            columns,
            doorPosition:
              h.doorPosition === 'left' ||
              h.doorPosition === 'center' ||
              h.doorPosition === 'none'
                ? h.doorPosition
                : 'right',
            disabledSlots: normalizeDisabledSlots(h.disabledSlots, rows, columns),
          };
        })
      : fallback.halls;

  const students: SeatingStudent[] = Array.isArray(obj.students)
    ? obj.students
        .filter((s) => s && typeof s.fullName === 'string' && s.fullName.trim())
        .map((s, idx) => ({
          id: typeof s.id === 'string' && s.id ? s.id : `stu_${idx + 1}`,
          fullName: s.fullName.trim(),
          grade: typeof s.grade === 'string' ? s.grade.trim() : '',
          branch: typeof s.branch === 'string' ? s.branch.trim() : '',
        }))
    : fallback.students;

  const rawPlacements =
    obj.placements && typeof obj.placements === 'object' ? obj.placements : {};
  const placements = sanitizePlacements(rawPlacements, students, halls);

  const activeHallId = halls.some((h) => h.id === obj.activeHallId)
    ? (obj.activeHallId as string)
    : halls[0].id;

  const validHallIds = new Set(halls.map((h) => h.id));
  const rawSelectedIds = Array.isArray(obj.selectedHallIds)
    ? obj.selectedHallIds.filter((id): id is string => typeof id === 'string' && validHallIds.has(id))
    : [];
  const printAllHalls = typeof obj.printAllHalls === 'boolean' ? obj.printAllHalls : true;
  const hallSelectionMode: SeatingHallScopeMode =
    obj.hallSelectionMode === 'single' ||
    obj.hallSelectionMode === 'selected' ||
    obj.hallSelectionMode === 'all'
      ? obj.hallSelectionMode
      : printAllHalls
      ? 'all'
      : 'single';
  const selectedHallIds =
    rawSelectedIds.length > 0 ? Array.from(new Set(rawSelectedIds)) : [activeHallId];

  const theme: ExamFormPrintTheme = obj.printTheme ?? 'navy-gold';

  return {
    students,
    halls,
    placements,
    activeHallId,
    printAllHalls: hallSelectionMode === 'all',
    hallSelectionMode,
    selectedHallIds,
    avoidSameGradeAdjacent:
      typeof obj.avoidSameGradeAdjacent === 'boolean' ? obj.avoidSameGradeAdjacent : true,
    continuousDeskNumbering:
      typeof obj.continuousDeskNumbering === 'boolean' ? obj.continuousDeskNumbering : false,
    colorByGrade: typeof obj.colorByGrade === 'boolean' ? obj.colorByGrade : true,
    printTheme: theme,
    paperSize: obj.paperSize === 'a3' ? 'a3' : 'a4',
    orientation: obj.orientation === 'portrait' ? 'portrait' : 'landscape',
    fontSize: Math.max(8, Math.min(22, Number(obj.fontSize) || 11.5)),
    fontFamily: obj.fontFamily,
    cellPadding: Math.max(4, Math.min(18, Number(obj.cellPadding) || 8)),
    header: {
      ...fallback.header,
      ...(obj.header ?? {}),
      directorate:
        obj.header?.directorate === 'بەڕێوەبەرایەتی پەروەردەی گشتی / سلێمانی'
          ? fallback.header.directorate
          : (obj.header?.directorate ?? fallback.header.directorate),
    },
    logo: obj.logo ?? fallback.logo,
    colorSettings: {
      ...createDefaultSeatingColors(theme),
      ...(obj.colorSettings ?? {}),
    },
  };
}

export function parseBulkSeatingStudents(
  rawText: string,
  defaultGrade: string,
  defaultBranch: string
): SeatingStudent[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: SeatingStudent[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const parts = line
      .split(/[\t,;،|]+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length === 0) continue;
    const fullName = parts[0];
    if (!fullName) continue;

    const grade = parts[1] || defaultGrade.trim();
    const branch = parts[2] || defaultBranch.trim();

    items.push({
      id: `stu_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      fullName,
      grade,
      branch,
    });
  }
  return items;
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Interleaves students across grades so consecutive picks avoid same-grade adjacency.
 */
function interleaveByGrade(
  candidates: SeatingStudent[],
  randomizeWithinGrade: boolean
): SeatingStudent[] {
  const groups = new Map<string, SeatingStudent[]>();
  for (const s of candidates) {
    const gKey = normalizeTextKey(s.grade) || '__none__';
    const list = groups.get(gKey) ?? [];
    list.push(s);
    groups.set(gKey, list);
  }

  const buckets = Array.from(groups.values());
  if (randomizeWithinGrade) {
    buckets.forEach((b) => shuffleInPlace(b));
    shuffleInPlace(buckets);
  }

  const ordered: SeatingStudent[] = [];
  let lastGroup: SeatingStudent[] | null = null;

  while (ordered.length < candidates.length) {
    const nonEmpty = buckets.filter((b) => b.length > 0);
    if (nonEmpty.length === 0) break;

    nonEmpty.sort((a, b) => b.length - a.length);
    const pick =
      nonEmpty.find((b) => b !== lastGroup) ?? nonEmpty[0];
    const nextStu = pick.shift()!;
    ordered.push(nextStu);
    lastGroup = pick;
  }

  return ordered;
}

export function distributeStudentsIntoPlacements(params: {
  students: SeatingStudent[];
  halls: SeatingHall[];
  existingPlacements: SeatingPlacements;
  mode: SeatingDistributionMode;
  targetHallId: string | 'all';
  gradeFilter: string;
  branchFilter: string;
  avoidSameGradeAdjacent: boolean;
  replaceExisting: boolean;
}): SeatingPlacements {
  const {
    students,
    halls,
    existingPlacements,
    mode,
    targetHallId,
    gradeFilter,
    branchFilter,
    avoidSameGradeAdjacent,
    replaceExisting,
  } = params;

  const workingPlacements: SeatingPlacements = sanitizePlacements(
    existingPlacements,
    students,
    halls
  );

  // If replacing existing seats in the target scope, clear those slots first
  if (replaceExisting) {
    for (const key of Object.keys(workingPlacements)) {
      const parsed = parsePlacementKey(key);
      if (!parsed) continue;
      if (targetHallId === 'all' || parsed.hallId === targetHallId) {
        delete workingPlacements[key];
      }
    }
  }

  const alreadyPlacedIds = new Set(Object.values(workingPlacements));

  // Only consider UNPLACED students matching the Grade & Branch filter (zero duplicates!)
  let pool = students.filter((s) => {
    if (alreadyPlacedIds.has(s.id)) return false;
    if (gradeFilter !== '__all__' && normalizeTextKey(s.grade) !== gradeFilter) {
      return false;
    }
    if (branchFilter !== '__all__' && normalizeTextKey(s.branch) !== branchFilter) {
      return false;
    }
    return true;
  });

  if (pool.length === 0) return workingPlacements;

  if (mode === 'random') {
    pool = avoidSameGradeAdjacent
      ? interleaveByGrade(pool, true)
      : shuffleInPlace([...pool]);
  } else {
    // Sequential: sort cleanly by Grade -> Branch -> Name (or interleave if anti-cheat enabled)
    const sorted = [...pool].sort((a, b) => {
      const gCmp = a.grade.localeCompare(b.grade, 'ar');
      if (gCmp !== 0) return gCmp;
      const bCmp = a.branch.localeCompare(b.branch, 'ar');
      if (bCmp !== 0) return bCmp;
      return a.fullName.localeCompare(b.fullName, 'ar');
    });
    pool = avoidSameGradeAdjacent ? interleaveByGrade(sorted, false) : sorted;
  }

  const targetHalls =
    targetHallId === 'all'
      ? halls
      : halls.filter((h) => h.id === targetHallId);

  const studentById = new Map(students.map((s) => [s.id, s]));

  for (const hall of targetHalls) {
    const rows = Math.max(1, hall.rows);
    const cols = Math.max(1, hall.columns);
    const capacity = rows * cols;
    const disabledSet = getHallDisabledSet(hall);

    for (let slotIdx = 0; slotIdx < capacity; slotIdx += 1) {
      if (pool.length === 0) break;
      if (disabledSet.has(slotIdx)) continue;
      const key = makePlacementKey(hall.id, slotIdx);
      if (workingPlacements[key]) continue;

      if (!avoidSameGradeAdjacent) {
        const stu = pool.shift()!;
        workingPlacements[key] = stu.id;
        continue;
      }

      const r = Math.floor(slotIdx / cols);
      const c = slotIdx % cols;
      const neighborGrades = new Set<string>();

      const leftId = c > 0 ? workingPlacements[makePlacementKey(hall.id, r * cols + (c - 1))] : undefined;
      const rightId =
        c + 1 < cols ? workingPlacements[makePlacementKey(hall.id, r * cols + (c + 1))] : undefined;
      const topId = r > 0 ? workingPlacements[makePlacementKey(hall.id, (r - 1) * cols + c)] : undefined;
      const bottomId =
        r + 1 < rows ? workingPlacements[makePlacementKey(hall.id, (r + 1) * cols + c)] : undefined;

      [leftId, rightId, topId, bottomId].forEach((nid) => {
        if (nid) {
          const nStu = studentById.get(nid);
          if (nStu?.grade) neighborGrades.add(normalizeTextKey(nStu.grade));
        }
      });

      const bestIdx = pool.findIndex(
        (cand) => !cand.grade || !neighborGrades.has(normalizeTextKey(cand.grade))
      );
      const chosenIdx = bestIdx >= 0 ? bestIdx : 0;
      const [chosen] = pool.splice(chosenIdx, 1);
      workingPlacements[key] = chosen.id;
    }
  }

  return workingPlacements;
}

export function computeHallSummary(
  hall: SeatingHall,
  placements: SeatingPlacements,
  studentMap: Map<string, SeatingStudent>
): HallComputedSummary {
  const rows = Math.max(1, hall.rows);
  const cols = Math.max(1, hall.columns);
  const rawCapacity = rows * cols;
  const disabledSet = getHallDisabledSet(hall);
  const capacity = Math.max(0, rawCapacity - disabledSet.size);

  let seatedCount = 0;
  let adjacentConflicts = 0;
  const stageMap = new Map<
    string,
    { label: string; count: number; branchMap: Map<string, { label: string; count: number }> }
  >();

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      if (disabledSet.has(idx)) continue;
      const stuId = placements[makePlacementKey(hall.id, idx)];
      if (!stuId) continue;
      const stu = studentMap.get(stuId);
      if (!stu) continue;

      seatedCount += 1;

      // Count per Stage (Grade) & Branch
      const gradeLabel = stu.grade.trim() || '—';
      const gradeKey = normalizeTextKey(gradeLabel) || '__none__';
      let stageEntry = stageMap.get(gradeKey);
      if (!stageEntry) {
        stageEntry = { label: gradeLabel, count: 0, branchMap: new Map() };
        stageMap.set(gradeKey, stageEntry);
      }
      stageEntry.count += 1;

      const branchLabel = stu.branch.trim() || '—';
      const branchKey = normalizeTextKey(branchLabel) || '__none__';
      const branchEntry = stageEntry.branchMap.get(branchKey);
      if (branchEntry) {
        branchEntry.count += 1;
      } else {
        stageEntry.branchMap.set(branchKey, { label: branchLabel, count: 1 });
      }

      // Check right & down neighbor for same-grade adjacency
      if (stu.grade.trim()) {
        const gKey = normalizeTextKey(stu.grade);
        if (c + 1 < cols) {
          const rightId = placements[makePlacementKey(hall.id, r * cols + c + 1)];
          const rightStu = rightId ? studentMap.get(rightId) : undefined;
          if (rightStu && normalizeTextKey(rightStu.grade) === gKey) {
            adjacentConflicts += 1;
          }
        }
        if (r + 1 < rows) {
          const downId = placements[makePlacementKey(hall.id, (r + 1) * cols + c)];
          const downStu = downId ? studentMap.get(downId) : undefined;
          if (downStu && normalizeTextKey(downStu.grade) === gKey) {
            adjacentConflicts += 1;
          }
        }
      }
    }
  }

  const stageBreakdown: HallStageBreakdown[] = Array.from(stageMap.values()).map((st) => ({
    grade: st.label,
    count: st.count,
    branches: Array.from(st.branchMap.values()).map((b) => ({
      branch: b.label,
      count: b.count,
    })),
  }));

  return {
    hallId: hall.id,
    hallName: hall.name,
    rows,
    columns: cols,
    capacity,
    seatedCount,
    emptyCount: Math.max(0, capacity - seatedCount),
    adjacentConflicts,
    stageBreakdown,
  };
}

function downloadFileBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportStudentSeatingCsv(
  state: StudentSeatingState,
  lang: AppLanguage = 'ckb'
) {
  const studentMap = new Map(state.students.map((s) => [s.id, s]));
  const headersByLang: Record<AppLanguage, [string, string, string, string, string]> = {
    ckb: ['هۆڵ', 'ژمارەی مێز', 'ناوی خوێندکار', 'پۆل / قۆناغ', 'لق / هۆبە'],
    badini: ['هۆڵ', 'ژمارەیا مێزی', 'ناڤێ قوتابی', 'پۆل / قۆناغ', 'لق / هۆبە'],
    ar: ['القاعة', 'رقم المقعد', 'اسم الطالب', 'الصف / المرحلة', 'الفرع / الشعبة'],
    en: ['Hall', 'Desk #', 'Student Name', 'Grade / Stage', 'Branch / Section'],
  };

  const escapeCsv = (val: string) => `"${(val ?? '').replace(/"/g, '""')}"`;
  const rows: string[][] = [];

  const selectedHallIdSet = new Set(resolveSelectedHalls(state).map((h) => h.id));
  let globalDesk = 0;
  for (const hall of state.halls) {
    const cap = Math.max(1, hall.rows) * Math.max(1, hall.columns);
    const disabledSet = getHallDisabledSet(hall);
    const includeHall = selectedHallIdSet.has(hall.id);
    for (let i = 0; i < cap; i += 1) {
      if (disabledSet.has(i)) continue;
      globalDesk += 1;
      if (!includeHall) continue;
      const stuId = state.placements[makePlacementKey(hall.id, i)];
      if (!stuId) continue;
      const stu = studentMap.get(stuId);
      if (!stu) continue;
      const deskNum = state.continuousDeskNumbering ? globalDesk : i + 1;
      rows.push([
        hall.name,
        formatDigits(deskNum, lang),
        stu.fullName,
        stu.grade,
        stu.branch,
      ]);
    }
  }

  const lines = [headersByLang[lang], ...rows]
    .map((r) => r.map(escapeCsv).join(','))
    .join('\r\n');
  const blob = new Blob(['\uFEFF' + lines], { type: 'text/csv;charset=utf-8;' });
  downloadFileBlob(blob, `student-seating-${Date.now()}.csv`);
}

export function exportStudentSeatingExcel(
  state: StudentSeatingState,
  lang: AppLanguage = 'ckb'
) {
  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const studentMap = new Map(state.students.map((s) => [s.id, s]));
  const esc = (s: string) =>
    (s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const labels: Record<
    AppLanguage,
    { empty: string; stageSummary: string; total: string; desk: string }
  > = {
    ckb: {
      empty: 'بەتاڵ',
      stageSummary: 'بەشداربووانی هۆڵ بەپێی قۆناغ:',
      total: 'کۆی گشتی:',
      desk: 'مێز',
    },
    badini: {
      empty: 'ڤالا',
      stageSummary: 'پشکدارێن هۆلێ ل دویڤ قۆناغێ:',
      total: 'کۆیا گشتی:',
      desk: 'مێز',
    },
    ar: {
      empty: 'شاغر',
      stageSummary: 'المشاركون في القاعة حسب المرحلة:',
      total: 'المجموع:',
      desk: 'مقعد',
    },
    en: {
      empty: 'Empty',
      stageSummary: 'Hall Participants by Stage:',
      total: 'Total:',
      desk: 'Desk',
    },
  };
  const l = labels[lang];

  const selectedHallIdSet = new Set(resolveSelectedHalls(state).map((h) => h.id));
  let globalOffset = 0;
  const hallBlocks = state.halls
    .map((hall) => {
      const rows = Math.max(1, hall.rows);
      const cols = Math.max(1, hall.columns);
      const hallStartOffset = globalOffset;
      globalOffset += rows * cols;
      if (!selectedHallIdSet.has(hall.id)) return '';

      const disabledSet = getHallDisabledSet(hall);
      const summary = computeHallSummary(hall, state.placements, studentMap);

      let gridRowsHtml = '';
      for (let r = 0; r < rows; r += 1) {
        let cellsHtml = '';
        for (let c = 0; c < cols; c += 1) {
          const idx = r * cols + c;
          if (disabledSet.has(idx)) {
            cellsHtml += `<td style="border:0;padding:8px;background:#ffffff;"></td>`;
            continue;
          }
          const deskNum = state.continuousDeskNumbering ? hallStartOffset + idx + 1 : idx + 1;
          const stuId = state.placements[makePlacementKey(hall.id, idx)];
          const stu = stuId ? studentMap.get(stuId) : undefined;
          cellsHtml += `<td style="border:1px solid #cbd5e1;padding:8px;text-align:center;vertical-align:middle;background:${
            stu ? '#ffffff' : '#f8fafc'
          };">
            <div style="font-size:9pt;color:#475569;font-weight:bold;">${esc(l.desk)} #${esc(
              formatDigits(deskNum, lang)
            )}</div>
            ${
              stu
                ? `<div style="font-size:11pt;font-weight:bold;margin-top:3px;">${esc(
                    stu.fullName
                  )}</div>
                   <div style="font-size:9.5pt;color:#334155;">${esc(stu.grade)}${
                    stu.branch ? ` — ${esc(stu.branch)}` : ''
                  }</div>`
                : `<div style="font-size:9.5pt;color:#94a3b8;margin-top:4px;">${esc(l.empty)}</div>`
            }
          </td>`;
        }
        gridRowsHtml += `<tr>${cellsHtml}</tr>`;
      }

      const stageStr = summary.stageBreakdown
        .map((st) => `${st.grade}: ${formatDigits(st.count, lang)}`)
        .join(' · ');

      return `
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse;width:100%;direction:${dir};margin-bottom:18px;">
          <tr>
            <td colspan="${cols}" style="background:#0f1e38;color:#ffffff;font-size:13pt;font-weight:bold;text-align:center;padding:8px;">
              ${esc(state.header.schoolName)} — ${esc(hall.name)}
            </td>
          </tr>
          ${gridRowsHtml}
          <tr>
            <td colspan="${cols}" style="background:#f1f5f9;padding:8px;font-size:10pt;font-weight:bold;">
              ${esc(l.stageSummary)} ${esc(stageStr || '—')} | ${esc(l.total)} ${esc(
        formatDigits(summary.seatedCount, lang)
      )} / ${esc(formatDigits(summary.capacity, lang))}
            </td>
          </tr>
        </table>
      `;
    })
    .filter(Boolean)
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" dir="${dir}" lang="${htmlLang}">
      <head><meta charset="UTF-8" /></head>
      <body style="font-family:Tahoma, Arial, sans-serif; direction:${dir};">
        ${hallBlocks}
      </body>
    </html>
  `;

  const blob = new Blob(['\uFEFF' + html], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  });
  downloadFileBlob(blob, `student-seating-${Date.now()}.xls`);
}
