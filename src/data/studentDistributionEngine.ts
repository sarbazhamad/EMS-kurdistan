import {
  AppLanguage,
  formatDigits,
  getLanguageDir,
  getLanguageHtmlLang,
  LOCALIZED_DEFAULTS,
  normalizeDigitsToAscii,
} from '../i18n/translations';
import { ExamFormsState } from '../types/examForms';
import { ProctoringState } from '../types/proctoring';
import {
  AssignedSeat,
  HallAssignmentSummary,
  HallGradeCount,
  HallSeatingConfig,
  HallTargetGroup,
  ManualSeatPin,
  StudentDistributionHeader,
  StudentDistributionResult,
  StudentDistributionState,
  StudentEntry,
  StudentGender,
} from '../types/studentDistribution';

const PROCTORING_STORAGE_KEY = 'zend_proctoring_scheduler_v2';
const EXAM_FORMS_STORAGE_KEY = 'zend_exam_forms_v2';

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function formatGradeSectionLabel(
  grade: string,
  section: string,
  lang: AppLanguage = 'ckb'
): string {
  const g = (grade ?? '').trim();
  const s = (section ?? '').trim();
  if (!g && !s) return '';
  if (!s) return g;
  if (!g) return s;

  const alreadyHasPrefix = /^(هۆبە|هۆبەی|هۆبا|شعبة|الشعبة|section|sec)/i.test(s);
  const secLabel = alreadyHasPrefix
    ? s
    : lang === 'ckb'
      ? `هۆبەی ${s}`
      : lang === 'badini'
        ? `هۆبا ${s}`
        : lang === 'ar'
          ? `شعبة ${s}`
          : `Sec ${s}`;

  return `${g} - ${secLabel}`;
}

export function splitGradeAndSection(rawGradeSection: string): {
  grade: string;
  section: string;
} {
  const clean = (rawGradeSection ?? '').trim();
  if (!clean) return { grade: '', section: '' };

  const dashMatch = clean.match(/^(.+?)\s*[-–—|/]\s*(.+)$/);
  if (dashMatch) {
    const g = dashMatch[1].trim();
    const sRaw = dashMatch[2]
      .trim()
      .replace(/^(هۆبەی|هۆبە|هۆبا|شعبة|الشعبة|section|sec\.?)\s*/i, '')
      .trim();
    return { grade: g, section: sRaw };
  }

  return { grade: clean, section: '' };
}

export function normalizeStudentName(name: string): string {
  return normalizeDigitsToAscii(name)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ە')
    .toLowerCase();
}

export function normalizeGradeKey(grade: string): string {
  return normalizeDigitsToAscii(grade)
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .toLowerCase();
}

function createMulberry32(seed: number): () => number {
  let a = (seed || 1) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithSeed<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = createMulberry32(seed + 1337);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function stripLeadingIndex(line: string): string {
  return normalizeDigitsToAscii(line)
    .replace(/^\s*\d+\s*[-.)\]]\s*/, '')
    .trim();
}

function parseGenderToken(token: string): StudentGender | null {
  const t = token.trim().toLowerCase();
  if (/^(کوڕ|نێر|ذكر|ولد|male|boy|m)$/.test(t)) return 'male';
  if (/^(کچ|مێ|أنثى|انثى|بنت|female|girl|f)$/.test(t)) return 'female';
  return null;
}

function parseExternalToken(token: string): boolean {
  const t = token.trim().toLowerCase();
  return /^(دەرەکی|خارجي|external|ext)$/.test(t);
}

/**
 * Parses Excel/Word pasted text, TSV, CSV, pipe/dash lines, or plain name lists into student records,
 * supporting optional Grade, Section, Gender (کوڕ/کچ), and External (دەرەکی) tokens/defaults.
 */
export function parseBulkStudentsText(
  rawText: string,
  defaultGrade: string,
  defaultSection = '',
  lang: AppLanguage = 'ckb',
  defaultGender: StudentGender = 'unspecified',
  defaultIsExternal = false
): StudentEntry[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const headerPattern =
    /^(ژمارە|ژ|#|no\.?|number|ناو|ناوی|ناوی سیانی|الاسم|اسم الطالب|full\s*name|student|پۆل|هۆبە|بەش|الصف|grade|class)/i;

  const parsed: StudentEntry[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    let name = '';
    let grade = '';
    let section = '';
    let gender: StudentGender = defaultGender;
    let isExternal = defaultIsExternal;

    const extractOptionalFlags = (cols: string[]): string[] => {
      const kept: string[] = [];
      for (const col of cols) {
        const gMatch = parseGenderToken(col);
        if (gMatch) {
          gender = gMatch;
          continue;
        }
        if (parseExternalToken(col)) {
          isExternal = true;
          continue;
        }
        kept.push(col);
      }
      return kept;
    };

    if (rawLine.includes('\t')) {
      const cols = rawLine
        .split('\t')
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
      const startOffset =
        cols.length >= 2 && /^\d+$/.test(normalizeDigitsToAscii(cols[0])) ? 1 : 0;
      const cleaned = extractOptionalFlags(cols.slice(startOffset));

      if (cleaned.length >= 3) {
        name = cleaned[0];
        grade = cleaned[1];
        section = cleaned[2];
      } else if (cleaned.length === 2) {
        name = cleaned[0];
        const split = splitGradeAndSection(cleaned[1]);
        grade = split.grade;
        section = split.section;
      } else if (cleaned.length === 1) {
        name = stripLeadingIndex(cleaned[0]);
      }
    } else if (rawLine.includes('|')) {
      const cols = rawLine
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      const startOffset =
        cols.length >= 2 && /^\d+$/.test(normalizeDigitsToAscii(cols[0])) ? 1 : 0;
      const cleaned = extractOptionalFlags(cols.slice(startOffset));
      name = stripLeadingIndex(cleaned[0] ?? '');
      if (cleaned.length >= 3) {
        grade = cleaned[1];
        section = cleaned[2];
      } else if (cleaned.length === 2) {
        const split = splitGradeAndSection(cleaned[1]);
        grade = split.grade;
        section = split.section;
      }
    } else if (/[,;؛]/.test(rawLine)) {
      const cols = rawLine
        .split(/[,;؛]/)
        .map((c) => c.trim())
        .filter(Boolean);
      const startOffset =
        cols.length >= 2 && /^\d+$/.test(normalizeDigitsToAscii(cols[0])) ? 1 : 0;
      const cleaned = extractOptionalFlags(cols.slice(startOffset));
      name = stripLeadingIndex(cleaned[0] ?? '');
      if (cleaned.length >= 3) {
        grade = cleaned[1];
        section = cleaned[2];
      } else if (cleaned.length === 2) {
        const split = splitGradeAndSection(cleaned[1]);
        grade = split.grade;
        section = split.section;
      }
    } else if (/\s+[—–-]\s+/.test(rawLine)) {
      const stripped = stripLeadingIndex(rawLine);
      const parts = extractOptionalFlags(stripped.split(/\s+[—–-]\s+/));
      name = (parts[0] ?? '').trim();
      if (parts.length >= 3) {
        grade = parts[1].trim();
        section = parts[2].trim();
      } else if (parts.length === 2) {
        const split = splitGradeAndSection(parts[1]);
        grade = split.grade;
        section = split.section;
      }
    } else {
      name = stripLeadingIndex(rawLine);
    }

    name = name.trim();
    grade = (grade || defaultGrade).trim();
    section = (section || defaultSection).trim();

    if (!name) continue;
    if (idx === 0 && headerPattern.test(name)) {
      continue;
    }

    parsed.push({
      id: uid('stu'),
      fullName: name,
      grade,
      section,
      gradeSection: formatGradeSectionLabel(grade, section, lang),
      gender,
      isExternal,
    });
  }

  return parsed;
}

export function loadImportableSchoolHeaderAndHalls(lang: AppLanguage): {
  header?: Partial<StudentDistributionHeader>;
  halls?: HallSeatingConfig[];
  logo?: StudentDistributionState['logo'];
} {
  try {
    const result: {
      header?: Partial<StudentDistributionHeader>;
      halls?: HallSeatingConfig[];
      logo?: StudentDistributionState['logo'];
    } = {};

    const savedProc = localStorage.getItem(PROCTORING_STORAGE_KEY);
    if (savedProc) {
      const proc = JSON.parse(savedProc) as ProctoringState;
      if (proc?.header) {
        result.header = {
          directorate: proc.header.directorate || '',
          schoolName: proc.header.schoolName || '',
          academicYear: proc.header.academicYear || '',
          examType: proc.header.examType || '',
          principalName: proc.header.principalName || '',
        };
      }
      if (Array.isArray(proc?.halls) && proc.halls.length > 0) {
        result.halls = proc.halls.map((h, idx) => ({
          id: uid(`hall_${idx}`),
          name: h.name,
          rows: 6,
          columns: 4,
          capacity: 24,
          targetGroup: 'all',
        }));
      }
      if (proc?.logo?.dataUrl) {
        result.logo = {
          dataUrl: proc.logo.dataUrl,
          show: proc.logo.show,
          position: proc.logo.position,
          size: proc.logo.size,
        };
      }
    }

    const savedForms = localStorage.getItem(EXAM_FORMS_STORAGE_KEY);
    if (savedForms) {
      const forms = JSON.parse(savedForms) as ExamFormsState;
      if (forms?.header) {
        result.header = {
          directorate: forms.header.directorate || result.header?.directorate || '',
          schoolName: forms.header.schoolName || result.header?.schoolName || '',
          academicYear: forms.header.academicYear || result.header?.academicYear || '',
          examType: forms.header.examCycle || result.header?.examType || '',
          principalName: forms.header.principalName || result.header?.principalName || '',
        };
      }
      if (!result.logo && forms?.logo?.dataUrl) {
        result.logo = { ...forms.logo };
      }
    }

    if (!result.header) {
      const d = LOCALIZED_DEFAULTS[lang];
      result.header = {
        directorate: d.directorate,
        schoolName: d.schoolName,
        academicYear: d.academicYear,
        examType: d.examCycle,
        principalName: d.principalName,
      };
    }

    return result;
  } catch {
    return {};
  }
}

const SAMPLE_STUDENT_NAMES: Record<
  AppLanguage,
  {
    groups: Array<{ grade: string; section: string }>;
    students: Array<{ name: string; gender: StudentGender; isExternal?: boolean }>;
  }
> = {
  ckb: {
    groups: [
      { grade: 'دەیەمی زانستی', section: 'أ' },
      { grade: 'دەیەمی زانستی', section: 'ب' },
      { grade: 'دەیەمی وێژەیی', section: 'أ' },
      { grade: 'یازدەیەمی زانستی', section: 'أ' },
    ],
    students: [
      { name: 'ئارام کەریم محەمەد', gender: 'male' },
      { name: 'سارا ئازاد عەبدوڵڵا', gender: 'female' },
      { name: 'بێریڤان فەرهاد حەسەن', gender: 'female' },
      { name: 'هەڵوێست جەمال ساڵح', gender: 'male' },
      { name: 'کانی نەوزاد قادر', gender: 'female' },
      { name: 'زانا هیوا ڕەشید', gender: 'male', isExternal: true },
      { name: 'شەنگە بەختیار ئەحمەد', gender: 'female' },
      { name: 'ڕێبین سەردار عومەر', gender: 'male' },
      { name: 'لانە دڵشاد مەحمود', gender: 'female' },
      { name: 'دەریا کاروان مستەفا', gender: 'female' },
      { name: 'پێشڕەو عەلی حەمەد', gender: 'male' },
      { name: 'ئەژین کامەران شەریف', gender: 'female', isExternal: true },
      { name: 'باوەڕ تارق ئیبراهیم', gender: 'male' },
      { name: 'نازەنین سەڵاح عەزیز', gender: 'female' },
      { name: 'کارۆ شێرزاد خالید', gender: 'male' },
      { name: 'ئاڤان مەریوان فەتاح', gender: 'female' },
      { name: 'سۆران ڕزگار تۆفیق', gender: 'male' },
      { name: 'گوڵاڵە ئومێد ئەمین', gender: 'female' },
      { name: 'هەژار جەبار یوسف', gender: 'male' },
      { name: 'هێڤی ئاکۆ عوسمان', gender: 'female' },
      { name: 'دیار بەرهەم سەعید', gender: 'male' },
      { name: 'نەرمین کاوە حوسێن', gender: 'female' },
      { name: 'ڕامیار دانا مەجید', gender: 'male' },
      { name: 'چرا فواد ئەنوەر', gender: 'female' },
      { name: 'شاڵاو ئامانج ڕەحمان', gender: 'male' },
      { name: 'تارا سامان نەسرەدین', gender: 'female' },
      { name: 'بڕوا نەبەز جەلال', gender: 'male' },
      { name: 'هێلین بەهزاد تەها', gender: 'female' },
      { name: 'ژیار سەرکەوت کەمال', gender: 'male' },
      { name: 'سازگار یادگار تاهیر', gender: 'female' },
      { name: 'میران هاوکار سابیر', gender: 'male' },
      { name: 'ڕۆژان فەرمان قادر', gender: 'female' },
      { name: 'پەیام سۆران بابەکر', gender: 'male' },
      { name: 'ئەوین محەمەد فەقێ', gender: 'female' },
      { name: 'دابان هۆشیار ساڵح', gender: 'male' },
      { name: 'ئەندام زانا عەباس', gender: 'male', isExternal: true },
    ],
  },
  badini: {
    groups: [
      { grade: 'دەھێ زانستی', section: 'أ' },
      { grade: 'دەھێ زانستی', section: 'ب' },
      { grade: 'دەھێ وێژەیی', section: 'أ' },
      { grade: 'یازدەھێ زانستی', section: 'أ' },
    ],
    students: [
      { name: 'ئارام کەریم محەمەد', gender: 'male' },
      { name: 'سارا ئازاد عەبدوڵڵا', gender: 'female' },
      { name: 'بێریڤان فەرهاد حەسەن', gender: 'female' },
      { name: 'زانا هیوا ڕەشید', gender: 'male', isExternal: true },
      { name: 'ڕێبین سەردار عومەر', gender: 'male' },
      { name: 'نازەنین سەڵاح عەزیز', gender: 'female' },
      { name: 'دیار بەرهەم سەعید', gender: 'male' },
      { name: 'هێڤی ئاکۆ عوسمان', gender: 'female' },
      { name: 'ژیار سەرکەوت کەمال', gender: 'male' },
      { name: 'میران هاوکار سابیر', gender: 'male' },
      { name: 'چرا فواد ئەنوەر', gender: 'female' },
      { name: 'کارۆ شێرزاد خالید', gender: 'male' },
      { name: 'لانە دڵشاد مەحمود', gender: 'female' },
      { name: 'باوەڕ تارق ئیبراهیم', gender: 'male' },
      { name: 'سۆران ڕزگار تۆفیق', gender: 'male' },
      { name: 'ئەوین محەمەد فەقێ', gender: 'female', isExternal: true },
      { name: 'شاڵاو ئامانج ڕەحمان', gender: 'male' },
      { name: 'هێلین بەهزاد تەها', gender: 'female' },
      { name: 'دابان هۆشیار ساڵح', gender: 'male' },
      { name: 'کانی نەوزاد قادر', gender: 'female' },
      { name: 'ڕامیار دانا مەجید', gender: 'male' },
      { name: 'تارا سامان نەسرەدین', gender: 'female' },
      { name: 'بڕوا نەبەز جەلال', gender: 'male' },
      { name: 'ڕۆژان فەرمان قادر', gender: 'female' },
    ],
  },
  ar: {
    groups: [
      { grade: 'العاشر العلمي', section: 'أ' },
      { grade: 'العاشر العلمي', section: 'ب' },
      { grade: 'العاشر الأدبي', section: 'أ' },
      { grade: 'الحادي عشر العلمي', section: 'أ' },
    ],
    students: [
      { name: 'آرام كريم محمد', gender: 'male' },
      { name: 'سارة آزاد عبدالله', gender: 'female' },
      { name: 'بيريفان فرهاد حسن', gender: 'female' },
      { name: 'زانا هيوا رشيد', gender: 'male', isExternal: true },
      { name: 'ريبين سردار عمر', gender: 'male' },
      { name: 'نازنين صلاح عزيز', gender: 'female' },
      { name: 'ديار برهم سعيد', gender: 'male' },
      { name: 'هيفي آكو عثمان', gender: 'female' },
      { name: 'جيار سركوت كمال', gender: 'male' },
      { name: 'ميران هاوكار صابر', gender: 'male' },
      { name: 'جرا فؤاد أنور', gender: 'female' },
      { name: 'كارو شيرزاد خالد', gender: 'male' },
      { name: 'لانة دلشاد محمود', gender: 'female' },
      { name: 'باور طارق إبراهيم', gender: 'male' },
      { name: 'سوران رزكار توفيق', gender: 'male' },
      { name: 'أفين محمد فقيه', gender: 'female', isExternal: true },
      { name: 'شالاو أمانج رحمن', gender: 'male' },
      { name: 'هيلين بهزاد طه', gender: 'female' },
      { name: 'دابان هوشيار صالح', gender: 'male' },
      { name: 'كاني نوزاد قادر', gender: 'female' },
      { name: 'راميار دانا مجيد', gender: 'male' },
      { name: 'تارا سامان نصر الدين', gender: 'female' },
      { name: 'بروا نبه ز جلال', gender: 'male' },
      { name: 'روجان فرمان قادر', gender: 'female' },
    ],
  },
  en: {
    groups: [
      { grade: 'Grade 10 Science', section: 'A' },
      { grade: 'Grade 10 Science', section: 'B' },
      { grade: 'Grade 10 Literary', section: 'A' },
      { grade: 'Grade 11 Science', section: 'A' },
    ],
    students: [
      { name: 'Aram Karim Mohammed', gender: 'male' },
      { name: 'Sara Azad Abdullah', gender: 'female' },
      { name: 'Berivan Farhad Hassan', gender: 'female' },
      { name: 'Zana Hiwa Rashid', gender: 'male', isExternal: true },
      { name: 'Rebin Sardar Omar', gender: 'male' },
      { name: 'Nazanin Salah Aziz', gender: 'female' },
      { name: 'Diyar Barham Saeed', gender: 'male' },
      { name: 'Hevi Ako Othman', gender: 'female' },
      { name: 'Zhyar Sarkawt Kamal', gender: 'male' },
      { name: 'Miran Hawkar Sabir', gender: 'male' },
      { name: 'Chra Fuad Anwar', gender: 'female' },
      { name: 'Karo Sherzad Khalid', gender: 'male' },
      { name: 'Lana Dlshad Mahmood', gender: 'female' },
      { name: 'Bawar Tariq Ibrahim', gender: 'male' },
      { name: 'Soran Rizgar Tawfiq', gender: 'male' },
      { name: 'Avin Mohammed Faqe', gender: 'female', isExternal: true },
      { name: 'Shalaw Amanj Rahman', gender: 'male' },
      { name: 'Helin Bahzad Taha', gender: 'female' },
      { name: 'Daban Hoshyar Salih', gender: 'male' },
      { name: 'Kani Nawzad Qadir', gender: 'female' },
      { name: 'Ramyar Dana Majid', gender: 'male' },
      { name: 'Tara Saman Nasraddin', gender: 'female' },
      { name: 'Brwa Nabaz Jalal', gender: 'male' },
      { name: 'Rozhan Farman Qadir', gender: 'female' },
    ],
  },
};

const HALL_PREFIX_BY_LANG: Record<AppLanguage, string> = {
  ckb: 'هۆڵی',
  badini: 'هۆڵا',
  ar: 'القاعة',
  en: 'Hall',
};

export function createSampleStudents(lang: AppLanguage): StudentEntry[] {
  const sample = SAMPLE_STUDENT_NAMES[lang];
  return sample.students.map((item, idx) => {
    const grp = sample.groups[idx % sample.groups.length];
    return {
      id: uid(`stu_${idx}`),
      fullName: item.name,
      grade: grp.grade,
      section: grp.section,
      gradeSection: formatGradeSectionLabel(grp.grade, grp.section, lang),
      gender: item.gender,
      isExternal: Boolean(item.isExternal),
    };
  });
}

export function createInitialStudentDistributionState(
  lang: AppLanguage = 'ckb'
): StudentDistributionState {
  const defaults = LOCALIZED_DEFAULTS[lang];
  const imported = loadImportableSchoolHeaderAndHalls(lang);
  const hallPrefix = HALL_PREFIX_BY_LANG[lang];

  const defaultHalls: HallSeatingConfig[] = imported.halls?.length
    ? imported.halls.slice(0, 4).map((h, i) => ({
        ...h,
        rows: i === 0 ? 5 : 4,
        columns: i === 0 ? 4 : 5,
        capacity: 20,
        targetGroup: 'all',
      }))
    : [
        {
          id: uid('hall_1'),
          name: `${hallPrefix} ${formatDigits(1, lang)}`,
          rows: 5,
          columns: 4,
          capacity: 20,
          targetGroup: 'all',
        },
        {
          id: uid('hall_2'),
          name: `${hallPrefix} ${formatDigits(2, lang)}`,
          rows: 4,
          columns: 5,
          capacity: 20,
          targetGroup: 'all',
        },
      ];

  return {
    header: {
      directorate: imported.header?.directorate || defaults.directorate,
      schoolName: imported.header?.schoolName || defaults.schoolName,
      academicYear: imported.header?.academicYear || defaults.academicYear,
      examType: imported.header?.examType || defaults.examCycle,
      principalName: imported.header?.principalName || defaults.principalName,
      committeeNote: '',
    },
    halls: defaultHalls,
    students: createSampleStudents(lang),
    distributionMode: 'interleaved',
    deskNumberingMode: 'per-hall',
    benchMode: 'single',
    avoidAdjacentSameGrade: true,
    genderSeparationMode: 'none',
    externalPlacementMode: 'auto',
    manualSeatAssignments: {},
    shuffleSeed: 0,
    printView: 'master',
    orientation: 'portrait',
    printTheme: 'navy-gold',
    fontFamily: 'vazirmatn',
    fontSize: 12,
    rowsPerPage: 25,
    showHallSummaryInPrint: true,
    logo: imported.logo ?? {
      dataUrl: null,
      show: true,
      position: 'right',
      size: 56,
    },
  };
}

export function normalizeStudentDistributionState(
  raw: unknown,
  lang: AppLanguage
): StudentDistributionState {
  const base = createInitialStudentDistributionState(lang);
  if (!raw || typeof raw !== 'object') return base;
  const parsed = raw as Partial<StudentDistributionState>;

  const rawPins =
    parsed.manualSeatAssignments && typeof parsed.manualSeatAssignments === 'object'
      ? parsed.manualSeatAssignments
      : {};
  const cleanPins: Record<string, ManualSeatPin> = {};
  for (const [stuId, pin] of Object.entries(rawPins)) {
    if (
      pin &&
      typeof pin.hallId === 'string' &&
      typeof pin.slotIndex === 'number' &&
      Number.isFinite(pin.slotIndex) &&
      pin.slotIndex >= 0
    ) {
      cleanPins[stuId] = {
        hallId: pin.hallId,
        slotIndex: Math.floor(pin.slotIndex),
      };
    }
  }

  return {
    ...base,
    ...parsed,
    header: {
      ...base.header,
      ...(parsed.header ?? {}),
    },
    halls:
      Array.isArray(parsed.halls) && parsed.halls.length > 0
        ? parsed.halls.map((h, i) => {
            const cols = Math.max(1, Math.min(12, Number(h.columns) || 4));
            const cap = Math.max(0, Math.min(500, Number(h.capacity) || 0));
            const rows =
              typeof h.rows === 'number' && h.rows > 0
                ? Math.max(1, Math.min(40, Math.round(h.rows)))
                : Math.max(1, Math.ceil(Math.max(1, cap) / cols));
            const targetGroup: HallTargetGroup =
              h.targetGroup === 'male' ||
              h.targetGroup === 'female' ||
              h.targetGroup === 'external' ||
              h.targetGroup === 'all'
                ? h.targetGroup
                : 'all';
            return {
              id: h.id || uid(`hall_${i}`),
              name: h.name || `${HALL_PREFIX_BY_LANG[lang]} ${i + 1}`,
              rows,
              columns: cols,
              capacity: cap,
              targetGroup,
            };
          })
        : base.halls,
    students: Array.isArray(parsed.students)
      ? parsed.students
          .filter((s) => s && typeof s.fullName === 'string')
          .map((s, i) => {
            const split =
              typeof s.grade === 'string'
                ? { grade: s.grade, section: s.section ?? '' }
                : splitGradeAndSection(s.gradeSection ?? '');
            const gender: StudentGender =
              s.gender === 'male' || s.gender === 'female' ? s.gender : 'unspecified';
            return {
              id: s.id || uid(`stu_${i}`),
              fullName: s.fullName,
              grade: split.grade,
              section: split.section,
              gradeSection: formatGradeSectionLabel(split.grade, split.section, lang),
              gender,
              isExternal: Boolean(s.isExternal),
            };
          })
      : base.students,
    distributionMode:
      parsed.distributionMode === 'alphabetical' ||
      parsed.distributionMode === 'random' ||
      parsed.distributionMode === 'interleaved'
        ? parsed.distributionMode
        : 'interleaved',
    deskNumberingMode: parsed.deskNumberingMode === 'continuous' ? 'continuous' : 'per-hall',
    benchMode: parsed.benchMode === 'paired' ? 'paired' : 'single',
    avoidAdjacentSameGrade: parsed.avoidAdjacentSameGrade ?? true,
    genderSeparationMode:
      parsed.genderSeparationMode === 'separate-in-hall' ? 'separate-in-hall' : 'none',
    externalPlacementMode:
      parsed.externalPlacementMode === 'front' || parsed.externalPlacementMode === 'back'
        ? parsed.externalPlacementMode
        : 'auto',
    manualSeatAssignments: cleanPins,
    shuffleSeed: Number.isFinite(parsed.shuffleSeed) ? Number(parsed.shuffleSeed) : 0,
    printView:
      parsed.printView === 'per-hall' ||
      parsed.printView === 'seat-map' ||
      parsed.printView === 'master'
        ? parsed.printView
        : 'master',
    orientation: parsed.orientation === 'landscape' ? 'landscape' : 'portrait',
    rowsPerPage: Math.max(15, Math.min(40, Number(parsed.rowsPerPage) || 25)),
    fontSize: Math.max(9, Math.min(16, Number(parsed.fontSize) || 12)),
    showHallSummaryInPrint: parsed.showHallSummaryInPrint ?? true,
    logo: parsed.logo ? { ...base.logo!, ...parsed.logo } : base.logo,
  };
}

function getStudentExamGradeKey(stu: StudentEntry): string {
  const g = normalizeGradeKey(stu.grade);
  if (g) return g;
  return normalizeGradeKey(stu.gradeSection) || '__none__';
}

function studentMatchesHallGroup(stu: StudentEntry, group: HallTargetGroup): boolean {
  if (group === 'all') return true;
  if (group === 'external') return Boolean(stu.isExternal);
  if (group === 'male') return stu.gender === 'male';
  if (group === 'female') return stu.gender === 'female';
  return true;
}

function allocateProportionally(
  totalCount: number,
  remainingCapacities: number[],
  hallOrderBias: number
): number[] {
  const n = remainingCapacities.length;
  const alloc = new Array(n).fill(0);
  if (totalCount <= 0 || n === 0) return alloc;

  const totalRemaining = remainingCapacities.reduce((sum, cap) => sum + Math.max(0, cap), 0);
  if (totalRemaining <= 0) return alloc;

  const target = Math.min(totalCount, totalRemaining);
  let assigned = 0;
  const remainders: Array<{ idx: number; frac: number }> = [];

  for (let i = 0; i < n; i++) {
    const cap = Math.max(0, remainingCapacities[i]);
    if (cap === 0) {
      remainders.push({ idx: i, frac: -1 });
      continue;
    }
    const exact = (target * cap) / totalRemaining;
    const base = Math.min(cap, Math.floor(exact));
    alloc[i] = base;
    assigned += base;
    remainders.push({
      idx: i,
      frac: cap - base > 0 ? exact - base : -1,
    });
  }

  let left = target - assigned;
  remainders.sort((a, b) => {
    if (b.frac !== a.frac) return b.frac - a.frac;
    return ((a.idx + hallOrderBias) % n) - ((b.idx + hallOrderBias) % n);
  });

  while (left > 0) {
    let progressed = false;
    for (const item of remainders) {
      if (left <= 0) break;
      if (alloc[item.idx] < remainingCapacities[item.idx]) {
        alloc[item.idx] += 1;
        left -= 1;
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  return alloc;
}

/**
 * Places `students` into `freeSlotIndices` on `hallSlots` while honoring:
 * - adjacent pinned students' grades at `slot - 1` and `slot + 1`
 * - anti-cheat grade interleaving
 */
function placeBlockIntoSlots(
  hallSlots: Array<StudentEntry | null>,
  freeSlotIndices: number[],
  students: StudentEntry[],
  useInterleave: boolean,
  sortMode: 'alpha' | 'preserve',
  shuffleSeed: number
): void {
  if (students.length === 0 || freeSlotIndices.length === 0) return;

  if (!useInterleave) {
    const ordered =
      sortMode === 'alpha'
        ? [...students].sort((a, b) => a.fullName.localeCompare(b.fullName, ['ku', 'ar', 'en']))
        : [...students];
    for (let i = 0; i < ordered.length && i < freeSlotIndices.length; i++) {
      hallSlots[freeSlotIndices[i]] = ordered[i];
    }
    return;
  }

  const buckets = new Map<string, StudentEntry[]>();
  for (const stu of students) {
    const key = getStudentExamGradeKey(stu);
    const list = buckets.get(key) ?? [];
    list.push(stu);
    buckets.set(key, list);
  }

  for (const [key, list] of buckets.entries()) {
    if (shuffleSeed > 0 && sortMode === 'preserve') {
      buckets.set(key, shuffleWithSeed(list, shuffleSeed + key.length));
    } else if (sortMode === 'alpha') {
      list.sort((a, b) => a.fullName.localeCompare(b.fullName, ['ku', 'ar', 'en']));
    }
  }

  const countToPlace = Math.min(students.length, freeSlotIndices.length);
  for (let i = 0; i < countToPlace; i++) {
    const slotIdx = freeSlotIndices[i];
    const prevStu = slotIdx > 0 ? hallSlots[slotIdx - 1] : null;
    const nextStu = slotIdx + 1 < hallSlots.length ? hallSlots[slotIdx + 1] : null;
    const prevKey = prevStu ? getStudentExamGradeKey(prevStu) : null;
    const nextKey = nextStu ? getStudentExamGradeKey(nextStu) : null;

    const entries = Array.from(buckets.entries()).filter(([, list]) => list.length > 0);
    if (entries.length === 0) break;

    entries.sort((a, b) => {
      if (b[1].length !== a[1].length) return b[1].length - a[1].length;
      return a[0].localeCompare(b[0]);
    });

    // Best: differs from both prevKey and nextKey
    let candidate = entries.find(
      ([k]) =>
        k === '__none__' ||
        ((prevKey === null || prevKey === '__none__' || k !== prevKey) &&
          (nextKey === null || nextKey === '__none__' || k !== nextKey))
    );
    // Fallback: differs from prevKey
    if (!candidate) {
      candidate = entries.find(
        ([k]) => k === '__none__' || prevKey === null || prevKey === '__none__' || k !== prevKey
      );
    }
    const chosenKey = (candidate ?? entries[0])[0];
    hallSlots[slotIdx] = buckets.get(chosenKey)!.shift()!;
  }
}

export function computeStudentDistribution(
  state: StudentDistributionState
): StudentDistributionResult {
  const nameCounts = new Map<string, number>();
  const gradeTotalsMap = new Map<string, { label: string; count: number }>();
  const sectionTotalsMap = new Map<string, { label: string; count: number }>();

  for (const s of state.students) {
    const normName = normalizeStudentName(s.fullName);
    if (normName) {
      nameCounts.set(normName, (nameCounts.get(normName) ?? 0) + 1);
    }
    const gKey = getStudentExamGradeKey(s);
    const gLabel = (s.grade || s.gradeSection).trim() || '—';
    const existingGrade = gradeTotalsMap.get(gKey);
    if (existingGrade) {
      existingGrade.count += 1;
    } else {
      gradeTotalsMap.set(gKey, { label: gLabel, count: 1 });
    }

    const secKey = normalizeGradeKey(s.gradeSection);
    const secLabel = s.gradeSection.trim() || '—';
    const existingSec = sectionTotalsMap.get(secKey);
    if (existingSec) {
      existingSec.count += 1;
    } else {
      sectionTotalsMap.set(secKey, { label: secLabel, count: 1 });
    }
  }

  const duplicateNameKeys = new Set<string>();
  let duplicateCount = 0;
  for (const [k, count] of nameCounts.entries()) {
    if (count > 1) {
      duplicateNameKeys.add(k);
      duplicateCount += count - 1;
    }
  }

  const gradeTotals: HallGradeCount[] = Array.from(gradeTotalsMap.values()).map((g) => ({
    grade: g.label,
    count: g.count,
  }));
  const sectionTotals: HallGradeCount[] = Array.from(sectionTotalsMap.values()).map((g) => ({
    grade: g.label,
    count: g.count,
  }));

  const activeHalls = state.halls.map((h) => ({
    ...h,
    rows: Math.max(1, Math.floor(h.rows || 1)),
    columns: Math.max(1, Math.floor(h.columns || 1)),
    capacity: Math.max(0, Math.floor(h.capacity || 0)),
    targetGroup: (h.targetGroup ?? 'all') as HallTargetGroup,
  }));
  const totalCapacity = activeHalls.reduce((sum, h) => sum + h.capacity, 0);

  // Initialize physical slot arrays per hall
  const hallSlots: Array<Array<StudentEntry | null>> = activeHalls.map((h) =>
    new Array<StudentEntry | null>(h.capacity).fill(null)
  );
  const hallIndexById = new Map<string, number>();
  activeHalls.forEach((h, idx) => hallIndexById.set(h.id, idx));

  const studentById = new Map<string, StudentEntry>();
  state.students.forEach((s) => studentById.set(s.id, s));

  // Step 1: Apply valid manual desk pins first
  const pinnedStudentIds = new Set<string>();
  const pins = state.manualSeatAssignments ?? {};
  for (const [studentId, pin] of Object.entries(pins)) {
    const stu = studentById.get(studentId);
    const hIdx = hallIndexById.get(pin.hallId);
    if (!stu || hIdx === undefined) continue;
    const slots = hallSlots[hIdx];
    if (pin.slotIndex < 0 || pin.slotIndex >= slots.length) continue;
    if (slots[pin.slotIndex] !== null) continue;
    slots[pin.slotIndex] = stu;
    pinnedStudentIds.add(studentId);
  }

  // Step 2: Prepare unpinned students pool (ordered by mode before hall routing)
  let unpinnedPool = state.students.filter((s) => !pinnedStudentIds.has(s.id));
  if (state.distributionMode === 'alphabetical') {
    unpinnedPool = [...unpinnedPool].sort((a, b) =>
      a.fullName.localeCompare(b.fullName, ['ku', 'ar', 'en'])
    );
  } else if (state.distributionMode === 'random') {
    unpinnedPool = shuffleWithSeed(unpinnedPool, state.shuffleSeed);
  }

  // Step 3: Route unpinned students into halls according to Hall targetGroup priority:
  // Priority 1: external-dedicated halls -> Priority 2: female-dedicated halls -> Priority 3: male-dedicated halls -> Priority 4: 'all' halls
  const hallAssignedBuckets: StudentEntry[][] = activeHalls.map(() => []);
  const hallRemainingFree = activeHalls.map((h, hIdx) =>
    hallSlots[hIdx].reduce((cnt, s) => cnt + (s === null ? 1 : 0), 0)
  );
  const placedUnpinnedIds = new Set<string>();

  const routePoolIntoMatchingHalls = (
    candidates: StudentEntry[],
    targetGroupFilter: HallTargetGroup
  ) => {
    const matchingHallIndices = activeHalls
      .map((h, i) => ({ h, i }))
      .filter(({ h, i }) => h.targetGroup === targetGroupFilter && hallRemainingFree[i] > 0)
      .map(({ i }) => i);

    if (matchingHallIndices.length === 0 || candidates.length === 0) return;

    const totalFreeHere = matchingHallIndices.reduce((s, i) => s + hallRemainingFree[i], 0);
    const toPlace = candidates.slice(0, totalFreeHere);

    if (state.distributionMode === 'interleaved') {
      // Group by exam grade for proportional fair mix across matching halls
      const byGrade = new Map<string, StudentEntry[]>();
      for (const s of toPlace) {
        const k = getStudentExamGradeKey(s);
        const arr = byGrade.get(k) ?? [];
        arr.push(s);
        byGrade.set(k, arr);
      }
      const gradeGroups = Array.from(byGrade.entries())
        .map(([k, items]) => ({
          key: k,
          items:
            state.shuffleSeed > 0
              ? shuffleWithSeed(items, state.shuffleSeed + k.length * 17)
              : [...items].sort((a, b) => a.fullName.localeCompare(b.fullName, ['ku', 'ar', 'en'])),
        }))
        .sort((a, b) => b.items.length - a.items.length);

      const remCaps = matchingHallIndices.map((hIdx) => hallRemainingFree[hIdx]);

      for (let gIdx = 0; gIdx < gradeGroups.length; gIdx++) {
        const items = gradeGroups[gIdx].items;
        const quotas = allocateProportionally(items.length, remCaps, gIdx);
        let ptr = 0;
        for (let m = 0; m < matchingHallIndices.length; m++) {
          const q = quotas[m];
          if (q > 0) {
            const hIdx = matchingHallIndices[m];
            const chunk = items.slice(ptr, ptr + q);
            hallAssignedBuckets[hIdx].push(...chunk);
            chunk.forEach((s) => placedUnpinnedIds.add(s.id));
            ptr += q;
            remCaps[m] -= q;
            hallRemainingFree[hIdx] -= q;
          }
        }
      }
    } else {
      // Sequential fill for alphabetical or random modes
      let cursor = 0;
      for (const hIdx of matchingHallIndices) {
        const free = hallRemainingFree[hIdx];
        if (free <= 0 || cursor >= toPlace.length) continue;
        const chunk = toPlace.slice(cursor, cursor + free);
        hallAssignedBuckets[hIdx].push(...chunk);
        chunk.forEach((s) => placedUnpinnedIds.add(s.id));
        cursor += chunk.length;
        hallRemainingFree[hIdx] -= chunk.length;
      }
    }
  };

  // Phase 1: External-only halls get external students first
  routePoolIntoMatchingHalls(
    unpinnedPool.filter((s) => !placedUnpinnedIds.has(s.id) && studentMatchesHallGroup(s, 'external')),
    'external'
  );
  // Phase 2: Female-only halls
  routePoolIntoMatchingHalls(
    unpinnedPool.filter((s) => !placedUnpinnedIds.has(s.id) && studentMatchesHallGroup(s, 'female')),
    'female'
  );
  // Phase 3: Male-only halls
  routePoolIntoMatchingHalls(
    unpinnedPool.filter((s) => !placedUnpinnedIds.has(s.id) && studentMatchesHallGroup(s, 'male')),
    'male'
  );
  // Phase 4: General ('all') halls get remaining unpinned students
  routePoolIntoMatchingHalls(
    unpinnedPool.filter((s) => !placedUnpinnedIds.has(s.id)),
    'all'
  );

  const overflowStudents = unpinnedPool.filter((s) => !placedUnpinnedIds.has(s.id));

  // Step 4: Place each hall's assigned unpinned bucket into its free physical slots,
  // honoring externalPlacementMode (front / back / auto) & genderSeparationMode (separate-in-hall / none)
  const useInterleave =
    state.distributionMode === 'interleaved' ||
    (state.distributionMode === 'random' && state.avoidAdjacentSameGrade);
  const sortMode =
    state.distributionMode === 'random' ||
    (state.distributionMode === 'interleaved' && state.shuffleSeed > 0)
      ? 'preserve'
      : 'alpha';

  for (let hIdx = 0; hIdx < activeHalls.length; hIdx++) {
    const slots = hallSlots[hIdx];
    const freeIndices: number[] = [];
    for (let i = 0; i < slots.length; i++) {
      if (slots[i] === null) freeIndices.push(i);
    }
    const pool = hallAssignedBuckets[hIdx];
    if (pool.length === 0 || freeIndices.length === 0) continue;

    // Split external vs regular if externalPlacementMode is 'front' or 'back' and hall is not already external-only
    let remainingPool = [...pool];
    let remainingSlots = [...freeIndices];

    if (
      state.externalPlacementMode !== 'auto' &&
      activeHalls[hIdx].targetGroup !== 'external'
    ) {
      const externals = remainingPool.filter((s) => s.isExternal);
      const regulars = remainingPool.filter((s) => !s.isExternal);

      if (externals.length > 0 && regulars.length > 0) {
        if (state.externalPlacementMode === 'front') {
          const frontSlots = remainingSlots.slice(0, externals.length);
          remainingSlots = remainingSlots.slice(externals.length);
          placeBlockIntoSlots(
            slots,
            frontSlots,
            externals,
            useInterleave,
            sortMode,
            state.shuffleSeed + hIdx * 11
          );
        } else {
          // 'back' -> take from end of remainingSlots (or align to end of pool capacity)
          const takeCount = externals.length;
          const totalUsedSlots = remainingPool.length;
          const activeSlotWindow = remainingSlots.slice(0, totalUsedSlots);
          const backSlots = activeSlotWindow.slice(activeSlotWindow.length - takeCount);
          const frontRegSlots = activeSlotWindow.slice(0, activeSlotWindow.length - takeCount);
          remainingSlots = frontRegSlots;
          placeBlockIntoSlots(
            slots,
            backSlots,
            externals,
            useInterleave,
            sortMode,
            state.shuffleSeed + hIdx * 11
          );
        }
        remainingPool = regulars;
      }
    }

    // Separate male vs female blocks inside mixed halls if enabled
    if (state.genderSeparationMode === 'separate-in-hall' && remainingPool.length > 0) {
      const females = remainingPool.filter((s) => s.gender === 'female');
      const unspecified = remainingPool.filter(
        (s) => !s.gender || s.gender === 'unspecified'
      );
      const males = remainingPool.filter((s) => s.gender === 'male');

      const groups = [females, unspecified, males].filter((g) => g.length > 0);
      let slotCursor = 0;
      for (let gIdx = 0; gIdx < groups.length; gIdx++) {
        const grp = groups[gIdx];
        // When paired bench mode is active and starting a new gender block on slot B of a bench,
        // skip slot B if there's room in remainingSlots so a boy and girl never share the same bench!
        if (
          state.benchMode === 'paired' &&
          gIdx > 0 &&
          slotCursor < remainingSlots.length &&
          remainingSlots[slotCursor] % 2 === 1 &&
          slotCursor + grp.length < remainingSlots.length
        ) {
          slotCursor += 1;
        }
        const subSlots = remainingSlots.slice(slotCursor, slotCursor + grp.length);
        placeBlockIntoSlots(
          slots,
          subSlots,
          grp,
          useInterleave,
          sortMode,
          state.shuffleSeed + hIdx * 31 + gIdx * 7
        );
        slotCursor += grp.length;
      }
    } else {
      placeBlockIntoSlots(
        slots,
        remainingSlots,
        remainingPool,
        useInterleave,
        sortMode,
        state.shuffleSeed + hIdx * 31
      );
    }
  }

  // Step 5: Build final AssignedSeats & HallSummaries
  const assignedSeats: AssignedSeat[] = [];
  const hallSummaries: HallAssignmentSummary[] = [];
  let globalIndex = 0;
  let totalAdjacentConflicts = 0;
  let totalBenchConflicts = 0;
  let continuousHallOffset = 0;

  for (let hIdx = 0; hIdx < activeHalls.length; hIdx++) {
    const hall = activeHalls[hIdx];
    const slots = hallSlots[hIdx];
    const hallSeats: AssignedSeat[] = [];
    const hallGradeMap = new Map<string, { label: string; count: number }>();
    let hallAdjConflicts = 0;
    let hallBenchConflicts = 0;
    let maleCount = 0;
    let femaleCount = 0;
    let externalCount = 0;
    let prevOccupiedStudent: StudentEntry | null = null;

    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      const student = slots[sIdx];
      if (!student) continue;

      globalIndex += 1;
      const hallSeatIndex = hallSeats.length + 1;
      const deskNumber =
        state.deskNumberingMode === 'continuous'
          ? continuousHallOffset + sIdx + 1
          : sIdx + 1;

      const unitIndex0 = state.benchMode === 'paired' ? Math.floor(sIdx / 2) : sIdx;
      const benchNumber = unitIndex0 + 1;
      const rowNumber = Math.floor(unitIndex0 / hall.columns) + 1;
      const columnNumber = (unitIndex0 % hall.columns) + 1;
      const seatSide =
        state.benchMode === 'paired' ? (sIdx % 2 === 0 ? 'A' : 'B') : undefined;

      const currGradeKey = getStudentExamGradeKey(student);
      const prevGradeKey = prevOccupiedStudent
        ? getStudentExamGradeKey(prevOccupiedStudent)
        : '';
      const hasSameGradePrev =
        currGradeKey !== '__none__' &&
        prevGradeKey !== '__none__' &&
        Boolean(currGradeKey) &&
        currGradeKey === prevGradeKey;

      if (hasSameGradePrev) {
        hallAdjConflicts += 1;
        if (state.benchMode === 'paired' && sIdx % 2 === 1) {
          hallBenchConflicts += 1;
        }
      }

      if (student.gender === 'male') maleCount += 1;
      if (student.gender === 'female') femaleCount += 1;
      if (student.isExternal) externalCount += 1;

      const secKey = normalizeGradeKey(student.gradeSection);
      const secLabel = student.gradeSection.trim() || '—';
      const existingGrade = hallGradeMap.get(secKey);
      if (existingGrade) {
        existingGrade.count += 1;
      } else {
        hallGradeMap.set(secKey, { label: secLabel, count: 1 });
      }

      const seatObj: AssignedSeat = {
        globalIndex,
        hallId: hall.id,
        hallName: hall.name,
        slotIndex: sIdx,
        hallSeatIndex,
        deskNumber,
        benchNumber,
        rowNumber,
        columnNumber,
        seatSide,
        student,
        hasSameGradePrev,
        isPinned: pinnedStudentIds.has(student.id),
      };
      hallSeats.push(seatObj);
      assignedSeats.push(seatObj);
      prevOccupiedStudent = student;
    }

    continuousHallOffset += hall.capacity;
    totalAdjacentConflicts += hallAdjConflicts;
    totalBenchConflicts += hallBenchConflicts;

    hallSummaries.push({
      hallId: hall.id,
      hallName: hall.name,
      targetGroup: hall.targetGroup,
      capacity: hall.capacity,
      rows: hall.rows,
      columns: hall.columns,
      assignedCount: hallSeats.length,
      maleCount,
      femaleCount,
      externalCount,
      remainingSeats: Math.max(0, hall.capacity - hallSeats.length),
      gradeBreakdown: Array.from(hallGradeMap.values()).map((g) => ({
        grade: g.label,
        count: g.count,
      })),
      adjacentConflicts: hallAdjConflicts,
      benchConflicts: hallBenchConflicts,
      seats: hallSeats,
    });
  }

  return {
    totalStudents: state.students.length,
    totalCapacity,
    assignedCount: assignedSeats.length,
    assignedSeats,
    hallSummaries,
    overflowStudents,
    gradeTotals,
    sectionTotals,
    totalAdjacentConflicts,
    totalBenchConflicts,
    pinnedCount: pinnedStudentIds.size,
    duplicateNameKeys,
    duplicateCount,
  };
}

export function getTableHeadersForLang(lang: AppLanguage): [string, string, string, string, string] {
  switch (lang) {
    case 'badini':
      return ['ژمارە', 'ناڤێ سیانی یێ قوتابی', 'پۆل و هۆبە', 'ناڤێ هۆڵێ', 'ژمارا سەر مێزێ'];
    case 'ar':
      return ['الرقم', 'الاسم الثلاثي للطالب', 'الصف والشعبة', 'اسم القاعة', 'رقم المقعد'];
    case 'en':
      return ['No.', 'Student Full Name', 'Grade & Section', 'Hall Name', 'Desk No.'];
    case 'ckb':
    default:
      return ['ژمارە', 'ناوی سیانی قوتابی', 'پۆل و هۆبە', 'ناوی هۆڵ', 'ژمارەی سەر مێز'];
  }
}

export function buildTsvText(seats: AssignedSeat[], lang: AppLanguage): string {
  const headers = getTableHeadersForLang(lang);
  const rows = seats.map((seat) =>
    [
      formatDigits(seat.globalIndex, lang),
      seat.student.fullName,
      seat.student.gradeSection,
      seat.hallName,
      formatDigits(seat.deskNumber, lang),
    ].join('\t')
  );
  return [headers.join('\t'), ...rows].join('\r\n');
}

function escapeHtml(s: string): string {
  return (s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildWordExcelClipboardHtml(
  state: StudentDistributionState,
  result: StudentDistributionResult,
  lang: AppLanguage
): string {
  const dir = getLanguageDir(lang);
  const headers = getTableHeadersForLang(lang);

  const summaryParts = result.hallSummaries
    .map(
      (h) => `${escapeHtml(h.hallName)}: ${formatDigits(h.assignedCount, lang)}`
    )
    .join(' | ');

  const thCells = headers
    .map(
      (h) =>
        `<th style="background:#0f1e38;color:#ffffff;border:1px solid #94a3b8;padding:6px 10px;text-align:center;font-weight:bold;">${escapeHtml(
          h
        )}</th>`
    )
    .join('');

  const bodyRows = result.assignedSeats
    .map((seat, idx) => {
      const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
      return `<tr>
        <td style="background:${bg};border:1px solid #cbd5e1;padding:5px 8px;text-align:center;">${escapeHtml(
          formatDigits(seat.globalIndex, lang)
        )}</td>
        <td style="background:${bg};border:1px solid #cbd5e1;padding:5px 8px;text-align:${
          dir === 'rtl' ? 'right' : 'left'
        };font-weight:600;">${escapeHtml(seat.student.fullName)}</td>
        <td style="background:${bg};border:1px solid #cbd5e1;padding:5px 8px;text-align:center;">${escapeHtml(
          seat.student.gradeSection
        )}</td>
        <td style="background:${bg};border:1px solid #cbd5e1;padding:5px 8px;text-align:center;font-weight:600;">${escapeHtml(
          seat.hallName
        )}</td>
        <td style="background:${bg};border:1px solid #cbd5e1;padding:5px 8px;text-align:center;font-weight:bold;">${escapeHtml(
          formatDigits(seat.deskNumber, lang)
        )}</td>
      </tr>`;
    })
    .join('');

  return `<div dir="${dir}" style="font-family:Calibri,'Noto Sans Arabic',Arial,sans-serif;">
    <p style="font-weight:bold;font-size:14pt;margin:0 0 4px 0;">${escapeHtml(
      state.header.schoolName
    )} — ${escapeHtml(state.header.examType)}</p>
    <p style="font-size:11pt;margin:0 0 10px 0;">${summaryParts}</p>
    <table style="border-collapse:collapse;width:100%;font-size:11pt;">
      <thead><tr>${thCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>
  </div>`;
}

function triggerDownload(blob: Blob, filename: string): void {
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
  state: StudentDistributionState,
  result: StudentDistributionResult,
  lang: AppLanguage
): void {
  const headers = getTableHeadersForLang(lang);
  const escCsv = (val: string) => `"${(val ?? '').replace(/"/g, '""')}"`;

  const hallSummaryRow = result.hallSummaries.map(
    (h) => `${h.hallName}: ${formatDigits(h.assignedCount, lang)}`
  );

  const lines: string[][] = [
    [state.header.directorate, state.header.schoolName],
    [state.header.examType, state.header.academicYear],
    hallSummaryRow,
    [],
    headers,
    ...result.assignedSeats.map((s) => [
      formatDigits(s.globalIndex, lang),
      s.student.fullName,
      s.student.gradeSection,
      s.hallName,
      formatDigits(s.deskNumber, lang),
    ]),
  ];

  const csv = '\uFEFF' + lines.map((row) => row.map(escCsv).join(',')).join('\r\n');
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8;' }),
    `student-hall-distribution-${Date.now()}.csv`
  );
}

export function exportStudentSeatingExcel(
  state: StudentDistributionState,
  result: StudentDistributionResult,
  lang: AppLanguage
): void {
  const dir = getLanguageDir(lang);
  const htmlLang = getLanguageHtmlLang(lang);
  const tableHtml = buildWordExcelClipboardHtml(state, result, lang);
  const fullHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" lang="${htmlLang}" dir="${dir}">
  <head><meta charset="utf-8" /></head>
  <body>${tableHtml}</body>
  </html>`;

  triggerDownload(
    new Blob(['\uFEFF' + fullHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' }),
    `student-hall-distribution-${Date.now()}.xls`
  );
}
