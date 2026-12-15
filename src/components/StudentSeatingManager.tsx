import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  DoorOpen,
  Download,
  FileDown,
  FileJson,
  FileSpreadsheet,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  ListOrdered,
  Minus,
  Palette,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getPresetFormPalette } from '../data/examFormsData';
import {
  buildCloudShareUrl,
  getCachedShareIdForUser,
  getExistingSchoolShareId,
  publishSchoolLookupToCloud,
} from '../data/firebaseLookupService';
import {
  buildShareableStudentLookupUrl,
  copyTextToClipboard,
  loadPublishedExamSchedule,
  loadPublishedSeatingData,
} from '../data/studentLookupEngine';
import {
  createDefaultSeatingColors,
  createInitialStudentSeatingState,
  distributeStudentsIntoPlacements,
  exportStudentSeatingCsv,
  exportStudentSeatingExcel,
  getDoorRelativeRowCol,
  getHallActiveCapacity,
  getHallDisabledSet,
  loadSharedSchoolSetup,
  makePlacementKey,
  normalizeDisabledSlots,
  normalizeStudentSeatingState,
  normalizeTextKey,
  parseBulkSeatingStudents,
  parsePlacementKey,
  resolveSeatingHallScope,
  resolveSelectedHalls,
  sanitizePlacements,
} from '../data/studentSeatingEngine';
import { AppLanguage } from '../i18n/types';
import { ExamFormLogoPosition, ExamFormPrintTheme } from '../types/examForms';
import {
  SeatingColorSettings,
  SeatingDistributionMode,
  SeatingDoorPosition,
  SeatingHallScopeMode,
  SeatingStudent,
  StudentSeatingState,
} from '../types/studentSeating';
import { exportElementAsPdf, exportElementAsPng, triggerPrintWithPdfFallback } from '../utils/exportHelpers';
import { LogoSizeControl } from './AnchoredLogo';
import { FontPickerControl } from './FontPickerControl';
import { FontSizeControl } from './FontSizeControl';
import { HallStageReportView } from './HallStageReportView';
import { StudentSeatingSheet } from './StudentSeatingSheet';

const STORAGE_KEY = 'zend_student_seating_v2';

type ManagerTab = 'students' | 'settings';

const THEME_SWATCHES: Array<{ id: ExamFormPrintTheme; swatch: string }> = [
  { id: 'navy-gold', swatch: '#0f1e38' },
  { id: 'lapis-slate', swatch: '#1e3a8a' },
  { id: 'emerald-official', swatch: '#065f46' },
  { id: 'royal-purple', swatch: '#4c1d95' },
  { id: 'formal-bw', swatch: '#334155' },
];

const GRADE_PRESETS: Record<AppLanguage, string[]> = {
  ckb: ['حەوتەم', 'هەشتەم', 'نۆیەم', 'دەیەم', 'یازدەیەم', 'دوازدەیەم'],
  badini: ['حەفتێ', 'هەشتێ', 'نەھێ', 'دەھێ', 'یازدەھێ', 'دوازدەھێ'],
  ar: ['السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'],
  en: ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
};

const BRANCH_PRESETS: Record<AppLanguage, string[]> = {
  ckb: ['زانستی - أ', 'زانستی - ب', 'وێژەیی - أ', 'وێژەیی - ب', 'گشتی - أ', 'گشتی - ب'],
  badini: ['زانستی - أ', 'زانستی - ب', 'وێژەیی - أ', 'وێژەیی - ب', 'گشتی - أ', 'گشتی - ب'],
  ar: ['العلمي - أ', 'العلمي - ب', 'الأدبي - أ', 'الأدبي - ب', 'عام - أ', 'عام - ب'],
  en: ['Science - A', 'Science - B', 'Literary - A', 'Literary - B', 'General - A', 'General - B'],
};

interface SeatingCopy {
  pageTitle: string;
  totalLabel: string;
  seatedLabel: string;
  remainingLabel: string;
  capacityLabel: string;
  tabStudents: string;
  tabSettings: string;
  gradeLabel: string;
  branchLabel: string;
  gradePlaceholder: string;
  branchPlaceholder: string;
  studentNamePlaceholder: string;
  addStudentBtn: string;
  duplicateWarning: string;
  bulkToggleLabel: string;
  bulkHint: string;
  bulkPlaceholder: string;
  bulkAddBtn: string;
  importFileBtn: string;
  filterRemainingOnly: string;
  filterAllStudents: string;
  searchPlaceholder: string;
  allGrades: string;
  allBranches: string;
  noGradeLabel: string;
  noBranchLabel: string;
  placeNextEmptyBtn: string;
  noRemainingMsg: string;
  noStudentsMsg: string;
  loadSampleBtn: string;
  clearAllBtn: string;
  confirmBtn: string;
  cancelBtn: string;
  targetActiveHall: string;
  targetAllHalls: string;
  avoidSameGradeLabel: string;
  distSequentialBtn: string;
  distRandomBtn: string;
  clearHallSeatsBtn: string;
  importHallsBtn: string;
  addHallBtn: string;
  hallPrefix: string;
  rowsLabel: string;
  colsLabel: string;
  seatsWord: string;
  doorLabel: string;
  doorRight: string;
  doorCenter: string;
  doorLeft: string;
  doorNone: string;
  headerTitle: string;
  importHeaderBtn: string;
  directorateLabel: string;
  schoolNameLabel: string;
  examCycleLabel: string;
  academicYearLabel: string;
  principalLabel: string;
  committeeChairLabel: string;
  noteLabel: string;
  logoTitle: string;
  uploadLogoBtn: string;
  removeLogoBtn: string;
  showLogoLabel: string;
  logoPosLabel: string;
  posRight: string;
  posCenter: string;
  posBoth: string;
  logoSizeLabel: string;
  designThemeTitle: string;
  themeLabel: string;
  useCustomColorsLabel: string;
  colorLabels: Record<
    keyof Omit<SeatingColorSettings, 'useCustomColors'>,
    string
  >;
  orientationLabel: string;
  landscape: string;
  portrait: string;
  fontSizeLabel: string;
  cellPaddingLabel: string;
  continuousNumberingLabel: string;
  colorByGradeLabel: string;
  backupTitle: string;
  exportJsonBtn: string;
  importJsonBtn: string;
  resetDefaultsBtn: string;
  printSingleHall: string;
  printSelectedHalls: string;
  printAllHalls: string;
  selectAllShort: string;
  selectedHallsHint: string;
  printBtn: string;
  exportPdfBtn: string;
  exportPngBtn: string;
  exportExcelBtn: string;
  exportCsvBtn: string;
  clickHint: string;
  swapPrompt: string;
  cancelSwapBtn: string;
  modalTitle: string;
  deskWord: string;
  emptyDeskWord: string;
  removeToRemainingBtn: string;
  swapWithAnotherBtn: string;
  deleteDeskBtn: string;
  restoreAllDesksBtn: string;
  modalSearchPlaceholder: string;
  closeBtn: string;
}

const COPY: Record<AppLanguage, SeatingCopy> = {
  ckb: {
    pageTitle: 'دابەشکردنی خوێندکاران بەسەر هۆڵەکاندا',
    totalLabel: 'کۆی گشتی',
    seatedLabel: 'دانراون',
    remainingLabel: 'ماوەکان',
    capacityLabel: 'مێزەکان',
    tabStudents: 'خوێندکاران و ماوەکان',
    tabSettings: 'سەرپەڕە، لۆگۆ و چاپ',
    gradeLabel: 'پۆل',
    branchLabel: 'لق / هۆبە',
    gradePlaceholder: 'دەیەم، یازدەیەم...',
    branchPlaceholder: 'زانستی - أ',
    studentNamePlaceholder: 'ناوی خوێندکار بنووسە...',
    addStudentBtn: 'زیادکردن',
    duplicateWarning: 'ئەم ناوە پێشتر تۆمارکراوە.',
    bulkToggleLabel: 'زیادکردنی بەکۆمەڵ (لە Excel یان Word)',
    bulkHint: 'هەر دێڕێک ناوی خوێندکارێک؛ دووبارەکان وەرناگیرێن.',
    bulkPlaceholder: 'ئارام کەریم محەمەد\nسارا ئازاد عەبدوڵڵا',
    bulkAddBtn: 'زیادکردنی هەمووی',
    importFileBtn: 'لە فایلەوە',
    filterRemainingOnly: 'ماوەکان',
    filterAllStudents: 'هەمووان',
    searchPlaceholder: 'گەڕان...',
    allGrades: 'هەموو پۆلەکان',
    allBranches: 'هەموو لقەکان',
    noGradeLabel: 'بێ پۆل',
    noBranchLabel: 'بێ لق',
    placeNextEmptyBtn: 'دانان',
    noRemainingMsg: 'هەموو خوێندکاران لە هۆڵەکاندا دانراون!',
    noStudentsMsg: 'هیچ خوێندکارێک لەم پۆل و لقەدا نەماوە.',
    loadSampleBtn: 'نموونە',
    clearAllBtn: 'سڕینەوە',
    confirmBtn: 'دڵنیای؟',
    cancelBtn: 'نەخێر',
    targetActiveHall: 'ئەم هۆڵە',
    targetAllHalls: 'هەموو هۆڵەکان',
    avoidSameGradeLabel: 'ڕێگری لە تەنیشت یەکبوونی هەمان پۆل',
    distSequentialBtn: 'دابەشکردنی بەڕیز',
    distRandomBtn: 'دابەشکردنی هەڕەمەکی',
    clearHallSeatsBtn: 'بەتاڵکردنی هۆڵ',
    importHallsBtn: 'هاوردەی هۆڵ',
    addHallBtn: 'هۆڵی نوێ',
    hallPrefix: 'هۆڵی',
    rowsLabel: 'ڕیز',
    colsLabel: 'ستوون',
    seatsWord: 'مێز',
    doorLabel: 'دەرگا',
    doorRight: 'ڕاست',
    doorCenter: 'ناوەڕاست',
    doorLeft: 'چەپ',
    doorNone: 'بێ دەرگا',
    headerTitle: 'زانیاری سەرپەڕە',
    importHeaderBtn: 'هاوردە لە چاودێری / فۆڕم',
    directorateLabel: 'بەڕێوەبەرێتی پەروەردە',
    schoolNameLabel: 'ناوی خوێندنگا',
    examCycleLabel: 'خولی تاقیکردنەوە',
    academicYearLabel: 'ساڵی خوێندن',
    principalLabel: 'بەڕێوەبەر',
    committeeChairLabel: 'سەرۆکی لیژنە',
    noteLabel: 'تێبینی سەرپەڕە (دڵخواز)',
    logoTitle: 'لۆگۆی خوێندنگا',
    uploadLogoBtn: 'بارکردنی لۆگۆ',
    removeLogoBtn: 'لابردن',
    showLogoLabel: 'پیشاندانی لۆگۆ',
    logoPosLabel: 'شوێنی لۆگۆ',
    posRight: 'لای ڕاست',
    posCenter: 'ناوەڕاست',
    posBoth: 'هەردوو لا',
    logoSizeLabel: 'قەبارەی لۆگۆ',
    designThemeTitle: 'ڕەنگ، فۆنت و لاپەڕەی A4 / A3',
    themeLabel: 'ستایلی ئامادە',
    useCustomColorsLabel: 'ڕەنگی دڵخواز بە دەست',
    colorLabels: {
      headerBg: 'سەرپەڕە',
      headerText: 'دەقی سەرپەڕە',
      columnHeaderBg: 'سەردێڕ',
      columnHeaderText: 'دەقی سەردێڕ',
      cellBg: 'خانەی پڕ',
      emptyCellBg: 'خانەی بەتاڵ',
      cellTextColor: 'نووسین',
      borderColor: 'چوارچێوە',
      accentColor: 'جیاکەرەوە',
    },
    orientationLabel: 'ئاڕاستە',
    landscape: 'ئاسۆیی (پان)',
    portrait: 'ستوونی',
    fontSizeLabel: 'قەبارەی نووسین',
    cellPaddingLabel: 'بەرزی خانە',
    continuousNumberingLabel: 'ژمارەدانانی بەردەوام لە هەموو هۆڵەکاندا',
    colorByGradeLabel: 'ڕەنگی تایبەت بۆ هەر قۆناغێک لەناو هۆڵەکاندا',
    backupTitle: 'پاشەکەوت و گەڕاندنەوە',
    exportJsonBtn: 'داگرتنی JSON',
    importJsonBtn: 'گەڕاندنەوە',
    resetDefaultsBtn: 'بنەڕەتی',
    printSingleHall: 'تەنها ئەم هۆڵە',
    printSelectedHalls: 'چەند هۆڵێک',
    printAllHalls: 'هەموو هۆڵەکان',
    selectAllShort: 'هەمووی',
    selectedHallsHint: 'ئەو هۆڵانە دیاری بکە کە دەتەوێت چاپ یان هەناردە بکرێن:',
    printBtn: 'چاپ',
    exportPdfBtn: 'PDF',
    exportPngBtn: 'وێنە PNG',
    exportExcelBtn: 'Excel',
    exportCsvBtn: 'CSV',
    clickHint:
      'کلیک لەسەر هەر خانەیەک بکە بۆ هەڵبژاردنی پۆل و لق و دانانی خوێندکار، یان ناوەکان ڕابکێشە بۆ خانەیەکی تر.',
    swapPrompt: 'کلیک لەسەر خانەیەکی تر بکە بۆ گۆڕینەوە لەگەڵ:',
    cancelSwapBtn: 'هەڵوەشاندنەوە',
    modalTitle: 'هەڵبژاردنی خوێندکار بۆ مێز',
    deskWord: 'مێز',
    emptyDeskWord: 'بەتاڵ',
    removeToRemainingBtn: 'لابردن',
    swapWithAnotherBtn: 'گۆڕینەوە',
    deleteDeskBtn: 'سڕینەوەی مێز',
    restoreAllDesksBtn: 'گەڕاندنەوەی مێزە سڕاوەکان',
    modalSearchPlaceholder: 'گەڕان بەدوای ناو...',
    closeBtn: 'داخستن',
  },
  badini: {
    pageTitle: 'دابەشکرنا قوتابیان ل سەر هۆلان',
    totalLabel: 'کۆیا گشتی',
    seatedLabel: 'هاتینە دانان',
    remainingLabel: 'ماوی',
    capacityLabel: 'مێز',
    tabStudents: 'قوتابی و ماوی',
    tabSettings: 'سەرپەڕە، لۆگۆ و چاپ',
    gradeLabel: 'پۆل',
    branchLabel: 'لق / هۆبە',
    gradePlaceholder: 'دەھێ، یازدەھێ...',
    branchPlaceholder: 'زانستی - أ',
    studentNamePlaceholder: 'ناڤێ قوتابی بنڤیسە...',
    addStudentBtn: 'زێدەکرن',
    duplicateWarning: 'ئەڤ ناڤە بەری نوکە هاتییە تۆمارکرن.',
    bulkToggleLabel: 'زێدەکرنا ب کۆم (Excel یان Word)',
    bulkHint: 'هەر رێزەکێ ناڤێ قوتابیەکێ؛ دووبارە ناهێنە وەرگرتن.',
    bulkPlaceholder: 'ئارام کەریم محەمەد\nسارا ئازاد عەبدوڵڵا',
    bulkAddBtn: 'زێدەکرنا هەمیێ',
    importFileBtn: 'ژ فایلی',
    filterRemainingOnly: 'ماوی',
    filterAllStudents: 'هەمی',
    searchPlaceholder: 'گەڕیان...',
    allGrades: 'هەمی پۆل',
    allBranches: 'هەمی لق',
    noGradeLabel: 'بێ پۆل',
    noBranchLabel: 'بێ لق',
    placeNextEmptyBtn: 'دانان',
    noRemainingMsg: 'هەمی قوتابی د هۆلان دا هاتنە دانان!',
    noStudentsMsg: 'چو قوتابی د ڤێ پۆل و لقێ دا نەماینە.',
    loadSampleBtn: 'نموونە',
    clearAllBtn: 'ژێبرن',
    confirmBtn: 'پشتڕاستی؟',
    cancelBtn: 'نەخێر',
    targetActiveHall: 'ئەڤ هۆلە',
    targetAllHalls: 'هەمی هۆل',
    avoidSameGradeLabel: 'رێگری ل تەنشت ئێکبوونا هەمان پۆل',
    distSequentialBtn: 'دابەشکرنا ب رێز',
    distRandomBtn: 'دابەشکرنا هەڕەمەکی',
    clearHallSeatsBtn: 'ڤالاکرنا هۆلێ',
    importHallsBtn: 'هاوردەی هۆل',
    addHallBtn: 'هۆلا نوو',
    hallPrefix: 'هۆلا',
    rowsLabel: 'رێز',
    colsLabel: 'ستوون',
    seatsWord: 'مێز',
    doorLabel: 'دەرگەهـ',
    doorRight: 'راست',
    doorCenter: 'ناڤەڕاست',
    doorLeft: 'چەپ',
    doorNone: 'بێ دەرگەهـ',
    headerTitle: 'زانیاریێن سەرپەڕەی',
    importHeaderBtn: 'هاوردە ژ چاڤدێری / فۆرم',
    directorateLabel: 'رێڤەبەریا پەروەردێ',
    schoolNameLabel: 'ناڤێ قوتابخانێ',
    examCycleLabel: 'خولا ئەزموونێ',
    academicYearLabel: 'سالا خواندنێ',
    principalLabel: 'رێڤەبەر',
    committeeChairLabel: 'سەرۆکێ لیژنێ',
    noteLabel: 'تێبینی سەرپەڕەی',
    logoTitle: 'لۆگۆیێ قوتابخانێ',
    uploadLogoBtn: 'بارکرنا لۆگۆی',
    removeLogoBtn: 'ژێبرن',
    showLogoLabel: 'نیشاندانا لۆگۆی',
    logoPosLabel: 'جهێ لۆگۆی',
    posRight: 'لایێ راست',
    posCenter: 'ناڤەڕاست',
    posBoth: 'هەردوو لا',
    logoSizeLabel: 'قەبارێ لۆگۆی',
    designThemeTitle: 'رەنگ، فۆنت و لاپەڕێ A4 / A3',
    themeLabel: 'ستایلێ ئامادە',
    useCustomColorsLabel: 'رەنگێن تایبەت ب دەست',
    colorLabels: {
      headerBg: 'سەرپەڕە',
      headerText: 'دەقێ سەرپەڕەی',
      columnHeaderBg: 'سەردێڕ',
      columnHeaderText: 'دەقێ سەردێڕی',
      cellBg: 'خانەیا پڕ',
      emptyCellBg: 'خانەیا ڤالا',
      cellTextColor: 'نڤیسین',
      borderColor: 'هێل',
      accentColor: 'جوداکەر',
    },
    orientationLabel: 'ئاڕاستە',
    landscape: 'ئاسۆیی (پان)',
    portrait: 'ستوونی',
    fontSizeLabel: 'قەبارێ نڤیسینێ',
    cellPaddingLabel: 'بلندیا خانێ',
    continuousNumberingLabel: 'ژمارەدانا بەردەوام ل هەمی هۆلان',
    colorByGradeLabel: 'رەنگێ تایبەت بۆ هەر قۆناغەکێ ل ناڤ هۆلان',
    backupTitle: 'پاشکەفت و ڤەگەڕاندن',
    exportJsonBtn: 'داگرتنا JSON',
    importJsonBtn: 'ڤەگەڕاندن',
    resetDefaultsBtn: 'بنەڕەتی',
    printSingleHall: 'تنێ ئەڤ هۆلە',
    printSelectedHalls: 'چەند هۆڵەک',
    printAllHalls: 'هەمی هۆل',
    selectAllShort: 'هەمی',
    selectedHallsHint: 'وان هۆلان دەستنیشان بکە یێن تو دخوازیت چاپ یان هاوردە بکەی:',
    printBtn: 'چاپ',
    exportPdfBtn: 'PDF',
    exportPngBtn: 'وێنە PNG',
    exportExcelBtn: 'Excel',
    exportCsvBtn: 'CSV',
    clickHint:
      'کلێک ل سەر هەر خانەیەکێ بکە بۆ هەلبژارتنا پۆل و لقی، یان ناڤان رابکێشە بۆ خانەیەکا دی.',
    swapPrompt: 'کلێک ل سەر خانەیەکا دی بکە بۆ گۆھۆڕینێ دگەل:',
    cancelSwapBtn: 'پاشگەزبوون',
    modalTitle: 'هەلبژارتنا قوتابی بۆ مێزی',
    deskWord: 'مێز',
    emptyDeskWord: 'ڤالا',
    removeToRemainingBtn: 'لادان',
    swapWithAnotherBtn: 'گۆھۆڕین',
    deleteDeskBtn: 'ژێبرنا مێزی',
    restoreAllDesksBtn: 'ڤەگەڕاندنا مێزێن ژێبری',
    modalSearchPlaceholder: 'گەڕیان ل ناڤی...',
    closeBtn: 'گرتن',
  },
  ar: {
    pageTitle: 'توزيع الطلاب على القاعات',
    totalLabel: 'الإجمالي',
    seatedLabel: 'الموزعون',
    remainingLabel: 'المتبقون',
    capacityLabel: 'المقاعد',
    tabStudents: 'الطلاب والمتبقون',
    tabSettings: 'الترويسة والشعار والطباعة',
    gradeLabel: 'الصف',
    branchLabel: 'الفرع / الشعبة',
    gradePlaceholder: 'العاشر، الحادي عشر...',
    branchPlaceholder: 'العلمي - أ',
    studentNamePlaceholder: 'اكتب اسم الطالب...',
    addStudentBtn: 'إضافة',
    duplicateWarning: 'هذا الاسم مسجل مسبقاً.',
    bulkToggleLabel: 'لصق قائمة كاملة (من Excel أو Word)',
    bulkHint: 'اسم في كل سطر؛ الأسماء المكررة لا تُقبل.',
    bulkPlaceholder: 'أحمد كريم محمد\nسارة علي عبدالله',
    bulkAddBtn: 'إضافة القائمة',
    importFileBtn: 'من ملف',
    filterRemainingOnly: 'المتبقون',
    filterAllStudents: 'الكل',
    searchPlaceholder: 'بحث...',
    allGrades: 'كل الصفوف',
    allBranches: 'كل الفروع',
    noGradeLabel: 'بدون صف',
    noBranchLabel: 'بدون فرع',
    placeNextEmptyBtn: 'وضع',
    noRemainingMsg: 'تم توزيع جميع الطلاب!',
    noStudentsMsg: 'لا يوجد طلاب متبقون في هذا الصف والفرع.',
    loadSampleBtn: 'نموذج',
    clearAllBtn: 'مسح',
    confirmBtn: 'تأكيد؟',
    cancelBtn: 'إلغاء',
    targetActiveHall: 'هذه القاعة',
    targetAllHalls: 'كل القاعات',
    avoidSameGradeLabel: 'منع تجاور طلاب نفس الصف',
    distSequentialBtn: 'توزيع بالترتيب',
    distRandomBtn: 'توزيع عشوائي',
    clearHallSeatsBtn: 'إفراغ القاعة',
    importHallsBtn: 'استيراد القاعات',
    addHallBtn: 'قاعة جديدة',
    hallPrefix: 'القاعة',
    rowsLabel: 'صف',
    colsLabel: 'عمود',
    seatsWord: 'مقعد',
    doorLabel: 'الباب',
    doorRight: 'يمين',
    doorCenter: 'وسط',
    doorLeft: 'يسار',
    doorNone: 'بدون',
    headerTitle: 'بيانات الترويسة',
    importHeaderBtn: 'استيراد من المراقبة / النماذج',
    directorateLabel: 'مديرية التربية',
    schoolNameLabel: 'اسم المدرسة',
    examCycleLabel: 'دور الامتحان',
    academicYearLabel: 'السنة الدراسية',
    principalLabel: 'المدير',
    committeeChairLabel: 'رئيس اللجنة',
    noteLabel: 'ملاحظة الترويسة (اختياري)',
    logoTitle: 'شعار المدرسة',
    uploadLogoBtn: 'رفع الشعار',
    removeLogoBtn: 'إزالة',
    showLogoLabel: 'إظهار الشعار',
    logoPosLabel: 'موقع الشعار',
    posRight: 'اليمين',
    posCenter: 'الوسط',
    posBoth: 'الطرفان',
    logoSizeLabel: 'حجم الشعار',
    designThemeTitle: 'الألوان والخط وصفحة A4 / A3',
    themeLabel: 'القوالب',
    useCustomColorsLabel: 'ألوان مخصصة يدوياً',
    colorLabels: {
      headerBg: 'الترويسة',
      headerText: 'نص الترويسة',
      columnHeaderBg: 'العناوين',
      columnHeaderText: 'نص العناوين',
      cellBg: 'الخلية المملوءة',
      emptyCellBg: 'الخلية الفارغة',
      cellTextColor: 'النص',
      borderColor: 'الحدود',
      accentColor: 'المميز',
    },
    orientationLabel: 'الاتجاه',
    landscape: 'أفقي',
    portrait: 'عمودي',
    fontSizeLabel: 'حجم الخط',
    cellPaddingLabel: 'ارتفاع الخلية',
    continuousNumberingLabel: 'ترقيم متواصل عبر كل القاعات',
    colorByGradeLabel: 'لون خاص لكل مرحلة داخل القاعات',
    backupTitle: 'النسخ الاحتياطي',
    exportJsonBtn: 'تصدير JSON',
    importJsonBtn: 'استيراد',
    resetDefaultsBtn: 'افتراضي',
    printSingleHall: 'هذه القاعة فقط',
    printSelectedHalls: 'قاعات محددة',
    printAllHalls: 'كل القاعات',
    selectAllShort: 'الكل',
    selectedHallsHint: 'اختر القاعات المطلوبة للطباعة أو التصدير:',
    printBtn: 'طباعة',
    exportPdfBtn: 'PDF',
    exportPngBtn: 'صورة PNG',
    exportExcelBtn: 'Excel',
    exportCsvBtn: 'CSV',
    clickHint:
      'اضغط على أي خلية لاختيار الصف والفرع وتعيين الطالب، أو اسحب الطالب وأفلته في خلية أخرى.',
    swapPrompt: 'اضغط على خلية أخرى للتبديل مع:',
    cancelSwapBtn: 'إلغاء',
    modalTitle: 'اختيار طالب للمقعد',
    deskWord: 'مقعد',
    emptyDeskWord: 'شاغر',
    removeToRemainingBtn: 'إزالة',
    swapWithAnotherBtn: 'تبديل',
    deleteDeskBtn: 'حذف المقعد',
    restoreAllDesksBtn: 'استعادة المقاعد المحذوفة',
    modalSearchPlaceholder: 'بحث بالاسم...',
    closeBtn: 'إغلاق',
  },
  en: {
    pageTitle: 'Student Hall Seating',
    totalLabel: 'Total',
    seatedLabel: 'Seated',
    remainingLabel: 'Remaining',
    capacityLabel: 'Seats',
    tabStudents: 'Students & Remaining',
    tabSettings: 'Header, Logo & Print',
    gradeLabel: 'Grade',
    branchLabel: 'Branch / Section',
    gradePlaceholder: 'Grade 10...',
    branchPlaceholder: 'Science - A',
    studentNamePlaceholder: 'Student full name...',
    addStudentBtn: 'Add',
    duplicateWarning: 'Student already exists.',
    bulkToggleLabel: 'Bulk paste (from Excel or Word)',
    bulkHint: 'One name per line; duplicates are skipped.',
    bulkPlaceholder: 'Aram Kareem Mohammed\nSara Azad Abdullah',
    bulkAddBtn: 'Add All',
    importFileBtn: 'From File',
    filterRemainingOnly: 'Remaining',
    filterAllStudents: 'All',
    searchPlaceholder: 'Search...',
    allGrades: 'All Grades',
    allBranches: 'All Branches',
    noGradeLabel: 'No Grade',
    noBranchLabel: 'General',
    placeNextEmptyBtn: 'Seat',
    noRemainingMsg: 'All students have been seated!',
    noStudentsMsg: 'No remaining students in this grade & branch.',
    loadSampleBtn: 'Sample',
    clearAllBtn: 'Clear',
    confirmBtn: 'Confirm?',
    cancelBtn: 'Cancel',
    targetActiveHall: 'Active Hall',
    targetAllHalls: 'All Halls',
    avoidSameGradeLabel: 'Avoid adjacent same-grade seats',
    distSequentialBtn: 'Sequential',
    distRandomBtn: 'Random',
    clearHallSeatsBtn: 'Clear Hall',
    importHallsBtn: 'Import Halls',
    addHallBtn: 'New Hall',
    hallPrefix: 'Hall',
    rowsLabel: 'Rows',
    colsLabel: 'Cols',
    seatsWord: 'seats',
    doorLabel: 'Door',
    doorRight: 'Right',
    doorCenter: 'Center',
    doorLeft: 'Left',
    doorNone: 'None',
    headerTitle: 'Sheet Header',
    importHeaderBtn: 'Import from Proctoring / Forms',
    directorateLabel: 'Directorate',
    schoolNameLabel: 'School Name',
    examCycleLabel: 'Exam Cycle',
    academicYearLabel: 'Academic Year',
    principalLabel: 'Principal',
    committeeChairLabel: 'Committee Chair',
    noteLabel: 'Sub-header Note (Optional)',
    logoTitle: 'School Logo',
    uploadLogoBtn: 'Upload Logo',
    removeLogoBtn: 'Remove',
    showLogoLabel: 'Show logo',
    logoPosLabel: 'Position',
    posRight: 'Start / Right',
    posCenter: 'Center',
    posBoth: 'Both Sides',
    logoSizeLabel: 'Size',
    designThemeTitle: 'Colors, Typography & A4 / A3',
    themeLabel: 'Palettes',
    useCustomColorsLabel: 'Custom manual colors',
    colorLabels: {
      headerBg: 'Header',
      headerText: 'Header Text',
      columnHeaderBg: 'Title Bar',
      columnHeaderText: 'Title Text',
      cellBg: 'Filled Cell',
      emptyCellBg: 'Empty Cell',
      cellTextColor: 'Text',
      borderColor: 'Border',
      accentColor: 'Accent',
    },
    orientationLabel: 'Orientation',
    landscape: 'Landscape',
    portrait: 'Portrait',
    fontSizeLabel: 'Font Size',
    cellPaddingLabel: 'Cell Height',
    continuousNumberingLabel: 'Continuous desk numbering across halls',
    colorByGradeLabel: 'Distinct color per grade / stage in halls',
    backupTitle: 'Backup & Restore',
    exportJsonBtn: 'Export JSON',
    importJsonBtn: 'Import',
    resetDefaultsBtn: 'Reset',
    printSingleHall: 'Active Hall',
    printSelectedHalls: 'Select Halls',
    printAllHalls: 'All Halls',
    selectAllShort: 'All',
    selectedHallsHint: 'Select halls to include in print & export:',
    printBtn: 'Print',
    exportPdfBtn: 'PDF',
    exportPngBtn: 'PNG',
    exportExcelBtn: 'Excel',
    exportCsvBtn: 'CSV',
    clickHint:
      'Click any desk cell to choose a grade & branch and assign a student, or drag & drop between desks.',
    swapPrompt: 'Click another desk to swap with:',
    cancelSwapBtn: 'Cancel',
    modalTitle: 'Assign Student to Desk',
    deskWord: 'Desk',
    emptyDeskWord: 'Empty',
    removeToRemainingBtn: 'Remove',
    swapWithAnotherBtn: 'Swap',
    deleteDeskBtn: 'Delete Desk',
    restoreAllDesksBtn: 'Restore deleted desks',
    modalSearchPlaceholder: 'Search by name...',
    closeBtn: 'Close',
  },
};

interface StudentSeatingManagerProps {
  onOpenStudentMode?: () => void;
}

export const StudentSeatingManager: React.FC<StudentSeatingManagerProps> = ({
  onOpenStudentMode,
}) => {
  const { lang, dir, formatNum, t } = useLanguage();
  const { user, signInWithGoogle } = useAuth();
  const copy = COPY[lang];

  const [state, setState] = useState<StudentSeatingState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const normalized = normalizeStudentSeatingState(JSON.parse(saved), lang);
        const hasRealStudents = normalized.students.some(
          (s) => !s.id.startsWith('seat_stu_')
        );
        if (normalized.students.length > 0 && !hasRealStudents) {
          return { ...normalized, students: [], placements: {} };
        }
        return normalized;
      }
    } catch {
      // ignore invalid storage
    }
    return createInitialStudentSeatingState(lang);
  });

  const [activeTab, setActiveTab] = useState<ManagerTab>('students');
  const [workspaceView, setWorkspaceView] = useState<'chart' | 'report'>('chart');

  // Student entry defaults
  const [entryGrade, setEntryGrade] = useState<string>(() => GRADE_PRESETS[lang][3]);
  const [entryBranch, setEntryBranch] = useState<string>(() => BRANCH_PRESETS[lang][0]);
  const [newName, setNewName] = useState('');
  const [showBulkBox, setShowBulkBox] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [duplicateNotice, setDuplicateNotice] = useState(false);

  // Roster / Remaining viewer state
  const [rosterView, setRosterView] = useState<'remaining' | 'all'>('remaining');
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterGradeFilter, setRosterGradeFilter] = useState('__all__');
  const [rosterBranchFilter, setRosterBranchFilter] = useState('__all__');

  // Smart distribution scope state
  const [distGradeFilter, setDistGradeFilter] = useState('__all__');
  const [distBranchFilter, setDistBranchFilter] = useState('__all__');
  const [distTargetScope, setDistTargetScope] = useState<'active' | 'all'>('all');

  // Simple cell picker modal & swap state
  const [modalCell, setModalCell] = useState<{ hallId: string; slotIndex: number } | null>(
    null
  );
  const [swapCell, setSwapCell] = useState<{ hallId: string; slotIndex: number } | null>(
    null
  );
  const [modalGradeFilter, setModalGradeFilter] = useState('');
  const [modalBranchFilter, setModalBranchFilter] = useState('');
  const [modalSearch, setModalSearch] = useState('');

  // Confirmations & exports
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const [sheetNaturalHeight, setSheetNaturalHeight] = useState(0);
  const [shareLookupUrl, setShareLookupUrl] = useState('');
  const [cloudShareId, setCloudShareId] = useState<string | null>(null);
  const [isPreparingCopy, setIsPreparingCopy] = useState(false);
  const [copiedStudentLink, setCopiedStudentLink] = useState(false);
  const [manualCopyOpen, setManualCopyOpen] = useState(false);
  const [usedFallbackLongLink, setUsedFallbackLongLink] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);
  const bulkFileRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);
  const manualCopyInputRef = useRef<HTMLInputElement | null>(null);
  const lastSyncedSnapshotRef = useRef<string>('');

  const isA3Paper = (state.paperSize ?? 'a4') === 'a3';
  const isLandscapePaper = state.orientation === 'landscape';
  const baseSheetWidth = isA3Paper
    ? isLandscapePaper
      ? 1520
      : 1080
    : isLandscapePaper
    ? 1080
    : 780;
  const activePreviewScale = isExportingPdf || isExportingPng ? 1 : previewScale;

  useEffect(() => {
    const frameEl = previewFrameRef.current;
    if (!frameEl || typeof ResizeObserver === 'undefined') return;
    const updateScale = () => {
      const style = window.getComputedStyle(frameEl);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const avail = Math.max(260, frameEl.clientWidth - padX - 4);
      const next = Math.min(1, Math.max(0.25, avail / baseSheetWidth));
      setPreviewScale(next);
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(frameEl);
    return () => ro.disconnect();
  }, [baseSheetWidth, workspaceView]);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateHeight = () => {
      const h = Math.max(el.scrollHeight, el.offsetHeight);
      if (h > 0) setSheetNaturalHeight(h);
    };
    updateHeight();
    const ro = new ResizeObserver(updateHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, [state.paperSize, state.orientation, state.printAllHalls, state.activeHallId, state.halls, workspaceView]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
    let cancelled = false;
    if (user && cloudShareId) {
      setShareLookupUrl(buildCloudShareUrl(cloudShareId));
    } else {
      void buildShareableStudentLookupUrl().then((url) => {
        if (!cancelled) setShareLookupUrl(url);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [state, user, cloudShareId]);

  useEffect(() => {
    if (!user) {
      setCloudShareId(null);
      lastSyncedSnapshotRef.current = '';
      return;
    }
    const cached = getCachedShareIdForUser(user.uid);
    if (cached) setCloudShareId(cached);

    let cancelled = false;
    void getExistingSchoolShareId(user)
      .then((id) => {
        if (!cancelled && id) setCloudShareId(id);
      })
      .catch(() => {
        // account doc not created yet
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || !cloudShareId || Object.keys(state.placements).length === 0) {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const seatingData = loadPublishedSeatingData();
      const scheduleData = loadPublishedExamSchedule();
      const snapshotKey = JSON.stringify([seatingData, scheduleData]);
      if (snapshotKey === lastSyncedSnapshotRef.current) return;

      void publishSchoolLookupToCloud(user, seatingData, scheduleData)
        .then(({ shareId, shareUrl }) => {
          if (cancelled) return;
          lastSyncedSnapshotRef.current = snapshotKey;
          setCloudShareId(shareId);
          setShareLookupUrl(shareUrl);
        })
        .catch(() => {
          // Will retry on next edit or explicit copy click
        });
    }, 2000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [user, cloudShareId, state]);

  useEffect(() => {
    if (!copiedStudentLink) return;
    const tId = window.setTimeout(() => setCopiedStudentLink(false), 2800);
    return () => window.clearTimeout(tId);
  }, [copiedStudentLink]);

  const openManualCopyBox = () => {
    setManualCopyOpen(true);
    window.setTimeout(() => {
      manualCopyInputRef.current?.focus();
      manualCopyInputRef.current?.select();
    }, 30);
  };

  const handleCopyStudentLink = async () => {
    setUsedFallbackLongLink(false);
    const seatingData = loadPublishedSeatingData();
    const scheduleData = loadPublishedExamSchedule();
    const snapshotKey = JSON.stringify([seatingData, scheduleData]);

    if (user && cloudShareId && snapshotKey === lastSyncedSnapshotRef.current) {
      const cloudUrl = buildCloudShareUrl(cloudShareId);
      setShareLookupUrl(cloudUrl);
      const ok = await copyTextToClipboard(cloudUrl);
      if (ok) {
        setCopiedStudentLink(true);
        setManualCopyOpen(false);
      } else {
        openManualCopyBox();
      }
      return;
    }

    setIsPreparingCopy(true);
    try {
      const signedUser = user ?? (await signInWithGoogle());
      let finalUrl = '';

      if (signedUser) {
        try {
          const { shareId, shareUrl } = await publishSchoolLookupToCloud(
            signedUser,
            seatingData,
            scheduleData
          );
          lastSyncedSnapshotRef.current = snapshotKey;
          setCloudShareId(shareId);
          finalUrl = shareUrl;
        } catch {
          finalUrl =
            (cloudShareId ? buildCloudShareUrl(cloudShareId) : '') ||
            (await buildShareableStudentLookupUrl(seatingData, scheduleData));
          setUsedFallbackLongLink(finalUrl.includes('#d='));
        }
      } else {
        finalUrl = await buildShareableStudentLookupUrl(seatingData, scheduleData);
        setUsedFallbackLongLink(finalUrl.includes('#d='));
      }

      setShareLookupUrl(finalUrl);
      const ok = await copyTextToClipboard(finalUrl);
      if (ok) {
        setCopiedStudentLink(true);
        setManualCopyOpen(false);
      } else {
        openManualCopyBox();
      }
    } finally {
      setIsPreparingCopy(false);
    }
  };

  useEffect(() => {
    if (!modalCell && !swapCell) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalCell(null);
        setSwapCell(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalCell, swapCell]);

  const studentMap = useMemo(
    () => new Map<string, SeatingStudent>(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  const studentLocationMap = useMemo(() => {
    const map = new Map<
      string,
      { hallId: string; hallName: string; slotIndex: number; deskNum: number }
    >();
    const hallMap = new Map(state.halls.map((h) => [h.id, h]));
    const hallOffsets = new Map<string, number>();
    let offset = 0;
    for (const h of state.halls) {
      hallOffsets.set(h.id, offset);
      offset += Math.max(1, h.rows) * Math.max(1, h.columns);
    }

    for (const [key, stuId] of Object.entries(state.placements)) {
      const parsed = parsePlacementKey(key);
      if (!parsed) continue;
      const hall = hallMap.get(parsed.hallId);
      if (!hall) continue;
      const deskNum = state.continuousDeskNumbering
        ? (hallOffsets.get(hall.id) ?? 0) + parsed.slotIndex + 1
        : parsed.slotIndex + 1;
      map.set(stuId, {
        hallId: hall.id,
        hallName: hall.name,
        slotIndex: parsed.slotIndex,
        deskNum,
      });
    }
    return map;
  }, [state.placements, state.halls, state.continuousDeskNumbering]);

  const remainingStudents = useMemo(
    () => state.students.filter((s) => !studentLocationMap.has(s.id)),
    [state.students, studentLocationMap]
  );

  const activeHall = useMemo(
    () => state.halls.find((h) => h.id === state.activeHallId) ?? state.halls[0],
    [state.halls, state.activeHallId]
  );

  const totalCapacity = useMemo(
    () =>
      state.halls.reduce(
        (sum, h) => sum + getHallActiveCapacity(h),
        0
      ),
    [state.halls]
  );

  const distinctGrades = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of state.students) {
      const k = normalizeTextKey(s.grade);
      if (k && !map.has(k)) map.set(k, s.grade.trim());
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [state.students]);

  const gradeDatalistOptions = useMemo(() => {
    const merged = [...GRADE_PRESETS[lang], ...distinctGrades.map((g) => g.label)];
    return Array.from(new Set(merged));
  }, [lang, distinctGrades]);

  const branchDatalistOptions = useMemo(() => {
    const fromStudents = state.students.map((s) => s.branch.trim()).filter(Boolean);
    return Array.from(new Set([...BRANCH_PRESETS[lang], ...fromStudents]));
  }, [lang, state.students]);

  const distinctBranchesFor = (gradeKey: string, pool: SeatingStudent[]) => {
    const map = new Map<string, { key: string; label: string; count: number }>();
    for (const s of pool) {
      if (gradeKey !== '__all__' && normalizeTextKey(s.grade) !== gradeKey) continue;
      const k = normalizeTextKey(s.branch);
      if (!k) continue;
      const ex = map.get(k);
      if (ex) ex.count += 1;
      else map.set(k, { key: k, label: s.branch.trim(), count: 1 });
    }
    return Array.from(map.values());
  };

  const rosterBranches = useMemo(() => {
    const source = rosterView === 'remaining' ? remainingStudents : state.students;
    return distinctBranchesFor(rosterGradeFilter, source);
  }, [rosterView, remainingStudents, state.students, rosterGradeFilter]);

  const distBranches = useMemo(
    () => distinctBranchesFor(distGradeFilter, remainingStudents),
    [distGradeFilter, remainingStudents]
  );

  const filteredRosterStudents = useMemo(() => {
    const base = rosterView === 'remaining' ? remainingStudents : state.students;
    const q = normalizeTextKey(rosterSearch);
    return base.filter((s) => {
      if (rosterGradeFilter !== '__all__' && normalizeTextKey(s.grade) !== rosterGradeFilter) {
        return false;
      }
      if (
        rosterBranchFilter !== '__all__' &&
        normalizeTextKey(s.branch) !== rosterBranchFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        normalizeTextKey(s.fullName).includes(q) ||
        normalizeTextKey(s.grade).includes(q) ||
        normalizeTextKey(s.branch).includes(q)
      );
    });
  }, [
    rosterView,
    remainingStudents,
    state.students,
    rosterSearch,
    rosterGradeFilter,
    rosterBranchFilter,
  ]);

  // Modal grade & branch options (computed over all grades, with remaining counts)
  const modalGrades = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; remaining: number; total: number }
    >();
    for (const s of state.students) {
      const k = normalizeTextKey(s.grade) || '__empty__';
      const label = s.grade.trim() || copy.noGradeLabel;
      const isRem = !studentLocationMap.has(s.id);
      const ex = map.get(k);
      if (ex) {
        ex.total += 1;
        if (isRem) ex.remaining += 1;
      } else {
        map.set(k, { key: k, label, remaining: isRem ? 1 : 0, total: 1 });
      }
    }
    return Array.from(map.values());
  }, [state.students, studentLocationMap, copy.noGradeLabel]);

  const modalBranches = useMemo(() => {
    const map = new Map<
      string,
      { key: string; label: string; remaining: number; total: number }
    >();
    for (const s of state.students) {
      const gKey = normalizeTextKey(s.grade) || '__empty__';
      if (modalGradeFilter && modalGradeFilter !== '__all__' && gKey !== modalGradeFilter) {
        continue;
      }
      const k = normalizeTextKey(s.branch) || '__empty__';
      const label = s.branch.trim() || copy.noBranchLabel;
      const isRem = !studentLocationMap.has(s.id);
      const ex = map.get(k);
      if (ex) {
        ex.total += 1;
        if (isRem) ex.remaining += 1;
      } else {
        map.set(k, { key: k, label, remaining: isRem ? 1 : 0, total: 1 });
      }
    }
    return Array.from(map.values());
  }, [state.students, modalGradeFilter, studentLocationMap, copy.noBranchLabel]);

  const modalRemainingStudents = useMemo(() => {
    const q = normalizeTextKey(modalSearch);
    return remainingStudents.filter((s) => {
      if (modalGradeFilter && modalGradeFilter !== '__all__') {
        const gKey = normalizeTextKey(s.grade) || '__empty__';
        if (gKey !== modalGradeFilter) return false;
      }
      if (modalBranchFilter && modalBranchFilter !== '__all__') {
        const bKey = normalizeTextKey(s.branch) || '__empty__';
        if (bKey !== modalBranchFilter) return false;
      }
      if (!q) return true;
      return (
        normalizeTextKey(s.fullName).includes(q) ||
        normalizeTextKey(s.grade).includes(q) ||
        normalizeTextKey(s.branch).includes(q)
      );
    });
  }, [remainingStudents, modalGradeFilter, modalBranchFilter, modalSearch]);

  const describeCell = (cell: { hallId: string; slotIndex: number } | null) => {
    if (!cell) return null;
    const hallIdx = state.halls.findIndex((h) => h.id === cell.hallId);
    const hall = hallIdx >= 0 ? state.halls[hallIdx] : undefined;
    if (!hall) return null;
    let deskNum = cell.slotIndex + 1;
    if (state.continuousDeskNumbering) {
      let prior = 0;
      for (let i = 0; i < hallIdx; i += 1) {
        prior += Math.max(1, state.halls[i].rows) * Math.max(1, state.halls[i].columns);
      }
      deskNum = prior + cell.slotIndex + 1;
    }
    const { row, column } = getDoorRelativeRowCol(
      cell.slotIndex,
      hall.rows,
      hall.columns,
      hall.doorPosition ?? 'right',
      dir === 'rtl'
    );
    const stuId = state.placements[makePlacementKey(hall.id, cell.slotIndex)];
    const student = stuId ? studentMap.get(stuId) : undefined;
    return { hall, deskNum, row, column, student };
  };

  const modalCellMeta = describeCell(modalCell);
  const swapCellMeta = describeCell(swapCell);

  // Handlers
  const handleAddSingleStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const nameKey = normalizeTextKey(trimmed);
    const exists = state.students.some((s) => normalizeTextKey(s.fullName) === nameKey);
    if (exists) {
      setDuplicateNotice(true);
      setTimeout(() => setDuplicateNotice(false), 2600);
      return;
    }
    const entry: SeatingStudent = {
      id: `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      fullName: trimmed,
      grade: entryGrade.trim(),
      branch: entryBranch.trim(),
    };
    setState((prev) => ({ ...prev, students: [...prev.students, entry] }));
    setNewName('');
  };

  const addParsedStudentsDeduplicated = (parsed: SeatingStudent[]) => {
    if (parsed.length === 0) return;
    setState((prev) => {
      const existingNames = new Set(prev.students.map((s) => normalizeTextKey(s.fullName)));
      const added: SeatingStudent[] = [];
      for (const item of parsed) {
        const key = normalizeTextKey(item.fullName);
        if (!key || existingNames.has(key)) continue;
        existingNames.add(key);
        added.push(item);
      }
      if (added.length === 0) return prev;
      return { ...prev, students: [...prev.students, ...added] };
    });
  };

  const handleBulkAdd = () => {
    const parsed = parseBulkSeatingStudents(bulkText, entryGrade, entryBranch);
    addParsedStudentsDeduplicated(parsed);
    setBulkText('');
    setShowBulkBox(false);
  };

  const handleBulkFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const parsed = parseBulkSeatingStudents(text, entryGrade, entryBranch);
    addParsedStudentsDeduplicated(parsed);
  };

  const handlePlaceStudentInNextEmpty = (studentId: string) => {
    setState((prev) => {
      if (Object.values(prev.placements).includes(studentId)) return prev;
      const targetHall =
        prev.halls.find((h) => h.id === prev.activeHallId) ?? prev.halls[0];
      if (!targetHall) return prev;

      const cap = Math.max(1, targetHall.rows) * Math.max(1, targetHall.columns);
      const targetDisabled = getHallDisabledSet(targetHall);
      for (let i = 0; i < cap; i += 1) {
        if (targetDisabled.has(i)) continue;
        const k = makePlacementKey(targetHall.id, i);
        if (!prev.placements[k]) {
          return {
            ...prev,
            placements: { ...prev.placements, [k]: studentId },
          };
        }
      }

      for (const h of prev.halls) {
        const hCap = Math.max(1, h.rows) * Math.max(1, h.columns);
        const hDisabled = getHallDisabledSet(h);
        for (let i = 0; i < hCap; i += 1) {
          if (hDisabled.has(i)) continue;
          const k = makePlacementKey(h.id, i);
          if (!prev.placements[k]) {
            return {
              ...prev,
              activeHallId: h.id,
              placements: { ...prev.placements, [k]: studentId },
            };
          }
        }
      }
      return prev;
    });
  };

  const handleRemoveFromCell = (hallId: string, slotIndex: number) => {
    const key = makePlacementKey(hallId, slotIndex);
    setState((prev) => {
      if (!prev.placements[key]) return prev;
      const next = { ...prev.placements };
      delete next[key];
      return { ...prev, placements: next };
    });
  };

  const handleDeleteDesk = (hallId: string, slotIndex: number) => {
    const key = makePlacementKey(hallId, slotIndex);
    setState((prev) => {
      const nextHalls = prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const nextDisabled = normalizeDisabledSlots(
          [...(h.disabledSlots ?? []), slotIndex],
          h.rows,
          h.columns
        );
        return { ...h, disabledSlots: nextDisabled };
      });
      const nextPlacements = { ...prev.placements };
      delete nextPlacements[key];
      return {
        ...prev,
        halls: nextHalls,
        placements: nextPlacements,
      };
    });
    setModalCell((prev) =>
      prev && prev.hallId === hallId && prev.slotIndex === slotIndex ? null : prev
    );
    setSwapCell((prev) =>
      prev && prev.hallId === hallId && prev.slotIndex === slotIndex ? null : prev
    );
  };

  const handleRestoreDesk = (hallId: string, slotIndex: number) => {
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const nextDisabled = (h.disabledSlots ?? []).filter(
          (idx) => idx !== slotIndex
        );
        return { ...h, disabledSlots: nextDisabled };
      }),
    }));
  };

  const handleRestoreAllDesks = (hallId: string) => {
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) =>
        h.id === hallId ? { ...h, disabledSlots: [] } : h
      ),
    }));
  };

  const handleSwapOrMoveCells = (
    from: { hallId: string; slotIndex: number },
    to: { hallId: string; slotIndex: number }
  ) => {
    if (from.hallId === to.hallId && from.slotIndex === to.slotIndex) return;
    const keyA = makePlacementKey(from.hallId, from.slotIndex);
    const keyB = makePlacementKey(to.hallId, to.slotIndex);
    setState((prev) => {
      const targetHall = prev.halls.find((h) => h.id === to.hallId);
      if (targetHall && getHallDisabledSet(targetHall).has(to.slotIndex)) {
        return prev;
      }
      const next = { ...prev.placements };
      const stuA = next[keyA];
      const stuB = next[keyB];
      if (stuA) next[keyB] = stuA;
      else delete next[keyB];
      if (stuB) next[keyA] = stuB;
      else delete next[keyA];
      return { ...prev, placements: next };
    });
  };

  const handleCellClick = (hallId: string, slotIndex: number) => {
    if (swapCell) {
      if (swapCell.hallId === hallId && swapCell.slotIndex === slotIndex) {
        setSwapCell(null);
        return;
      }
      handleSwapOrMoveCells(swapCell, { hallId, slotIndex });
      setSwapCell(null);
      return;
    }

    setModalCell({ hallId, slotIndex });
    setModalSearch('');

    // Ensure modal opens with a valid grade & branch that actually has remaining students
    const hasCurrentGradeRemaining =
      modalGradeFilter === '__all__' ||
      (modalGradeFilter !== '' &&
        modalGrades.some((g) => g.key === modalGradeFilter && g.remaining > 0));

    let nextGrade = modalGradeFilter;
    if (!hasCurrentGradeRemaining) {
      const firstRemGrade = modalGrades.find((g) => g.remaining > 0);
      nextGrade = firstRemGrade ? firstRemGrade.key : '__all__';
      setModalGradeFilter(nextGrade);
    }

    // Also pick first branch with remaining students inside nextGrade if needed
    if (nextGrade === '__all__') {
      if (!modalBranchFilter) setModalBranchFilter('__all__');
      return;
    }

    const matchingRemaining = remainingStudents.filter(
      (s) => (normalizeTextKey(s.grade) || '__empty__') === nextGrade
    );
    const branchStillValid =
      modalBranchFilter === '__all__' ||
      (modalBranchFilter !== '' &&
        matchingRemaining.some(
          (s) => (normalizeTextKey(s.branch) || '__empty__') === modalBranchFilter
        ));

    if (!branchStillValid) {
      const firstStu = matchingRemaining[0];
      setModalBranchFilter(
        firstStu ? normalizeTextKey(firstStu.branch) || '__empty__' : '__all__'
      );
    }
  };

  const handleModalGradeChange = (gradeKey: string) => {
    setModalGradeFilter(gradeKey);
    if (gradeKey === '__all__') {
      setModalBranchFilter('__all__');
      return;
    }
    const matching = remainingStudents.filter(
      (s) => (normalizeTextKey(s.grade) || '__empty__') === gradeKey
    );
    if (matching.length > 0) {
      setModalBranchFilter(normalizeTextKey(matching[0].branch) || '__empty__');
    } else {
      setModalBranchFilter('__all__');
    }
  };

  const handleAssignRemainingToModalCell = (studentId: string) => {
    if (!modalCell) return;
    const targetKey = makePlacementKey(modalCell.hallId, modalCell.slotIndex);
    setState((prev) => {
      const next = { ...prev.placements };
      for (const [k, v] of Object.entries(next)) {
        if (v === studentId) delete next[k];
      }
      next[targetKey] = studentId;
      return { ...prev, placements: next };
    });
    setModalCell(null);
    setModalSearch('');
  };

  const handleDistribute = (mode: SeatingDistributionMode) => {
    setState((prev) => ({
      ...prev,
      placements: distributeStudentsIntoPlacements({
        students: prev.students,
        halls: prev.halls,
        existingPlacements: prev.placements,
        mode,
        targetHallId: distTargetScope === 'active' ? prev.activeHallId : 'all',
        gradeFilter: distGradeFilter,
        branchFilter: distBranchFilter,
        avoidSameGradeAdjacent: prev.avoidSameGradeAdjacent,
        replaceExisting: false,
      }),
    }));
  };

  const handleClearHallPlacements = (hallId: string) => {
    setState((prev) => {
      const next: Record<string, string> = {};
      for (const [k, v] of Object.entries(prev.placements)) {
        const parsed = parsePlacementKey(k);
        if (parsed && parsed.hallId !== hallId) {
          next[k] = v;
        }
      }
      return { ...prev, placements: next };
    });
  };

  const handleUpdateHallDimensions = (
    hallId: string,
    deltaRows: number,
    deltaCols: number
  ) => {
    setState((prev) => {
      const nextHalls = prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const nextRows = Math.max(1, Math.min(30, h.rows + deltaRows));
        const nextCols = Math.max(1, Math.min(10, h.columns + deltaCols));
        return {
          ...h,
          rows: nextRows,
          columns: nextCols,
          disabledSlots: normalizeDisabledSlots(
            h.disabledSlots,
            nextRows,
            nextCols
          ),
        };
      });
      return {
        ...prev,
        halls: nextHalls,
        placements: sanitizePlacements(prev.placements, prev.students, nextHalls),
      };
    });
  };

  const handleUpdateHallDoorPosition = (
    hallId: string,
    doorPosition: SeatingDoorPosition
  ) => {
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) =>
        h.id === hallId ? { ...h, doorPosition } : h
      ),
    }));
  };

  const handleAddHall = () => {
    setState((prev) => {
      const num = prev.halls.length + 1;
      const newHall = {
        id: `hall_${Date.now()}_${num}`,
        name: `${copy.hallPrefix} ${formatNum(num)}`,
        rows: 4,
        columns: 4,
        doorPosition: 'right' as SeatingDoorPosition,
      };
      return {
        ...prev,
        halls: [...prev.halls, newHall],
        activeHallId: newHall.id,
        selectedHallIds: Array.from(new Set([...(prev.selectedHallIds ?? [prev.activeHallId]), newHall.id])),
      };
    });
  };

  const handleImportHalls = () => {
    const shared = loadSharedSchoolSetup(lang);
    if (shared.halls && shared.halls.length > 0) {
      const normalizedHalls = shared.halls.map((h) => ({
        ...h,
        doorPosition: h.doorPosition ?? ('right' as SeatingDoorPosition),
      }));
      setState((prev) => ({
        ...prev,
        halls: normalizedHalls,
        activeHallId: normalizedHalls[0].id,
        placements: sanitizePlacements(prev.placements, prev.students, normalizedHalls),
      }));
    }
  };

  const handleImportHeader = () => {
    const shared = loadSharedSchoolSetup(lang);
    setState((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        ...(shared.header ?? {}),
      },
      logo: shared.logo ?? prev.logo,
    }));
  };

  const handleSelectTheme = (themeId: ExamFormPrintTheme) => {
    setState((prev) => ({
      ...prev,
      printTheme: themeId,
      colorSettings: {
        ...createDefaultSeatingColors(themeId),
        useCustomColors: prev.colorSettings.useCustomColors,
      },
    }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      if (!result) return;
      setState((prev) => ({
        ...prev,
        logo: {
          dataUrl: result,
          show: true,
          position: prev.logo?.position ?? 'right',
          size: prev.logo?.size ?? 56,
        },
      }));
    };
    reader.onerror = () => {
      // Ignore failed file read cleanly
    };
    reader.readAsDataURL(file);
  };

  const waitForUnscaledLayout = () =>
    new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

  const handleExportPdf = async () => {
    if (!sheetRef.current || isExportingPdf) return;
    setModalCell(null);
    setSwapCell(null);
    setIsExportingPdf(true);
    const fmt = state.paperSize ?? 'a4';
    try {
      await waitForUnscaledLayout();
      await exportElementAsPdf(
        sheetRef.current,
        `student-seating-${fmt}-${Date.now()}.pdf`,
        { format: fmt, orientation: state.orientation, marginMm: 7 }
      );
    } catch {
      // Handled gracefully without throwing an unhandled rejection
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportPng = async () => {
    if (!sheetRef.current || isExportingPng) return;
    setModalCell(null);
    setSwapCell(null);
    setIsExportingPng(true);
    const fmt = state.paperSize ?? 'a4';
    try {
      await waitForUnscaledLayout();
      const sheets = Array.from(
        sheetRef.current.querySelectorAll<HTMLElement>('.print-only-sheet')
      );
      const target =
        sheets.length === 1 ? sheets[0] : sheetRef.current;
      const ratio = fmt === 'a3' ? 2.0 : 2.6;
      await exportElementAsPng(
        target,
        `student-seating-${fmt}-${Date.now()}.png`,
        ratio
      );
    } catch {
      // Handled gracefully without throwing an unhandled rejection
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `student-seating-backup-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      setState(normalizeStudentSeatingState(JSON.parse(text), lang));
    } catch {
      // ignore invalid json
    }
  };

  const activePalette = getPresetFormPalette(state.printTheme);
  const activeHallCapacity = activeHall
    ? getHallActiveCapacity(activeHall)
    : 0;

  return (
    <div
      dir={dir}
      className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-8 py-4 space-y-4 print:max-w-none print:p-0 print:m-0 print:space-y-0"
    >
      {/* Compact Header Strip */}
      <section className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <h1 className="font-naskh text-base sm:text-lg font-bold text-slate-900">
          {copy.pageTitle}
        </h1>
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold text-slate-600 tabular-nums">
          <span>
            {copy.totalLabel}: <strong className="text-slate-950">{formatNum(state.students.length)}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {copy.seatedLabel}:{' '}
            <strong className="text-emerald-700">
              {formatNum(state.students.length - remainingStudents.length)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {copy.remainingLabel}:{' '}
            <strong className={remainingStudents.length > 0 ? 'text-amber-700' : 'text-emerald-700'}>
              {formatNum(remainingStudents.length)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {copy.capacityLabel}: <strong className="text-indigo-700">{formatNum(totalCapacity)}</strong>
          </span>
          {Object.keys(state.placements).length > 0 && (
            <button
              type="button"
              disabled={isPreparingCopy}
              onClick={handleCopyStudentLink}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors disabled:opacity-60 ${
                copiedStudentLink
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
              }`}
            >
              {copiedStudentLink ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    {lang === 'en'
                      ? 'Link Copied'
                      : lang === 'ar'
                      ? 'تم نسخ الرابط'
                      : 'لینک کۆپی کرا'}
                  </span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>
                    {isPreparingCopy
                      ? lang === 'en'
                        ? 'Preparing link...'
                        : lang === 'ar'
                        ? 'جاري تجهيز الرابط...'
                        : 'ئامادەکردنی لینک...'
                      : lang === 'en'
                      ? 'Copy Student Link'
                      : lang === 'ar'
                      ? 'نسخ رابط الطالب'
                      : 'کۆپی لینکی خوێندکاران'}
                  </span>
                </>
              )}
            </button>
          )}
          {onOpenStudentMode && (
            <button
              type="button"
              onClick={onOpenStudentMode}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 hover:bg-teal-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5" />
              <span>
                {lang === 'en'
                  ? 'Student View (?student)'
                  : lang === 'ar'
                  ? 'صفحة الطالب (?student)'
                  : 'پەڕەی خوێندکاران (?student)'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setWorkspaceView((prev) => (prev === 'report' ? 'chart' : 'report'))
            }
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              workspaceView === 'report'
                ? 'border-indigo-700 bg-indigo-700 text-white'
                : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>
              {lang === 'en'
                ? 'Halls & Grades Report'
                : lang === 'ar'
                ? 'تقرير القاعات والمراحل'
                : lang === 'badini'
                ? 'راپۆرتا هۆڵ و قۆناغان'
                : 'ڕاپۆرتی هۆڵ و قۆناغ و گرووپ'}
            </span>
          </button>
        </div>
        {usedFallbackLongLink && (
          <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
            {lang === 'en'
              ? 'Sign in with Google to get a short 1-line link; direct long link was copied instead.'
              : lang === 'ar'
              ? 'سجّل الدخول بحساب Google للحصول على رابط قصير من سطر واحد.'
              : 'بۆ لینکێکی کورتی یەک دێڕی، لە پەنجەرەی Google بچۆ ژوورەوە و دووبارە کۆپی بکە.'}
          </p>
        )}
        {manualCopyOpen && shareLookupUrl && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <input
              ref={manualCopyInputRef}
              type="text"
              readOnly
              dir="ltr"
              value={shareLookupUrl}
              onFocus={(e) => e.currentTarget.select()}
              onClick={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 select-all focus:outline-none"
            />
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextToClipboard(shareLookupUrl);
                if (ok) {
                  setCopiedStudentLink(true);
                  setManualCopyOpen(false);
                }
              }}
              className="inline-flex items-center gap-1 rounded-md bg-[#0f1e38] px-2.5 py-1 text-xs font-bold text-white cursor-pointer shrink-0"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{lang === 'en' ? 'Copy' : lang === 'ar' ? 'نسخ' : 'کۆپی'}</span>
            </button>
            <button
              type="button"
              onClick={() => setManualCopyOpen(false)}
              className="rounded-md px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-200 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}
      </section>

      {/* Main 2-Column Simple Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start print:block">
        {/* LEFT PANEL: ONLY 2 CLEAN TABS */}
        <aside className="no-print xl:col-span-4 space-y-3">
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'students'
                  ? 'bg-[#0f1e38] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.tabStudents}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-[#0f1e38] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Palette className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.tabSettings}</span>
            </button>
          </div>

          {/* TAB 1: STUDENTS & REMAINING LIST */}
          {activeTab === 'students' && (
            <div className="space-y-3">
              {/* Simple Add Student Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {copy.gradeLabel}
                    </label>
                    <input
                      type="text"
                      list="seating-grade-presets"
                      value={entryGrade}
                      onChange={(e) => setEntryGrade(e.target.value)}
                      placeholder={copy.gradePlaceholder}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    />
                    <datalist id="seating-grade-presets">
                      {gradeDatalistOptions.map((g) => (
                        <option key={g} value={g} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {copy.branchLabel}
                    </label>
                    <input
                      type="text"
                      list="seating-branch-presets"
                      value={entryBranch}
                      onChange={(e) => setEntryBranch(e.target.value)}
                      placeholder={copy.branchPlaceholder}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                    />
                    <datalist id="seating-branch-presets">
                      {branchDatalistOptions.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <form onSubmit={handleAddSingleStudent} className="flex gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={copy.studentNamePlaceholder}
                    className="flex-1 min-w-0 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newName.trim()}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>{copy.addStudentBtn}</span>
                  </button>
                </form>

                {duplicateNotice && (
                  <div className="text-[11px] font-semibold text-amber-700">
                    {copy.duplicateWarning}
                  </div>
                )}

                {/* Collapsible Bulk Import */}
                <div className="border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkBox((v) => !v)}
                    className="w-full flex items-center justify-between text-xs font-semibold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                  >
                    <span>{copy.bulkToggleLabel}</span>
                    {showBulkBox ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </button>

                  {showBulkBox && (
                    <div className="mt-2 space-y-2">
                      <p className="text-[11px] text-slate-500">{copy.bulkHint}</p>
                      <textarea
                        rows={3}
                        value={bulkText}
                        onChange={(e) => setBulkText(e.target.value)}
                        placeholder={copy.bulkPlaceholder}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handleBulkAdd}
                          disabled={!bulkText.trim()}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>{copy.bulkAddBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => bulkFileRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          <Upload className="h-3 w-3" />
                          <span>{copy.importFileBtn}</span>
                        </button>
                        <input
                          ref={bulkFileRef}
                          type="file"
                          accept=".csv,.txt,.tsv"
                          onChange={handleBulkFileImport}
                          className="hidden"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Clean Remaining & Roster Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setRosterView('remaining')}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                        rosterView === 'remaining'
                          ? 'bg-white text-amber-800 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {copy.filterRemainingOnly} ({formatNum(remainingStudents.length)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setRosterView('all')}
                      className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                        rosterView === 'all'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {copy.filterAllStudents} ({formatNum(state.students.length)})
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {!confirmClearAll ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        disabled={state.students.length === 0}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                      >
                        {copy.clearAllBtn}
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setState((prev) => ({ ...prev, students: [], placements: {} }));
                            setConfirmClearAll(false);
                          }}
                          className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          {copy.confirmBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-600 cursor-pointer"
                        >
                          {copy.cancelBtn}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Search + Grade + Branch */}
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="relative">
                    <Search className="h-3 w-3 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2 pointer-events-none" />
                    <input
                      type="text"
                      value={rosterSearch}
                      onChange={(e) => setRosterSearch(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      className="w-full rounded-lg border border-slate-300 ps-6 pe-2 py-1.5 text-[11px] focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={rosterGradeFilter}
                    onChange={(e) => {
                      setRosterGradeFilter(e.target.value);
                      setRosterBranchFilter('__all__');
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-1.5 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    <option value="__all__">{copy.allGrades}</option>
                    {distinctGrades.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={rosterBranchFilter}
                    onChange={(e) => setRosterBranchFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-1.5 py-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    <option value="__all__">{copy.allBranches}</option>
                    {rosterBranches.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.label} ({formatNum(b.count)})
                      </option>
                    ))}
                  </select>
                </div>

                {/* List */}
                <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {filteredRosterStudents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      {rosterView === 'remaining' && state.students.length > 0
                        ? copy.noRemainingMsg
                        : copy.noStudentsMsg}
                    </div>
                  ) : (
                    filteredRosterStudents.map((stu, idx) => {
                      const loc = studentLocationMap.get(stu.id);
                      return (
                        <div
                          key={stu.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 bg-white hover:bg-slate-50"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-5 text-center text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                              {formatNum(idx + 1)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">
                                {stu.fullName}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {stu.grade || copy.noGradeLabel}
                                {stu.branch ? ` · ${stu.branch}` : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {loc ? (
                              <span className="text-[11px] font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                                {loc.hallName} #{formatNum(loc.deskNum)}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handlePlaceStudentInNextEmpty(stu.id)}
                                className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                {copy.placeNextEmptyBtn}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => {
                                  const nextPlacements = { ...prev.placements };
                                  for (const [k, v] of Object.entries(nextPlacements)) {
                                    if (v === stu.id) delete nextPlacements[k];
                                  }
                                  return {
                                    ...prev,
                                    students: prev.students.filter((item) => item.id !== stu.id),
                                    placements: nextPlacements,
                                  };
                                })
                              }
                              aria-label="Delete"
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HEADER, LOGO, COLORS & A4 SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-3">
              {/* Header & Logo */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xs font-bold text-slate-900">{copy.headerTitle}</h2>
                  <button
                    type="button"
                    onClick={handleImportHeader}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>{copy.importHeaderBtn}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.directorateLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.directorate}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, directorate: e.target.value },
                        }))
                      }
                      placeholder={lang === 'ckb' ? 'بەڕێوەبەرێتی پەروەردەی ........' : undefined}
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.schoolNameLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.schoolName}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, schoolName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.examCycleLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.examCycle}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, examCycle: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.academicYearLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.academicYear}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, academicYear: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.principalLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.principalName}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, principalName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.committeeChairLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.committeeChairName}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, committeeChairName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                      {copy.noteLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.subHeaderNote}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, subHeaderNote: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2 py-1 text-xs"
                    />
                  </div>
                </div>

                {/* Compact Logo */}
                <div className="border-t border-slate-100 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">{copy.logoTitle}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        <Upload className="h-3 w-3" />
                        <span>{copy.uploadLogoBtn}</span>
                      </button>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      {state.logo?.dataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              logo: { ...prev.logo, dataUrl: null },
                            }))
                          }
                          className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 cursor-pointer"
                        >
                          {copy.removeLogoBtn}
                        </button>
                      )}
                    </div>
                  </div>

                  {state.logo?.dataUrl && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={state.logo.show}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                logo: { ...prev.logo, show: e.target.checked },
                              }))
                            }
                          />
                          <span>{copy.showLogoLabel}</span>
                        </label>
                        <div className="flex items-center gap-1">
                          {(
                            [
                              { id: 'right', label: copy.posRight },
                              { id: 'center', label: copy.posCenter },
                              { id: 'both', label: copy.posBoth },
                            ] as Array<{ id: ExamFormLogoPosition; label: string }>
                          ).map((pos) => (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  logo: { ...prev.logo, position: pos.id },
                                }))
                              }
                              className={`rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                                state.logo.position === pos.id
                                  ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                                  : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {pos.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <LogoSizeControl
                        label={copy.logoSizeLabel}
                        value={state.logo.size}
                        min={24}
                        max={140}
                        defaultSize={56}
                        onChange={(size) =>
                          setState((prev) => ({
                            ...prev,
                            logo: { ...prev.logo, size },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Colors, Fonts & A4 Page */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                <h2 className="text-xs font-bold text-slate-900">{copy.designThemeTitle}</h2>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-600">
                    {copy.themeLabel} ({activePalette.primary})
                  </span>
                  <div className="flex items-center gap-1.5">
                    {THEME_SWATCHES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => handleSelectTheme(sw.id)}
                        aria-label={sw.id}
                        className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                          state.printTheme === sw.id
                            ? 'border-amber-400 scale-110'
                            : 'border-slate-200'
                        }`}
                        style={{ backgroundColor: sw.swatch }}
                      />
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.colorSettings.useCustomColors}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        colorSettings: {
                          ...prev.colorSettings,
                          useCustomColors: e.target.checked,
                        },
                      }))
                    }
                  />
                  <span>{copy.useCustomColorsLabel}</span>
                </label>

                {state.colorSettings.useCustomColors && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      Object.keys(copy.colorLabels) as Array<
                        keyof Omit<SeatingColorSettings, 'useCustomColors'>
                      >
                    ).map((key) => (
                      <label
                        key={key}
                        className="flex items-center justify-between gap-1 rounded border border-slate-200 px-1.5 py-1 text-[10px] font-semibold text-slate-700"
                      >
                        <span className="truncate">{copy.colorLabels[key]}</span>
                        <input
                          type="color"
                          value={state.colorSettings[key]}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              colorSettings: {
                                ...prev.colorSettings,
                                [key]: e.target.value,
                              },
                            }))
                          }
                          className="h-4 w-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                  {(['a4', 'a3'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, paperSize: sz }))}
                      className={`rounded-lg border px-2 py-1 text-xs font-bold cursor-pointer ${
                        (state.paperSize ?? 'a4') === sz
                          ? 'border-[#0f1e38] bg-[#0f1e38] text-white'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {sz.toUpperCase()} ({sz === 'a3' ? '297×420' : '210×297'})
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(['landscape', 'portrait'] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, orientation: ori }))}
                      className={`rounded-lg border px-2 py-1 text-xs font-semibold cursor-pointer ${
                        state.orientation === ori
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                          : 'border-slate-200 text-slate-700'
                      }`}
                    >
                      {ori === 'landscape' ? copy.landscape : copy.portrait}
                    </button>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <FontSizeControl
                    variant="panel"
                    label={copy.fontSizeLabel}
                    min={8}
                    max={22}
                    step={0.5}
                    value={state.fontSize}
                    onChange={(fontSize) =>
                      setState((prev) => ({
                        ...prev,
                        fontSize,
                      }))
                    }
                  />
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-0.5 tabular-nums">
                      {copy.cellPaddingLabel}: {formatNum(state.cellPadding)}px
                    </label>
                    <input
                      type="range"
                      min={4}
                      max={18}
                      value={state.cellPadding}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          cellPadding: Number(e.target.value),
                        }))
                      }
                      className="w-full cursor-pointer"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.colorByGrade !== false}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        colorByGrade: e.target.checked,
                      }))
                    }
                  />
                  <span>{copy.colorByGradeLabel}</span>
                </label>

                <div className="border-t border-slate-100 pt-2">
                  <FontPickerControl
                    value={state.fontFamily}
                    onChange={(fontFamily) => setState((prev) => ({ ...prev, fontFamily }))}
                    variant="compact"
                  />
                </div>
              </div>

              {/* Backup */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">{copy.backupTitle}</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <FileJson className="h-3 w-3" />
                      <span>{copy.exportJsonBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => jsonInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Upload className="h-3 w-3" />
                      <span>{copy.importJsonBtn}</span>
                    </button>
                    <input
                      ref={jsonInputRef}
                      type="file"
                      accept=".json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                    {!confirmReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{copy.resetDefaultsBtn}</span>
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setState(createInitialStudentSeatingState(lang));
                            setConfirmReset(false);
                          }}
                          className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                        >
                          {copy.confirmBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-600 cursor-pointer"
                        >
                          {copy.cancelBtn}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT PANEL: VIEW SWITCHER + LIVE A4 / A3 SHEET OR HALLS/GRADES REPORT */}
        <section className="xl:col-span-8 space-y-3 print:w-full print:space-y-0">
          <div className="no-print flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
            <button
              type="button"
              onClick={() => setWorkspaceView('chart')}
              className={`flex-1 min-w-[160px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                workspaceView === 'chart'
                  ? 'bg-[#0f1e38] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
              <span>
                {lang === 'en'
                  ? 'Seating Map (Halls)'
                  : lang === 'ar'
                  ? 'مخطط توزيع القاعات'
                  : lang === 'badini'
                  ? 'نەخشێ دابەشکرنا هۆلان'
                  : 'نەخشەی دابەشکردنی هۆڵەکان'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceView('report')}
              className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                workspaceView === 'report'
                  ? 'bg-indigo-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-900'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 shrink-0" />
              <span>
                {lang === 'en'
                  ? 'Halls, Grades & Branches Report'
                  : lang === 'ar'
                  ? 'تقرير القاعات والمراحل والفروع'
                  : lang === 'badini'
                  ? 'راپۆرتا هۆڵ و قۆناغ و گرووپان'
                  : 'ڕاپۆرتی هۆڵ و قۆناغ و گرووپەکان'}
              </span>
            </button>
          </div>

          {workspaceView === 'report' ? (
            <HallStageReportView
              state={state}
              onChangeOrientation={(orientation) =>
                setState((prev) => ({ ...prev, orientation }))
              }
              onChangePaperSize={(paperSize) =>
                setState((prev) => ({ ...prev, paperSize }))
              }
              onChangeFontSize={(fontSize) =>
                setState((prev) => ({ ...prev, fontSize }))
              }
            />
          ) : (
            <>
          <div className="no-print rounded-xl border border-slate-200 bg-white p-3 space-y-3">
            {/* Row 1: Halls Switcher + Active Hall Rows/Columns Steppers (+/-) */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {state.halls.map((h) => {
                  const active = h.id === state.activeHallId;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          activeHallId: h.id,
                        }))
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {h.name} ({formatNum(h.rows)}×{formatNum(h.columns)})
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleAddHall}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{copy.addHallBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleImportHalls}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="h-3 w-3" />
                  <span>{copy.importHallsBtn}</span>
                </button>
              </div>

              {/* Active Hall Name + Rows/Cols +/- */}
              {activeHall && (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeHall.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setState((prev) => ({
                        ...prev,
                        halls: prev.halls.map((h) =>
                          h.id === activeHall.id ? { ...h, name: val } : h
                        ),
                      }));
                    }}
                    className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs font-bold text-slate-900"
                  />

                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                    <span className="text-[11px] font-semibold text-slate-600">
                      {copy.rowsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateHallDimensions(activeHall.id, -1, 0)}
                      disabled={activeHall.rows <= 1}
                      className="rounded border border-slate-300 bg-white p-0.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold tabular-nums">
                      {formatNum(activeHall.rows)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateHallDimensions(activeHall.id, 1, 0)}
                      disabled={activeHall.rows >= 30}
                      className="rounded border border-slate-300 bg-white p-0.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                    <span className="text-[11px] font-semibold text-slate-600">
                      {copy.colsLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateHallDimensions(activeHall.id, 0, -1)}
                      disabled={activeHall.columns <= 1}
                      className="rounded border border-slate-300 bg-white p-0.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-5 text-center text-xs font-bold tabular-nums">
                      {formatNum(activeHall.columns)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateHallDimensions(activeHall.id, 0, 1)}
                      disabled={activeHall.columns >= 10}
                      className="rounded border border-slate-300 bg-white p-0.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <span className="text-[11px] font-bold text-indigo-700 tabular-nums">
                    {formatNum(activeHallCapacity)} {copy.seatsWord}
                  </span>

                  {(activeHall.disabledSlots?.length ?? 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => handleRestoreAllDesks(activeHall.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="h-3 w-3 shrink-0" />
                      <span>
                        {copy.restoreAllDesksBtn} ({formatNum(activeHall.disabledSlots?.length ?? 0)})
                      </span>
                    </button>
                  )}

                  <div className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 px-1.5 py-0.5">
                    <DoorOpen className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <span className="text-[11px] font-semibold text-amber-900">
                      {copy.doorLabel}:
                    </span>
                    {(
                      [
                        { id: 'right', label: copy.doorRight },
                        { id: 'center', label: copy.doorCenter },
                        { id: 'left', label: copy.doorLeft },
                        { id: 'none', label: copy.doorNone },
                      ] as Array<{ id: SeatingDoorPosition; label: string }>
                    ).map((opt) => {
                      const isActiveDoor =
                        (activeHall.doorPosition ?? 'right') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            handleUpdateHallDoorPosition(activeHall.id, opt.id)
                          }
                          className={`rounded px-1.5 py-0.5 text-[11px] font-bold cursor-pointer transition-colors ${
                            isActiveDoor
                              ? 'bg-amber-600 text-white'
                              : 'text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {state.halls.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => {
                          if (prev.halls.length <= 1) return prev;
                          const nextHalls = prev.halls.filter(
                            (h) => h.id !== activeHall.id
                          );
                          const nextSelected = (prev.selectedHallIds ?? []).filter(
                            (id) => id !== activeHall.id
                          );
                          return {
                            ...prev,
                            halls: nextHalls,
                            activeHallId: nextHalls[0].id,
                            selectedHallIds:
                              nextSelected.length > 0 ? nextSelected : [nextHalls[0].id],
                            placements: sanitizePlacements(
                              prev.placements,
                              prev.students,
                              nextHalls
                            ),
                          };
                        })
                      }
                      aria-label="Delete hall"
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Row 2: One-Line Smart Distribution + Anti-Cheat */}
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
              <select
                value={distGradeFilter}
                onChange={(e) => {
                  setDistGradeFilter(e.target.value);
                  setDistBranchFilter('__all__');
                }}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <option value="__all__">{copy.allGrades}</option>
                {distinctGrades.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.label}
                  </option>
                ))}
              </select>

              <select
                value={distBranchFilter}
                onChange={(e) => setDistBranchFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <option value="__all__">{copy.allBranches}</option>
                {distBranches.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label} ({formatNum(b.count)})
                  </option>
                ))}
              </select>

              <select
                value={distTargetScope}
                onChange={(e) =>
                  setDistTargetScope(e.target.value as 'active' | 'all')
                }
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <option value="all">{copy.targetAllHalls}</option>
                <option value="active">{copy.targetActiveHall}</option>
              </select>

              <button
                type="button"
                onClick={() => handleDistribute('sequential')}
                disabled={remainingStudents.length === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ListOrdered className="h-3.5 w-3.5" />
                <span>{copy.distSequentialBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => handleDistribute('random')}
                disabled={remainingStudents.length === 0}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>{copy.distRandomBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => handleClearHallPlacements(state.activeHallId)}
                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copy.clearHallSeatsBtn}
              </button>

              <button
                type="button"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent('zend-open-module', {
                      detail: { module: 'conflict-solver', solverTab: 'seating' },
                    })
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wand2 className="h-3.5 w-3.5 shrink-0" />
                <span>{t.shell.nav.conflictSolver}</span>
              </button>

              <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer ms-auto">
                <input
                  type="checkbox"
                  checked={state.avoidSameGradeAdjacent}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      avoidSameGradeAdjacent: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>{copy.avoidSameGradeLabel}</span>
              </label>
            </div>

            {/* Row 3: Print & Export + A4/A3 Size + Single/All Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setModalCell(null);
                    setSwapCell(null);
                    triggerPrintWithPdfFallback(() => {
                      void handleExportPdf();
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>
                    {copy.printBtn} {(state.paperSize ?? 'a4').toUpperCase()}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>
                    {isExportingPdf
                      ? '...'
                      : `${copy.exportPdfBtn} ${(state.paperSize ?? 'a4').toUpperCase()}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPng}
                  disabled={isExportingPng}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{isExportingPng ? '...' : copy.exportPngBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportStudentSeatingExcel(state, lang)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>{copy.exportExcelBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportStudentSeatingCsv(state, lang)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>{copy.exportCsvBtn}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <FontSizeControl
                  variant="compact"
                  min={8}
                  max={22}
                  step={0.5}
                  value={state.fontSize}
                  onChange={(fontSize) => setState((prev) => ({ ...prev, fontSize }))}
                />

                {/* Quick A4 / A3 Paper Size Toggle */}
                <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
                  {(['a4', 'a3'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, paperSize: sz }))}
                      className={`px-2 py-1 text-[11px] font-bold rounded-md cursor-pointer whitespace-nowrap ${
                        (state.paperSize ?? 'a4') === sz
                          ? 'bg-[#0f1e38] text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {sz.toUpperCase()}
                    </button>
                  ))}
                </div>

                {/* Quick Orientation Toggle */}
                <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
                  {(['landscape', 'portrait'] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, orientation: ori }))}
                      className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                        state.orientation === ori
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {ori === 'landscape' ? copy.landscape : copy.portrait}
                    </button>
                  ))}
                </div>

                {/* Single / Selected / All Halls Toggle */}
                {(() => {
                  const hallScopeMode = resolveSeatingHallScope(state);
                  const resolvedCount = resolveSelectedHalls(state).length;
                  const setScopeMode = (mode: SeatingHallScopeMode) => {
                    setState((prev) => {
                      const prevIds = prev.selectedHallIds ?? [];
                      const validPrev = prevIds.filter((id) =>
                        prev.halls.some((h) => h.id === id)
                      );
                      return {
                        ...prev,
                        hallSelectionMode: mode,
                        printAllHalls: mode === 'all',
                        selectedHallIds:
                          validPrev.length > 0
                            ? validPrev
                            : [prev.activeHallId || prev.halls[0]?.id].filter(Boolean),
                      };
                    });
                  };
                  return (
                    <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setScopeMode('single')}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                          hallScopeMode === 'single'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        {copy.printSingleHall}
                      </button>
                      <button
                        type="button"
                        onClick={() => setScopeMode('selected')}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap tabular-nums ${
                          hallScopeMode === 'selected'
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        {copy.printSelectedHalls}
                        {hallScopeMode === 'selected'
                          ? ` (${formatNum(resolvedCount)}/${formatNum(state.halls.length)})`
                          : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => setScopeMode('all')}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                          hallScopeMode === 'all'
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600'
                        }`}
                      >
                        {copy.printAllHalls}
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Custom Multi-Hall Selection Chips (when 'selected' scope is active) */}
            {resolveSeatingHallScope(state) === 'selected' && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2.5 py-2">
                <span className="text-[11px] font-bold text-indigo-950 me-1">
                  {copy.selectedHallsHint}
                </span>
                {state.halls.map((h) => {
                  const selectedSet = new Set(
                    state.selectedHallIds && state.selectedHallIds.length > 0
                      ? state.selectedHallIds
                      : [state.activeHallId]
                  );
                  const isPicked = selectedSet.has(h.id);
                  return (
                    <button
                      key={`pick_${h.id}`}
                      type="button"
                      onClick={() => {
                        setState((prev) => {
                          const cur = new Set(
                            prev.selectedHallIds && prev.selectedHallIds.length > 0
                              ? prev.selectedHallIds
                              : [prev.activeHallId]
                          );
                          if (cur.has(h.id)) {
                            if (cur.size <= 1) return prev;
                            cur.delete(h.id);
                          } else {
                            cur.add(h.id);
                          }
                          return {
                            ...prev,
                            hallSelectionMode: 'selected',
                            printAllHalls: false,
                            selectedHallIds: Array.from(cur),
                          };
                        });
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                        isPicked
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'border border-slate-300 bg-white text-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      {isPicked && <Check className="h-3 w-3 shrink-0" />}
                      <span>{h.name}</span>
                    </button>
                  );
                })}
                {state.halls.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        hallSelectionMode: 'selected',
                        printAllHalls: false,
                        selectedHallIds: prev.halls.map((h) => h.id),
                      }))
                    }
                    className="ms-auto rounded-md border border-indigo-300 bg-white px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer whitespace-nowrap"
                  >
                    {copy.selectAllShort}
                  </button>
                )}
              </div>
            )}

            {/* Subtle Swap / Click Hint */}
            {swapCellMeta ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs text-indigo-950">
                <div className="flex items-center gap-1.5 font-bold tabular-nums">
                  <Shuffle className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span>{copy.swapPrompt}</span>
                  <span className="text-indigo-700">
                    {swapCellMeta.hall.name} · {copy.rowsLabel} {formatNum(swapCellMeta.row)} · {copy.colsLabel}{' '}
                    {formatNum(swapCellMeta.column)} · #{formatNum(swapCellMeta.deskNum)}
                    {swapCellMeta.student ? ` (${swapCellMeta.student.fullName})` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapCell(null)}
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {copy.cancelSwapBtn}
                </button>
              </div>
            ) : (
              <div className="text-[11px] text-slate-500">{copy.clickHint}</div>
            )}
          </div>

          <div
            ref={previewFrameRef}
            className="rounded-xl border border-slate-200 bg-slate-200/70 p-2 sm:p-4 overflow-x-auto print:border-none print:bg-transparent print:p-0 print:overflow-visible"
          >
            <div
              dir="ltr"
              className="print-reset-scale mx-auto relative"
              style={{
                width: `${Math.round(baseSheetWidth * activePreviewScale)}px`,
                height:
                  activePreviewScale < 1 && sheetNaturalHeight > 0
                    ? `${Math.ceil(sheetNaturalHeight * activePreviewScale)}px`
                    : undefined,
              }}
            >
              <div
                className="print-reset-scale"
                style={
                  activePreviewScale < 1
                    ? {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: `${baseSheetWidth}px`,
                        transform: `scale(${activePreviewScale})`,
                        transformOrigin: 'top left',
                      }
                    : {
                        width: `${baseSheetWidth}px`,
                      }
                }
              >
                <StudentSeatingSheet
                  state={state}
                  sheetRef={sheetRef}
                  selectedCell={swapCell ?? modalCell}
                  onCellClick={handleCellClick}
                  onRemoveFromCell={handleRemoveFromCell}
                  onDeleteDesk={handleDeleteDesk}
                  onRestoreDesk={handleRestoreDesk}
                  onSwapOrMoveCells={handleSwapOrMoveCells}
                />
              </div>
            </div>
          </div>
            </>
          )}
        </section>
      </div>

      {/* SIMPLE 1-CARD CELL PICKER MODAL (2 Dropdowns: Grade & Branch -> Instant Student List) */}
      {modalCell && modalCellMeta && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-3 sm:p-4 backdrop-blur-[1px]"
          onClick={() => setModalCell(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.modalTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[85vh] flex flex-col rounded-xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 tabular-nums">
                  {modalCellMeta.hall.name} · {copy.rowsLabel} {formatNum(modalCellMeta.row)} · {copy.colsLabel}{' '}
                  {formatNum(modalCellMeta.column)} · {copy.deskWord} #{formatNum(modalCellMeta.deskNum)}
                </h2>
                {modalCellMeta.student && (
                  <div className="text-xs text-slate-600 mt-0.5">
                    {modalCellMeta.student.fullName}
                    {modalCellMeta.student.grade ? ` (${modalCellMeta.student.grade})` : ''}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {modalCellMeta.student && (
                  <button
                    type="button"
                    onClick={() => {
                      handleRemoveFromCell(modalCell.hallId, modalCell.slotIndex);
                      setModalCell(null);
                    }}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                  >
                    {copy.removeToRemainingBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSwapCell(modalCell);
                    setModalCell(null);
                  }}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                >
                  {copy.swapWithAnotherBtn}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDeleteDesk(modalCell.hallId, modalCell.slotIndex)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{copy.deleteDeskBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalCell(null)}
                  aria-label={copy.closeBtn}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 2 Clean Dropdowns: Grade + Branch + Search */}
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {copy.gradeLabel}
                  </label>
                  <select
                    value={modalGradeFilter || '__all__'}
                    onChange={(e) => handleModalGradeChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="__all__">
                      {copy.allGrades} ({formatNum(remainingStudents.length)})
                    </option>
                    {modalGrades.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.label} ({formatNum(g.remaining)} / {formatNum(g.total)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {copy.branchLabel}
                  </label>
                  <select
                    value={modalBranchFilter || '__all__'}
                    onChange={(e) => setModalBranchFilter(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="__all__">{copy.allBranches}</option>
                    {modalBranches.map((b) => (
                      <option key={b.key} value={b.key}>
                        {b.label} ({formatNum(b.remaining)} / {formatNum(b.total)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={modalSearch}
                  onChange={(e) => setModalSearch(e.target.value)}
                  placeholder={copy.modalSearchPlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white ps-8 pe-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Direct Remaining Students List */}
            <div className="flex-1 overflow-y-auto p-3">
              {modalRemainingStudents.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  {remainingStudents.length === 0 ? copy.noRemainingMsg : copy.noStudentsMsg}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {modalRemainingStudents.map((stu, idx) => (
                    <button
                      key={stu.id}
                      type="button"
                      onClick={() => handleAssignRemainingToModalCell(stu.id)}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2 text-start bg-white hover:bg-indigo-50 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 text-center text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                          {formatNum(idx + 1)}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {stu.fullName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {stu.grade || copy.noGradeLabel}
                            {stu.branch ? ` · ${stu.branch}` : ''}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-indigo-700 shrink-0">
                        + {copy.placeNextEmptyBtn}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
