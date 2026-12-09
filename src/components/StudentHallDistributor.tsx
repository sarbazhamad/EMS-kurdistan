import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileDown,
  FileJson,
  FileSpreadsheet,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  LayoutGrid,
  ListChecks,
  Lock,
  MousePointerClick,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Shuffle,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  buildTsvText,
  buildWordExcelClipboardHtml,
  computeStudentDistribution,
  createInitialStudentDistributionState,
  createSampleStudents,
  exportStudentSeatingCsv,
  exportStudentSeatingExcel,
  formatGradeSectionLabel,
  loadImportableSchoolHeaderAndHalls,
  normalizeGradeKey,
  normalizeStudentDistributionState,
  normalizeStudentName,
  parseBulkStudentsText,
} from '../data/studentDistributionEngine';
import { AppLanguage } from '../i18n/types';
import { ExamFormLogoPosition, ExamFormPrintTheme } from '../types/examForms';
import {
  AssignedSeat,
  BenchMode,
  DeskNumberingMode,
  DistributionMode,
  ExternalPlacementMode,
  GenderSeparationMode,
  HallTargetGroup,
  SeatingPrintView,
  StudentDistributionState,
  StudentEntry,
  StudentGender,
} from '../types/studentDistribution';
import { exportElementAsPdf, exportElementAsPng } from '../utils/exportHelpers';
import { LogoSizeControl } from './AnchoredLogo';
import { FontPickerControl } from './FontPickerControl';
import { StudentSeatingSheet } from './StudentSeatingSheet';

const STORAGE_KEY = 'zend_student_seating_v1';

type ConfigTab = 'students' | 'halls' | 'settings';

const THEME_SWATCHES: Array<{ id: ExamFormPrintTheme; swatch: string }> = [
  { id: 'navy-gold', swatch: '#0f1e38' },
  { id: 'lapis-slate', swatch: '#1e3a8a' },
  { id: 'emerald-official', swatch: '#065f46' },
  { id: 'royal-purple', swatch: '#4c1d95' },
  { id: 'formal-bw', swatch: '#334155' },
];

const GRADE_PRESETS: Record<AppLanguage, string[]> = {
  ckb: [
    'حەوتەم',
    'هەشتەم',
    'نۆیەم',
    'دەیەمی زانستی',
    'دەیەمی وێژەیی',
    'یازدەیەمی زانستی',
    'یازدەیەمی وێژەیی',
    'دوازدەیەم',
  ],
  badini: [
    'حەفتێ',
    'هەشتێ',
    'نەھێ',
    'دەھێ زانستی',
    'دەھێ وێژەیی',
    'یازدەھێ زانستی',
    'یازدەھێ وێژەیی',
    'دوازدەھێ',
  ],
  ar: [
    'السابع',
    'الثامن',
    'التاسع',
    'العاشر العلمي',
    'العاشر الأدبي',
    'الحادي عشر العلمي',
    'الحادي عشر الأدبي',
    'الثاني عشر',
  ],
  en: [
    'Grade 7',
    'Grade 8',
    'Grade 9',
    'Grade 10 Science',
    'Grade 10 Literary',
    'Grade 11 Science',
    'Grade 11 Literary',
    'Grade 12',
  ],
};

const SECTION_PRESETS: Record<AppLanguage, string[]> = {
  ckb: ['أ', 'ب', 'ج', 'د', 'هـ', '١', '٢', '٣', '٤'],
  badini: ['أ', 'ب', 'ج', 'د', 'هـ', '١', '٢', '٣', '٤'],
  ar: ['أ', 'ب', 'ج', 'د', 'هـ', '١', '٢', '٣', '٤'],
  en: ['A', 'B', 'C', 'D', 'E', '1', '2', '3', '4'],
};

interface DistributorCopy {
  pageTitle: string;
  pageSubtitle: string;
  tabStudents: string;
  tabHalls: string;
  tabSettings: string;
  totalStudents: string;
  assigned: string;
  capacity: string;
  antiCheatOk: string;
  conflictsNotice: string;
  overflowTitle: string;
  overflowDesc: string;
  autoExpandCapacity: string;
  openAllHallsBtn: string;
  duplicatesFound: string;
  removeDuplicates: string;
  viewMaster: string;
  viewPerHall: string;
  viewSeatMap: string;
  copyWordExcel: string;
  copiedSuccess: string;
  exportExcel: string;
  exportCsv: string;
  printBtn: string;
  exportPdf: string;
  exportPng: string;
  // Section & Category entry
  gradeSectionBuilderTitle: string;
  gradeLabel: string;
  sectionLabel: string;
  gradePlaceholder: string;
  sectionPlaceholder: string;
  genderLabel: string;
  genderAll: string;
  genderUnspecified: string;
  genderMale: string;
  genderFemale: string;
  externalLabel: string;
  externalShort: string;
  existingSectionsLabel: string;
  activeTargetPrefix: string;
  singleAddTitle: string;
  studentNamePlaceholder: string;
  addStudentBtn: string;
  bulkSectionTitle: string;
  bulkHint: string;
  bulkPlaceholder: string;
  appendToSection: string;
  replaceActiveSection: string;
  replaceEntireList: string;
  importCsvFile: string;
  rosterTitle: string;
  searchPlaceholder: string;
  allGrades: string;
  allSections: string;
  allCategories: string;
  filterExternalOnly: string;
  loadSample: string;
  clearAll: string;
  confirmClear: string;
  cancel: string;
  noStudentsMatch: string;
  duplicateTag: string;
  deleteSectionTitle: string;
  // Halls & Rules
  hallsTitle: string;
  importHallsBtn: string;
  addHallBtn: string;
  hallPrefix: string;
  hallNameLabel: string;
  hallRowsLabel: string;
  hallColsLabel: string;
  hallCapLabel: string;
  hallTargetLabel: string;
  targetAll: string;
  targetFemale: string;
  targetMale: string;
  targetExternal: string;
  syncCapToGrid: string;
  gridCalcLabel: string;
  uniformGridLabel: string;
  applyAll: string;
  rulesTitle: string;
  distModeLabel: string;
  modeInterleaved: string;
  modeInterleavedDesc: string;
  modeAlphabetical: string;
  modeAlphabeticalDesc: string;
  modeRandom: string;
  modeRandomDesc: string;
  reshuffleBtn: string;
  avoidSameGradeLabel: string;
  genderSepLabel: string;
  genderSepNone: string;
  genderSepInHall: string;
  externalPlacementLabel: string;
  extAuto: string;
  extFront: string;
  extBack: string;
  deskNumberingLabel: string;
  numPerHall: string;
  numContinuous: string;
  benchModeLabel: string;
  benchSingle: string;
  benchPaired: string;
  // Manual desk placement bar
  manualModeHelp: string;
  selectedDeskLabel: string;
  pickStudentForDesk: string;
  placeOnDeskBtn: string;
  clearSelectionBtn: string;
  pinnedSeatsCount: string;
  clearAllPinsBtn: string;
  emptyDeskWord: string;
  // Settings
  schoolHeaderTitle: string;
  importHeaderBtn: string;
  directorateLabel: string;
  schoolNameLabel: string;
  examTypeLabel: string;
  academicYearLabel: string;
  principalLabel: string;
  committeeNoteLabel: string;
  logoTitle: string;
  uploadLogo: string;
  removeLogo: string;
  showLogo: string;
  logoPosLabel: string;
  posRight: string;
  posCenter: string;
  posBoth: string;
  logoSizeLabel: string;
  printOptionsTitle: string;
  orientationLabel: string;
  portrait: string;
  landscape: string;
  themeLabel: string;
  rowsPerPageLabel: string;
  fontSizeLabel: string;
  showSummaryInPrint: string;
  backupTitle: string;
  exportJson: string;
  importJson: string;
  resetDefaults: string;
  overflowListHeading: string;
}

const COPY: Record<AppLanguage, DistributorCopy> = {
  ckb: {
    pageTitle: 'دابەشکردنی قوتابیان بەسەر هۆڵەکان و دیاریکردنی سەر مێزەکان',
    pageSubtitle:
      'داخڵکردن هۆبە هۆبە، جیاکردنەوەی کوڕ و کچ و دەرەکی، هەڵبژاردنی دەستی سەر مێزەکان، و ئامادەکردن بۆ Word و Excel و چاپی A4',
    tabStudents: 'پۆل و هۆبە و قوتابیان',
    tabHalls: 'هۆڵەکان و جیاکردنەوە',
    tabSettings: 'زانیاری و دیزاینی چاپ',
    totalStudents: 'کۆی قوتابیان',
    assigned: 'دابەشکراو',
    capacity: 'توانای هۆڵەکان',
    antiCheatOk: 'دۆخی گزی: پارێزراو (هیچ دوو قوتابییەکی هەمان پۆل بەدوای یەکدا نین)',
    conflictsNotice: 'تێبینی پۆلە هاوبەشەکان لە تەنیشت یەک',
    overflowTitle: 'هەندێک قوتابی جێیان نەبووەتەوە!',
    overflowDesc: 'قوتابی بەبێ مێز ماونەتەوە (لەبەر کەمی توانا یان تایبەتمەندی هۆڵەکان).',
    autoExpandCapacity: 'فراوانکردنی توانای هۆڵەکان',
    openAllHallsBtn: 'کردنەوەی هۆڵەکان بۆ هەمووان',
    duplicatesFound: 'ناوی دووبارەبوو لە لیستەکەدا دۆزرایەوە',
    removeDuplicates: 'سڕینەوەی دووبارەبووەکان',
    viewMaster: 'خشتەی گشتی (٥ ستوون)',
    viewPerHall: 'لاپەڕەی سەربەخۆی هۆڵەکان',
    viewSeatMap: 'نەخشەی مێزەکان (دەستکاری دەستی)',
    copyWordExcel: 'کۆپیکردن بۆ Word / Excel',
    copiedSuccess: 'کۆپی کرا!',
    exportExcel: 'Excel (.xls)',
    exportCsv: 'CSV',
    printBtn: 'چاپکردن A4',
    exportPdf: 'PDF',
    exportPng: 'وێنە PNG',
    gradeSectionBuilderTitle: 'هەڵبژاردنی پۆل، هۆبە و جۆری خوێندکار',
    gradeLabel: 'پۆل',
    sectionLabel: 'هۆبە',
    gradePlaceholder: 'ناوی پۆل بنووسە یان هەڵبژێرە...',
    sectionPlaceholder: 'هۆبە (أ، ب، ج، ١...)',
    genderLabel: 'ڕەگەز',
    genderAll: 'هەموو',
    genderUnspecified: 'دیارینەکراو',
    genderMale: 'کوڕ',
    genderFemale: 'کچ',
    externalLabel: 'قوتابی دەرەکی',
    externalShort: 'دەرەکی',
    existingSectionsLabel: 'هۆبە تۆمارکراوەکان (کلیک بکە بۆ گۆڕین):',
    activeTargetPrefix: 'ئامانجی ئێستا:',
    singleAddTitle: 'زیادکردنی خوێندکار بۆ ئەم هۆبەیە',
    studentNamePlaceholder: 'ناوی سیانی خوێندکار...',
    addStudentBtn: 'زیادکردن',
    bulkSectionTitle: 'پەیستکردن بە کۆ (لە Excel یان Word)',
    bulkHint:
      'ناوی خوێندکارانی ئەم هۆبەیە یەک لە دوای یەک پەیست بکە (ئەو ڕەگەز و دەرەکییەی سەرەوەیان بۆ دادەنرێت، یان بە Tab بیگەیەنە).',
    bulkPlaceholder:
      'ناوی خوێندکارەکان لێرە دابنێ (هەر دێڕێک ناوێک):\nئارام کەریم محەمەد\nسارا ئازاد عەبدوڵڵا',
    appendToSection: 'زیادکردن بۆ ئەم هۆبەیە',
    replaceActiveSection: 'جێگرتنەوەی تەنها ئەم هۆبەیە',
    replaceEntireList: 'جێگرتنەوەی هەموو لیستەکە',
    importCsvFile: 'هاوردەکردنی فایل (.csv / .txt)',
    rosterTitle: 'قوتابیانی داخڵکراو',
    searchPlaceholder: 'گەڕان بەدوای ناو، پۆل، یان هۆبە...',
    allGrades: 'هەموو پۆلەکان',
    allSections: 'هەموو هۆبەکان',
    allCategories: 'هەموو جۆرەکان',
    filterExternalOnly: 'تەنها دەرەکییەکان',
    loadSample: 'نموونە',
    clearAll: 'سڕینەوەی هەموو',
    confirmClear: 'دڵنیای؟ کلیک بکە',
    cancel: 'پاشگەزبوونەوە',
    noStudentsMatch: 'هیچ قوتابییەک نەدۆزرایەوە.',
    duplicateTag: 'دووبارە',
    deleteSectionTitle: 'سڕینەوەی قوتابیانی ئەم هۆبەیە',
    hallsTitle: 'هۆڵەکان: ڕیز، ستوون، توانا و تایبەتمەندی (کوڕان/کچان/دەرەکی)',
    importHallsBtn: 'هاوردەکردنی هۆڵەکان لە چاودێری',
    addHallBtn: 'هۆڵی نوێ',
    hallPrefix: 'هۆڵی',
    hallNameLabel: 'ناوی هۆڵ',
    hallRowsLabel: 'ڕیز',
    hallColsLabel: 'ستوون',
    hallCapLabel: 'توانای خوێندکار',
    hallTargetLabel: 'تایبەت بە',
    targetAll: 'هەمووان (تێکەڵ)',
    targetFemale: 'تەنها کچان',
    targetMale: 'تەنها کوڕان',
    targetExternal: 'تەنها دەرەکی',
    syncCapToGrid: 'هاوتای ڕیز×ستوون',
    gridCalcLabel: 'مێزەکانی نەخشە',
    uniformGridLabel: 'ڕێکخستنی یەکسان بۆ هەموو هۆڵەکان',
    applyAll: 'جێبەجێکردن',
    rulesTitle: 'یاساکانی دابەشکردن، جیاکردنەوەی کوڕ و کچ و دەرەکی',
    distModeLabel: 'شێوازی دابەشکردن',
    modeInterleaved: 'تێکەڵکردنی پۆلەکان (ڕێگری لە گزی)',
    modeInterleavedDesc:
      'پۆلەکان تێکەڵ دەکات تا دوو قوتابی هەمان پۆل بەدوای یەکدا یان لەسەر یەک مێز نەبن.',
    modeAlphabetical: 'ڕیزکردنی ئەلفوبێیی',
    modeAlphabeticalDesc: 'قوتابیان بە پێی پیتە ئەلفوبێییەکان ڕیز دەکرێن.',
    modeRandom: 'دابەشکردنی هەڕەمەکی',
    modeRandomDesc: 'تێکەڵکردنی هەڕەمەکی بە ژمارەی نهێنی دڵخواز.',
    reshuffleBtn: 'تێکەڵکردنەوەی نوێ',
    avoidSameGradeLabel: 'ڕێگری لە تەنیشت یەکبوونی هەمان پۆل لە کاتی هەڕەمەکیدا',
    genderSepLabel: 'جیاکردنەوەی کوڕ و کچ لە ناو هەمان هۆڵی تێکەڵدا',
    genderSepNone: 'ئاسایی (بە بێ جیاکردنەوە)',
    genderSepInHall: 'بە جیا دابنرێن (کچ لە پێشەوە و کوڕ لە دواوە — بێ تێکەڵبوونی مێز)',
    externalPlacementLabel: 'شوێنی قوتابیانی دەرەکی (لە هۆڵی گشتیدا)',
    extAuto: 'ئاسایی',
    extFront: 'ڕیزەکانی پێشەوە (نزیک چاودێر)',
    extBack: 'ڕیزەکانی دواوە',
    deskNumberingLabel: 'ژمارەدانانی سەر مێز',
    numPerHall: 'لە ١ دەست پێ بکات لە هەر هۆڵێکدا',
    numContinuous: 'ژمارەدانانی بەردەوام بەسەر هەموو هۆڵەکاندا',
    benchModeLabel: 'شێوازی دانیشتنی سەر مێز',
    benchSingle: 'مێزی تاک (١ قوتابی)',
    benchPaired: 'مێزی دووانە (٢ قوتابی هاوتەریب)',
    manualModeHelp:
      'دانانی دەستی لەسەر مێزەکان: کلیک لە مێزێک بکە و پاشان کلیک لە مێزێکی تر بکە بۆ گواستنەوە/ئاڵوگۆڕکردن، یان قوتابییەک هەڵبژێرە بۆ ئەو مێزە.',
    selectedDeskLabel: 'مێزی هەڵبژێردراو:',
    pickStudentForDesk: 'قوتابییەک هەڵبژێرە بۆ دانان لەسەر ئەم مێزە...',
    placeOnDeskBtn: 'دانان لەم مێزە',
    clearSelectionBtn: 'لابردنی هەڵبژاردن',
    pinnedSeatsCount: 'مێزی جێگیرکراوی دەستی',
    clearAllPinsBtn: 'لابردنی هەموو جێگیرکراوەکان',
    emptyDeskWord: 'مێزی بەتاڵ',
    schoolHeaderTitle: 'زانیاری خوێندنگا و تاقیکردنەوە',
    importHeaderBtn: 'هاوردەکردن لە چاودێری / فۆڕمەکان',
    directorateLabel: 'بەڕێوەبەرایەتی پەروەردە',
    schoolNameLabel: 'ناوی خوێندنگا',
    examTypeLabel: 'جۆری تاقیکردنەوە',
    academicYearLabel: 'ساڵی خوێندن',
    principalLabel: 'ناوی بەڕێوەبەر',
    committeeNoteLabel: 'تێبینی ژێر پەڕە (دڵخواز)',
    logoTitle: 'لۆگۆی فەرمی خوێندنگا',
    uploadLogo: 'بارکردنی لۆگۆ',
    removeLogo: 'لادان',
    showLogo: 'پیشاندانی لۆگۆ لە چاپدا',
    logoPosLabel: 'شوێنی لۆگۆ',
    posRight: 'لای ڕاست/سەرەتا',
    posCenter: 'ناوەڕاست',
    posBoth: 'هەردوو لا',
    logoSizeLabel: 'قەبارەی لۆگۆ',
    printOptionsTitle: 'ڕێکخستنی چاپ و کاغەزی A4',
    orientationLabel: 'ئاڕاستەی پەڕە',
    portrait: 'ستوونی (Portrait)',
    landscape: 'ئاسۆیی (Landscape)',
    themeLabel: 'ڕەنگی فۆڕم',
    rowsPerPageLabel: 'ژمارەی ڕیز لە هەر لاپەڕەیەکدا',
    fontSizeLabel: 'قەبارەی نووسینی خشتە',
    showSummaryInPrint: 'پیشاندانی کورتەی ژمارەکان لە سەرەوەی خشتەی چاپ',
    backupTitle: 'پاشەکەوت و گەڕاندنەوە',
    exportJson: 'داگرتنی پاشەکەوت (JSON)',
    importJson: 'گەڕاندنەوەی پاشەکەوت',
    resetDefaults: 'سڕینەوەی گۆڕانکاری و گەڕانەوە',
    overflowListHeading: 'قوتابیانی جێنەماو (بێ مێز):',
  },
  badini: {
    pageTitle: 'دابەشکرنا قوتابیان ل سەر هۆلان و دیارکرنا سەر مێزان',
    pageSubtitle:
      'داخڵکرن هۆبە هۆبە، جوداکرنا کوڕ و کچ و دەرەکیان، هەلبژارتنا دەستی ل سەر مێزان، و چاپا A4',
    tabStudents: 'پۆل و هۆبە و قوتابی',
    tabHalls: 'هۆڵ و جوداکرن',
    tabSettings: 'زانیاری و دیزاینێ چاپێ',
    totalStudents: 'کۆیا قوتابیان',
    assigned: 'دابەشکری',
    capacity: 'شیانا هۆلان',
    antiCheatOk: 'رەوشا گزیێ: پاراستی (چو دوو قوتابیێن هەمان پۆل ل دویڤ ئێک نینن)',
    conflictsNotice: 'تێبینیا پۆلێن هەڤپشک ل تەنشت ئێک',
    overflowTitle: 'هندەک قوتابی جهێ وان نەبوویە!',
    overflowDesc: 'قوتابی بێ مێز ماینە.',
    autoExpandCapacity: 'زێدەکرنا شیانا هۆلان',
    openAllHallsBtn: 'ڤەکرنا هۆلان بۆ هەمیان',
    duplicatesFound: 'ناڤێن دووبارە د لیستێ دا هاتنە دیتن',
    removeDuplicates: 'ژێبرنا دووبارەیان',
    viewMaster: 'خشتەیێ گشتی (٥ ستوون)',
    viewPerHall: 'لاپەڕێن سەربەخۆ یێن هۆلان',
    viewSeatMap: 'نەخشێ مێزان (دەستکاریا دەستی)',
    copyWordExcel: 'کۆپیکرن بۆ Word / Excel',
    copiedSuccess: 'هاتە کۆپیکرن!',
    exportExcel: 'Excel (.xls)',
    exportCsv: 'CSV',
    printBtn: 'چاپکرن A4',
    exportPdf: 'PDF',
    exportPng: 'وێنە PNG',
    gradeSectionBuilderTitle: 'هەلبژارتنا پۆل، هۆبە و جۆرێ قوتابی',
    gradeLabel: 'پۆل',
    sectionLabel: 'هۆبە',
    gradePlaceholder: 'ناڤێ پۆلێ بنڤیسە یان هەلبژێرە...',
    sectionPlaceholder: 'هۆبە (أ، ب، ج، ١...)',
    genderLabel: 'ڕەگەز',
    genderAll: 'هەمی',
    genderUnspecified: 'دیارنەکری',
    genderMale: 'کوڕ',
    genderFemale: 'کچ',
    externalLabel: 'قوتابیێ دەرەکی',
    externalShort: 'دەرەکی',
    existingSectionsLabel: 'هۆبێن تۆمارکری (کلێک بکە بۆ گوهۆرینێ):',
    activeTargetPrefix: 'ئارمانجا نوکە:',
    singleAddTitle: 'زێدەکرنا قوتابی بۆ ڤێ هۆبەیێ',
    studentNamePlaceholder: 'ناڤێ سیانی یێ قوتابی...',
    addStudentBtn: 'زێدەکرن',
    bulkSectionTitle: 'پەیستکرن ب کۆم (ژ Excel یان Word)',
    bulkHint: 'ناڤێن قوتابیێن ڤێ هۆبەیێ ل دویڤ ئێک پەیست بکە.',
    bulkPlaceholder: 'ناڤێن قوتابیان ل ڤێرێ دانە (هەر رێزەک ناڤەک):',
    appendToSection: 'زێدەکرن بۆ ڤێ هۆبەیێ',
    replaceActiveSection: 'گوهۆرینا تنێ ڤێ هۆبەیێ',
    replaceEntireList: 'گوهۆرینا هەمی لیستێ',
    importCsvFile: 'بارکرنا فایلی (.csv / .txt)',
    rosterTitle: 'قوتابیێن داخڵکری',
    searchPlaceholder: 'گەڕیان ل ناڤ، پۆل، یان هۆبە...',
    allGrades: 'هەمی پۆل',
    allSections: 'هەمی هۆبە',
    allCategories: 'هەمی جۆر',
    filterExternalOnly: 'تنێ دەرەکی',
    loadSample: 'نموونە',
    clearAll: 'ژێبرنا هەمیێ',
    confirmClear: 'پشتڕاستی؟ کلێک بکە',
    cancel: 'پاشگەزبوون',
    noStudentsMatch: 'چو قوتابی نەهاتنە دیتن.',
    duplicateTag: 'دووبارە',
    deleteSectionTitle: 'ژێبرنا قوتابیێن ڤێ هۆبەیێ',
    hallsTitle: 'هۆڵ: رێز، ستوون، شیان و تایبەتمەندی (کوڕ/کچ/دەرەکی)',
    importHallsBtn: 'هاوردەکرنا هۆلان ژ چاڤدێریێ',
    addHallBtn: 'هۆڵا نوو',
    hallPrefix: 'هۆڵا',
    hallNameLabel: 'ناڤێ هۆڵێ',
    hallRowsLabel: 'رێز',
    hallColsLabel: 'ستوون',
    hallCapLabel: 'شیانا قوتابیان',
    hallTargetLabel: 'تایبەت بۆ',
    targetAll: 'هەمی (تێکەل)',
    targetFemale: 'تنێ کچ',
    targetMale: 'تنێ کوڕ',
    targetExternal: 'تنێ دەرەکی',
    syncCapToGrid: 'وەکی رێز×ستوون',
    gridCalcLabel: 'مێزێن نەخشەی',
    uniformGridLabel: 'رێکخستنا وەکهەڤ بۆ هەمی هۆلان',
    applyAll: 'بجهئینان',
    rulesTitle: 'یاسایێن دابەشکرنێ، جوداکرنا کوڕ و کچ و دەرەکیان',
    distModeLabel: 'شێوازێ دابەشکرنێ',
    modeInterleaved: 'تێکەلکرنا پۆلان (رێگری ل گزیێ)',
    modeInterleavedDesc:
      'پۆلان تێکەل دکەت دا دوو قوتابیێن هەمان پۆل ل تەنشت ئێک نەبن.',
    modeAlphabetical: 'رێزکرنا ئەلفوبێیی',
    modeAlphabeticalDesc: 'قوتابی ل دویڤ پیتێن ئەلفوبێ دهێنە رێزکرن.',
    modeRandom: 'دابەشکرنا هەڕەمەکی',
    modeRandomDesc: 'تێکەلکرنا هەڕەمەکی ب حەزا خۆ.',
    reshuffleBtn: 'تێکەلکرنا نوو',
    avoidSameGradeLabel: 'رێگری ل تەنشت ئێکبوونا هەمان پۆل د دابەشکرنا هەڕەمەکی دا',
    genderSepLabel: 'جوداکرنا کوڕ و کچان د ناڤ هەمان هۆڵێ دا',
    genderSepNone: 'ئاسایی (بێ جوداکرن)',
    genderSepInHall: 'ب جودایی روینن (کچ ل پێش و کوڕ ل پاش)',
    externalPlacementLabel: 'جهێ قوتابیێن دەرەکی (د هۆڵا گشتی دا)',
    extAuto: 'ئاسایی',
    extFront: 'رێزێن پێشیێ (نێزیک چاڤدێری)',
    extBack: 'رێزێن دووماهیێ',
    deskNumberingLabel: 'ژمارەدانا سەر مێزان',
    numPerHall: 'ژ ١ دەستپێ بکەت د هەر هۆڵەکێ دا',
    numContinuous: 'ژمارەدانا بەردەوام ل سەر هەمی هۆلان',
    benchModeLabel: 'شێوازێ روینشتنا سەر مێزێ',
    benchSingle: 'مێزێ تاک (١ قوتابی)',
    benchPaired: 'مێزێ دووانە (٢ قوتابی)',
    manualModeHelp:
      'دانانا دەستی ل سەر مێزان: کلێک ل سەر مێزەکێ بکە و پاش کلێک ل سەر مێزەکێ دی بکە بۆ گۆھۆڕینێ یان قوتابیەکێ هەلبژێرە.',
    selectedDeskLabel: 'مێزێ هەلبژارتی:',
    pickStudentForDesk: 'قوتابیەکێ هەلبژێرە بۆ ڤی مێزی...',
    placeOnDeskBtn: 'دانان ل سەر ڤی مێزی',
    clearSelectionBtn: 'لادانا هەلبژارتنێ',
    pinnedSeatsCount: 'مێزێن جێگیرکری ب دەستی',
    clearAllPinsBtn: 'ژێبرنا هەمی جێگیرکریان',
    emptyDeskWord: 'مێزێ ڤالا',
    schoolHeaderTitle: 'زانیاریێن خواندنگەهێ و ئەزموونێ',
    importHeaderBtn: 'هاوردەکرن ژ چاڤدێری / فۆرمان',
    directorateLabel: 'رێڤەبەریا پەروەردێ',
    schoolNameLabel: 'ناڤێ خواندنگەهێ',
    examTypeLabel: 'جۆرێ ئەزموونێ',
    academicYearLabel: 'سالا خواندنێ',
    principalLabel: 'ناڤێ رێڤەبەری',
    committeeNoteLabel: 'تێبینیا بنێ لاپەڕی',
    logoTitle: 'لۆگۆیێ فەرمی یێ خواندنگەهێ',
    uploadLogo: 'بارکرنا لۆگۆی',
    removeLogo: 'ژێبرن',
    showLogo: 'نیشاندانا لۆگۆی د چاپێ دا',
    logoPosLabel: 'جهێ لۆگۆی',
    posRight: 'لایێ راست/دەستپێک',
    posCenter: 'ناڤەڕاست',
    posBoth: 'هەردوو لا',
    logoSizeLabel: 'قەبارێ لۆگۆی',
    printOptionsTitle: 'رێکخستنا چاپ و کاغەزا A4',
    orientationLabel: 'ئاڕاستێ لاپەڕی',
    portrait: 'ستوونی (Portrait)',
    landscape: 'ئاسۆیی (Landscape)',
    themeLabel: 'رەنگێ فۆرمێ',
    rowsPerPageLabel: 'ژمارا رێزان د هەر لاپەڕەکی دا',
    fontSizeLabel: 'قەبارێ نڤیسینا خشتەی',
    showSummaryInPrint: 'نیشاندانا کورتیێ ل سەرێ خشتەیێ چاپێ',
    backupTitle: 'پاشکەفت و ڤەگەڕاندن',
    exportJson: 'داگرتنا پاشکەفتی (JSON)',
    importJson: 'ڤەگەڕاندنا پاشکەفتی',
    resetDefaults: 'ڤەگەڕاندن بۆ داتایێن دەستپێکێ',
    overflowListHeading: 'قوتابیێن جهێ وان نەمایی:',
  },
  ar: {
    pageTitle: 'توزيع الطلاب على القاعات وتحديد أرقام المقاعد',
    pageSubtitle:
      'إدخال حسب الصف والشعبة، فصل البنين والبنات والخارجي، اختيار يدوي للمقاعد، وطباعة A4',
    tabStudents: 'الصفوف والشعب والطلاب',
    tabHalls: 'القاعات والفصل والتوزيع',
    tabSettings: 'بيانات المدرسة والطباعة',
    totalStudents: 'إجمالي الطلاب',
    assigned: 'الموزعون',
    capacity: 'السعة الكلية',
    antiCheatOk: 'منع الغش: محقّق (لا يوجد طالبان من نفس الصف متتاليين)',
    conflictsNotice: 'حالات تجاور من نفس الصف',
    overflowTitle: 'بعض الطلاب بدون مقاعد!',
    overflowDesc: 'طالب بدون مقعد (بسبب السعة أو تخصيص القاعات).',
    autoExpandCapacity: 'توسيع سعة القاعات',
    openAllHallsBtn: 'فتح القاعات للجميع',
    duplicatesFound: 'أسماء مكررة في القائمة',
    removeDuplicates: 'حذف المكررات',
    viewMaster: 'الجدول العام (٥ أعمدة)',
    viewPerHall: 'صفحات مستقلة لكل قاعة',
    viewSeatMap: 'مخطط المقاعد (تعديل يدوي)',
    copyWordExcel: 'نسخ لـ Word / Excel',
    copiedSuccess: 'تم النسخ!',
    exportExcel: 'Excel (.xls)',
    exportCsv: 'CSV',
    printBtn: 'طباعة A4',
    exportPdf: 'PDF',
    exportPng: 'صورة PNG',
    gradeSectionBuilderTitle: 'اختيار الصف والشعبة وتصنيف الطالب',
    gradeLabel: 'الصف',
    sectionLabel: 'الشعبة',
    gradePlaceholder: 'اكتب الصف أو اختر...',
    sectionPlaceholder: 'الشعبة (أ، ب، ج، ١...)',
    genderLabel: 'الجنس',
    genderAll: 'الكل',
    genderUnspecified: 'غير محدد',
    genderMale: 'بنين',
    genderFemale: 'بنات',
    externalLabel: 'طالب خارجي',
    externalShort: 'خارجي',
    existingSectionsLabel: 'الشعب المسجلة (اضغط للتبديل):',
    activeTargetPrefix: 'الإدخال الحالي لـ:',
    singleAddTitle: 'إضافة طالب لهذه الشعبة',
    studentNamePlaceholder: 'الاسم الثلاثي للطالب...',
    addStudentBtn: 'إضافة',
    bulkSectionTitle: 'لصق دفعة واحدة (من Excel أو Word)',
    bulkHint: 'الصق أسماء طلاب هذه الشعبة سطراً بسطر.',
    bulkPlaceholder: 'الصق الأسماء هنا (اسم في كل سطر):',
    appendToSection: 'إضافة لهذه الشعبة',
    replaceActiveSection: 'استبدال هذه الشعبة فقط',
    replaceEntireList: 'استبدال القائمة بالكامل',
    importCsvFile: 'استيراد ملف (.csv / .txt)',
    rosterTitle: 'الطلاب المسجلون',
    searchPlaceholder: 'بحث بالاسم أو الصف أو الشعبة...',
    allGrades: 'كل الصفوف',
    allSections: 'كل الشعب',
    allCategories: 'كل الفئات',
    filterExternalOnly: 'الخارجي فقط',
    loadSample: 'بيانات نموذجية',
    clearAll: 'مسح الكل',
    confirmClear: 'تأكيد المسح؟',
    cancel: 'إلغاء',
    noStudentsMatch: 'لم يتم العثور على طلاب.',
    duplicateTag: 'مكرر',
    deleteSectionTitle: 'حذف طلاب هذه الشعبة',
    hallsTitle: 'القاعات: صفوف وأعمدة وسعة وتخصيص (بنين/بنات/خارجي)',
    importHallsBtn: 'استيراد القاعات من المراقبة',
    addHallBtn: 'إضافة قاعة',
    hallPrefix: 'القاعة',
    hallNameLabel: 'اسم القاعة',
    hallRowsLabel: 'الصفوف',
    hallColsLabel: 'الأعمدة',
    hallCapLabel: 'سعة الطلاب',
    hallTargetLabel: 'مخصصة لـ',
    targetAll: 'الجميع (مختلط)',
    targetFemale: 'بنات فقط',
    targetMale: 'بنين فقط',
    targetExternal: 'خارجي فقط',
    syncCapToGrid: 'مزامنة مع الشبكة',
    gridCalcLabel: 'مقاعد الشبكة',
    uniformGridLabel: 'تطبيق أبعاد موحدة لكل القاعات',
    applyAll: 'تطبيق',
    rulesTitle: 'قواعد التوزيع وفصل البنين والبنات والخارجي',
    distModeLabel: 'أسلوب التوزيع',
    modeInterleaved: 'خلط الصفوف (منع الغش)',
    modeInterleavedDesc:
      'يوزع الصفوف بتوازن ويمنع جلوس طالبين من نفس الصف متجاورين قدر الإمكان.',
    modeAlphabetical: 'ترتيب أبجدي',
    modeAlphabeticalDesc: 'ترتيب الطلاب أبجدياً حسب الاسم.',
    modeRandom: 'توزيع عشوائي',
    modeRandomDesc: 'خلط عشوائي قابل لإعادة التوليد.',
    reshuffleBtn: 'إعادة خلط جديدة',
    avoidSameGradeLabel: 'تجنب تجاور طلاب نفس الصف في التوزيع العشوائي',
    genderSepLabel: 'فصل البنين والبنات داخل القاعة المختلطة',
    genderSepNone: 'عادي (بدون فصل)',
    genderSepInHall: 'فصل داخل القاعة (البنات أولاً ثم البنين دون مشاركة مقعد)',
    externalPlacementLabel: 'موقع الطلاب الخارجيين (في القاعات العامة)',
    extAuto: 'تلقائي',
    extFront: 'الصفوف الأمامية (قرب المراقب)',
    extBack: 'الصفوف الخلفية',
    deskNumberingLabel: 'ترقيم المقاعد',
    numPerHall: 'يبدأ من ١ داخل كل قاعة',
    numContinuous: 'ترقيم متواصل عبر جميع القاعات',
    benchModeLabel: 'نمط الجلوس على المقعد',
    benchSingle: 'مقعد فردي (طالب واحد)',
    benchPaired: 'مقعد مزدوج (طالبان متجاوران)',
    manualModeHelp:
      'الاختيار اليدوي للمقاعد: اضغط على مقعد ثم اضغط على مقعد آخر للتبديل/النقل، أو اختر طالباً لوضعه مباشرة.',
    selectedDeskLabel: 'المقعد المحدد:',
    pickStudentForDesk: 'اختر طالباً لوضعه في هذا المقعد...',
    placeOnDeskBtn: 'تعيين للمقعد',
    clearSelectionBtn: 'إلغاء التحديد',
    pinnedSeatsCount: 'مقاعد مثبتة يدوياً',
    clearAllPinsBtn: 'مسح التثبيت اليدوي',
    emptyDeskWord: 'مقعد شاغر',
    schoolHeaderTitle: 'معلومات المدرسة والامتحان',
    importHeaderBtn: 'استيراد من المراقبة / النماذج',
    directorateLabel: 'مديرية التربية',
    schoolNameLabel: 'اسم المدرسة',
    examTypeLabel: 'نوع الامتحان',
    academicYearLabel: 'السنة الدراسية',
    principalLabel: 'اسم المدير',
    committeeNoteLabel: 'ملاحظة أسفل الصفحة (اختياري)',
    logoTitle: 'شعار المدرسة الرسمي',
    uploadLogo: 'رفع شعار',
    removeLogo: 'إزالة',
    showLogo: 'إظهار الشعار في الطباعة',
    logoPosLabel: 'موقع الشعار',
    posRight: 'اليمين/البداية',
    posCenter: 'الوسط',
    posBoth: 'الطرفان',
    logoSizeLabel: 'حجم الشعار',
    printOptionsTitle: 'إعدادات الطباعة وورق A4',
    orientationLabel: 'اتجاه الصفحة',
    portrait: 'عمودي (Portrait)',
    landscape: 'أفقي (Landscape)',
    themeLabel: 'لون النموذج',
    rowsPerPageLabel: 'عدد الصفوف في كل صفحة',
    fontSizeLabel: 'حجم خط الجدول',
    showSummaryInPrint: 'إظهار ملخص الأعداد أعلى الجدول',
    backupTitle: 'النسخ الاحتياطي والاستعادة',
    exportJson: 'تصدير نسخة (JSON)',
    importJson: 'استيراد نسخة',
    resetDefaults: 'إعادة التعيين للافتراضي',
    overflowListHeading: 'الطلاب غير الموزعين:',
  },
  en: {
    pageTitle: 'Student Hall Distribution & Desk Seating',
    pageSubtitle:
      'Section-by-section entry, separate Male/Female & External placement, interactive manual desk pinning, and A4 exports',
    tabStudents: 'Grades, Sections & Students',
    tabHalls: 'Halls & Separation Rules',
    tabSettings: 'School & Print',
    totalStudents: 'Total Students',
    assigned: 'Assigned',
    capacity: 'Total Capacity',
    antiCheatOk: 'Anti-Cheat: Verified (no same-grade students seated consecutively)',
    conflictsNotice: 'adjacent same-grade pairs (unavoidable by class size)',
    overflowTitle: 'Some students are unassigned!',
    overflowDesc: 'students could not be seated (check hall capacities or hall restrictions).',
    autoExpandCapacity: 'Auto-expand capacities',
    openAllHallsBtn: 'Allow all students in halls',
    duplicatesFound: 'duplicate student name(s) detected',
    removeDuplicates: 'Remove Duplicates',
    viewMaster: 'Master Table (5 Cols)',
    viewPerHall: 'Per-Hall Sheets',
    viewSeatMap: 'Seat Map (Manual Pinning)',
    copyWordExcel: 'Copy for Word / Excel',
    copiedSuccess: 'Copied!',
    exportExcel: 'Excel (.xls)',
    exportCsv: 'CSV',
    printBtn: 'Print A4',
    exportPdf: 'PDF',
    exportPng: 'PNG Image',
    gradeSectionBuilderTitle: 'Select Grade, Section & Student Category',
    gradeLabel: 'Grade',
    sectionLabel: 'Section',
    gradePlaceholder: 'Grade name...',
    sectionPlaceholder: 'Section (A, B, C, 1...)',
    genderLabel: 'Gender',
    genderAll: 'All',
    genderUnspecified: 'Unspecified',
    genderMale: 'Male',
    genderFemale: 'Female',
    externalLabel: 'External Student',
    externalShort: 'Ext',
    existingSectionsLabel: 'Saved Sections (click to select):',
    activeTargetPrefix: 'Adding to:',
    singleAddTitle: 'Add Student to Active Section',
    studentNamePlaceholder: 'Student full name...',
    addStudentBtn: 'Add',
    bulkSectionTitle: 'Bulk Paste (from Excel or Word)',
    bulkHint: 'Paste student names for this section (inherits gender & external status above).',
    bulkPlaceholder: 'Paste names here (one per line):',
    appendToSection: 'Add to This Section',
    replaceActiveSection: 'Replace Only This Section',
    replaceEntireList: 'Replace Entire List',
    importCsvFile: 'Import File (.csv / .txt)',
    rosterTitle: 'Enrolled Students',
    searchPlaceholder: 'Search by name, grade, or section...',
    allGrades: 'All Grades',
    allSections: 'All Sections',
    allCategories: 'All Categories',
    filterExternalOnly: 'External Only',
    loadSample: 'Sample',
    clearAll: 'Clear All',
    confirmClear: 'Confirm Clear?',
    cancel: 'Cancel',
    noStudentsMatch: 'No students match your filter.',
    duplicateTag: 'Duplicate',
    deleteSectionTitle: 'Delete all students in this section',
    hallsTitle: 'Halls: Rows, Cols, Capacity & Target Group',
    importHallsBtn: 'Import Halls from Proctoring',
    addHallBtn: 'Add Hall',
    hallPrefix: 'Hall',
    hallNameLabel: 'Hall Name',
    hallRowsLabel: 'Rows',
    hallColsLabel: 'Cols',
    hallCapLabel: 'Student Capacity',
    hallTargetLabel: 'Dedicated To',
    targetAll: 'All (Mixed)',
    targetFemale: 'Female Only',
    targetMale: 'Male Only',
    targetExternal: 'External Only',
    syncCapToGrid: 'Sync to Grid',
    gridCalcLabel: 'Grid Seats',
    uniformGridLabel: 'Set uniform dimensions for all halls',
    applyAll: 'Apply',
    rulesTitle: 'Distribution, Gender & External Placement Rules',
    distModeLabel: 'Distribution Mode',
    modeInterleaved: 'Grade Interleaving (Anti-Cheat)',
    modeInterleavedDesc:
      'Mixes grades proportionally and avoids placing same-grade students consecutively.',
    modeAlphabetical: 'Alphabetical Order',
    modeAlphabeticalDesc: 'Orders students alphabetically across halls.',
    modeRandom: 'Random Shuffle',
    modeRandomDesc: 'Randomizes seat allocation with reproducible re-shuffle.',
    reshuffleBtn: 'Re-shuffle Seats',
    avoidSameGradeLabel: 'Avoid adjacent same-grade seats when shuffling randomly',
    genderSepLabel: 'Gender Separation Inside Mixed Halls',
    genderSepNone: 'Standard (Mixed)',
    genderSepInHall: 'Separate Female & Male Zones (never share a bench)',
    externalPlacementLabel: 'External Students Placement (in General Halls)',
    extAuto: 'Standard',
    extFront: 'Front Rows (Near Proctor)',
    extBack: 'Back Rows',
    deskNumberingLabel: 'Desk Numbering',
    numPerHall: 'Restart at 1 inside each hall',
    numContinuous: 'Continuous numbering across all halls',
    benchModeLabel: 'Desk / Bench Layout',
    benchSingle: 'Single Desk (1 student)',
    benchPaired: 'Paired Bench (2 side-by-side)',
    manualModeHelp:
      'Manual Desk Selection: Click any desk then click another desk to swap/move, or pick a student below to pin directly to the selected desk.',
    selectedDeskLabel: 'Selected Desk:',
    pickStudentForDesk: 'Pick a student to place on this desk...',
    placeOnDeskBtn: 'Place on Desk',
    clearSelectionBtn: 'Clear Selection',
    pinnedSeatsCount: 'manually pinned seats',
    clearAllPinsBtn: 'Clear All Pins',
    emptyDeskWord: 'Empty Desk',
    schoolHeaderTitle: 'School & Exam Details',
    importHeaderBtn: 'Import from Proctoring / Forms',
    directorateLabel: 'Education Directorate',
    schoolNameLabel: 'School Name',
    examTypeLabel: 'Exam Type',
    academicYearLabel: 'Academic Year',
    principalLabel: 'Principal Name',
    committeeNoteLabel: 'Footer Note (Optional)',
    logoTitle: 'Official School Logo',
    uploadLogo: 'Upload Logo',
    removeLogo: 'Remove',
    showLogo: 'Show logo on sheets',
    logoPosLabel: 'Logo Placement',
    posRight: 'Start / Right',
    posCenter: 'Center',
    posBoth: 'Both Sides',
    logoSizeLabel: 'Logo Size',
    printOptionsTitle: 'A4 Page & Typography Settings',
    orientationLabel: 'Page Orientation',
    portrait: 'Portrait',
    landscape: 'Landscape',
    themeLabel: 'Print Palette',
    rowsPerPageLabel: 'Rows per A4 Page',
    fontSizeLabel: 'Table Font Size',
    showSummaryInPrint: 'Show summary counts above printed table',
    backupTitle: 'Backup & Restore',
    exportJson: 'Download JSON Backup',
    importJson: 'Restore JSON',
    resetDefaults: 'Reset to Defaults',
    overflowListHeading: 'Unassigned Overflow Students:',
  },
};

export const StudentHallDistributor: React.FC = () => {
  const { lang, dir, formatNum } = useLanguage();
  const copy = COPY[lang];

  const [state, setState] = useState<StudentDistributionState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return normalizeStudentDistributionState(JSON.parse(saved), lang);
      }
    } catch {
      // ignore invalid storage
    }
    return createInitialStudentDistributionState(lang);
  });

  const [configTab, setConfigTab] = useState<ConfigTab>('students');

  // Active Grade, Section & Category defaults for section-by-section entry
  const [activeGrade, setActiveGrade] = useState<string>(() => GRADE_PRESETS[lang][3]);
  const [activeSection, setActiveSection] = useState<string>(() => SECTION_PRESETS[lang][0]);
  const [activeGender, setActiveGender] = useState<StudentGender>('unspecified');
  const [activeIsExternal, setActiveIsExternal] = useState<boolean>(false);

  const [bulkText, setBulkText] = useState('');
  const [newName, setNewName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('__all__');
  const [sectionFilter, setSectionFilter] = useState('__all__');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'male' | 'female' | 'external'>('all');

  // Interactive manual desk selection & pinning state
  const [selectedSlot, setSelectedSlot] = useState<{ hallId: string; slotIndex: number } | null>(
    null
  );
  const [pickerStudentId, setPickerStudentId] = useState<string>('');

  const [uniformRows, setUniformRows] = useState(5);
  const [uniformCols, setUniformCols] = useState(4);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const bulkFileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const result = useMemo(() => computeStudentDistribution(state), [state]);

  const seatsPerUnit = state.benchMode === 'paired' ? 2 : 1;

  const distinctGrades = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of state.students) {
      const key = normalizeGradeKey(s.grade);
      if (key && !map.has(key)) {
        map.set(key, s.grade.trim());
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [state.students]);

  const distinctSections = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of state.students) {
      const key = normalizeGradeKey(s.section);
      if (key && !map.has(key)) {
        map.set(key, s.section.trim());
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [state.students]);

  const sectionGroups = useMemo(() => {
    const map = new Map<
      string,
      { grade: string; section: string; label: string; count: number }
    >();
    for (const s of state.students) {
      const gKey = normalizeGradeKey(s.grade);
      const secKey = normalizeGradeKey(s.section);
      const compoundKey = `${gKey}|||${secKey}`;
      const existing = map.get(compoundKey);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(compoundKey, {
          grade: s.grade.trim(),
          section: s.section.trim(),
          label: formatGradeSectionLabel(s.grade, s.section, lang) || '—',
          count: 1,
        });
      }
    }
    return Array.from(map.entries()).map(([key, val]) => ({ key, ...val }));
  }, [state.students, lang]);

  const filteredStudents = useMemo(() => {
    const q = normalizeStudentName(searchQuery);
    return state.students.filter((s) => {
      if (gradeFilter !== '__all__' && normalizeGradeKey(s.grade) !== gradeFilter) {
        return false;
      }
      if (sectionFilter !== '__all__' && normalizeGradeKey(s.section) !== sectionFilter) {
        return false;
      }
      if (categoryFilter === 'male' && s.gender !== 'male') return false;
      if (categoryFilter === 'female' && s.gender !== 'female') return false;
      if (categoryFilter === 'external' && !s.isExternal) return false;

      if (!q) return true;
      return (
        normalizeStudentName(s.fullName).includes(q) ||
        normalizeGradeKey(s.gradeSection).includes(q) ||
        normalizeGradeKey(s.grade).includes(q) ||
        normalizeGradeKey(s.section).includes(q)
      );
    });
  }, [state.students, searchQuery, gradeFilter, sectionFilter, categoryFilter]);

  const activeTargetLabel = useMemo(
    () => formatGradeSectionLabel(activeGrade, activeSection, lang),
    [activeGrade, activeSection, lang]
  );

  // Map studentId -> current AssignedSeat for quick display in picker & roster
  const seatByStudentId = useMemo(() => {
    const map = new Map<string, AssignedSeat>();
    for (const seat of result.assignedSeats) {
      map.set(seat.student.id, seat);
    }
    return map;
  }, [result.assignedSeats]);

  const handleAddSingleStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const g = activeGrade.trim();
    const sec = activeSection.trim();
    const entry: StudentEntry = {
      id: `stu_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      fullName: trimmed,
      grade: g,
      section: sec,
      gradeSection: formatGradeSectionLabel(g, sec, lang),
      gender: activeGender,
      isExternal: activeIsExternal,
    };
    setState((prev) => ({ ...prev, students: [...prev.students, entry] }));
    setNewName('');
  };

  const handleBulkApply = (mode: 'append' | 'replace-section' | 'replace-all') => {
    const entries = parseBulkStudentsText(
      bulkText,
      activeGrade.trim(),
      activeSection.trim(),
      lang,
      activeGender,
      activeIsExternal
    );
    if (entries.length === 0) return;

    setState((prev) => {
      if (mode === 'replace-all') {
        return { ...prev, students: entries, manualSeatAssignments: {} };
      }
      if (mode === 'replace-section') {
        const targetG = normalizeGradeKey(activeGrade);
        const targetS = normalizeGradeKey(activeSection);
        const others = prev.students.filter(
          (item) =>
            normalizeGradeKey(item.grade) !== targetG ||
            normalizeGradeKey(item.section) !== targetS
        );
        return { ...prev, students: [...others, ...entries] };
      }
      return { ...prev, students: [...prev.students, ...entries] };
    });
    setBulkText('');
  };

  const handleBulkFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const entries = parseBulkStudentsText(
      text,
      activeGrade.trim(),
      activeSection.trim(),
      lang,
      activeGender,
      activeIsExternal
    );
    if (entries.length > 0) {
      setState((prev) => ({ ...prev, students: [...prev.students, ...entries] }));
    }
  };

  const handleDeleteSectionGroup = (gradeVal: string, sectionVal: string) => {
    const gKey = normalizeGradeKey(gradeVal);
    const sKey = normalizeGradeKey(sectionVal);
    setState((prev) => {
      const removedIds = new Set(
        prev.students
          .filter(
            (item) =>
              normalizeGradeKey(item.grade) === gKey && normalizeGradeKey(item.section) === sKey
          )
          .map((item) => item.id)
      );
      const nextPins = { ...prev.manualSeatAssignments };
      removedIds.forEach((id) => delete nextPins[id]);
      return {
        ...prev,
        students: prev.students.filter((item) => !removedIds.has(item.id)),
        manualSeatAssignments: nextPins,
      };
    });
  };

  const handleRemoveDuplicates = () => {
    const seen = new Set<string>();
    const deduped: StudentEntry[] = [];
    for (const s of state.students) {
      const key = normalizeStudentName(s.fullName);
      if (!key || !seen.has(key)) {
        if (key) seen.add(key);
        deduped.push(s);
      }
    }
    setState((prev) => ({ ...prev, students: deduped }));
  };

  const handleAutoExpandCapacity = () => {
    const deficit = result.totalStudents - result.totalCapacity;
    if (deficit <= 0 || state.halls.length === 0) return;
    const perHallExtra = Math.ceil(deficit / state.halls.length);
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => {
        const nextCap = h.capacity + perHallExtra;
        const neededRows = Math.ceil(nextCap / (Math.max(1, h.columns) * seatsPerUnit));
        return {
          ...h,
          capacity: nextCap,
          rows: Math.max(h.rows, neededRows),
        };
      }),
    }));
  };

  const handleOpenAllHalls = () => {
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => ({ ...h, targetGroup: 'all' })),
    }));
  };

  // Interactive Desk Selection & Swap/Move/Pin
  const handleSlotClick = (hallId: string, slotIndex: number) => {
    if (!selectedSlot) {
      setSelectedSlot({ hallId, slotIndex });
      const seatHere = result.assignedSeats.find(
        (s) => s.hallId === hallId && s.slotIndex === slotIndex
      );
      setPickerStudentId(seatHere?.student.id ?? '');
      return;
    }

    if (selectedSlot.hallId === hallId && selectedSlot.slotIndex === slotIndex) {
      setSelectedSlot(null);
      setPickerStudentId('');
      return;
    }

    const sourceSeat = result.assignedSeats.find(
      (s) => s.hallId === selectedSlot.hallId && s.slotIndex === selectedSlot.slotIndex
    );
    const targetSeat = result.assignedSeats.find(
      (s) => s.hallId === hallId && s.slotIndex === slotIndex
    );

    if (!sourceSeat && !targetSeat) {
      // Both empty -> just move selection cursor
      setSelectedSlot({ hallId, slotIndex });
      return;
    }

    setState((prev) => {
      const nextPins = { ...prev.manualSeatAssignments };
      if (sourceSeat) {
        nextPins[sourceSeat.student.id] = { hallId, slotIndex };
      }
      if (targetSeat) {
        nextPins[targetSeat.student.id] = {
          hallId: selectedSlot.hallId,
          slotIndex: selectedSlot.slotIndex,
        };
      }
      return { ...prev, manualSeatAssignments: nextPins };
    });

    setSelectedSlot(null);
    setPickerStudentId('');
  };

  const handleAssignPickedStudentToSelectedSlot = () => {
    if (!selectedSlot || !pickerStudentId) return;
    const occupant = result.assignedSeats.find(
      (s) => s.hallId === selectedSlot.hallId && s.slotIndex === selectedSlot.slotIndex
    );
    const pickedPrevSeat = seatByStudentId.get(pickerStudentId);

    setState((prev) => {
      const nextPins = { ...prev.manualSeatAssignments };
      nextPins[pickerStudentId] = {
        hallId: selectedSlot.hallId,
        slotIndex: selectedSlot.slotIndex,
      };
      if (occupant && occupant.student.id !== pickerStudentId) {
        if (pickedPrevSeat) {
          nextPins[occupant.student.id] = {
            hallId: pickedPrevSeat.hallId,
            slotIndex: pickedPrevSeat.slotIndex,
          };
        } else {
          delete nextPins[occupant.student.id];
        }
      }
      return { ...prev, manualSeatAssignments: nextPins };
    });

    setSelectedSlot(null);
    setPickerStudentId('');
  };

  const handleUnpinStudent = (studentId: string) => {
    setState((prev) => {
      const nextPins = { ...prev.manualSeatAssignments };
      delete nextPins[studentId];
      return { ...prev, manualSeatAssignments: nextPins };
    });
  };

  const handleAddHall = () => {
    setState((prev) => {
      const nextNum = prev.halls.length + 1;
      const r = Math.max(1, uniformRows);
      const c = Math.max(1, uniformCols);
      return {
        ...prev,
        halls: [
          ...prev.halls,
          {
            id: `hall_${Date.now()}_${nextNum}`,
            name: `${copy.hallPrefix} ${formatNum(nextNum)}`,
            rows: r,
            columns: c,
            capacity: r * c * seatsPerUnit,
            targetGroup: 'all',
          },
        ],
      };
    });
  };

  const handleUpdateHallGrid = (hallId: string, nextRows: number, nextCols: number) => {
    const safeRows = Math.max(1, Math.min(40, nextRows));
    const safeCols = Math.max(1, Math.min(12, nextCols));
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const prevGridCap = h.rows * h.columns * seatsPerUnit;
        const nextGridCap = safeRows * safeCols * seatsPerUnit;
        const shouldAutoSync = h.capacity === prevGridCap || h.capacity > nextGridCap;
        return {
          ...h,
          rows: safeRows,
          columns: safeCols,
          capacity: shouldAutoSync ? nextGridCap : h.capacity,
        };
      }),
    }));
  };

  const handleImportHallsFromProctoring = () => {
    const imported = loadImportableSchoolHeaderAndHalls(lang);
    if (imported.halls && imported.halls.length > 0) {
      const r = Math.max(1, uniformRows);
      const c = Math.max(1, uniformCols);
      setState((prev) => ({
        ...prev,
        halls: imported.halls!.map((h) => ({
          ...h,
          rows: r,
          columns: c,
          capacity: r * c * seatsPerUnit,
          targetGroup: 'all',
        })),
        manualSeatAssignments: {},
      }));
    }
  };

  const handleImportHeaderFromSaved = () => {
    const imported = loadImportableSchoolHeaderAndHalls(lang);
    setState((prev) => ({
      ...prev,
      header: {
        ...prev.header,
        ...(imported.header ?? {}),
      },
      logo: imported.logo ?? prev.logo,
    }));
  };

  const handleCopyWordExcel = async () => {
    const tsv = buildTsvText(result.assignedSeats, lang);
    const html = buildWordExcelClipboardHtml(state, result, lang);
    try {
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([tsv], { type: 'text/plain' }),
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(tsv);
      }
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 2200);
    } catch {
      try {
        await navigator.clipboard.writeText(tsv);
        setCopiedFeedback(true);
        setTimeout(() => setCopiedFeedback(false), 2200);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = tsv;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedFeedback(true);
        setTimeout(() => setCopiedFeedback(false), 2200);
      }
    }
  };

  const handleExportPdf = async () => {
    if (!sheetRef.current || isExportingPdf) return;
    setSelectedSlot(null);
    setIsExportingPdf(true);
    try {
      await exportElementAsPdf(
        sheetRef.current,
        `student-seating-${state.printView}-${Date.now()}.pdf`,
        {
          format: 'a4',
          orientation: state.orientation,
        }
      );
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportPng = async () => {
    if (!sheetRef.current || isExportingPng) return;
    setSelectedSlot(null);
    setIsExportingPng(true);
    try {
      const firstSheet =
        sheetRef.current.querySelector<HTMLElement>('.print-only-sheet') ?? sheetRef.current;
      await exportElementAsPng(
        firstSheet,
        `student-seating-${state.printView}-${Date.now()}.png`
      );
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setState((prev) => ({
        ...prev,
        logo: {
          dataUrl: String(reader.result ?? ''),
          show: true,
          position: prev.logo?.position ?? 'right',
          size: prev.logo?.size ?? 56,
        },
      }));
    };
    reader.readAsDataURL(file);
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
      setState(normalizeStudentDistributionState(JSON.parse(text), lang));
    } catch {
      // ignore invalid json
    }
  };

  const totalGradeCountsLabel = useMemo(
    () => result.sectionTotals.map((g) => `${g.grade}: ${formatNum(g.count)}`).join(' · '),
    [result.sectionTotals, formatNum]
  );

  const selectedHallName = useMemo(() => {
    if (!selectedSlot) return '';
    return state.halls.find((h) => h.id === selectedSlot.hallId)?.name ?? '';
  }, [selectedSlot, state.halls]);

  const hasRestrictedHalls = useMemo(
    () => state.halls.some((h) => h.targetGroup && h.targetGroup !== 'all'),
    [state.halls]
  );

  return (
    <div dir={dir} className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-8 py-5 space-y-5">
      {/* Header & Live Summary Card */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h1 className="font-naskh text-lg sm:text-xl font-bold text-slate-900">
              {copy.pageTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">{copy.pageSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 tabular-nums">
            <span>
              {copy.totalStudents}:{' '}
              <strong className="text-slate-950">{formatNum(result.totalStudents)}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {copy.assigned}:{' '}
              <strong className="text-emerald-700">{formatNum(result.assignedCount)}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {copy.capacity}:{' '}
              <strong className="text-indigo-700">{formatNum(result.totalCapacity)}</strong>
            </span>
          </div>
        </div>

        {/* Hall-by-hall breakdown & Anti-cheat status */}
        <div className="border-t border-slate-100 pt-3 flex flex-col gap-2 text-xs text-slate-700 tabular-nums">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {result.hallSummaries.map((h, i) => (
              <span key={h.hallId} className="whitespace-nowrap">
                {i > 0 && <span className="text-slate-300 me-3">·</span>}
                <span className="font-bold text-slate-900">{h.hallName}:</span>{' '}
                <span>{formatNum(h.assignedCount)}</span>
                <span className="text-slate-400">
                  {' '}
                  / {formatNum(h.capacity)} ({formatNum(h.rows)}×{formatNum(h.columns)})
                </span>
              </span>
            ))}
          </div>

          {totalGradeCountsLabel && (
            <div className="text-slate-500 leading-relaxed">{totalGradeCountsLabel}</div>
          )}

          <div className="flex flex-wrap items-center gap-4 pt-0.5">
            {result.totalAdjacentConflicts === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{copy.antiCheatOk}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  {formatNum(result.totalAdjacentConflicts)} {copy.conflictsNotice}
                </span>
              </span>
            )}

            {result.pinnedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 text-indigo-700 font-semibold">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {formatNum(result.pinnedCount)} {copy.pinnedSeatsCount}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Warnings Banner: Capacity/Restriction Overflow or Duplicates */}
        {(result.overflowStudents.length > 0 || result.duplicateCount > 0) && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5 pt-1">
            {result.overflowStudents.length > 0 && (
              <div className="flex-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    {copy.overflowTitle} ({formatNum(result.overflowStudents.length)}{' '}
                    {copy.overflowDesc})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {result.totalStudents > result.totalCapacity && (
                    <button
                      type="button"
                      onClick={handleAutoExpandCapacity}
                      className="rounded-md bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
                    >
                      {copy.autoExpandCapacity}
                    </button>
                  )}
                  {hasRestrictedHalls && (
                    <button
                      type="button"
                      onClick={handleOpenAllHalls}
                      className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-bold text-rose-800 hover:bg-rose-100 cursor-pointer whitespace-nowrap"
                    >
                      {copy.openAllHallsBtn}
                    </button>
                  )}
                </div>
              </div>
            )}

            {result.duplicateCount > 0 && (
              <div className="flex-1 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    {formatNum(result.duplicateCount)} {copy.duplicatesFound}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveDuplicates}
                  className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer whitespace-nowrap"
                >
                  {copy.removeDuplicates}
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL */}
        <aside className="no-print xl:col-span-5 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
            <button
              type="button"
              onClick={() => setConfigTab('students')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors cursor-pointer ${
                configTab === 'students'
                  ? 'bg-[#0f1e38] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Users className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{copy.tabStudents}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfigTab('halls')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors cursor-pointer ${
                configTab === 'halls'
                  ? 'bg-[#0f1e38] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{copy.tabHalls}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfigTab('settings')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition-colors cursor-pointer ${
                configTab === 'settings'
                  ? 'bg-[#0f1e38] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{copy.tabSettings}</span>
            </button>
          </div>

          {/* TAB 1: STUDENTS BY GRADE, SECTION & CATEGORY */}
          {configTab === 'students' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    {copy.gradeSectionBuilderTitle}
                  </h2>
                  <span className="text-xs font-bold text-indigo-700">
                    {copy.activeTargetPrefix} {activeTargetLabel || '—'}
                  </span>
                </div>

                {/* Grade Input + Quick Presets */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {copy.gradeLabel}
                  </label>
                  <input
                    type="text"
                    value={activeGrade}
                    onChange={(e) => setActiveGrade(e.target.value)}
                    placeholder={copy.gradePlaceholder}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {GRADE_PRESETS[lang].map((preset) => {
                      const active = normalizeGradeKey(activeGrade) === normalizeGradeKey(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setActiveGrade(preset)}
                          className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Section Input + Quick Chips */}
                <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    {copy.sectionLabel}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={activeSection}
                      onChange={(e) => setActiveSection(e.target.value)}
                      placeholder={copy.sectionPlaceholder}
                      className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1 flex-1">
                      {SECTION_PRESETS[lang].map((sec) => {
                        const active =
                          normalizeGradeKey(activeSection) === normalizeGradeKey(sec);
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setActiveSection(sec)}
                            className={`min-w-[28px] rounded-md border px-2 py-1 text-xs font-bold transition-colors cursor-pointer ${
                              active
                                ? 'border-[#0f1e38] bg-[#0f1e38] text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {sec}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Gender & External Defaults for New Entries */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">
                      {copy.genderLabel}:
                    </span>
                    {(
                      [
                        { id: 'unspecified', label: copy.genderUnspecified },
                        { id: 'female', label: copy.genderFemale },
                        { id: 'male', label: copy.genderMale },
                      ] as Array<{ id: StudentGender; label: string }>
                    ).map((gOpt) => (
                      <button
                        key={gOpt.id}
                        type="button"
                        onClick={() => setActiveGender(gOpt.id)}
                        className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                          activeGender === gOpt.id
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {gOpt.label}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeIsExternal}
                      onChange={(e) => setActiveIsExternal(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>{copy.externalLabel}</span>
                  </label>
                </div>

                {/* Saved Sections Quick Switcher */}
                {sectionGroups.length > 0 && (
                  <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500">
                      {copy.existingSectionsLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {sectionGroups.map((grp) => {
                        const isSelected =
                          normalizeGradeKey(grp.grade) === normalizeGradeKey(activeGrade) &&
                          normalizeGradeKey(grp.section) === normalizeGradeKey(activeSection);
                        return (
                          <div
                            key={grp.key}
                            className={`inline-flex items-center gap-1 rounded-lg border text-[11px] font-semibold ${
                              isSelected
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                                : 'border-slate-200 bg-slate-50 text-slate-700'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setActiveGrade(grp.grade);
                                setActiveSection(grp.section);
                              }}
                              className="px-2 py-1 cursor-pointer tabular-nums"
                            >
                              {grp.label} ({formatNum(grp.count)})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSectionGroup(grp.grade, grp.section)}
                              title={copy.deleteSectionTitle}
                              className="pe-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Add Single Student */}
                <form
                  onSubmit={handleAddSingleStudent}
                  className="border-t border-slate-100 pt-3 space-y-2"
                >
                  <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <UserPlus className="h-3.5 w-3.5 text-indigo-600" />
                    <span>
                      {copy.singleAddTitle} ({activeTargetLabel})
                    </span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder={copy.studentNamePlaceholder}
                      className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newName.trim()}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{copy.addStudentBtn}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Bulk Paste / Import */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">{copy.bulkSectionTitle}</h2>
                  <button
                    type="button"
                    onClick={() => bulkFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{copy.importCsvFile}</span>
                  </button>
                  <input
                    ref={bulkFileInputRef}
                    type="file"
                    accept=".csv,.txt,.tsv"
                    onChange={handleBulkFileImport}
                    className="hidden"
                  />
                </div>

                <p className="text-xs text-slate-500">{copy.bulkHint}</p>

                <textarea
                  rows={4}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={copy.bulkPlaceholder}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-relaxed focus:border-indigo-500 focus:outline-none"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleBulkApply('append')}
                    disabled={!bulkText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{copy.appendToSection}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkApply('replace-section')}
                    disabled={!bulkText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-40 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{copy.replaceActiveSection}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBulkApply('replace-all')}
                    disabled={!bulkText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <span>{copy.replaceEntireList}</span>
                  </button>
                </div>
              </div>

              {/* Student Roster List */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 tabular-nums">
                    {copy.rosterTitle} ({formatNum(state.students.length)})
                  </h3>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          students: createSampleStudents(lang),
                          manualSeatAssignments: {},
                        }))
                      }
                      className="rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copy.loadSample}
                    </button>
                    {!confirmClearAll ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        disabled={state.students.length === 0}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40 cursor-pointer"
                      >
                        {copy.clearAll}
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setState((prev) => ({
                              ...prev,
                              students: [],
                              manualSeatAssignments: {},
                            }));
                            setConfirmClearAll(false);
                          }}
                          className="rounded-md bg-rose-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          {copy.confirmClear}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="rounded-md border border-slate-300 px-2 py-1 text-[11px] text-slate-600 cursor-pointer"
                        >
                          {copy.cancel}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <div className="sm:col-span-4 relative">
                    <Search className="h-3.5 w-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      className="w-full rounded-lg border border-slate-300 ps-8 pe-2 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <select
                    value={gradeFilter}
                    onChange={(e) => setGradeFilter(e.target.value)}
                    className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    <option value="__all__">{copy.allGrades}</option>
                    {distinctGrades.map((g) => (
                      <option key={g.key} value={g.key}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sectionFilter}
                    onChange={(e) => setSectionFilter(e.target.value)}
                    className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    <option value="__all__">{copy.allSections}</option>
                    {distinctSections.map((sec) => (
                      <option key={sec.key} value={sec.key}>
                        {sec.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={categoryFilter}
                    onChange={(e) =>
                      setCategoryFilter(
                        e.target.value as 'all' | 'male' | 'female' | 'external'
                      )
                    }
                    className="sm:col-span-3 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    <option value="all">{copy.allCategories}</option>
                    <option value="female">{copy.genderFemale}</option>
                    <option value="male">{copy.genderMale}</option>
                    <option value="external">{copy.filterExternalOnly}</option>
                  </select>
                </div>

                <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {filteredStudents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500">
                      {copy.noStudentsMatch}
                    </div>
                  ) : (
                    filteredStudents.map((stu, idx) => {
                      const isDup = result.duplicateNameKeys.has(
                        normalizeStudentName(stu.fullName)
                      );
                      const isPinned = Boolean(state.manualSeatAssignments?.[stu.id]);
                      return (
                        <div
                          key={stu.id}
                          className={`px-2 py-2 space-y-1.5 ${
                            isDup ? 'bg-amber-50/70' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 text-center text-[11px] font-semibold text-slate-400 tabular-nums shrink-0">
                              {formatNum(idx + 1)}
                            </span>
                            <input
                              type="text"
                              value={stu.fullName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setState((prev) => ({
                                  ...prev,
                                  students: prev.students.map((item) =>
                                    item.id === stu.id ? { ...item, fullName: val } : item
                                  ),
                                }));
                              }}
                              className="flex-1 min-w-0 rounded border border-transparent hover:border-slate-300 focus:border-indigo-500 focus:bg-white bg-transparent px-1.5 py-0.5 text-xs font-semibold text-slate-800 focus:outline-none"
                            />
                            {isDup && (
                              <span className="text-[10px] font-bold text-amber-700 shrink-0">
                                {copy.duplicateTag}
                              </span>
                            )}
                            {isPinned && (
                              <button
                                type="button"
                                onClick={() => handleUnpinStudent(stu.id)}
                                title={copy.clearAllPinsBtn}
                                className="p-1 text-indigo-600 hover:text-rose-600 cursor-pointer shrink-0"
                              >
                                <Lock className="h-3 w-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => {
                                  const nextPins = { ...prev.manualSeatAssignments };
                                  delete nextPins[stu.id];
                                  return {
                                    ...prev,
                                    students: prev.students.filter((item) => item.id !== stu.id),
                                    manualSeatAssignments: nextPins,
                                  };
                                })
                              }
                              aria-label="Delete"
                              className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 ps-6">
                            <input
                              type="text"
                              value={stu.grade}
                              aria-label={copy.gradeLabel}
                              onChange={(e) => {
                                const nextG = e.target.value;
                                setState((prev) => ({
                                  ...prev,
                                  students: prev.students.map((item) =>
                                    item.id === stu.id
                                      ? {
                                          ...item,
                                          grade: nextG,
                                          gradeSection: formatGradeSectionLabel(
                                            nextG,
                                            item.section,
                                            lang
                                          ),
                                        }
                                      : item
                                  ),
                                }));
                              }}
                              className="w-28 rounded border border-slate-200 bg-slate-50 focus:border-indigo-500 focus:bg-white px-1.5 py-0.5 text-[11px] text-slate-700 focus:outline-none"
                            />
                            <input
                              type="text"
                              value={stu.section}
                              aria-label={copy.sectionLabel}
                              placeholder={copy.sectionLabel}
                              onChange={(e) => {
                                const nextSec = e.target.value;
                                setState((prev) => ({
                                  ...prev,
                                  students: prev.students.map((item) =>
                                    item.id === stu.id
                                      ? {
                                          ...item,
                                          section: nextSec,
                                          gradeSection: formatGradeSectionLabel(
                                            item.grade,
                                            nextSec,
                                            lang
                                          ),
                                        }
                                      : item
                                  ),
                                }));
                              }}
                              className="w-14 rounded border border-slate-200 bg-slate-50 focus:border-indigo-500 focus:bg-white px-1.5 py-0.5 text-[11px] text-center font-semibold text-slate-700 focus:outline-none"
                            />
                            <select
                              value={stu.gender ?? 'unspecified'}
                              onChange={(e) => {
                                const nextGender = e.target.value as StudentGender;
                                setState((prev) => ({
                                  ...prev,
                                  students: prev.students.map((item) =>
                                    item.id === stu.id
                                      ? { ...item, gender: nextGender }
                                      : item
                                  ),
                                }));
                              }}
                              className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 cursor-pointer"
                            >
                              <option value="unspecified">—</option>
                              <option value="female">{copy.genderFemale}</option>
                              <option value="male">{copy.genderMale}</option>
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  students: prev.students.map((item) =>
                                    item.id === stu.id
                                      ? { ...item, isExternal: !item.isExternal }
                                      : item
                                  ),
                                }))
                              }
                              className={`rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                                stu.isExternal
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'
                              }`}
                            >
                              {copy.externalShort}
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

          {/* TAB 2: HALLS & SEPARATION RULES */}
          {configTab === 'halls' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">{copy.hallsTitle}</h2>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleImportHallsFromProctoring}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>{copy.importHallsBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddHall}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0f1e38] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>{copy.addHallBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Uniform Rows × Columns Quick Setter */}
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                  <Grid3X3 className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span className="font-semibold text-slate-700">{copy.uniformGridLabel}:</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500">{copy.hallRowsLabel}</span>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={uniformRows}
                      onChange={(e) =>
                        setUniformRows(Math.max(1, Math.min(40, Number(e.target.value) || 1)))
                      }
                      className="w-12 rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-bold text-center tabular-nums"
                    />
                  </div>
                  <span className="text-slate-400">×</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-slate-500">{copy.hallColsLabel}</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={uniformCols}
                      onChange={(e) =>
                        setUniformCols(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
                      }
                      className="w-12 rounded border border-slate-300 bg-white px-1.5 py-1 text-xs font-bold text-center tabular-nums"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        halls: prev.halls.map((h) => ({
                          ...h,
                          rows: uniformRows,
                          columns: uniformCols,
                          capacity: uniformRows * uniformCols * seatsPerUnit,
                        })),
                      }))
                    }
                    className="rounded-md bg-slate-800 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-900 cursor-pointer"
                  >
                    {copy.applyAll}
                  </button>
                </div>

                {/* Per-Hall Cards */}
                <div className="space-y-2.5">
                  {state.halls.map((hall, idx) => {
                    const summary = result.hallSummaries.find((s) => s.hallId === hall.id);
                    const gridTotalSeats = hall.rows * hall.columns * seatsPerUnit;
                    const capDiffers = hall.capacity !== gridTotalSeats;

                    return (
                      <div
                        key={hall.id}
                        className="rounded-lg border border-slate-200 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={hall.name}
                            aria-label={copy.hallNameLabel}
                            onChange={(e) => {
                              const val = e.target.value;
                              setState((prev) => ({
                                ...prev,
                                halls: prev.halls.map((item) =>
                                  item.id === hall.id ? { ...item, name: val } : item
                                ),
                              }));
                            }}
                            className="flex-1 min-w-0 rounded border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-900"
                          />
                          <select
                            value={hall.targetGroup ?? 'all'}
                            aria-label={copy.hallTargetLabel}
                            onChange={(e) => {
                              const val = e.target.value as HallTargetGroup;
                              setState((prev) => ({
                                ...prev,
                                halls: prev.halls.map((item) =>
                                  item.id === hall.id ? { ...item, targetGroup: val } : item
                                ),
                              }));
                            }}
                            className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-800 cursor-pointer"
                          >
                            <option value="all">{copy.targetAll}</option>
                            <option value="female">{copy.targetFemale}</option>
                            <option value="male">{copy.targetMale}</option>
                            <option value="external">{copy.targetExternal}</option>
                          </select>
                          <span className="text-xs font-bold text-indigo-700 tabular-nums shrink-0">
                            {formatNum(summary?.assignedCount ?? 0)}/{formatNum(hall.capacity)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                halls:
                                  prev.halls.length > 1
                                    ? prev.halls.filter((_, i) => i !== idx)
                                    : prev.halls,
                              }))
                            }
                            disabled={state.halls.length <= 1}
                            className="p-1 text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer shrink-0"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                              {copy.hallRowsLabel}
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={40}
                              value={hall.rows}
                              onChange={(e) =>
                                handleUpdateHallGrid(
                                  hall.id,
                                  Number(e.target.value) || 1,
                                  hall.columns
                                )
                              }
                              className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold text-center tabular-nums"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                              {copy.hallColsLabel}
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={12}
                              value={hall.columns}
                              onChange={(e) =>
                                handleUpdateHallGrid(
                                  hall.id,
                                  hall.rows,
                                  Number(e.target.value) || 1
                                )
                              }
                              className="w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold text-center tabular-nums"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                              {copy.hallCapLabel}
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={500}
                              value={hall.capacity}
                              onChange={(e) => {
                                const val = Math.max(
                                  0,
                                  Math.min(500, Number(e.target.value) || 0)
                                );
                                setState((prev) => ({
                                  ...prev,
                                  halls: prev.halls.map((item) =>
                                    item.id === hall.id ? { ...item, capacity: val } : item
                                  ),
                                }));
                              }}
                              className="w-full rounded border border-indigo-300 bg-indigo-50/40 px-2 py-1 text-xs font-bold text-center tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                          <span>
                            {copy.gridCalcLabel}: {formatNum(hall.rows)} ×{' '}
                            {formatNum(hall.columns)} = {formatNum(gridTotalSeats)}
                          </span>
                          {capDiffers && (
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  halls: prev.halls.map((item) =>
                                    item.id === hall.id
                                      ? { ...item, capacity: gridTotalSeats }
                                      : item
                                  ),
                                }))
                              }
                              className="text-indigo-600 hover:underline font-semibold cursor-pointer"
                            >
                              {copy.syncCapToGrid} ({formatNum(gridTotalSeats)})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Distribution, Gender Separation & External Placement Rules */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <h2 className="text-sm font-bold text-slate-900">{copy.rulesTitle}</h2>

                {/* Distribution Mode */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700">
                      {copy.distModeLabel}
                    </label>
                    {state.distributionMode !== 'alphabetical' && (
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, shuffleSeed: prev.shuffleSeed + 1 }))
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                      >
                        <Shuffle className="h-3 w-3" />
                        <span>{copy.reshuffleBtn}</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(
                      [
                        {
                          id: 'interleaved',
                          title: copy.modeInterleaved,
                          desc: copy.modeInterleavedDesc,
                        },
                        {
                          id: 'alphabetical',
                          title: copy.modeAlphabetical,
                          desc: copy.modeAlphabeticalDesc,
                        },
                        {
                          id: 'random',
                          title: copy.modeRandom,
                          desc: copy.modeRandomDesc,
                        },
                      ] as Array<{ id: DistributionMode; title: string; desc: string }>
                    ).map((opt) => {
                      const active = state.distributionMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setState((prev) => ({ ...prev, distributionMode: opt.id }))
                          }
                          className={`w-full text-start rounded-lg border p-2.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-indigo-600 bg-indigo-50/70'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-slate-900">{opt.title}</span>
                            {active && <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                            {opt.desc}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {state.distributionMode === 'random' && (
                    <label className="flex items-center gap-2 pt-1 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={state.avoidAdjacentSameGrade}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            avoidAdjacentSameGrade: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-indigo-600"
                      />
                      <span>{copy.avoidSameGradeLabel}</span>
                    </label>
                  )}
                </div>

                {/* Gender Separation Inside Mixed Halls */}
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <label className="block text-xs font-bold text-slate-700">
                    {copy.genderSepLabel}
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        { id: 'none', label: copy.genderSepNone },
                        { id: 'separate-in-hall', label: copy.genderSepInHall },
                      ] as Array<{ id: GenderSeparationMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, genderSeparationMode: opt.id }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold text-start cursor-pointer ${
                          state.genderSeparationMode === opt.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* External Student Placement */}
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <label className="block text-xs font-bold text-slate-700">
                    {copy.externalPlacementLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'auto', label: copy.extAuto },
                        { id: 'front', label: copy.extFront },
                        { id: 'back', label: copy.extBack },
                      ] as Array<{ id: ExternalPlacementMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, externalPlacementMode: opt.id }))
                        }
                        className={`rounded-lg border px-2 py-2 text-[11px] font-semibold text-center cursor-pointer ${
                          state.externalPlacementMode === opt.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desk Numbering */}
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <label className="block text-xs font-bold text-slate-700">
                    {copy.deskNumberingLabel}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'per-hall', label: copy.numPerHall },
                        { id: 'continuous', label: copy.numContinuous },
                      ] as Array<{ id: DeskNumberingMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setState((prev) => ({ ...prev, deskNumberingMode: opt.id }))
                        }
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold text-start cursor-pointer ${
                          state.deskNumberingMode === opt.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bench Mode */}
                <div className="space-y-1.5 border-t border-slate-100 pt-3">
                  <label className="block text-xs font-bold text-slate-700">
                    {copy.benchModeLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'single', label: copy.benchSingle },
                        { id: 'paired', label: copy.benchPaired },
                      ] as Array<{ id: BenchMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setState((prev) => ({ ...prev, benchMode: opt.id }))}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold text-center cursor-pointer ${
                          state.benchMode === opt.id
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SETTINGS & DESIGN */}
          {configTab === 'settings' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">{copy.schoolHeaderTitle}</h2>
                  <button
                    type="button"
                    onClick={handleImportHeaderFromSaved}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>{copy.importHeaderBtn}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {copy.examTypeLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.examType}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, examType: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {copy.committeeNoteLabel}
                    </label>
                    <input
                      type="text"
                      value={state.header.committeeNote}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, committeeNote: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">{copy.logoTitle}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{copy.uploadLogo}</span>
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
                          logo: { ...prev.logo!, dataUrl: null },
                        }))
                      }
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      {copy.removeLogo}
                    </button>
                  )}
                </div>

                {state.logo?.dataUrl && (
                  <div className="space-y-3 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={state.logo.show}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            logo: { ...prev.logo!, show: e.target.checked },
                          }))
                        }
                      />
                      <span>{copy.showLogo}</span>
                    </label>

                    <div>
                      <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {copy.logoPosLabel}
                      </span>
                      <div className="grid grid-cols-3 gap-1.5">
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
                                logo: { ...prev.logo!, position: pos.id },
                              }))
                            }
                            className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              state.logo?.position === pos.id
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
                      onChange={(nextSize) =>
                        setState((prev) => ({
                          ...prev,
                          logo: { ...prev.logo!, size: nextSize },
                        }))
                      }
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">{copy.printOptionsTitle}</h2>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {copy.orientationLabel}
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      {(['portrait', 'landscape'] as const).map((ori) => (
                        <button
                          key={ori}
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, orientation: ori }))}
                          className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                            state.orientation === ori
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                              : 'border-slate-200 text-slate-700'
                          }`}
                        >
                          {ori === 'portrait' ? copy.portrait : copy.landscape}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {copy.themeLabel}
                    </label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {THEME_SWATCHES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => setState((prev) => ({ ...prev, printTheme: sw.id }))}
                          aria-label={sw.id}
                          className={`h-7 w-7 rounded-full border-2 cursor-pointer ${
                            state.printTheme === sw.id
                              ? 'border-amber-400 scale-110'
                              : 'border-slate-200'
                          }`}
                          style={{ backgroundColor: sw.swatch }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1 tabular-nums">
                      {copy.rowsPerPageLabel}: {formatNum(state.rowsPerPage)}
                    </label>
                    <input
                      type="range"
                      min={15}
                      max={40}
                      value={state.rowsPerPage}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, rowsPerPage: Number(e.target.value) }))
                      }
                      className="w-full cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1 tabular-nums">
                      {copy.fontSizeLabel}: {formatNum(state.fontSize)}px
                    </label>
                    <input
                      type="range"
                      min={9}
                      max={16}
                      value={state.fontSize}
                      onChange={(e) =>
                        setState((prev) => ({ ...prev, fontSize: Number(e.target.value) }))
                      }
                      className="w-full cursor-pointer"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={state.showHallSummaryInPrint}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        showHallSummaryInPrint: e.target.checked,
                      }))
                    }
                  />
                  <span>{copy.showSummaryInPrint}</span>
                </label>

                <div className="border-t border-slate-100 pt-3">
                  <FontPickerControl
                    value={state.fontFamily}
                    onChange={(fontFamily) => setState((prev) => ({ ...prev, fontFamily }))}
                    variant="compact"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <h2 className="text-sm font-bold text-slate-900">{copy.backupTitle}</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <FileJson className="h-3.5 w-3.5" />
                    <span>{copy.exportJson}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => jsonImportRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{copy.importJson}</span>
                  </button>
                  <input
                    ref={jsonImportRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportJson}
                    className="hidden"
                  />
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>{copy.resetDefaults}</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setState(createInitialStudentDistributionState(lang));
                          setConfirmReset(false);
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        {copy.confirmClear}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-600 cursor-pointer"
                      >
                        {copy.cancel}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* RIGHT PANEL */}
        <section className="xl:col-span-7 space-y-4">
          <div className="no-print rounded-xl border border-slate-200 bg-white p-3 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'master', label: copy.viewMaster, icon: ListChecks },
                  { id: 'per-hall', label: copy.viewPerHall, icon: FileText },
                  { id: 'seat-map', label: copy.viewSeatMap, icon: LayoutGrid },
                ] as Array<{
                  id: SeatingPrintView;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }>
              ).map((v) => {
                const Icon = v.icon;
                const active = state.printView === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setState((prev) => ({ ...prev, printView: v.id }));
                      setSelectedSlot(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{v.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
              <button
                type="button"
                onClick={handleCopyWordExcel}
                disabled={result.assignedSeats.length === 0}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  copiedFeedback
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40'
                }`}
              >
                {copiedFeedback ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <ClipboardCopy className="h-3.5 w-3.5" />
                )}
                <span>{copiedFeedback ? copy.copiedSuccess : copy.copyWordExcel}</span>
              </button>

              <button
                type="button"
                onClick={() => exportStudentSeatingExcel(state, result, lang)}
                disabled={result.assignedSeats.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>{copy.exportExcel}</span>
              </button>

              <button
                type="button"
                onClick={() => exportStudentSeatingCsv(state, result, lang)}
                disabled={result.assignedSeats.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span>{copy.exportCsv}</span>
              </button>

              <div className="flex-1" />

              <button
                type="button"
                onClick={() => {
                  setSelectedSlot(null);
                  window.print();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{copy.printBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span>{isExportingPdf ? '...' : copy.exportPdf}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPng}
                disabled={isExportingPng}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                <span>{isExportingPng ? '...' : copy.exportPng}</span>
              </button>
            </div>
          </div>

          {/* Interactive Manual Desk Selection & Pinning Bar (active in Seat Map view) */}
          {state.printView === 'seat-map' && (
            <div className="no-print rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-indigo-950">
                  <MousePointerClick className="h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{copy.manualModeHelp}</span>
                </div>
                {result.pinnedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => ({ ...prev, manualSeatAssignments: {} }));
                      setSelectedSlot(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer whitespace-nowrap"
                  >
                    <Unlock className="h-3 w-3" />
                    <span>
                      {copy.clearAllPinsBtn} ({formatNum(result.pinnedCount)})
                    </span>
                  </button>
                )}
              </div>

              {selectedSlot && (
                <div className="flex flex-wrap items-center gap-2 border-t border-indigo-200/80 pt-2">
                  <span className="font-bold text-indigo-900 tabular-nums whitespace-nowrap">
                    {copy.selectedDeskLabel} {selectedHallName} · #{formatNum(selectedSlot.slotIndex + 1)}
                  </span>
                  <select
                    value={pickerStudentId}
                    onChange={(e) => setPickerStudentId(e.target.value)}
                    className="flex-1 min-w-[200px] rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <option value="">{copy.pickStudentForDesk}</option>
                    {state.students.map((stu) => {
                      const currSeat = seatByStudentId.get(stu.id);
                      const tagParts: string[] = [];
                      if (stu.gender === 'female') tagParts.push(copy.genderFemale);
                      if (stu.gender === 'male') tagParts.push(copy.genderMale);
                      if (stu.isExternal) tagParts.push(copy.externalShort);
                      const loc = currSeat
                        ? `${currSeat.hallName} #${formatNum(currSeat.deskNumber)}`
                        : copy.emptyDeskWord;
                      return (
                        <option key={stu.id} value={stu.id}>
                          {stu.fullName} — {stu.gradeSection}
                          {tagParts.length ? ` (${tagParts.join(', ')})` : ''} [{loc}]
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={handleAssignPickedStudentToSelectedSlot}
                    disabled={!pickerStudentId}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>{copy.placeOnDeskBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSlot(null);
                      setPickerStudentId('');
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{copy.clearSelectionBtn}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {result.overflowStudents.length > 0 && (
            <div className="no-print rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 space-y-1.5">
              <div className="font-bold">{copy.overflowListHeading}</div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {result.overflowStudents.map((s) => (
                  <span key={s.id} className="font-medium">
                    {s.fullName} ({s.gradeSection}
                    {s.gender === 'female' ? ` · ${copy.genderFemale}` : ''}
                    {s.gender === 'male' ? ` · ${copy.genderMale}` : ''}
                    {s.isExternal ? ` · ${copy.externalShort}` : ''})
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto pb-4">
            <StudentSeatingSheet
              state={state}
              result={result}
              sheetRef={sheetRef}
              interactiveMode={state.printView === 'seat-map'}
              selectedSlot={selectedSlot}
              onSlotClick={(hallId, slotIndex) => handleSlotClick(hallId, slotIndex)}
              onUnpinStudent={handleUnpinStudent}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
