import {
  EducationStageId,
  ExamBuilderState,
  ExamGuidelineItem,
  GradeColumn,
} from '../types/examBuilder';
import { toKurdishDigits } from '../utils/kurdishNumbers';

export const EXAM_BUILDER_STORAGE_KEY = 'kurdish_exam_schedule_builder_v2';
export const LEGACY_EXAM_BUILDER_STORAGE_KEY = 'kurdish_exam_schedule_builder_v1';

export const ALL_KURDISH_WEEKDAYS = [
  'یەکشەممە',
  'دووشەممە',
  'سێشەممە',
  'چوارشەممە',
  'پێنجشەممە',
  'هەینی',
  'شەممە',
] as const;

/**
 * Computes the exact Kurdish (Sorani) weekday name from an ISO YYYY-MM-DD date string.
 * Uses local year/month/day construction to avoid UTC timezone shift issues.
 */
export function getKurdishWeekdayFromDate(isoDate: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dateObj = new Date(year, month - 1, day);
  if (
    Number.isNaN(dateObj.getTime()) ||
    dateObj.getFullYear() !== year ||
    dateObj.getMonth() !== month - 1 ||
    dateObj.getDate() !== day
  ) {
    return null;
  }
  return ALL_KURDISH_WEEKDAYS[dateObj.getDay()] ?? null;
}

/**
 * Formats an ISO YYYY-MM-DD string to a clean Kurdish display date (YYYY/MM/DD in Kurdish digits),
 * or converts digits in custom text to Kurdish digits.
 */
export function formatKurdishDate(dateValue: string): string {
  const trimmed = dateValue.trim();
  if (!trimmed) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (match) {
    return toKurdishDigits(`${match[1]}/${match[2]}/${match[3]}`);
  }
  return toKurdishDigits(trimmed);
}

export const READY_MADE_GUIDELINES: string[] = [
  'تاقیکردنەوەکان کاتژمێر ٨:٣٠ی بەیانی دەست پێدەکەن و پێویستە قوتابی/خوێندکار ١٥ خولەک پێشتر لە هۆڵ ئامادە بێت.',
  'هێنانەژوورەوەی مۆبایل، کاتژمێری زیرەک و هەر ئامێرێکی ئەلیکترۆنی بۆ ناو هۆڵ بە هەموو شێوەیەک قەدەغەیە.',
  'پێویستە قوتابی هەموو پێداویستییەکانی نووسین (قەڵەم جاف، ڕەش، لاستیک، ڕاستە) لەگەڵ خۆی بهێنێت و خواستن ڕێگەپێدراو نییە.',
  'پابەندبوون بە یەکپۆشی خوێندنگا و هەڵگرتنی کارتی تاقیکردنەوە یان ناسنامە مەرجی سەرەکییە بۆ چوونەژوورەوە.',
  'هەر هەوڵێکی قۆپی کردن یان تێکدانی هێمنی هۆڵ دەبێتە هۆی پوچەڵکردنەوەی تاقیکردنەوەکە بەپێی ڕێنماییەکان.',
  'هەر ڕۆژێکی تاقیکردنەوە بەر پشووی فەرمی بکەوێت، دەخرێتە ڕۆژی دواتر بە هەمان ڕیزبەندی.',
  'نووسینی ناوی سیانی، پۆل، بەش و ناوی وانە بە ڕوونی لەسەر دەفتەری تاقیکردنەوە ئەرکی قوتابییە.',
];

export const STAGE_PRESET_META: Array<{
  id: EducationStageId;
  label: string;
  description: string;
}> = [
  {
    id: 'primary',
    label: 'قۆناغی بنەڕەتی',
    description: 'هەموو پۆلەکانی بنەڕەتی (١ تا ٩) لەسەر یەک پەڕە',
  },
  {
    id: 'highschool',
    label: 'قۆناغی ئامادەیی',
    description: 'هەموو پۆلەکانی ئامادەیی (١٠ - ١١ - ١٢) لەسەر یەک پەڕە',
  },
  {
    id: 'university',
    label: 'زانکۆ / پەیمانگا',
    description: 'هەموو قۆناغەکانی زانکۆ و پەیمانگا (١ تا ٤) لەسەر یەک پەڕە',
  },
];

export const QUICK_GRADE_GROUP_TEMPLATES: Record<
  EducationStageId,
  Array<{ label: string; stageLabel: string; columns: GradeColumn[] }>
> = {
  primary: [
    {
      label: 'هەموو پۆلەکان (١ تا ٩)',
      stageLabel: 'هەموو پۆلەکانی بنەڕەتی (١ تا ٩)',
      columns: [
        { id: 'g1', label: 'پۆلی ١' },
        { id: 'g2', label: 'پۆلی ٢' },
        { id: 'g3', label: 'پۆلی ٣' },
        { id: 'g4', label: 'پۆلی ٤' },
        { id: 'g5', label: 'پۆلی ٥' },
        { id: 'g6', label: 'پۆلی ٦' },
        { id: 'g7', label: 'پۆلی ٧' },
        { id: 'g8', label: 'پۆلی ٨' },
        { id: 'g9', label: 'پۆلی ٩' },
      ],
    },
    {
      label: 'پۆلەکانی ١ تا ٦',
      stageLabel: 'پۆلەکانی (١ تا ٦)ی بنەڕەتی',
      columns: [
        { id: 'g1', label: 'پۆلی ١' },
        { id: 'g2', label: 'پۆلی ٢' },
        { id: 'g3', label: 'پۆلی ٣' },
        { id: 'g4', label: 'پۆلی ٤' },
        { id: 'g5', label: 'پۆلی ٥' },
        { id: 'g6', label: 'پۆلی ٦' },
      ],
    },
    {
      label: 'پۆلەکانی ٧ تا ٩',
      stageLabel: 'پۆلەکانی (٧ - ٨ - ٩)ی بنەڕەتی',
      columns: [
        { id: 'g7', label: 'پۆلی ٧' },
        { id: 'g8', label: 'پۆلی ٨' },
        { id: 'g9', label: 'پۆلی ٩' },
      ],
    },
  ],
  highschool: [
    {
      label: '١٠ - ١١ - ١٢ وێژەیی',
      stageLabel: 'هەموو پۆلەکانی ئامادەیی (١٠ - ١١ - ١٢)ی وێژەیی',
      columns: [
        { id: 'h10', label: 'پۆلی ١٠ی وێژەیی' },
        { id: 'h11', label: 'پۆلی ١١ی وێژەیی' },
        { id: 'h12', label: 'پۆلی ١٢ی وێژەیی' },
      ],
    },
    {
      label: '١٠ - ١١ - ١٢ زانستی',
      stageLabel: 'هەموو پۆلەکانی ئامادەیی (١٠ - ١١ - ١٢)ی زانستی',
      columns: [
        { id: 'h10s', label: 'پۆلی ١٠ی زانستی' },
        { id: 'h11s', label: 'پۆلی ١١ی زانستی' },
        { id: 'h12s', label: 'پۆلی ١٢ی زانستی' },
      ],
    },
    {
      label: 'وێژەیی و زانستی پێکەوە (٦ پۆل)',
      stageLabel: 'هەموو پۆلەکانی ئامادەیی (زانستی و وێژەیی)',
      columns: [
        { id: 'h10', label: '١٠ی وێژەیی' },
        { id: 'h11', label: '١١ی وێژەیی' },
        { id: 'h12', label: '١٢ی وێژەیی' },
        { id: 'h10s', label: '١٠ی زانستی' },
        { id: 'h11s', label: '١١ی زانستی' },
        { id: 'h12s', label: '١٢ی زانستی' },
      ],
    },
  ],
  university: [
    {
      label: 'قۆناغی ١ تا ٤ (زانکۆ)',
      stageLabel: 'هەموو قۆناغەکان (قۆناغی یەکەم تا چوارەم)',
      columns: [
        { id: 'u1', label: 'قۆناغی یەکەم' },
        { id: 'u2', label: 'قۆناغی دووەم' },
        { id: 'u3', label: 'قۆناغی سێیەم' },
        { id: 'u4', label: 'قۆناغی چوارەم' },
      ],
    },
    {
      label: 'قۆناغی ١ و ٢ (پەیمانگا)',
      stageLabel: 'قۆناغی یەکەم و دووەمی پەیمانگا',
      columns: [
        { id: 'u1', label: 'قۆناغی یەکەم' },
        { id: 'u2', label: 'قۆناغی دووەم' },
      ],
    },
    {
      label: 'قۆناغی ١ تا ٥',
      stageLabel: 'هەموو قۆناغەکان (قۆناغی یەکەم تا پێنجەم)',
      columns: [
        { id: 'u1', label: 'قۆناغی یەکەم' },
        { id: 'u2', label: 'قۆناغی دووەم' },
        { id: 'u3', label: 'قۆناغی سێیەم' },
        { id: 'u4', label: 'قۆناغی چوارەم' },
        { id: 'u5', label: 'قۆناغی پێنجەم' },
      ],
    },
  ],
};

function makeGuidelines(texts: string[], prefix: string): ExamGuidelineItem[] {
  return texts.map((text, index) => ({
    id: `${prefix}-g-${index + 1}`,
    text,
  }));
}

export function createStagePreset(stage: EducationStageId): ExamBuilderState {
  if (stage === 'primary') {
    return {
      stagePreset: 'primary',
      header: {
        directorateSubtitle: 'بەڕێوەبەرایەتی پەروەردەی ڕانیە',
        institutionName: 'قوتابخانەی بنەڕەتی',
        examTitle: 'خشتەی تاقیکردنەوەکانی کۆتایی وەرزی دووەم',
        academicYear: '٢٠٢٥ - ٢٠٢٦',
        stageLabel: 'هەموو پۆلەکانی بنەڕەتی (پۆلی ١ تا ٩)',
        showLogo: false,
        logoDataUrl: null,
        logoPosition: 'right',
        logoSize: 70,
      },
      gradeColumns: [
        { id: 'g1', label: 'پۆلی ١' },
        { id: 'g2', label: 'پۆلی ٢' },
        { id: 'g3', label: 'پۆلی ٣' },
        { id: 'g4', label: 'پۆلی ٤' },
        { id: 'g5', label: 'پۆلی ٥' },
        { id: 'g6', label: 'پۆلی ٦' },
        { id: 'g7', label: 'پۆلی ٧' },
        { id: 'g8', label: 'پۆلی ٨' },
        { id: 'g9', label: 'پۆلی ٩' },
      ],
      showExtraColumn: false,
      extraColumnTitle: 'تێبینی',
      rows: [
        {
          id: 'p-1',
          date: '2026-05-10',
          dayName: 'یەکشەممە',
          subjectsByGrade: {
            g1: 'کوردی',
            g2: 'کوردی',
            g3: 'کوردی',
            g4: 'کوردی',
            g5: 'کوردی',
            g6: 'کوردی',
            g7: 'کوردی',
            g8: 'کوردی',
            g9: 'کوردی',
          },
          extraNote: '',
        },
        {
          id: 'p-2',
          date: '2026-05-11',
          dayName: 'دووشەممە',
          subjectsByGrade: {
            g1: 'بیرکاری',
            g2: 'بیرکاری',
            g3: 'بیرکاری',
            g4: 'بیرکاری',
            g5: 'بیرکاری',
            g6: 'بیرکاری',
            g7: 'بیرکاری',
            g8: 'بیرکاری',
            g9: 'بیرکاری',
          },
          extraNote: '',
        },
        {
          id: 'p-3',
          date: '2026-05-12',
          dayName: 'سێشەممە',
          subjectsByGrade: {
            g1: 'زانست',
            g2: 'زانست',
            g3: 'زانست',
            g4: 'زانست',
            g5: 'زانست',
            g6: 'زانست',
            g7: 'زانست',
            g8: 'زانست',
            g9: 'زانست',
          },
          extraNote: '',
        },
        {
          id: 'p-4',
          date: '2026-05-13',
          dayName: 'چوارشەممە',
          subjectsByGrade: {
            g1: 'ئینگلیزی',
            g2: 'ئینگلیزی',
            g3: 'ئینگلیزی',
            g4: 'ئینگلیزی',
            g5: 'ئینگلیزی',
            g6: 'ئینگلیزی',
            g7: 'ئینگلیزی',
            g8: 'ئینگلیزی',
            g9: 'ئینگلیزی',
          },
          extraNote: '',
        },
        {
          id: 'p-5',
          date: '2026-05-14',
          dayName: 'پێنجشەممە',
          subjectsByGrade: {
            g1: 'پ. ئیسلامی',
            g2: 'پ. ئیسلامی',
            g3: 'پ. ئیسلامی',
            g4: 'عەرەبی',
            g5: 'عەرەبی',
            g6: 'عەرەبی',
            g7: 'عەرەبی',
            g8: 'عەرەبی',
            g9: 'عەرەبی',
          },
          extraNote: '',
        },
        {
          id: 'p-6',
          date: '2026-05-16',
          dayName: 'شەممە',
          subjectsByGrade: {
            g1: '',
            g2: '',
            g3: '',
            g4: 'پ. ئیسلامی',
            g5: 'پ. ئیسلامی',
            g6: 'پ. ئیسلامی',
            g7: 'کۆمەڵایەتی',
            g8: 'کۆمەڵایەتی',
            g9: 'کۆمەڵایەتی',
          },
          extraNote: '',
        },
        {
          id: 'p-7',
          date: '2026-05-17',
          dayName: 'یەکشەممە',
          subjectsByGrade: {
            g1: '',
            g2: '',
            g3: '',
            g4: 'کۆمەڵایەتی',
            g5: 'کۆمەڵایەتی',
            g6: 'کۆمەڵایەتی',
            g7: 'پ. ئیسلامی',
            g8: 'پ. ئیسلامی',
            g9: 'پ. ئیسلامی',
          },
          extraNote: '',
        },
      ],
      showGuidelines: true,
      guidelinesTitle: 'ڕێنماییەکانی لیژنەی تاقیکردنەوەکان',
      guidelinesStyle: 'numbered',
      guidelines: makeGuidelines(
        [
          'تاقیکردنەوەکان کاتژمێر ٨:٣٠ی بەیانی دەست پێدەکەن و پێویستە قوتابی ١٥ خولەک پێشتر لە قوتابخانە ئامادە بێت.',
          'تکایە دایکان و باوکان هاوکار بن لە ئامادەکردنی پێداویستییەکانی نووسین (قەڵەم، لاستیک، ڕاستە) بۆ منداڵەکانیان.',
          'پابەندبوون بە یەکپۆشی قوتابخانە لە ڕۆژانی تاقیکردنەوەدا پێویستە.',
          'ئەگەر ڕۆژێکی تاقیکردنەوە بەر پشووی فەرمی کەوت، تاقیکردنەوەکە دەخرێتە ڕۆژی دواتر.',
        ],
        'primary'
      ),
      signatures: {
        showSignatures: true,
        rightRole: 'سەرۆکی لیژنەی تاقیکردنەوەکان',
        rightName: '',
        leftRole: 'بەڕێوەبەری قوتابخانە',
        leftName: '',
      },
      appearance: {
        theme: 'academic',
        orientation: 'landscape',
        fontScale: 0.9,
        rowPadding: 6,
      },
    };
  }

  if (stage === 'university') {
    return {
      stagePreset: 'university',
      header: {
        directorateSubtitle: 'وەزارەتی خوێندنی باڵا و توێژینەوەی زانستی — زانکۆی ڕاپەڕین',
        institutionName: 'کۆلێژی زانستە مرۆڤایەتییەکان / پەیمانگا',
        examTitle: 'خشتەی تاقیکردنەوەکانی کۆتایی وەرزی دووەم (خولی یەکەم)',
        academicYear: '٢٠٢٥ - ٢٠٢٦',
        stageLabel: 'بەشی کارگێڕی کار — هەموو قۆناغەکان (١ تا ٤)',
        showLogo: false,
        logoDataUrl: null,
        logoPosition: 'right',
        logoSize: 74,
      },
      gradeColumns: [
        { id: 'u1', label: 'قۆناغی یەکەم' },
        { id: 'u2', label: 'قۆناغی دووەم' },
        { id: 'u3', label: 'قۆناغی سێیەم' },
        { id: 'u4', label: 'قۆناغی چوارەم' },
      ],
      showExtraColumn: false,
      extraColumnTitle: 'هۆڵ / تێبینی',
      rows: [
        {
          id: 'u-1',
          date: '2026-05-17',
          dayName: 'یەکشەممە',
          subjectsByGrade: {
            u1: 'بنەماکانی کارگێڕی',
            u2: 'ژمێریاری تێچوون',
            u3: 'کارگێڕی ستراتیژی',
            u4: 'بەڕێوەبردنی پڕۆژەکان',
          },
          extraNote: '',
        },
        {
          id: 'u-2',
          date: '2026-05-19',
          dayName: 'سێشەممە',
          subjectsByGrade: {
            u1: 'بنەماکانی ئابووری',
            u2: 'بازاڕگەری مۆدێرن',
            u3: 'ژمێریاری کارگێڕی',
            u4: 'سیاسەتی دارایی',
          },
          extraNote: '',
        },
        {
          id: 'u-3',
          date: '2026-05-21',
          dayName: 'پێنجشەممە',
          subjectsByGrade: {
            u1: 'بنەماکانی ژمێریاری',
            u2: 'کارگێڕی سەرچاوە مرۆییەکان',
            u3: 'یاسای بازرگانی',
            u4: 'ڕەوشتی کارگێڕی',
          },
          extraNote: '',
        },
        {
          id: 'u-4',
          date: '2026-05-24',
          dayName: 'یەکشەممە',
          subjectsByGrade: {
            u1: 'بیرکاری و ئامار',
            u2: 'کارگێڕی دارایی',
            u3: 'شیکردنەوەی داتا',
            u4: 'بڕیاردانی کارگێڕی',
          },
          extraNote: '',
        },
        {
          id: 'u-5',
          date: '2026-05-26',
          dayName: 'سێشەممە',
          subjectsByGrade: {
            u1: 'ئینگلیزی ئەکادیمی',
            u2: 'سیستەمی زانیاری',
            u3: 'توێژینەوەی زانستی',
            u4: 'بازرگانی ئەلیکترۆنی',
          },
          extraNote: '',
        },
        {
          id: 'u-6',
          date: '2026-05-28',
          dayName: 'پێنجشەممە',
          subjectsByGrade: {
            u1: 'کوردۆلۆجی',
            u2: 'ئابووری گشتی',
            u3: 'سەرکردایەتی کارگێڕی',
            u4: 'کوالێتی گشتگیر',
          },
          extraNote: '',
        },
      ],
      showGuidelines: true,
      guidelinesTitle: 'ڕێنماییەکانی لیژنەی تاقیکردنەوەکان',
      guidelinesStyle: 'numbered',
      guidelines: makeGuidelines(
        [
          'تاقیکردنەوەکان کاتژمێر ٩:٠٠ی بەیانی دەست پێدەکەن و پێویستە خوێندکار باجی زانکۆی پێ بێت و ١٥ خولەک پێشتر ئامادە بێت.',
          'بردنەژوورەوەی مۆبایل، کاتژمێری زیرەک، و هەر سەرچاوەیەکی نووسراو بۆ ناو هۆڵ بە توندی قەدەغەیە.',
          'تەنها قەڵەمی جافی شین یان ڕەش بەکاردەهێنرێت بۆ وەڵامدانەوە لەسەر دەفتەری تاقیکردنەوە.',
          'پێش تێپەڕبوونی نیو کاتژمێر بەسەر دەستپێکردنی تاقیکردنەوەدا ڕێگە بە چوونەدەرەوەی هیچ خوێندکارێک نادرێت.',
        ],
        'uni'
      ),
      signatures: {
        showSignatures: true,
        rightRole: 'سەرۆکی لیژنەی تاقیکردنەوەکان',
        rightName: '',
        leftRole: 'سەرۆکی بەش / ڕاگر',
        leftName: '',
      },
      appearance: {
        theme: 'minimal',
        orientation: 'landscape',
        fontScale: 0.95,
        rowPadding: 8,
      },
    };
  }

  // Default: High School / Preparatory tailored to the user's school with ALL grades on 1 sheet
  return {
    stagePreset: 'highschool',
    header: {
      directorateSubtitle: 'بەڕێوەبەرایەتی پەروەردەی ڕانیە',
      institutionName: 'ئامادەیی (زەند)ی وێژەیی',
      examTitle: 'خشتەی تاقیکردنەوەکانی کۆتایی وەرزی دووەم',
      academicYear: '٢٠٢٥ - ٢٠٢٦',
      stageLabel: 'هەموو پۆلەکانی ئامادەیی (١٠ - ١١ - ١٢)ی وێژەیی',
      showLogo: false,
      logoDataUrl: null,
      logoPosition: 'right',
      logoSize: 74,
    },
    gradeColumns: [
      { id: 'h10', label: 'پۆلی ١٠ی وێژەیی' },
      { id: 'h11', label: 'پۆلی ١١ی وێژەیی' },
      { id: 'h12', label: 'پۆلی ١٢ی وێژەیی' },
    ],
    showExtraColumn: false,
    extraColumnTitle: 'تێبینی',
    rows: [
      {
        id: 'h-1',
        date: '2026-05-10',
        dayName: 'یەکشەممە',
        subjectsByGrade: {
          h10: 'زمانی کوردی',
          h11: 'مێژوو',
          h12: 'زمانی کوردی',
        },
        extraNote: '',
      },
      {
        id: 'h-2',
        date: '2026-05-11',
        dayName: 'دووشەممە',
        subjectsByGrade: {
          h10: 'مێژوو',
          h11: 'زمانی کوردی',
          h12: 'زمانی عەرەبی',
        },
        extraNote: '',
      },
      {
        id: 'h-3',
        date: '2026-05-12',
        dayName: 'سێشەممە',
        subjectsByGrade: {
          h10: 'زمانی عەرەبی',
          h11: 'جوگرافیا',
          h12: 'مێژوو',
        },
        extraNote: '',
      },
      {
        id: 'h-4',
        date: '2026-05-13',
        dayName: 'چوارشەممە',
        subjectsByGrade: {
          h10: 'جوگرافیا',
          h11: 'زمانی عەرەبی',
          h12: 'جوگرافیا',
        },
        extraNote: '',
      },
      {
        id: 'h-5',
        date: '2026-05-14',
        dayName: 'پێنجشەممە',
        subjectsByGrade: {
          h10: 'زمانی ئینگلیزی',
          h11: 'زمانی ئینگلیزی',
          h12: 'زمانی ئینگلیزی',
        },
        extraNote: '',
      },
      {
        id: 'h-6',
        date: '2026-05-16',
        dayName: 'شەممە',
        subjectsByGrade: {
          h10: 'بیرکاری',
          h11: 'بیرکاری',
          h12: 'بیرکاری',
        },
        extraNote: '',
      },
      {
        id: 'h-7',
        date: '2026-05-17',
        dayName: 'یەکشەممە',
        subjectsByGrade: {
          h10: 'فەلسەفە و دەروونزانی',
          h11: 'ئابووری',
          h12: 'ئابووری',
        },
        extraNote: '',
      },
      {
        id: 'h-8',
        date: '2026-05-18',
        dayName: 'دووشەممە',
        subjectsByGrade: {
          h10: 'پەروەردەی ئیسلامی',
          h11: 'فەلسەفە و کۆمەڵناسی',
          h12: 'پەروەردەی ئیسلامی',
        },
        extraNote: '',
      },
    ],
    showGuidelines: true,
    guidelinesTitle: 'ڕێنماییەکانی لیژنەی تاقیکردنەوەکان',
    guidelinesStyle: 'numbered',
    guidelines: makeGuidelines(
      [
        'تاقیکردنەوەکان کاتژمێر ٨:٣٠ی بەیانی دەست پێدەکەن و پێویستە قوتابی ١٥ خولەک پێشتر لە هۆڵی تاقیکردنەوە ئامادە بێت.',
        'هێنانەژوورەوەی مۆبایل و کاتژمێری زیرەک بۆ ناو هۆڵی تاقیکردنەوە بە هەموو شێوەیەک قەدەغەیە.',
        'پابەندبوون بە یەکپۆشی خوێندنگا و هێنانی تەواوی پێداویستییەکانی نووسین مەرجە بۆ بەشداریکردن.',
        'ئەگەر ڕۆژێکی تاقیکردنەوە بەر پشووی فەرمی بکەوێت، تاقیکردنەوەکە دەخرێتە ڕۆژی دواتر.',
      ],
      'hs'
    ),
    signatures: {
      showSignatures: true,
      rightRole: 'سەرۆکی لیژنەی تاقیکردنەوەکان',
      rightName: 'لیژنەی تاقیکردنەوەکان',
      leftRole: 'بەڕێوەبەری خوێندنگە',
      leftName: 'محمد پیرۆت عبداللە',
    },
    appearance: {
      theme: 'navy',
      orientation: 'portrait',
      fontScale: 1,
      rowPadding: 8,
    },
  };
}

export function createEmptyExamBuilderState(
  current: ExamBuilderState
): ExamBuilderState {
  const emptySubjects: Record<string, string> = {};
  for (const col of current.gradeColumns) {
    emptySubjects[col.id] = '';
  }

  return {
    ...current,
    header: {
      ...current.header,
      examTitle: 'خشتەی تاقیکردنەوەکان',
    },
    rows: [
      {
        id: `row-${Date.now()}`,
        date: '',
        dayName: 'یەکشەممە',
        subjectsByGrade: emptySubjects,
        extraNote: '',
      },
    ],
    guidelines: [],
  };
}

/**
 * Normalizes and migrates saved v1 (single-subject) or v2 (multi-grade) ExamBuilderState safely.
 */
export function normalizeExamBuilderState(raw: unknown): ExamBuilderState | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<ExamBuilderState>;
  if (
    !candidate.header ||
    typeof candidate.header.institutionName !== 'string' ||
    !Array.isArray(candidate.rows) ||
    !Array.isArray(candidate.guidelines) ||
    !candidate.signatures ||
    !candidate.appearance
  ) {
    return null;
  }

  const gradeColumns: GradeColumn[] =
    Array.isArray(candidate.gradeColumns) && candidate.gradeColumns.length > 0
      ? candidate.gradeColumns
      : [
          {
            id: 'col-1',
            label: candidate.header.stageLabel?.trim() || 'وانە',
          },
        ];

  const firstColId = gradeColumns[0].id;

  const migratedRows = candidate.rows.map((row, idx) => {
    const subjectsByGrade: Record<string, string> =
      row.subjectsByGrade && typeof row.subjectsByGrade === 'object'
        ? { ...row.subjectsByGrade }
        : { [firstColId]: typeof row.subject === 'string' ? row.subject : '' };

    return {
      id: row.id || `row-${idx + 1}`,
      date: typeof row.date === 'string' ? row.date : '',
      dayName: typeof row.dayName === 'string' ? row.dayName : 'یەکشەممە',
      subjectsByGrade,
      extraNote: typeof row.extraNote === 'string' ? row.extraNote : '',
    };
  });

  return {
    stagePreset: candidate.stagePreset ?? 'highschool',
    header: candidate.header,
    gradeColumns,
    showExtraColumn: Boolean(candidate.showExtraColumn),
    extraColumnTitle: candidate.extraColumnTitle || 'تێبینی',
    rows: migratedRows,
    showGuidelines: candidate.showGuidelines ?? true,
    guidelinesTitle:
      candidate.guidelinesTitle || 'ڕێنماییەکانی لیژنەی تاقیکردنەوەکان',
    guidelinesStyle: candidate.guidelinesStyle ?? 'numbered',
    guidelines: candidate.guidelines,
    signatures: candidate.signatures,
    appearance: candidate.appearance,
  };
}
