import {
  AppLanguage,
  formatDigits,
  LOCALIZED_DEFAULTS,
  TRANSLATIONS,
} from '../i18n/translations';
import { ProctoringState } from '../types/proctoring';
import {
  CustomScheduleColors,
  ExamScheduleState,
  ScheduleDesignLayout,
  ScheduleDesignOptions,
  ScheduleThemeId,
  StagePresetId,
} from '../types/examSchedule';

export function createInitialProctoringState(lang: AppLanguage = 'ckb'): ProctoringState {
  const d = LOCALIZED_DEFAULTS[lang];
  const wd = TRANSLATIONS[lang].weekdays;
  const ordinalsByLang: Record<AppLanguage, string[]> = {
    ckb: ['ڕۆژی یەکەم', 'ڕۆژی دووەم', 'ڕۆژی سێیەم', 'ڕۆژی چوارەم', 'ڕۆژی پێنجەم', 'ڕۆژی شەشەم'],
    badini: ['رۆژا ئێکێ', 'رۆژا دووێ', 'رۆژا سێیێ', 'رۆژا چوارێ', 'رۆژا پێنجێ', 'رۆژا شەشێ'],
    ar: ['اليوم الأول', 'اليوم الثاني', 'اليوم الثالث', 'اليوم الرابع', 'اليوم الخامس', 'اليوم السادس'],
    en: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6'],
  };
  const examTypeByLang: Record<AppLanguage, string> = {
    ckb: 'تاقیکردنەوەکانی کۆتایی وەرزی یەکەم',
    badini: 'ئەزموونێن دووماهیا وەرزێ ئێکێ',
    ar: 'امتحانات نهاية الفصل الدراسي الأول',
    en: 'Final First-Semester Examinations',
  };

  const days = [
    { id: 'd1', title: wd[6], date: '2026-05-09', session: d.defaultSession, subjectNote: ordinalsByLang[lang][0] },
    { id: 'd2', title: wd[0], date: '2026-05-10', session: d.defaultSession, subjectNote: ordinalsByLang[lang][1] },
    { id: 'd3', title: wd[1], date: '2026-05-11', session: d.defaultSession, subjectNote: ordinalsByLang[lang][2] },
    { id: 'd4', title: wd[2], date: '2026-05-12', session: d.defaultSession, subjectNote: ordinalsByLang[lang][3] },
    { id: 'd5', title: wd[3], date: '2026-05-13', session: d.defaultSession, subjectNote: ordinalsByLang[lang][4] },
    { id: 'd6', title: wd[4], date: '2026-05-14', session: d.defaultSession, subjectNote: ordinalsByLang[lang][5] },
  ];

  const halls = [1, 2, 3, 4, 5].map((num) => ({
    id: `h${num}`,
    name: `${d.hallWord} ${formatDigits(num, lang)}`,
  }));

  const teachers: ProctoringState['teachers'] = [];

  const proctorsPerHall = 2;
  const assignments: ProctoringState['assignments'] = {};

  return {
    header: {
      directorate: d.directorate,
      schoolName: d.schoolName,
      principalName: d.principalName,
      academicYear: d.academicYear,
      examType: examTypeByLang[lang],
      footerNote: d.proctoringFooterNote,
    },
    teachers,
    days,
    halls,
    proctorsPerHall,
    assignments,
    orientation: 'landscape',
    paperSize: 'A4',
    noRepeatInSameHall: true,
  };
}

export function getReadyGuidelines(lang: AppLanguage = 'ckb'): string[] {
  return LOCALIZED_DEFAULTS[lang].readyGuidelines;
}

export const READY_GUIDELINES: string[] = LOCALIZED_DEFAULTS.ckb.readyGuidelines;

export interface ThemePresetDefinition {
  id: ScheduleThemeId;
  label: string;
  colors: CustomScheduleColors;
}

export const SCHEDULE_THEME_PRESETS: Record<ScheduleThemeId, ThemePresetDefinition> = {
  'modern-navy': {
    id: 'modern-navy',
    label: 'شینی فەرمی و زێڕین',
    colors: {
      primary: '#0f1e38',
      accent: '#b4832e',
      headerText: '#ffffff',
      titleAccent: '#fde68a',
      zebraBg: '#f8fafc',
      borderColor: '#cbd5e1',
      pageBg: '#ffffff',
      textColor: '#0f172a',
    },
  },
  'royal-emerald': {
    id: 'royal-emerald',
    label: 'سەوزی زمڕوت و زێڕین',
    colors: {
      primary: '#064e3b',
      accent: '#d97706',
      headerText: '#ffffff',
      titleAccent: '#fef08a',
      zebraBg: '#f0fdf4',
      borderColor: '#a7f3d0',
      pageBg: '#ffffff',
      textColor: '#064e3b',
    },
  },
  'burgundy-prestige': {
    id: 'burgundy-prestige',
    label: 'سووری شەرەفی و برۆنز',
    colors: {
      primary: '#7f1d1d',
      accent: '#b45309',
      headerText: '#ffffff',
      titleAccent: '#fde68a',
      zebraBg: '#fef2f2',
      borderColor: '#fecaca',
      pageBg: '#fffdfb',
      textColor: '#1e293b',
    },
  },
  'imperial-indigo': {
    id: 'imperial-indigo',
    label: 'نیلی شاهانە و ئاسمانی',
    colors: {
      primary: '#1e1b4b',
      accent: '#0284c7',
      headerText: '#ffffff',
      titleAccent: '#bae6fd',
      zebraBg: '#eef2ff',
      borderColor: '#c7d2fe',
      pageBg: '#ffffff',
      textColor: '#1e1b4b',
    },
  },
  'slate-charcoal': {
    id: 'slate-charcoal',
    label: 'خۆڵەمێشی شیک و فەرمی',
    colors: {
      primary: '#1e293b',
      accent: '#64748b',
      headerText: '#ffffff',
      titleAccent: '#e2e8f0',
      zebraBg: '#f8fafc',
      borderColor: '#cbd5e1',
      pageBg: '#ffffff',
      textColor: '#0f172a',
    },
  },
  'soft-academic': {
    id: 'soft-academic',
    label: 'فیروزەیی هێمن',
    colors: {
      primary: '#134e4a',
      accent: '#0d9488',
      headerText: '#ffffff',
      titleAccent: '#99f6e4',
      zebraBg: '#f0fdfa',
      borderColor: '#99f6e4',
      pageBg: '#ffffff',
      textColor: '#134e4a',
    },
  },
  'amber-warm': {
    id: 'amber-warm',
    label: 'قاوەیی کلاسیک و کرێمی',
    colors: {
      primary: '#451a03',
      accent: '#b45309',
      headerText: '#ffffff',
      titleAccent: '#fcd34d',
      zebraBg: '#fffbeb',
      borderColor: '#fde68a',
      pageBg: '#fffdf7',
      textColor: '#292524',
    },
  },
  'clean-minimal': {
    id: 'clean-minimal',
    label: 'سادە و کلاسیک (چاپی سپی)',
    colors: {
      primary: '#0f172a',
      accent: '#334155',
      headerText: '#0f172a',
      titleAccent: '#0f172a',
      zebraBg: '#f8fafc',
      borderColor: '#94a3b8',
      pageBg: '#ffffff',
      textColor: '#0f172a',
    },
  },
};

export interface DesignLayoutMeta {
  id: ScheduleDesignLayout;
  label: string;
  description: string;
}

export const SCHEDULE_DESIGN_LAYOUTS: DesignLayoutMeta[] = [
  {
    id: 'classic-official',
    label: 'فەرمی و کلاسیک',
    description: 'سەردێڕی ڕەنگدار و خشتەی ڕێکی قوتابخانەیی',
  },
  {
    id: 'royal-frame',
    label: 'شاهانە و نەخشاو',
    description: 'چوارچێوەی دووانە و گۆشەی نەخشاو بە باجی فەرمی',
  },
  {
    id: 'modern-card',
    label: 'مۆدێرنی کارتی',
    description: 'سەردێڕی گرادیەنت و خشتەی گۆشە خڕی سەردەمیانە',
  },
  {
    id: 'ribbon-banner',
    label: 'شریتی هونەری',
    description: 'نەخشی ئەندازەیی لە سەردێڕ و ڕێکخستنی دوو ئاستی',
  },
  {
    id: 'split-badge',
    label: 'ناونیشانی دوو بەشی',
    description: 'سەردێڕی سپی لە سەرەوە لەگەڵ شریتی باجی ڕەنگدار',
  },
  {
    id: 'minimal-executive',
    label: 'ئەکادیمی سادە',
    description: 'شیک و سپی، گونجاو بۆ چاپی کەم تێچووی مەرەکەب',
  },
];

export function getScheduleThemePresets(
  lang: AppLanguage = 'ckb'
): Record<ScheduleThemeId, ThemePresetDefinition> {
  const labels: Record<ScheduleThemeId, Record<AppLanguage, string>> = {
    'modern-navy': {
      ckb: 'شینی فەرمی و زێڕین',
      badini: 'شینێ فەرمی و زێڕین',
      ar: 'أزرق داكن وذهبي رسمي',
      en: 'Official Navy & Gold',
    },
    'royal-emerald': {
      ckb: 'سەوزی زمڕوت و زێڕین',
      badini: 'کەسکێ زومرود و زێڕین',
      ar: 'زمردي وذهبي رسمي',
      en: 'Royal Emerald & Gold',
    },
    'burgundy-prestige': {
      ckb: 'سووری شەرەفی و برۆنز',
      badini: 'سۆرێ شەرەفی و برۆنز',
      ar: 'عنابي ملكي وبرونزي',
      en: 'Burgundy Prestige',
    },
    'imperial-indigo': {
      ckb: 'نیلی شاهانە و ئاسمانی',
      badini: 'نیلیێ شاهانە و ئەسمانی',
      ar: 'نيلي ملكي وسماوي',
      en: 'Imperial Indigo',
    },
    'slate-charcoal': {
      ckb: 'خۆڵەمێشی شیک و فەرمی',
      badini: 'رەساسیێ شیک و فەرمی',
      ar: 'رمادي رسمي أنيق',
      en: 'Formal Slate Charcoal',
    },
    'soft-academic': {
      ckb: 'فیروزەیی هێمن',
      badini: 'فیرۆزەییێ هێمن',
      ar: 'فيروزي أكاديمي هادئ',
      en: 'Soft Academic Teal',
    },
    'amber-warm': {
      ckb: 'قاوەیی کلاسیک و کرێمی',
      badini: 'قەهوایی کلاسیک و کرێمی',
      ar: 'بني كلاسيكي وكريمي',
      en: 'Classic Warm Amber',
    },
    'clean-minimal': {
      ckb: 'سادە و کلاسیک (چاپی سپی)',
      badini: 'سادە و کلاسیک (چاپا سپی)',
      ar: 'بسيط وكلاسيكي (أبيض للطباعة)',
      en: 'Clean Minimal Print',
    },
  };

  return (Object.keys(SCHEDULE_THEME_PRESETS) as ScheduleThemeId[]).reduce(
    (acc, id) => {
      acc[id] = {
        ...SCHEDULE_THEME_PRESETS[id],
        label: labels[id][lang],
      };
      return acc;
    },
    {} as Record<ScheduleThemeId, ThemePresetDefinition>
  );
}

export function getScheduleDesignLayouts(lang: AppLanguage = 'ckb'): DesignLayoutMeta[] {
  const map: Record<ScheduleDesignLayout, Record<AppLanguage, { label: string; description: string }>> = {
    'classic-official': {
      ckb: { label: 'فەرمی و کلاسیک', description: 'سەردێڕی ڕەنگدار و خشتەی ڕێکی قوتابخانەیی' },
      badini: { label: 'فەرمی و کلاسیک', description: 'سەرپەڕێ رەنگدار و خشتەیێ رێک یێ قوتابخانەیی' },
      ar: { label: 'رسمي وكلاسيكي', description: 'ترويسة ملونة وجدول مدرسي منظم' },
      en: { label: 'Classic Official', description: 'Colored header with structured academic grid' },
    },
    'royal-frame': {
      ckb: { label: 'شاهانە و نەخشاو', description: 'چوارچێوەی دووانە و گۆشەی نەخشاو بە باجی فەرمی' },
      badini: { label: 'شاهانە و نەخشکری', description: 'چارچۆڤەیێ دووانە و گۆشێن نەخشکری ب باجا فەرمی' },
      ar: { label: 'ملكي مزخرف', description: 'إطار مزدوج وزوايا مزخرفة مع شارة رسمية' },
      en: { label: 'Royal Framed', description: 'Double institutional border with official badge' },
    },
    'modern-card': {
      ckb: { label: 'مۆدێرنی کارتی', description: 'سەردێڕی گرادیەنت و خشتەی گۆشە خڕی سەردەمیانە' },
      badini: { label: 'مۆدێرنێ کارتی', description: 'سەرپەڕێ گرادیەنت و خشتەیێ گۆشەخڕ یێ سەردەمیانە' },
      ar: { label: 'بطاقة عصرية', description: 'ترويسة متدرجة وجدول عصري بحواف مستديرة' },
      en: { label: 'Modern Card', description: 'Gradient header with rounded contemporary grid' },
    },
    'ribbon-banner': {
      ckb: { label: 'شریتی هونەری', description: 'نەخشی ئەندازەیی لە سەردێڕ و ڕێکخستنی دوو ئاستی' },
      badini: { label: 'شریتێ هونەری', description: 'نەخشێ ئەندازەیی د سەرپەڕی دا و رێکخستنا دوو ئاستی' },
      ar: { label: 'شريط فني', description: 'نقش هندسي في الترويسة وتنسيق ثنائي المستوى' },
      en: { label: 'Ribbon Banner', description: 'Geometric accent header with dual-tier banner' },
    },
    'split-badge': {
      ckb: { label: 'ناونیشانی دوو بەشی', description: 'سەردێڕی سپی لە سەرەوە لەگەڵ شریتی باجی ڕەنگدار' },
      badini: { label: 'ناڤونیشانێ دوو بەشی', description: 'سەرپەڕێ سپی ل سەری دگەل شریتێ باجا رەنگدار' },
      ar: { label: 'ترويسة مقسمة', description: 'رأس أبيض أنيق مع شريط عنوان ملون' },
      en: { label: 'Split Badge', description: 'Clean white masthead paired with colored title bar' },
    },
    'minimal-executive': {
      ckb: { label: 'ئەکادیمی سادە', description: 'شیک و سپی، گونجاو بۆ چاپی کەم تێچووی مەرەکەب' },
      badini: { label: 'ئەکادیمیێ سادە', description: 'شیک و سپی، گونجایی بۆ چاپا کێم مەرەکەب' },
      ar: { label: 'أكاديمي بسيط', description: 'تصميم أبيض أنيق موفر للحبر عند الطباعة' },
      en: { label: 'Minimal Executive', description: 'Ink-saving monochrome academic sheet' },
    },
  };

  return SCHEDULE_DESIGN_LAYOUTS.map((item) => ({
    ...item,
    label: map[item.id][lang].label,
    description: map[item.id][lang].description,
  }));
}

export function getDefaultDesignOptions(
  theme: ScheduleThemeId = 'modern-navy',
  institutionName?: string,
  lang: AppLanguage = 'ckb'
): ScheduleDesignOptions {
  const preset = SCHEDULE_THEME_PRESETS[theme] ?? SCHEDULE_THEME_PRESETS['modern-navy'];
  return {
    layout: theme === 'clean-minimal' ? 'minimal-executive' : 'modern-card',
    frameStyle: 'simple',
    tableStyle: 'rounded',
    fontFamily: 'vazirmatn',
    headerGradient: true,
    headerPattern: true,
    watermarkEnabled: false,
    watermarkText: institutionName || LOCALIZED_DEFAULTS[lang].schoolName,
    watermarkOpacity: 0.06,
    showStampBox: true,
    isCustomColor: false,
    colors: { ...preset.colors },
  };
}

export function normalizeExamScheduleState(
  raw: ExamScheduleState,
  lang: AppLanguage = 'ckb'
): ExamScheduleState {
  const safeTheme: ScheduleThemeId =
    raw.theme && SCHEDULE_THEME_PRESETS[raw.theme] ? raw.theme : 'modern-navy';
  const fallbackDesign = getDefaultDesignOptions(safeTheme, raw.header?.institutionName, lang);
  const existingDesign = raw.design;

  return {
    ...raw,
    theme: safeTheme,
    header: {
      ...raw.header,
      examTimeBadge: raw.header?.examTimeBadge ?? LOCALIZED_DEFAULTS[lang].examTime,
    },
    design: existingDesign
      ? {
          ...fallbackDesign,
          ...existingDesign,
          colors: {
            ...fallbackDesign.colors,
            ...(existingDesign.colors ?? {}),
          },
        }
      : fallbackDesign,
  };
}

export function createPresetSchedule(
  preset: StagePresetId,
  existing?: Partial<ExamScheduleState>,
  lang: AppLanguage = 'ckb'
): ExamScheduleState {
  const d = LOCALIZED_DEFAULTS[lang];
  const wd = TRANSLATIONS[lang].weekdays;
  const baseLogo = existing?.logo ?? {
    dataUrl: null,
    show: true,
    position: 'right',
    size: 64,
  };

  const baseSignatures = existing?.signatures ?? {
    show: true,
    committeeChairLabel: TRANSLATIONS[lang].common.committeeChair,
    committeeChairName: d.footerRightTitle,
    directorLabel: TRANSLATIONS[lang].common.principal,
    directorName: d.principalName,
  };

  const preservedTheme: ScheduleThemeId =
    existing?.theme && SCHEDULE_THEME_PRESETS[existing.theme]
      ? existing.theme
      : 'modern-navy';
  const preservedDesign =
    existing?.design ??
    getDefaultDesignOptions(preservedTheme, existing?.header?.institutionName, lang);

  const hallNoteRange = `${d.hallWord} ${formatDigits(1, lang)} - ${formatDigits(4, lang)}`;
  const hallNoteRangeHigh = `${d.hallWord} ${formatDigits(1, lang)} - ${formatDigits(5, lang)}`;
  const optColTitle =
    lang === 'en' ? 'Hall / Note' : lang === 'ar' ? 'القاعة / ملاحظة' : lang === 'badini' ? 'هۆل / تێبینی' : 'هۆڵ / تێبینی';

  if (preset === 'basic') {
    const subj = {
      ckb: {
        kur: 'کوردی', math: 'بیرکاری', arb: 'عەرەبی', eng: 'ئینگلیزی', sci: 'زانست', isl: 'پەروەردەی ئیسلامی', soc: 'کۆمەڵایەتی',
        stage: 'سەرجەم پۆلەکانی قۆناغی بنەڕەتی (پۆلی ٤ تا ٩)',
      },
      badini: {
        kur: 'کوردی', math: 'بیرکاری', arb: 'عەرەبی', eng: 'ئینگلیزی', sci: 'زانست', isl: 'پەروەردەیا ئیسلامی', soc: 'جڤاکی',
        stage: 'هەمی پۆلێن قۆناغا بنەڕەتی (پۆلا ٤ هەتا ٩)',
      },
      ar: {
        kur: 'الكردية', math: 'الرياضيات', arb: 'العربية', eng: 'الإنكليزية', sci: 'العلوم', isl: 'التربية الإسلامية', soc: 'الاجتماعيات',
        stage: 'جميع صفوف المرحلة الأساسية (الصف ٤ إلى ٩)',
      },
      en: {
        kur: 'Kurdish', math: 'Mathematics', arb: 'Arabic', eng: 'English', sci: 'Science', isl: 'Islamic Studies', soc: 'Social Studies',
        stage: 'All Basic Stage Grades (Grades 4 - 9)',
      },
    }[lang];
    const grades = d.basicPreset.grades;
    return {
      activePreset: 'basic',
      header: {
        directorate: existing?.header?.directorate ?? d.directorate,
        institutionName: existing?.header?.institutionName ?? d.schoolName,
        examTitle: d.basicPreset.scheduleTitle,
        academicYear: existing?.header?.academicYear ?? d.academicYear,
        stageLabel: subj.stage,
        examTimeBadge: existing?.header?.examTimeBadge ?? d.examTime,
      },
      logo: baseLogo,
      gradeColumns: [
        { id: 'g4', label: grades[0] },
        { id: 'g5', label: grades[1] },
        { id: 'g6', label: grades[2] },
        { id: 'g7', label: grades[3] },
        { id: 'g8', label: grades[4] },
        { id: 'g9', label: grades[5] },
      ],
      rows: [
        { id: 'r1', dayName: wd[6], date: '2026-05-09', subjects: { g4: subj.kur, g5: subj.kur, g6: subj.math, g7: subj.arb, g8: subj.eng, g9: subj.sci }, optionalNote: hallNoteRange },
        { id: 'r2', dayName: wd[0], date: '2026-05-10', subjects: { g4: subj.math, g5: subj.sci, g6: subj.kur, g7: subj.kur, g8: subj.math, g9: subj.kur }, optionalNote: hallNoteRange },
        { id: 'r3', dayName: wd[1], date: '2026-05-11', subjects: { g4: subj.sci, g5: subj.eng, g6: subj.arb, g7: subj.math, g8: subj.sci, g9: subj.eng }, optionalNote: hallNoteRange },
        { id: 'r4', dayName: wd[2], date: '2026-05-12', subjects: { g4: subj.isl, g5: subj.arb, g6: subj.sci, g7: subj.soc, g8: subj.kur, g9: subj.math }, optionalNote: hallNoteRange },
        { id: 'r5', dayName: wd[3], date: '2026-05-13', subjects: { g4: subj.eng, g5: subj.soc, g6: subj.eng, g7: subj.eng, g8: subj.soc, g9: subj.arb }, optionalNote: hallNoteRange },
        { id: 'r6', dayName: wd[4], date: '2026-05-14', subjects: { g4: subj.soc, g5: subj.math, g6: subj.soc, g7: subj.sci, g8: subj.arb, g9: subj.soc }, optionalNote: hallNoteRange },
      ],
      showOptionalColumn: false,
      optionalColumnTitle: optColTitle,
      guidelines: {
        show: true,
        title: d.guidelinesTitle,
        items: d.readyGuidelines.slice(0, 4),
      },
      signatures: baseSignatures,
      theme: preservedTheme,
      design: preservedDesign,
      orientation: existing?.orientation ?? 'landscape',
      fontSize: existing?.fontSize ?? 13,
      rowPadding: existing?.rowPadding ?? 10,
    };
  }

  if (preset === 'university') {
    const uni = {
      ckb: {
        dir: 'وەزارەتی خوێندنی باڵا و توێژینەوەی زانستی',
        inst: 'پەیمانگای تەکنیکی / کۆلێژی زانستە مرۆڤایەتییەکان',
        stage: 'سەرجەم قۆناغەکان (قۆناغی یەکەم تا چوارەم)',
        time: 'کاتژمێر ٩:٠٠ـی بەیانی',
        deanLabel: 'ڕاگری کۆلێژ / پەیمانگا',
        chairName: 'د. سەرهەنگ کامەران',
        hallMain: 'هۆڵی سەرەکی',
        hallAB: 'هۆڵی A و B',
        s: ['بنەماکانی کۆمپیوتەر', 'پێکهاتەی دراوە', 'ئەندازیاری نەرمەکاڵا', 'ئاسایشی زانیاری', 'ماتماتیکی گشتی', 'بنکەدراوە (Database)', 'تۆڕەکانی کۆمپیوتەر', 'ژیری دەستکرد', 'زمانی ئینگلیزی ئەکادیمی', 'سیستەمەکانی کارپێکردن', 'گەشەپێدانی وێب', 'بەڕێوەبردنی پڕۆژە', 'لۆژیکی دیجیتاڵ', 'پڕۆگرامسازی تەنخواز', 'پڕۆگرامسازی مۆبایل', 'توێژینەوەی زانستی'],
      },
      badini: {
        dir: 'وەزارەتا خواندنا بلند و ڤەکۆلینێن زانستی',
        inst: 'پەیمانگەها تەکنیکی / کۆلیژا زانستێن مرۆڤایەتی',
        stage: 'هەمی قۆناغ (قۆناغا ئێکێ هەتا چوارێ)',
        time: 'دەمژمێر ٩:٠٠ سپێدێ',
        deanLabel: 'راگرێ کۆلیژ / پەیمانگەهێ',
        chairName: 'د. سەرهەنگ کامەران',
        hallMain: 'هۆلا سەرەکی',
        hallAB: 'هۆلا A و B',
        s: ['بنەمایێن کۆمپیوتەری', 'پێکهاتەیێ داتایان', 'ئەندازیاریا نەرمەکاڵا', 'ئاسایشا زانیاریان', 'ماتماتیکا گشتی', 'بنکەداتا (Database)', 'تۆڕێن کۆمپیوتەری', 'زیرەکیا دەستکرد', 'زمانێ ئینگلیزیێ ئەکادیمی', 'سیستەمێن کارپێکرنێ', 'گەشەپێدانا وێبی', 'رێڤەبرنا پڕۆژان', 'لۆژیکێ دیجیتاڵ', 'پڕۆگرامسازیا تەنخواز', 'پڕۆگرامسازیا مۆبایل', 'ڤەکۆلینا زانستی'],
      },
      ar: {
        dir: 'وزارة التعليم العالي والبحث العلمي',
        inst: 'المعهد التقني / كلية العلوم الإنسانية',
        stage: 'جميع المراحل (الأولى إلى الرابعة)',
        time: 'الساعة ٩:٠٠ صباحاً',
        deanLabel: 'عميد الكلية / المعهد',
        chairName: 'د. سرهنك كامران',
        hallMain: 'القاعة الرئيسية',
        hallAB: 'القاعة A و B',
        s: ['أساسيات الحاسوب', 'هياكل البيانات', 'هندسة البرمجيات', 'أمن المعلومات', 'الرياضيات العامة', 'قواعد البيانات', 'شبكات الحاسوب', 'الذكاء الاصطناعي', 'اللغة الإنكليزية الأكاديمية', 'نظم التشغيل', 'تطوير الويب', 'إدارة المشاريع', 'المنطق الرقمي', 'البرمجة الكائنية', 'برمجة الموبايل', 'منهجية البحث العلمي'],
      },
      en: {
        dir: 'Ministry of Higher Education & Scientific Research',
        inst: 'Technical Institute / College of Humanities',
        stage: 'All Academic Levels (Year 1 - Year 4)',
        time: '9:00 AM',
        deanLabel: 'College / Institute Dean',
        chairName: 'Dr. Sarhang Kamaran',
        hallMain: 'Main Hall',
        hallAB: 'Halls A & B',
        s: ['Computer Fundamentals', 'Data Structures', 'Software Engineering', 'Information Security', 'General Mathematics', 'Database Systems', 'Computer Networks', 'Artificial Intelligence', 'Academic English', 'Operating Systems', 'Web Development', 'Project Management', 'Digital Logic', 'Object-Oriented Programming', 'Mobile App Dev', 'Research Methodology'],
      },
    }[lang];
    const grades = d.universityPreset.grades;
    return {
      activePreset: 'university',
      header: {
        directorate: uni.dir,
        institutionName: uni.inst,
        examTitle: d.universityPreset.scheduleTitle,
        academicYear: existing?.header?.academicYear ?? d.academicYear,
        stageLabel: uni.stage,
        examTimeBadge: existing?.header?.examTimeBadge ?? uni.time,
      },
      logo: baseLogo,
      gradeColumns: [
        { id: 'u1', label: grades[0] },
        { id: 'u2', label: grades[1] },
        { id: 'u3', label: grades[2] },
        { id: 'u4', label: grades[3] },
      ],
      rows: [
        { id: 'ur1', dayName: wd[6], date: '2026-05-16', subjects: { u1: uni.s[0], u2: uni.s[1], u3: uni.s[2], u4: uni.s[3] }, optionalNote: uni.hallMain },
        { id: 'ur2', dayName: wd[1], date: '2026-05-18', subjects: { u1: uni.s[4], u2: uni.s[5], u3: uni.s[6], u4: uni.s[7] }, optionalNote: uni.hallMain },
        { id: 'ur3', dayName: wd[3], date: '2026-05-20', subjects: { u1: uni.s[8], u2: uni.s[9], u3: uni.s[10], u4: uni.s[11] }, optionalNote: uni.hallAB },
        { id: 'ur4', dayName: wd[6], date: '2026-05-23', subjects: { u1: uni.s[12], u2: uni.s[13], u3: uni.s[14], u4: uni.s[15] }, optionalNote: uni.hallAB },
      ],
      showOptionalColumn: false,
      optionalColumnTitle: optColTitle,
      guidelines: {
        show: true,
        title: d.guidelinesTitle,
        items: d.readyGuidelines.slice(0, 3),
      },
      signatures: {
        show: true,
        committeeChairLabel: TRANSLATIONS[lang].common.committeeChair,
        committeeChairName: uni.chairName,
        directorLabel: uni.deanLabel,
        directorName: d.principalName,
      },
      theme: preservedTheme,
      design: preservedDesign,
      orientation: existing?.orientation ?? 'landscape',
      fontSize: existing?.fontSize ?? 13,
      rowPadding: existing?.rowPadding ?? 11,
    };
  }

  // Default: highschool
  const hs = {
    ckb: {
      stage: 'سەرجەم قۆناغەکانی ئامادەیی (پۆلی ١٠ - ١١ - ١٢)',
      kur: 'زمانی کوردی', arb: 'زمانی عەرەبی', eng: 'زمانی ئینگلیزی', hist: 'مێژوو', geo: 'جوگرافیا', econ: 'ئابووری', mathComp: 'بیرکاری و کۆمپیوتەر', phil: 'فەلسەفە و دەروونناسی',
    },
    badini: {
      stage: 'هەمی قۆناغێن ئامادەهی (پۆلا ١٠ - ١١ - ١٢)',
      kur: 'زمانێ کوردی', arb: 'زمانێ عەرەبی', eng: 'زمانێ ئینگلیزی', hist: 'مێژوو', geo: 'جۆگرافیا', econ: 'ئابووری', mathComp: 'بیرکاری و کۆمپیوتەر', phil: 'فەلسەفە و دەروونناسی',
    },
    ar: {
      stage: 'جميع مراحل الإعدادية (الصف ١٠ - ١١ - ١٢)',
      kur: 'اللغة الكردية', arb: 'اللغة العربية', eng: 'اللغة الإنكليزية', hist: 'التاريخ', geo: 'الجغرافيا', econ: 'الاقتصاد', mathComp: 'الرياضيات والحاسوب', phil: 'الفلسفة وعلم النفس',
    },
    en: {
      stage: 'All High School Grades (Grades 10 - 11 - 12)',
      kur: 'Kurdish Language', arb: 'Arabic Language', eng: 'English Language', hist: 'History', geo: 'Geography', econ: 'Economics', mathComp: 'Math & Computing', phil: 'Philosophy & Psychology',
    },
  }[lang];
  const grades = d.highschoolPreset.grades;

  return {
    activePreset: 'highschool',
    header: {
      directorate: d.directorate,
      institutionName: d.schoolName,
      examTitle: d.highschoolPreset.scheduleTitle,
      academicYear: existing?.header?.academicYear ?? d.academicYear,
      stageLabel: hs.stage,
      examTimeBadge: existing?.header?.examTimeBadge ?? d.examTime,
    },
    logo: baseLogo,
    gradeColumns: [
      { id: 'h10', label: grades[0] },
      { id: 'h11', label: grades[1] },
      { id: 'h12', label: grades[2] },
    ],
    rows: [
      { id: 'hr1', dayName: wd[6], date: '2026-05-09', subjects: { h10: hs.kur, h11: hs.hist, h12: hs.kur }, optionalNote: hallNoteRangeHigh },
      { id: 'hr2', dayName: wd[0], date: '2026-05-10', subjects: { h10: hs.arb, h11: hs.kur, h12: hs.hist }, optionalNote: hallNoteRangeHigh },
      { id: 'hr3', dayName: wd[1], date: '2026-05-11', subjects: { h10: hs.hist, h11: hs.eng, h12: hs.arb }, optionalNote: hallNoteRangeHigh },
      { id: 'hr4', dayName: wd[2], date: '2026-05-12', subjects: { h10: hs.geo, h11: hs.geo, h12: hs.eng }, optionalNote: hallNoteRangeHigh },
      { id: 'hr5', dayName: wd[3], date: '2026-05-13', subjects: { h10: hs.eng, h11: hs.econ, h12: hs.geo }, optionalNote: hallNoteRangeHigh },
      { id: 'hr6', dayName: wd[4], date: '2026-05-14', subjects: { h10: hs.mathComp, h11: hs.phil, h12: hs.econ }, optionalNote: hallNoteRangeHigh },
    ],
    showOptionalColumn: false,
    optionalColumnTitle: optColTitle,
    guidelines: {
      show: true,
      title: d.guidelinesTitle,
      items: d.readyGuidelines.slice(0, 4),
    },
    signatures: baseSignatures,
    theme: preservedTheme,
    design: preservedDesign,
    orientation: existing?.orientation ?? 'portrait',
    fontSize: existing?.fontSize ?? 13,
    rowPadding: existing?.rowPadding ?? 10,
  };
}
