import React, { useDeferredValue, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertTriangle,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Copy,
  Eye,
  FileDown,
  FileJson,
  FileText,
  Image as ImageIcon,
  Layers,
  Palette,
  PenLine,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Settings2,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  autoCompleteAbsenceRows,
  buildAbsencePagesFromSchedules,
  buildDailyHandoverPagesFromSchedules,
  buildRowsForSingleHall,
  createDefaultColorSettings,
  createInitialExamFormsState,
  DailyHandoverSyncMode,
  ExamScheduleCatalog,
  extractExamScheduleCatalog,
  findHallKeyMatch,
  getExamFormColumns,
  getExamFormMeta,
  getGradesForHall,
  getPresetFormPalette,
  getPresetStageName,
  loadSavedExamScheduleForForms,
  loadSavedProctoringForForms,
  normalizeExamFormsState,
  parseGradeInputList,
  resolveDateForSubjectAndGrade,
  resolveExamFormPageScopeMode,
  resolveProctorsForDayAndSector,
  resolveProctorsForSectorAndDate,
  resolveSelectedSectionPages,
  resolveSubjectForDateAndGrade,
  syncHallGradesToProctoringStorage,
  toggleGradeInString,
} from '../data/examFormsData';
import { AppLanguage } from '../i18n/types';
import {
  AuditRecordRow,
  BookletProctorRow,
  BookletTeacherRow,
  CoverBorderStyle,
  CoverLogoPlacement,
  DailyHandoverPage,
  DailyHandoverRow,
  ExamFormColorSettings,
  ExamFormCycle,
  ExamFormId,
  ExamFormLogoPosition,
  ExamFormPrintTheme,
  ExamFormsState,
  QuestionsReceiptRow,
  SectorAbsencePage,
  SectorAbsenceRow,
} from '../types/examForms';
import { ExamScheduleState } from '../types/examSchedule';
import { ProctoringState } from '../types/proctoring';
import {
  exportElementAsPdf,
  exportElementAsPng,
  formatKurdishDate,
  getWeekday,
  triggerPrintWithPdfFallback,
} from '../utils/exportHelpers';
import { ExamFormSheet } from './ExamFormSheet';
import { FontPickerControl } from './FontPickerControl';
import { FontSizeControl } from './FontSizeControl';
import { LogoSizeControl } from './AnchoredLogo';

const STORAGE_KEY = 'zend_exam_forms_v2';

const THEME_SWATCHES: Array<{ id: ExamFormPrintTheme; swatch: string }> = [
  { id: 'navy-gold', swatch: '#0f1e38' },
  { id: 'lapis-slate', swatch: '#1e3a8a' },
  { id: 'emerald-official', swatch: '#065f46' },
  { id: 'royal-purple', swatch: '#4c1d95' },
  { id: 'formal-bw', swatch: '#334155' },
];

interface FormsUiCopy {
  printSizeA4: string;
  printSettingsToggle: string;
  printAllCount: (count: string) => string;
  backupBtn: string;
  restoreBtn: string;
  resetBtn: string;
  jsonFilename: string;
  printPaletteLabel: string;
  rowColColorsLabel: string;
  perColumnBtn: string;
  setupLogoBtn: string;
  colorLabels: {
    columnHeaderBg: string;
    columnHeaderText: string;
    evenRowBg: string;
    oddRowBg: string;
    rowTextColor: string;
    borderColor: string;
    headerBg: string;
    headerText: string;
    accentColor: string;
  };
  chooseLogoBtn: string;
  importLogoFromSchedule: string;
  logoPreviewAlt: string;
  officialHeaderCardTitle: string;
  restoreDefaultTitle: string;
  colorsSectionTitle: string;
  presetPalettesTitle: string;
  perColumnTitle: (letter: string, shortTitle: string) => string;
  optionalLabel: string;
  removeColColorTitle: string;
  pageAndFontTitle: string;
  a4OrientationLabel: string;
  landscapeShort: string;
  portraitShort: string;
  rowsPerPageLabel: string;
  rowsPerPageAuto: string;
  rowsPerPageOption: (n: number) => string;
  rowColorTitle: string;
  rowColorLabel: string;
  removeRowColorTitle: string;
  multiGradeLabel: string;
  multiGradeForHall: (hall: string) => string;
  clearAll: string;
  selectAll: string;
  linkedScheduleTitle: string;
  stageLabel: string;
  gradesCountUnit: string;
  subjectsCountUnit: string;
  refreshBtn: string;
  addThreeEmpty: string;
  rowPrefix: string;
  handwrittenBlankNote: string;
  quickPickSubjectGrade: string;
  quickPickSubjectGradeDate: string;
  quickPickSubjectStageGrade: string;
  quickPickDailySubject: string;
  thisDayPrefix: string;
  copySuffix: string;
  hallNumbered: (n: string) => string;
  unnamed: string;
  thisHall: string;
  buildAllHallsBtn: (n: string) => string;
  autoCompleteBtn: string;
  autoCompleteTitle: string;
  addHallPageBtn: string;
  hallPagesCountLabel: (n: string) => string;
  printAllPagesToggle: string;
  scopeSinglePage: string;
  scopeSelectedPages: string;
  scopeAllPages: string;
  selectPagesHint: string;
  combineAllHallsToggle: string;
  activePageSettings: (name: string) => string;
  mainPageBadge: string;
  likeHall1Btn: string;
  likeHall1Title: string;
  refreshScheduleBtn: string;
  refreshScheduleTitle: string;
  duplicatePageTitle: string;
  deletePageTitle: string;
  gradesInHallLabel: (hall: string) => string;
  selectAllGrades: string;
  applyToAllHallsBtn: string;
  applyToAllHallsTitle: string;
  allHallsGradesTitle: string;
  gradesCountLabel: (n: string) => string;
  unspecifiedLabel: string;
  deselectShort: string;
  typeGradeShortPlaceholder: string;
  hallRowsHeader: (hall: string, n: string) => string;
  dailySubtitle: string;
  hallXSubjectBtn: string;
  oneRowPerSubjectBtn: string;
  addDayPageBtn: string;
  dayPagesCountLabel: (n: string) => string;
  dayLabel: (n: string, name: string) => string;
  activeDaySettings: (name: string) => string;
  fillFromScheduleDayPlaceholder: string;
  noSubjectTag: string;
  dailyRowsHeading: string;
  addSectorRowBtn: string;
  newSectorFallback: string;
  subjectItemTitle: (n: string, subject: string) => string;
  toasts: {
    schedulesRefreshed: string;
    jsonExported: string;
    jsonInvalid: string;
    jsonImported: string;
    jsonReadError: string;
    logoUploaded: string;
    noLogoInSchedule: string;
    logoImported: string;
    colorsReset: string;
    noSubjectsFound: string;
    absencePagesBuilt: (n: string) => string;
    hall1CopiedAll: string;
    hallResetToFirst: string;
    hallRowsUpdated: string;
    gradeAddedToHall: (grade: string, hall: string) => string;
    hallGradesCleared: (hall: string) => string;
    allGradesAddedToHall: (grades: string, hall: string) => string;
    gradesAppliedAllHalls: (n: string) => string;
    customGradesAdded: (grades: string, hall: string) => string;
    absencesAutoCompleted: string;
    dailyPerSubjectBuilt: string;
    dailyPerHallBuilt: string;
    dayImported: (day: string) => string;
    bookletProctorDatesCleared: string;
    rowDuplicated: (count: string) => string;
  };
  clearDatesBtn: string;
  duplicateRowBtn: string;
  duplicateRowTitle: string;
  duplicateMultiLabel: string;
  coverCopy: {
    subtitle: string;
    clearAllBtn: string;
    copyFromHeaderBtn: string;
    pickExistingFormPlaceholder: string;
    ministryLabel: string;
    ministryPlaceholder: string;
    generalDirLabel: string;
    generalDirPlaceholder: string;
    directorateLabel: string;
    directoratePlaceholder: string;
    schoolLabel: string;
    schoolPlaceholder: string;
    formNameLabel: string;
    formNamePlaceholder: string;
    subtitleLabel: string;
    subtitlePlaceholder: string;
    academicYearLabel: string;
    academicYearPlaceholder: string;
    footerNoteLabel: string;
    footerNotePlaceholder: string;
    logoSectionTitle: string;
    uploadLogoBtn: string;
    importLogoBtn: string;
    removeLogoBtn: string;
    showLogoLabel: string;
    logoPlacementLabel: string;
    placeTop: string;
    placeAboveTitle: string;
    placeCorners: string;
    logoSizeLabel: string;
    styleSectionTitle: string;
    borderStyleLabel: string;
    borderDouble: string;
    borderSingle: string;
    borderNone: string;
    inkColorLabel: string;
    noLogoAvailable: string;
  };
}

const FORMS_UI_COPY: Record<AppLanguage, FormsUiCopy> = {
  ckb: {
    printSizeA4: 'قەبارەی چاپ A4',
    printSettingsToggle: 'ڕێکخستنی چاپ، ڕەنگ و لۆگۆ',
    printAllCount: (count) => `چاپکردنی هەموو (${count} لاپەڕە)`,
    backupBtn: 'پاشەکەوت',
    restoreBtn: 'هێنانەوە',
    resetBtn: 'سەرەتایی',
    jsonFilename: 'فۆڕمەکانی-تاقیکردنەوکان.json',
    printPaletteLabel: 'پالێتی چاپ:',
    rowColColorsLabel: 'ڕەنگی کۆڵۆم و ڕیزەکان:',
    perColumnBtn: 'ڕەنگی هەر کۆڵۆمێک بە جیا',
    setupLogoBtn: 'دانانی لۆگۆ',
    colorLabels: {
      columnHeaderBg: 'ڕەنگی سەرپەڕەی کۆڵۆمەکان',
      columnHeaderText: 'نووسینی کۆڵۆمەکان',
      evenRowBg: 'ڕەنگی ڕیزی جووت',
      oddRowBg: 'ڕەنگی ڕیزی تاک',
      rowTextColor: 'نووسینی ناو ڕیزەکان',
      borderColor: 'ڕەنگی هێڵ و چوارچێوە',
      headerBg: 'ڕەنگی هێدەری سەرەوە',
      headerText: 'نووسینی هێدەری سەرەوە',
      accentColor: 'ڕەنگی هێڵی جیاکەرەوە',
    },
    chooseLogoBtn: 'هەڵبژاردنی وێنەی لۆگۆ',
    importLogoFromSchedule: 'لە خشتەی تاقیکردنەوە',
    logoPreviewAlt: 'پێشبینینی لۆگۆ',
    officialHeaderCardTitle: 'زانیارییەکانی هێدەری فەرمی (بۆ هەموو فۆڕمەکان)',
    restoreDefaultTitle: 'گەڕاندنەوەی ناوی بنەڕەتی',
    colorsSectionTitle: 'ڕەنگی کۆڵۆم و ڕیزەکان (بۆ هەموو تۆمارەکان)',
    presetPalettesTitle: 'پالێتە ئامادەکان:',
    perColumnTitle: (letter, shortTitle) => `ڕەنگی تایبەتی هەر کۆڵۆمێک (${letter}. ${shortTitle})`,
    optionalLabel: 'ئارەزوومەندانە',
    removeColColorTitle: 'لابردنی ڕەنگی کۆڵۆم',
    pageAndFontTitle: 'قەبارەی پەڕە و فۆنت',
    a4OrientationLabel: 'ئاراستەی A4:',
    landscapeShort: 'ئاسۆیی',
    portraitShort: 'ستوونی',
    rowsPerPageLabel: 'ڕیز لە هەر لاپەڕەیەکدا:',
    rowsPerPageAuto: 'خۆکار (تا ٢٠ ڕیز)',
    rowsPerPageOption: (n) => `${n} ڕیز`,
    rowColorTitle: 'گۆڕینی ڕەنگی ئەم ڕیزە',
    rowColorLabel: 'ڕەنگ',
    removeRowColorTitle: 'لابردنی ڕەنگی ڕیز',
    multiGradeLabel: 'هەڵبژاردنی پۆلەکان (یەک یان زیاتر):',
    multiGradeForHall: (hall) => `پۆلەکانی ${hall}:`,
    clearAll: 'لادانی هەمووی',
    selectAll: 'هەموویان',
    linkedScheduleTitle: 'بەستراوە بە خشتەی تاقیکردنەوەکان',
    stageLabel: 'قۆناغ:',
    gradesCountUnit: 'پۆل',
    subjectsCountUnit: 'بابەت',
    refreshBtn: 'نوێکردنەوە',
    addThreeEmpty: '+ ٣ بەتاڵ',
    rowPrefix: 'ڕیزی',
    handwrittenBlankNote: '(بەتاڵ بۆ دەستنووس)',
    quickPickSubjectGrade: 'هەڵبژاردنی خێرای بابەت و قۆناغ لە خشتەی تاقیکردنەوە...',
    quickPickSubjectGradeDate: 'هەڵبژاردنی خێرای بابەت، پۆل و ڕێکەوت لە خشتەی تاقیکردنەوە...',
    quickPickSubjectStageGrade: 'هەڵبژاردنی خێرای بابەت و قۆناغ و پۆل لە خشتەی تاقیکردنەوە...',
    quickPickDailySubject: 'هەڵبژاردنی بابەت و پۆل لە خشتەی تاقیکردنەوە...',
    thisDayPrefix: 'ئەم ڕۆژە:',
    copySuffix: '(کۆپی)',
    hallNumbered: (n) => `هۆڵی ${n}`,
    unnamed: 'بێ ناو',
    thisHall: 'ئەم هۆڵە',
    buildAllHallsBtn: (n) => `بنیاتنانی هەموو هۆڵەکان (${n})`,
    autoCompleteBtn: 'تەواوکردنی خۆکار',
    autoCompleteTitle: 'تەواوکردنی پۆل، بابەت، بەروار و چاودێری ڕیزە هەبووەکان',
    addHallPageBtn: 'لاپەڕەی هۆڵ',
    hallPagesCountLabel: (n) => `لاپەڕەکانی هۆڵ / کەرتەکان (${n} لاپەڕە):`,
    printAllPagesToggle: 'پیشاندان و چاپکردنی هەموو لاپەڕەکان پێکەوە',
    scopeSinglePage: 'تەنها ئەم لاپەڕەیە',
    scopeSelectedPages: 'چەند لاپەڕەیەک',
    scopeAllPages: 'هەموو لاپەڕەکان',
    selectPagesHint: 'ئەو هۆڵ / ڕۆژانە دیاری بکە کە دەتەوێت چاپ یان هەناردە بکرێن:',
    combineAllHallsToggle: 'کۆکردنەوەی هەموو کەرت و هۆڵەکان لە یەک لاپەڕەدا',
    activePageSettings: (name) => `ڕێکخستنی لاپەڕەی چالاک (${name})`,
    mainPageBadge: 'لاپەڕەی سەرەکی',
    likeHall1Btn: 'وەک هۆڵی ١',
    likeHall1Title: 'گەڕاندنەوەی ئەم هۆڵە بۆ شێوەی هۆڵی ١',
    refreshScheduleBtn: 'نوێکردنەوەی خشتە',
    refreshScheduleTitle: 'نوێکردنەوەی هەموو ڕۆژ و وانەکانی ئەم هۆڵە',
    duplicatePageTitle: 'لەبەرگرتنەوەی لاپەڕە',
    deletePageTitle: 'سڕینەوەی لاپەڕە',
    gradesInHallLabel: (hall) => `پۆلەکانی ناو ${hall}:`,
    selectAllGrades: 'هەڵبژاردنی هەموو پۆلەکان',
    applyToAllHallsBtn: 'بۆ هەموو هۆڵەکان',
    applyToAllHallsTitle: 'ئەم پۆلانە بۆ هەموو هۆڵەکان دابنێ',
    allHallsGradesTitle: 'ڕێکخستنی پۆلەکانی هەموو هۆڵەکان پێکەوە',
    gradesCountLabel: (n) => `${n} پۆل`,
    unspecifiedLabel: 'دیارینەکراوە',
    deselectShort: 'لادان',
    typeGradeShortPlaceholder: 'نووسینی پۆل/هۆبە...',
    hallRowsHeader: (hall, n) => `ڕیزەکانی ${hall} (${n} ڕیز)`,
    dailySubtitle: 'هەر ڕۆژێکی تاقیکردنەوە لاپەڕەیەکی سەربەخۆی A4ی هەیە',
    hallXSubjectBtn: 'هۆڵ × بابەتەکانی ڕۆژ',
    oneRowPerSubjectBtn: 'ڕیزێک بۆ هەر بابەتێک',
    addDayPageBtn: 'لاپەڕەی ڕۆژ',
    dayPagesCountLabel: (n) => `لاپەڕەکانی ڕۆژەکان (${n} لاپەڕە):`,
    dayLabel: (n, name) => `ڕۆژی ${n}: ${name}`,
    activeDaySettings: (name) => `ڕێکخستنی لاپەڕەی چالاک (${name})`,
    fillFromScheduleDayPlaceholder: 'پڕکردنەوەی ئەم لاپەڕەیە بە ڕۆژێکی خشتەی تاقیکردنەوەکان...',
    noSubjectTag: 'بێ بابەت',
    dailyRowsHeading: 'کەرت و بابەتەکانی ئەم ڕۆژە:',
    addSectorRowBtn: 'کەرت / ڕیز',
    newSectorFallback: 'کەرتی نوێ',
    subjectItemTitle: (n, subject) => `بابەتی #${n}${subject ? ` — ${subject}` : ''}`,
    toasts: {
      schedulesRefreshed: 'داتاکانی خشتەی تاقیکردنەوە و چاودێری نوێکرانەوە.',
      jsonExported: 'پاشەکەوتی سەرجەم فۆڕمەکان هەناردەکرا.',
      jsonInvalid: 'فایلەکە شێوازی دروستی فۆڕمەکانی نییە.',
      jsonImported: 'فۆڕمەکان بە سەرکەوتوویی هاوردەکران.',
      jsonReadError: 'خوێندنەوەی فایلەکە سەرکەوتوو نەبوو.',
      logoUploaded: 'لۆگۆ بە سەرکەوتوویی بۆ فۆڕمەکان دانرا.',
      noLogoInSchedule: 'هیچ لۆگۆیەک لە خشتەی تاقیکردنەوەکان هەڵنەگیراوە.',
      logoImported: 'لۆگۆ لە خشتەی تاقیکردنەوەکانەوە هاوردەکرا.',
      colorsReset: 'ڕەنگی هەموو کۆڵۆم و ڕیزەکان گەڕێندرایەوە بۆ بنەڕەتی.',
      noSubjectsFound: 'هیچ بابەتێک لە خشتەی تاقیکردنەوەکان نەدۆزرایەوە.',
      absencePagesBuilt: (n) => `بۆ هەر هۆڵ/کەرتێک لاپەڕەیەکی سەربەخۆ دروست کرا (${n} لاپەڕە).`,
      hall1CopiedAll: 'هەموو هۆڵەکانی دیکە وەک هۆڵی یەکەم پڕکرانەوە.',
      hallResetToFirst: 'ئەم هۆڵە وەک هۆڵی یەکەم ڕێکخرایەوە.',
      hallRowsUpdated: 'هەموو ڕۆژ و وانە و بەروارەکانی ئەم کەرتە نوێکرانەوە.',
      gradeAddedToHall: (grade, hall) => `پۆلی ${grade} و ڕۆژەکانی تاقیکردنەوەی بۆ ${hall} زیادکران.`,
      hallGradesCleared: (hall) => `پۆلەکانی ${hall} لادران.`,
      allGradesAddedToHall: (grades, hall) => `هەموو پۆلەکان (${grades}) بۆ ${hall} زیادکران.`,
      gradesAppliedAllHalls: (n) => `پۆلە دیاریکراوەکان بۆ هەموو هۆڵەکان (${n} هۆڵ) جێگیرکران.`,
      customGradesAdded: (grades, hall) => `پۆلی ${grades} بۆ ${hall} و لاپەڕەکەی زیادکرا.`,
      absencesAutoCompleted: 'پۆل، بابەت و چاودێری ڕیزەکان بە شێوەیەکی خۆکار تەواوکران.',
      dailyPerSubjectBuilt: 'بۆ هەر ڕۆژێک لاپەڕەیەک دروست کرا (ڕیزێک بۆ هەر بابەتێکی ئەو ڕۆژە).',
      dailyPerHallBuilt: 'بۆ هەر ڕۆژێک لاپەڕەیەک دروست کرا و هەر بابەتە لە ڕیزێکی تایبەت بە پۆلەکەی دانرا.',
      dayImported: (day) => `بابەت و پۆلەکانی ڕۆژی ${day} بە ڕیزی جیا هاوردەکران.`,
      bookletProctorDatesCleared: 'هەموو بەروارەکانی فۆڕمی ب سڕانەوە؛ دەتوانیت بە دەست داخڵیان بکەیت.',
      rowDuplicated: (n) => `${n} ڕیزی تر لەم بابەتە زیادکرا.`,
    },
    clearDatesBtn: 'سڕینەوەی بەروارەکان',
    duplicateRowBtn: 'دووبارە',
    duplicateRowTitle: 'دووبارەکردنەوەی ئەم بابەتە/ڕیزە لە خوارەوەی خۆی',
    duplicateMultiLabel: 'ژمارەی دووبارەکردنەوەی ئەم بابەتە',
    coverCopy: {
      subtitle: 'بەرگی سپی فەرمی بۆ فۆڕمەکان دروست بکە، زانیارییەکان و لۆگۆ بە ئارەزووی خۆت دابنێ',
      clearAllBtn: 'بەتاڵکردنەوەی هەمووی',
      copyFromHeaderBtn: 'هێنان لە سەرپەڕە',
      pickExistingFormPlaceholder: 'هەڵبژاردنی ناوی فۆڕم لە لیستی فۆڕمەکان (أ - و)...',
      ministryLabel: 'وەزارەت',
      ministryPlaceholder: 'وەزارەتی پەروەردە',
      generalDirLabel: 'بەڕێوەبەرایەتی پەروەردەی گشتی',
      generalDirPlaceholder: 'بەڕێوەبەرایەتی پەروەردەی گشتی ........',
      directorateLabel: 'بەڕێوەبەرێتی پەروەردە',
      directoratePlaceholder: 'بەڕێوەبەرێتی پەروەردەی ........',
      schoolLabel: 'ناوی خوێندنگە / ئامادەیی',
      schoolPlaceholder: 'خوێندنگەی ئامادەیی ........',
      formNameLabel: 'ناوی فۆڕمەکە',
      formNamePlaceholder: 'ناوی فۆڕم بنووسە یان لە سەرەوە هەڵبژێرە...',
      subtitleLabel: 'خولی تاقیکردنەوە یان ناونیشانی لاوەکی (ئارەزوومەندانە)',
      subtitlePlaceholder: 'نموونە: خولی یەکەم',
      academicYearLabel: 'ساڵی خوێندن',
      academicYearPlaceholder: '٢٠٢٥ - ٢٠٢٦',
      footerNoteLabel: 'تێبینی یان دەقی خوارەوە (ئارەزوومەندانە)',
      footerNotePlaceholder: 'هەر تێبینییەکی تر بۆ خوارەوەی بەرگ...',
      logoSectionTitle: 'لۆگۆ لەسەر بەرگ',
      uploadLogoBtn: 'دانانی لۆگۆ',
      importLogoBtn: 'لە سەرپەڕە / خشتە',
      removeLogoBtn: 'لابردنی لۆگۆ',
      showLogoLabel: 'نیشاندانی لۆگۆ لەسەر بەرگ',
      logoPlacementLabel: 'شوێنی لۆگۆ:',
      placeTop: 'سەرەوە',
      placeAboveTitle: 'سەرووی ناوی فۆڕم',
      placeCorners: 'هەردوو گۆشەی سەرەوە',
      logoSizeLabel: 'قەبارەی لۆگۆ',
      styleSectionTitle: 'شێوازی لاپەڕەی سپی و چوارچێوە',
      borderStyleLabel: 'چوارچێوەی لاپەڕە:',
      borderDouble: 'دوو هێڵی فەرمی',
      borderSingle: 'هێڵێکی سادە',
      borderNone: 'سپی بێ چوارچێوە',
      inkColorLabel: 'ڕەنگی نووسین و هێڵ:',
      noLogoAvailable: 'هیچ لۆگۆیەک لە سەرپەڕە یان خشتە نەدۆزرایەوە.',
    },
  },
  badini: {
    printSizeA4: 'قەبارێ چاپێ A4',
    printSettingsToggle: 'رێکخستنا چاپێ، رەنگ و لۆگۆیی',
    printAllCount: (count) => `چاپکرنا هەمیان (${count} لاپەڕە)`,
    backupBtn: 'پاشکەفت',
    restoreBtn: 'ڤەگەڕاندن',
    resetBtn: 'دەستپێکی',
    jsonFilename: 'فۆرمێن-ئەزموونان.json',
    printPaletteLabel: 'پالێتا چاپێ:',
    rowColColorsLabel: 'رەنگێ ستوون و رێزان:',
    perColumnBtn: 'رەنگێ هەر ستوونەکێ جودا',
    setupLogoBtn: 'دانانا لۆگۆیی',
    colorLabels: {
      columnHeaderBg: 'رەنگێ سەرپەڕا ستوونان',
      columnHeaderText: 'نڤیسینا ستوونان',
      evenRowBg: 'رەنگێ رێزا جووت',
      oddRowBg: 'رەنگێ رێزا تاک',
      rowTextColor: 'نڤیسینا ناڤ رێزان',
      borderColor: 'رەنگێ هێل و چوارچووڤەیی',
      headerBg: 'رەنگێ هێدەرێ سەری',
      headerText: 'نڤیسینا هێدەرێ سەری',
      accentColor: 'رەنگێ هێلا جوداکەر',
    },
    chooseLogoBtn: 'هەلبژارتنا وێنەیێ لۆگۆیی',
    importLogoFromSchedule: 'ژ خشتەیێ ئەزموونان',
    logoPreviewAlt: 'پێشبینینا لۆگۆیی',
    officialHeaderCardTitle: 'زانیاریێن هێدەرێ فەرمی (بۆ هەمی فۆرمان)',
    restoreDefaultTitle: 'ڤەگەڕاندنا ناڤێ بنەڕەتی',
    colorsSectionTitle: 'رەنگێ ستوون و رێزان (بۆ هەمی تۆماران)',
    presetPalettesTitle: 'پالێتێن ئامادەکری:',
    perColumnTitle: (letter, shortTitle) => `رەنگێ تایبەت یێ هەر ستوونەکێ (${letter}. ${shortTitle})`,
    optionalLabel: 'ئارەزوومەندانە',
    removeColColorTitle: 'لادانا رەنگێ ستوونێ',
    pageAndFontTitle: 'قەبارێ لاپەڕەیی و فۆنتی',
    a4OrientationLabel: 'ئاراستێ A4:',
    landscapeShort: 'پان',
    portraitShort: 'ستوونی',
    rowsPerPageLabel: 'رێز د هەر لاپەڕەکی دا:',
    rowsPerPageAuto: 'خۆکار (هەتا ٢٠ رێز)',
    rowsPerPageOption: (n) => `${n} رێز`,
    rowColorTitle: 'گوهۆڕینا رەنگێ ڤێ رێزێ',
    rowColorLabel: 'رەنگ',
    removeRowColorTitle: 'لادانا رەنگێ رێزێ',
    multiGradeLabel: 'هەلبژارتنا پۆلان (ئێک یان پتر):',
    multiGradeForHall: (hall) => `پۆلێن ${hall}:`,
    clearAll: 'لادانا هەمیان',
    selectAll: 'هەمی',
    linkedScheduleTitle: 'گرێدایە ب خشتەیێ ئەزموونان ڤە',
    stageLabel: 'قۆناغ:',
    gradesCountUnit: 'پۆل',
    subjectsCountUnit: 'وانە',
    refreshBtn: 'نووکرن',
    addThreeEmpty: '+ ٣ ڤالا',
    rowPrefix: 'رێزا',
    handwrittenBlankNote: '(ڤالا بۆ دەستنڤیسێ)',
    quickPickSubjectGrade: 'هەلبژارتنا بلەز یا وانە و قۆناغێ ژ خشتەیێ ئەزموونان...',
    quickPickSubjectGradeDate: 'هەلبژارتنا بلەز یا وانە، پۆل و رێککەفتێ ژ خشتەیێ ئەزموونان...',
    quickPickSubjectStageGrade: 'هەلبژارتنا بلەز یا وانە، قۆناغ و پۆلێ ژ خشتەیێ ئەزموونان...',
    quickPickDailySubject: 'هەلبژارتنا وانە و پۆلێ ژ خشتەیێ ئەزموونان...',
    thisDayPrefix: 'ئەڤ رۆژە:',
    copySuffix: '(کۆپی)',
    hallNumbered: (n) => `هۆلا ${n}`,
    unnamed: 'بێ ناڤ',
    thisHall: 'ڤێ هۆلێ',
    buildAllHallsBtn: (n) => `ئاڤاکرنا هەمی هۆلان (${n})`,
    autoCompleteBtn: 'تەمامکرنا خۆکار',
    autoCompleteTitle: 'تەمامکرنا پۆل، وانە، رێککەفت و چاڤدێرێن رێزێن هەیی',
    addHallPageBtn: 'لاپەڕێ هۆلێ',
    hallPagesCountLabel: (n) => `لاپەڕێن هۆل / کەرتان (${n} لاپەڕە):`,
    printAllPagesToggle: 'نیشاندان و چاپکرنا هەمی لاپەڕان پێکڤە',
    scopeSinglePage: 'تنێ ئەڤ لاپەڕە',
    scopeSelectedPages: 'چەند لاپەڕەک',
    scopeAllPages: 'هەمی لاپەڕە',
    selectPagesHint: 'وان هۆل / رۆژان دەستنیشان بکە یێن تو دخوازیت چاپ یان هاوردە بکەی:',
    combineAllHallsToggle: 'کۆمکرنا هەمی کەرت و هۆلان د ئێک لاپەڕی دا',
    activePageSettings: (name) => `رێکخستنا لاپەڕێ چالاک (${name})`,
    mainPageBadge: 'لاپەڕێ سەرەکی',
    likeHall1Btn: 'وەک هۆلا ١',
    likeHall1Title: 'ڤەگەڕاندنا ڤێ هۆلێ بۆ شێوێ هۆلا ١',
    refreshScheduleBtn: 'نووکرنا خشتەیی',
    refreshScheduleTitle: 'نووکرنا هەمی رۆژ و وانێن ڤێ هۆلێ',
    duplicatePageTitle: 'لەبەرگرتنا لاپەڕەیی',
    deletePageTitle: 'ژێبرنا لاپەڕەیی',
    gradesInHallLabel: (hall) => `پۆلێن د ناڤ ${hall} دا:`,
    selectAllGrades: 'هەلبژارتنا هەمی پۆلان',
    applyToAllHallsBtn: 'بۆ هەمی هۆلان',
    applyToAllHallsTitle: 'ئەڤ پۆلە بۆ هەمی هۆلان دانە',
    allHallsGradesTitle: 'رێکخستنا پۆلێن هەمی هۆلان پێکڤە',
    gradesCountLabel: (n) => `${n} پۆل`,
    unspecifiedLabel: 'نەدیارکری',
    deselectShort: 'لادان',
    typeGradeShortPlaceholder: 'نڤیسینا پۆل/بەش...',
    hallRowsHeader: (hall, n) => `رێزێن ${hall} (${n} رێز)`,
    dailySubtitle: 'هەر رۆژەکا ئەزموونێ لاپەڕەیەکێ سەربەخۆ یێ A4 هەیە',
    hallXSubjectBtn: 'هۆل × وانێن رۆژێ',
    oneRowPerSubjectBtn: 'رێزەک بۆ هەر وانەیەکێ',
    addDayPageBtn: 'لاپەڕێ رۆژێ',
    dayPagesCountLabel: (n) => `لاپەڕێن رۆژان (${n} لاپەڕە):`,
    dayLabel: (n, name) => `رۆژا ${n}: ${name}`,
    activeDaySettings: (name) => `رێکخستنا لاپەڕێ چالاک (${name})`,
    fillFromScheduleDayPlaceholder: 'پڕکرنا ڤی لاپەڕەیی ب رۆژەکا خشتەیێ ئەزموونان...',
    noSubjectTag: 'بێ وانە',
    dailyRowsHeading: 'کەرت و وانێن ڤێ رۆژێ:',
    addSectorRowBtn: 'کەرت / رێز',
    newSectorFallback: 'کەرتێ نوو',
    subjectItemTitle: (n, subject) => `وانا #${n}${subject ? ` — ${subject}` : ''}`,
    toasts: {
      schedulesRefreshed: 'داتایێن خشتەیێ ئەزموون و چاڤدێریێ هاتنە نووکرن.',
      jsonExported: 'پاشکەفتێ هەمی فۆرمان هاتە هناردن.',
      jsonInvalid: 'فایل شێوازێ دروست یێ فۆرمان نینە.',
      jsonImported: 'فۆرم ب سەرکەفتیانە هاتنە هاوردەکرن.',
      jsonReadError: 'خواندنا فایلی سەرکەفتی نەبوو.',
      logoUploaded: 'لۆگۆ ب سەرکەفتیانە بۆ فۆرمان هاتە دانان.',
      noLogoInSchedule: 'چ لۆگۆ د خشتەیێ ئەزموونان دا نەهاتییە هەلگرتن.',
      logoImported: 'لۆگۆ ژ خشتەیێ ئەزموونان هاتە هاوردەکرن.',
      colorsReset: 'رەنگێ هەمی ستوون و رێزان ڤەگەڕیا بنەڕەتی.',
      noSubjectsFound: 'چ وانە د خشتەیێ ئەزموونان دا نەهاتنە دیتن.',
      absencePagesBuilt: (n) => `بۆ هەر هۆل/کەرتەکی لاپەڕەیەکێ سەربەخۆ هاتە چێکرن (${n} لاپەڕە).`,
      hall1CopiedAll: 'هەمی هۆلێن دی وەک هۆلا ئێکێ هاتنە پڕکرن.',
      hallResetToFirst: 'ئەڤ هۆلە وەک هۆلا ئێکێ هاتە رێکخستنەڤە.',
      hallRowsUpdated: 'هەمی رۆژ و وانە و رێککەفتێن ڤی کەرتی هاتنە نووکرن.',
      gradeAddedToHall: (grade, hall) => `پۆلا ${grade} و رۆژێن ئەزموونا وێ بۆ ${hall} هاتنە زێدەکرن.`,
      hallGradesCleared: (hall) => `پۆلێن ${hall} هاتنە لادان.`,
      allGradesAddedToHall: (grades, hall) => `هەمی پۆل (${grades}) بۆ ${hall} هاتنە زێدەکرن.`,
      gradesAppliedAllHalls: (n) => `پۆلێن دیارکری بۆ هەمی هۆلان (${n} هۆل) هاتنە جێگیرکرن.`,
      customGradesAdded: (grades, hall) => `پۆلا ${grades} بۆ ${hall} و لاپەڕێ وێ هاتە زێدەکرن.`,
      absencesAutoCompleted: 'پۆل، وانە، رێککەفت و چاڤدێرێن رێزان ب خۆکار هاتنە تەمامکرن.',
      dailyPerSubjectBuilt: 'بۆ هەر رۆژەکێ لاپەڕەیەک هاتە چێکرن (رێزەک بۆ هەر وانەیەکا وێ رۆژێ).',
      dailyPerHallBuilt: 'بۆ هەر رۆژەکێ لاپەڕەیەک هاتە چێکرن و هەر وانە د رێزەکا تایبەت دا هاتە دانان.',
      dayImported: (day) => `وانە و پۆلێن رۆژا ${day} ب رێزێن جودا هاتنە هاوردەکرن.`,
      bookletProctorDatesCleared: 'هەمی رێککەفتێن فۆرما ب هاتنە ژێبرن؛ دشێی ب دەست بنڤیسی.',
      rowDuplicated: (n) => `${n} رێزێن دی ژ ڤێ وانەیێ هاتنە زێدەکرن.`,
    },
    clearDatesBtn: 'ژێبرنا رێککەفتان',
    duplicateRowBtn: 'دووبارە',
    duplicateRowTitle: 'دووبارەکرنا ڤێ وانە/رێزێ ل خوارا وێ',
    duplicateMultiLabel: 'هەژمارا دووبارەکرنا ڤێ وانەیێ',
    coverCopy: {
      subtitle: 'بەرگێ سپی یێ فەرمی بۆ فۆرمان چێبکە، زانیاری و لۆگۆی ب دڵێ خۆ دانە',
      clearAllBtn: 'ڤالاکرنا هەمیان',
      copyFromHeaderBtn: 'ئینان ژ سەرپەڕێ',
      pickExistingFormPlaceholder: 'هەلبژارتنا ناڤێ فۆرمێ ژ لیستا فۆرمان (أ - و)...',
      ministryLabel: 'وەزارەت',
      ministryPlaceholder: 'وەزارەتا پەروەردێ',
      generalDirLabel: 'رێڤەبەریا گشتی یا پەروەردێ',
      generalDirPlaceholder: 'رێڤەبەریا گشتی یا پەروەردێ ........',
      directorateLabel: 'رێڤەبەریا پەروەردێ',
      directoratePlaceholder: 'رێڤەبەریا پەروەردا ........',
      schoolLabel: 'ناڤێ قوتابخانە / ئامادەهیێ',
      schoolPlaceholder: 'ئامادەهیا ........',
      formNameLabel: 'ناڤێ فۆرمێ',
      formNamePlaceholder: 'ناڤێ فۆرمێ بنڤیسە یان ژ سەری هەلبژێرە...',
      subtitleLabel: 'خولا ئەزموونێ یان ناڤونیشانێ لاوەکی (ئارەزوومەندانە)',
      subtitlePlaceholder: 'نموونە: خولا ئێکێ',
      academicYearLabel: 'سالا خواندنێ',
      academicYearPlaceholder: '٢٠٢٥ - ٢٠٢٦',
      footerNoteLabel: 'تێبینی یان دەقێ خوارێ (ئارەزوومەندانە)',
      footerNotePlaceholder: 'هەر تێبینییەکا دی بۆ خوارا بەرگی...',
      logoSectionTitle: 'لۆگۆ لسەر بەرگی',
      uploadLogoBtn: 'دانانا لۆگۆیی',
      importLogoBtn: 'ژ سەرپەڕێ / خشتەیی',
      removeLogoBtn: 'لادانا لۆگۆیی',
      showLogoLabel: 'نیشاندانا لۆگۆیی لسەر بەرگی',
      logoPlacementLabel: 'جهێ لۆگۆیی:',
      placeTop: 'سەری',
      placeAboveTitle: 'سەر ناڤێ فۆرمێ',
      placeCorners: 'هەردوو گۆشەیێن سەری',
      logoSizeLabel: 'قەبارێ لۆگۆیی',
      styleSectionTitle: 'شێوازێ لاپەڕێ سپی و چوارچووڤەیی',
      borderStyleLabel: 'چوارچووڤێ لاپەڕەیی:',
      borderDouble: 'دوو هێلێن فەرمی',
      borderSingle: 'هێلەکا سادە',
      borderNone: 'سپی بێ چوارچووڤە',
      inkColorLabel: 'رەنگێ نڤیسین و هێلان:',
      noLogoAvailable: 'چ لۆگۆ د سەرپەڕە یان خشتەیی دا نەهاتە دیتن.',
    },
  },
  ar: {
    printSizeA4: 'حجم الطباعة A4',
    printSettingsToggle: 'إعدادات الطباعة والألوان والشعار',
    printAllCount: (count) => `طباعة الكل (${count} صفحة)`,
    backupBtn: 'نسخ احتياطي',
    restoreBtn: 'استعادة',
    resetBtn: 'إعادة ضبط',
    jsonFilename: 'الاستمارات-الامتحانية.json',
    printPaletteLabel: 'سمة الطباعة:',
    rowColColorsLabel: 'ألوان الأعمدة والصفوف:',
    perColumnBtn: 'لون كل عمود على حدة',
    setupLogoBtn: 'إعداد الشعار',
    colorLabels: {
      columnHeaderBg: 'خلفية ترويسة الأعمدة',
      columnHeaderText: 'نص ترويسة الأعمدة',
      evenRowBg: 'خلفية الصف الزوجي',
      oddRowBg: 'خلفية الصف الفردي',
      rowTextColor: 'لون نص الصفوف',
      borderColor: 'لون الحدود والخطوط',
      headerBg: 'خلفية الترويسة العلوية',
      headerText: 'نص الترويسة العلوية',
      accentColor: 'لون الخط الفاصل',
    },
    chooseLogoBtn: 'اختيار صورة الشعار',
    importLogoFromSchedule: 'من جدول الامتحانات',
    logoPreviewAlt: 'معاينة الشعار',
    officialHeaderCardTitle: 'بيانات الترويسة الرسمية (لجميع الاستمارات)',
    restoreDefaultTitle: 'استعادة العنوان الافتراضي',
    colorsSectionTitle: 'ألوان الأعمدة والصفوف (لجميع السجلات)',
    presetPalettesTitle: 'السمات الجاهزة:',
    perColumnTitle: (letter, shortTitle) => `لون مخصص لكل عمود (${letter}. ${shortTitle})`,
    optionalLabel: 'اختياري',
    removeColColorTitle: 'إزالة لون العمود',
    pageAndFontTitle: 'حجم الصفحة والخط',
    a4OrientationLabel: 'اتجاه A4:',
    landscapeShort: 'أفقي',
    portraitShort: 'عمودي',
    rowsPerPageLabel: 'الصفوف في كل صفحة:',
    rowsPerPageAuto: 'تلقائي (حتى ٢٠ صفاً)',
    rowsPerPageOption: (n) => `${n} صف`,
    rowColorTitle: 'تغيير لون هذا الصف',
    rowColorLabel: 'لون',
    removeRowColorTitle: 'إزالة لون الصف',
    multiGradeLabel: 'اختيار الصفوف (واحد أو أكثر):',
    multiGradeForHall: (hall) => `صفوف ${hall}:`,
    clearAll: 'إلغاء الكل',
    selectAll: 'تحديد الكل',
    linkedScheduleTitle: 'مرتبط بجدول الامتحانات',
    stageLabel: 'المرحلة:',
    gradesCountUnit: 'صف',
    subjectsCountUnit: 'مادة',
    refreshBtn: 'تحديث',
    addThreeEmpty: '+ ٣ فارغة',
    rowPrefix: 'صف',
    handwrittenBlankNote: '(فارغ للكتابة اليدوية)',
    quickPickSubjectGrade: 'اختيار سريع للمادة والمرحلة من جدول الامتحانات...',
    quickPickSubjectGradeDate: 'اختيار سريع للمادة والصف والتاريخ من جدول الامتحانات...',
    quickPickSubjectStageGrade: 'اختيار سريع للمادة والمرحلة والصف من جدول الامتحانات...',
    quickPickDailySubject: 'اختيار المادة والصف من جدول الامتحانات...',
    thisDayPrefix: 'هذا اليوم:',
    copySuffix: '(نسخة)',
    hallNumbered: (n) => `القاعة ${n}`,
    unnamed: 'بدون اسم',
    thisHall: 'هذه القاعة',
    buildAllHallsBtn: (n) => `إنشاء جميع القاعات (${n})`,
    autoCompleteBtn: 'إكمال تلقائي',
    autoCompleteTitle: 'إكمال الصف والمادة والتاريخ والمراقب للصفوف الحالية',
    addHallPageBtn: 'صفحة قاعة',
    hallPagesCountLabel: (n) => `صفحات القاعات / القطاعات (${n} صفحة):`,
    printAllPagesToggle: 'عرض وطباعة جميع الصفحات معاً',
    scopeSinglePage: 'هذه الصفحة فقط',
    scopeSelectedPages: 'صفحات محددة',
    scopeAllPages: 'كل الصفحات',
    selectPagesHint: 'اختر القاعات / الأيام المطلوبة للطباعة أو التصدير:',
    combineAllHallsToggle: 'جمع جميع القطاعات والقاعات في صفحة واحدة',
    activePageSettings: (name) => `إعدادات الصفحة النشطة (${name})`,
    mainPageBadge: 'الصفحة الرئيسية',
    likeHall1Btn: 'مثل القاعة ١',
    likeHall1Title: 'إعادة هذه القاعة لتطابق القاعة ١',
    refreshScheduleBtn: 'تحديث الجدول',
    refreshScheduleTitle: 'تحديث جميع أيام ومواد هذه القاعة',
    duplicatePageTitle: 'نسخ الصفحة',
    deletePageTitle: 'حذف الصفحة',
    gradesInHallLabel: (hall) => `الصفوف داخل ${hall}:`,
    selectAllGrades: 'تحديد جميع الصفوف',
    applyToAllHallsBtn: 'لجميع القاعات',
    applyToAllHallsTitle: 'تطبيق هذه الصفوف على جميع القاعات',
    allHallsGradesTitle: 'إعداد صفوف جميع القاعات معاً',
    gradesCountLabel: (n) => `${n} صف`,
    unspecifiedLabel: 'غير محدد',
    deselectShort: 'إلغاء',
    typeGradeShortPlaceholder: 'كتابة الصف/الشعبة...',
    hallRowsHeader: (hall, n) => `صفوف ${hall} (${n} صف)`,
    dailySubtitle: 'كل يوم امتحاني له صفحة A4 مستقلة',
    hallXSubjectBtn: 'قاعة × مواد اليوم',
    oneRowPerSubjectBtn: 'صف لكل مادة',
    addDayPageBtn: 'صفحة يوم',
    dayPagesCountLabel: (n) => `صفحات الأيام (${n} صفحة):`,
    dayLabel: (n, name) => `اليوم ${n}: ${name}`,
    activeDaySettings: (name) => `إعدادات الصفحة النشطة (${name})`,
    fillFromScheduleDayPlaceholder: 'ملء هذه الصفحة بيوم من جدول الامتحانات...',
    noSubjectTag: 'بدون مادة',
    dailyRowsHeading: 'القطاعات والمواد لهذا اليوم:',
    addSectorRowBtn: 'قطاع / صف',
    newSectorFallback: 'قطاع جديد',
    subjectItemTitle: (n, subject) => `مادة #${n}${subject ? ` — ${subject}` : ''}`,
    toasts: {
      schedulesRefreshed: 'تم تحديث بيانات جدول الامتحانات والمراقبة.',
      jsonExported: 'تم تصدير النسخة الاحتياطية لجميع الاستمارات.',
      jsonInvalid: 'الملف لا يطابق صيغة الاستمارات الصحيحة.',
      jsonImported: 'تم استيراد الاستمارات بنجاح.',
      jsonReadError: 'تعذر قراءة الملف.',
      logoUploaded: 'تم تعيين الشعار للاستمارات بنجاح.',
      noLogoInSchedule: 'لا يوجد شعار محفوظ في جدول الامتحانات.',
      logoImported: 'تم استيراد الشعار من جدول الامتحانات.',
      colorsReset: 'تمت إعادة ألوان جميع الأعمدة والصفوف إلى الوضع الافتراضي.',
      noSubjectsFound: 'لم يتم العثور على مواد في جدول الامتحانات.',
      absencePagesBuilt: (n) => `تم إنشاء صفحة مستقلة لكل قاعة/قطاع (${n} صفحة).`,
      hall1CopiedAll: 'تم ملء جميع القاعات الأخرى مطابقة للقاعة الأولى.',
      hallResetToFirst: 'تمت إعادة ضبط هذه القاعة لتطابق القاعة الأولى.',
      hallRowsUpdated: 'تم تحديث جميع الأيام والمواد والتواريخ لهذا القطاع.',
      gradeAddedToHall: (grade, hall) => `تمت إضافة الصف ${grade} وأيام امتحاناته إلى ${hall}.`,
      hallGradesCleared: (hall) => `تمت إزالة صفوف ${hall}.`,
      allGradesAddedToHall: (grades, hall) => `تمت إضافة جميع الصفوف (${grades}) إلى ${hall}.`,
      gradesAppliedAllHalls: (n) => `تم تثبيت الصفوف المحددة لجميع القاعات (${n} قاعة).`,
      customGradesAdded: (grades, hall) => `تمت إضافة الصف ${grades} إلى ${hall} وصفحته.`,
      absencesAutoCompleted: 'تم إكمال الصف والمادة والتاريخ والمراقب تلقائياً.',
      dailyPerSubjectBuilt: 'تم إنشاء صفحة لكل يوم (صف واحد لكل مادة في ذلك اليوم).',
      dailyPerHallBuilt: 'تم إنشاء صفحة لكل يوم مع إدراج كل مادة في صف مخصص.',
      dayImported: (day) => `تم استيراد مواد وصفوف يوم ${day} في صفوف منفصلة.`,
      bookletProctorDatesCleared: 'تم مسح جميع تواريخ الاستمارة ب؛ يمكنك إدخالها يدوياً.',
      rowDuplicated: (n) => `تمت إضافة ${n} صفوف مكررة من هذه المادة.`,
    },
    clearDatesBtn: 'مسح التواريخ',
    duplicateRowBtn: 'تكرار',
    duplicateRowTitle: 'تكرار هذه المادة / الصف أسفله مباشرة',
    duplicateMultiLabel: 'عدد مرات تكرار هذه المادة',
    coverCopy: {
      subtitle: 'إنشاء غلاف أبيض رسمي للاستمارات مع إمكانية إدخال البيانات وإضافة الشعار',
      clearAllBtn: 'تفريغ الكل',
      copyFromHeaderBtn: 'جلب من الترويسة',
      pickExistingFormPlaceholder: 'اختيار اسم استمارة من القائمة (أ - و)...',
      ministryLabel: 'الوزارة',
      ministryPlaceholder: 'وزارة التربية',
      generalDirLabel: 'المديرية العامة للتربية',
      generalDirPlaceholder: 'المديرية العامة للتربية في ........',
      directorateLabel: 'مديرية التربية',
      directoratePlaceholder: 'مديرية تربية ........',
      schoolLabel: 'اسم المدرسة / الإعدادية',
      schoolPlaceholder: 'إعدادية ........',
      formNameLabel: 'اسم الاستمارة',
      formNamePlaceholder: 'اكتب اسم الاستمارة أو اختره من الأعلى...',
      subtitleLabel: 'الدور الامتحاني أو عنوان فرعي (اختياري)',
      subtitlePlaceholder: 'مثال: الدور الأول',
      academicYearLabel: 'العام الدراسي',
      academicYearPlaceholder: '٢٠٢٥ - ٢٠٢٦',
      footerNoteLabel: 'ملاحظة أسفل الغلاف (اختياري)',
      footerNotePlaceholder: 'أي نص إضافي أسفل الغلاف...',
      logoSectionTitle: 'الشعار على الغلاف',
      uploadLogoBtn: 'رفع الشعار',
      importLogoBtn: 'من الترويسة / الجدول',
      removeLogoBtn: 'إزالة الشعار',
      showLogoLabel: 'إظهار الشعار على الغلاف',
      logoPlacementLabel: 'موضع الشعار:',
      placeTop: 'الأعلى',
      placeAboveTitle: 'فوق اسم الاستمارة',
      placeCorners: 'الزاويتان العلويتان',
      logoSizeLabel: 'حجم الشعار',
      styleSectionTitle: 'نمط الصفحة البيضاء والإطار',
      borderStyleLabel: 'إطار الصفحة:',
      borderDouble: 'إطار رسمي مزدوج',
      borderSingle: 'إطار بسيط',
      borderNone: 'أبيض بدون إطار',
      inkColorLabel: 'لون النص والإطار:',
      noLogoAvailable: 'لا يوجد شعار محفوظ في الترويسة أو الجدول.',
    },
  },
  en: {
    printSizeA4: 'A4 Print Size',
    printSettingsToggle: 'Print, Color & Logo Settings',
    printAllCount: (count) => `Print All (${count} pages)`,
    backupBtn: 'Backup',
    restoreBtn: 'Restore',
    resetBtn: 'Reset',
    jsonFilename: 'exam-forms-backup.json',
    printPaletteLabel: 'Print Theme:',
    rowColColorsLabel: 'Row & Column Colors:',
    perColumnBtn: 'Per-Column Colors',
    setupLogoBtn: 'Logo Setup',
    colorLabels: {
      columnHeaderBg: 'Column Header Bg',
      columnHeaderText: 'Column Header Text',
      evenRowBg: 'Even Row Bg',
      oddRowBg: 'Odd Row Bg',
      rowTextColor: 'Row Text Color',
      borderColor: 'Grid & Border Color',
      headerBg: 'Top Header Bg',
      headerText: 'Top Header Text',
      accentColor: 'Accent Divider Color',
    },
    chooseLogoBtn: 'Choose Logo Image',
    importLogoFromSchedule: 'From Exam Schedule',
    logoPreviewAlt: 'Logo preview',
    officialHeaderCardTitle: 'Official Header Information (All Forms)',
    restoreDefaultTitle: 'Restore Default Title',
    colorsSectionTitle: 'Column & Row Colors (All Forms)',
    presetPalettesTitle: 'Preset Themes:',
    perColumnTitle: (letter, shortTitle) => `Custom Color Per Column (${letter}. ${shortTitle})`,
    optionalLabel: 'Optional',
    removeColColorTitle: 'Remove column color',
    pageAndFontTitle: 'Page Size & Font',
    a4OrientationLabel: 'A4 Orientation:',
    landscapeShort: 'Landscape',
    portraitShort: 'Portrait',
    rowsPerPageLabel: 'Rows per page:',
    rowsPerPageAuto: 'Auto (up to 20)',
    rowsPerPageOption: (n) => `${n} rows`,
    rowColorTitle: 'Change this row color',
    rowColorLabel: 'Color',
    removeRowColorTitle: 'Remove row color',
    multiGradeLabel: 'Select grades (one or more):',
    multiGradeForHall: (hall) => `Grades in ${hall}:`,
    clearAll: 'Clear All',
    selectAll: 'Select All',
    linkedScheduleTitle: 'Linked with Exam Schedule',
    stageLabel: 'Stage:',
    gradesCountUnit: 'grades',
    subjectsCountUnit: 'subjects',
    refreshBtn: 'Refresh',
    addThreeEmpty: '+3 Blank',
    rowPrefix: 'Row',
    handwrittenBlankNote: '(blank for handwriting)',
    quickPickSubjectGrade: 'Quick pick subject & stage from exam schedule...',
    quickPickSubjectGradeDate: 'Quick pick subject, grade & date from exam schedule...',
    quickPickSubjectStageGrade: 'Quick pick subject, stage & grade from exam schedule...',
    quickPickDailySubject: 'Pick subject & grade from exam schedule...',
    thisDayPrefix: 'This Day:',
    copySuffix: '(Copy)',
    hallNumbered: (n) => `Hall ${n}`,
    unnamed: 'Unnamed',
    thisHall: 'this hall',
    buildAllHallsBtn: (n) => `Build All Halls (${n})`,
    autoCompleteBtn: 'Auto-Complete',
    autoCompleteTitle: 'Auto-fill grade, subject, date & proctor on existing rows',
    addHallPageBtn: 'Hall Page',
    hallPagesCountLabel: (n) => `Hall / Sector Pages (${n} pages):`,
    printAllPagesToggle: 'Preview & print all pages together',
    scopeSinglePage: 'Active Page',
    scopeSelectedPages: 'Select Pages',
    scopeAllPages: 'All Pages',
    selectPagesHint: 'Select pages to include in print & export:',
    combineAllHallsToggle: 'Combine all sectors & halls on one page',
    activePageSettings: (name) => `Active Page Settings (${name})`,
    mainPageBadge: 'Master Template',
    likeHall1Btn: 'Match Hall 1',
    likeHall1Title: 'Reset this hall to match Hall 1',
    refreshScheduleBtn: 'Sync Schedule',
    refreshScheduleTitle: 'Update all days & subjects for this hall',
    duplicatePageTitle: 'Duplicate page',
    deletePageTitle: 'Delete page',
    gradesInHallLabel: (hall) => `Grades in ${hall}:`,
    selectAllGrades: 'Select All Grades',
    applyToAllHallsBtn: 'Apply to All Halls',
    applyToAllHallsTitle: 'Assign these grades to every hall',
    allHallsGradesTitle: 'Configure Grades for All Halls',
    gradesCountLabel: (n) => `${n} grades`,
    unspecifiedLabel: 'Not set',
    deselectShort: 'Clear',
    typeGradeShortPlaceholder: 'Add grade/section...',
    hallRowsHeader: (hall, n) => `Rows for ${hall} (${n} rows)`,
    dailySubtitle: 'Each examination day has its own standalone A4 page',
    hallXSubjectBtn: 'Hall × Day Subjects',
    oneRowPerSubjectBtn: 'One Row per Subject',
    addDayPageBtn: 'Day Page',
    dayPagesCountLabel: (n) => `Day Pages (${n} pages):`,
    dayLabel: (n, name) => `Day ${n}: ${name}`,
    activeDaySettings: (name) => `Active Day Settings (${name})`,
    fillFromScheduleDayPlaceholder: 'Fill this page from an exam schedule day...',
    noSubjectTag: 'No subject',
    dailyRowsHeading: 'Sectors & Subjects for This Day:',
    addSectorRowBtn: 'Sector / Row',
    newSectorFallback: 'New Sector',
    subjectItemTitle: (n, subject) => `Subject #${n}${subject ? ` — ${subject}` : ''}`,
    toasts: {
      schedulesRefreshed: 'Exam schedule and proctoring data refreshed.',
      jsonExported: 'All exam forms backup exported.',
      jsonInvalid: 'Invalid exam forms file format.',
      jsonImported: 'Exam forms imported successfully.',
      jsonReadError: 'Failed to read the selected file.',
      logoUploaded: 'Logo applied to all exam forms.',
      noLogoInSchedule: 'No saved logo found in the exam schedule.',
      logoImported: 'Logo imported from the exam schedule.',
      colorsReset: 'All row and column colors reset to defaults.',
      noSubjectsFound: 'No subjects found in the exam schedule.',
      absencePagesBuilt: (n) => `Built a dedicated page per hall/sector (${n} pages).`,
      hall1CopiedAll: 'All other halls populated from Hall 1.',
      hallResetToFirst: 'This hall was reset to match Hall 1.',
      hallRowsUpdated: 'All days, subjects & dates updated for this sector.',
      gradeAddedToHall: (grade, hall) => `Grade ${grade} and its exam dates added to ${hall}.`,
      hallGradesCleared: (hall) => `Cleared grades for ${hall}.`,
      allGradesAddedToHall: (grades, hall) => `All grades (${grades}) added to ${hall}.`,
      gradesAppliedAllHalls: (n) => `Selected grades applied across all halls (${n} halls).`,
      customGradesAdded: (grades, hall) => `Grade ${grades} added to ${hall} and its page.`,
      absencesAutoCompleted: 'Rows auto-completed with grade, subject, date & proctor.',
      dailyPerSubjectBuilt: 'Built one page per day (one row per subject).',
      dailyPerHallBuilt: 'Built one page per day with separate rows per hall and subject.',
      dayImported: (day) => `Imported subjects & grades for ${day}.`,
      bookletProctorDatesCleared: 'All dates in Form B were cleared for manual entry.',
      rowDuplicated: (n) => `Added ${n} duplicate row(s) for this subject.`,
    },
    clearDatesBtn: 'Clear Dates',
    duplicateRowBtn: 'Duplicate',
    duplicateRowTitle: 'Duplicate this subject row directly below',
    duplicateMultiLabel: 'Number of copies to duplicate',
    coverCopy: {
      subtitle: 'Create a clean white official cover page with custom text and logo for any form',
      clearAllBtn: 'Clear All',
      copyFromHeaderBtn: 'Copy from Header',
      pickExistingFormPlaceholder: 'Pick a form title from existing forms (A - F)...',
      ministryLabel: 'Ministry',
      ministryPlaceholder: 'Ministry of Education',
      generalDirLabel: 'General Directorate',
      generalDirPlaceholder: 'General Directorate of Education ........',
      directorateLabel: 'Education Directorate',
      directoratePlaceholder: 'Directorate of Education ........',
      schoolLabel: 'School Name',
      schoolPlaceholder: 'High School ........',
      formNameLabel: 'Form Name',
      formNamePlaceholder: 'Enter form title or pick one above...',
      subtitleLabel: 'Exam Round / Subtitle (Optional)',
      subtitlePlaceholder: 'e.g. First Round',
      academicYearLabel: 'Academic Year',
      academicYearPlaceholder: '2025 - 2026',
      footerNoteLabel: 'Bottom Note (Optional)',
      footerNotePlaceholder: 'Any optional note at bottom of cover...',
      logoSectionTitle: 'Cover Logo',
      uploadLogoBtn: 'Upload Logo',
      importLogoBtn: 'From Header / Schedule',
      removeLogoBtn: 'Remove Logo',
      showLogoLabel: 'Show logo on cover',
      logoPlacementLabel: 'Logo Placement:',
      placeTop: 'Top Center',
      placeAboveTitle: 'Above Form Name',
      placeCorners: 'Top Corners',
      logoSizeLabel: 'Logo Size',
      styleSectionTitle: 'White Page Frame & Ink Style',
      borderStyleLabel: 'Page Frame:',
      borderDouble: 'Official Double Frame',
      borderSingle: 'Single Border',
      borderNone: 'Plain White (No Border)',
      inkColorLabel: 'Text & Frame Ink:',
      noLogoAvailable: 'No logo found in header or exam schedule.',
    },
  },
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export const ExamFormsManager: React.FC = () => {
  const { lang, dir, t, defaults, localizeText, formatNum } = useLanguage();
  const uiCopy = FORMS_UI_COPY[lang];
  const formMeta = getExamFormMeta(lang);
  const formColumns = getExamFormColumns(lang);
  const themePresets = THEME_SWATCHES.map((item) => ({
    id: item.id,
    label: t.examForms.themeLabels[item.id],
    swatch: item.swatch,
  }));

  const [state, setState] = useState<ExamFormsState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ExamFormsState>;
        if (parsed && parsed.header && parsed.audit) {
          return normalizeExamFormsState(parsed, lang);
        }
      }
    } catch {
      // Fallback
    }
    return createInitialExamFormsState(lang);
  });

  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [editorPane, setEditorPane] = useState<'form' | 'header' | 'design'>('form');
  const [showPrintBar, setShowPrintBar] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const [sheetNaturalHeight, setSheetNaturalHeight] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [proctoringSource, setProctoringSource] = useState<ProctoringState>(() =>
    loadSavedProctoringForForms(lang)
  );
  const [examCatalog, setExamCatalog] = useState<ExamScheduleCatalog>(() =>
    extractExamScheduleCatalog(lang)
  );
  const [showHallGradesPanel, setShowHallGradesPanel] = useState<boolean>(false);
  const [hallGradeDrafts, setHallGradeDrafts] = useState<Record<string, string>>({});

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const pdfContainerRef = useRef<HTMLDivElement | null>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);
  const coverLogoUploadRef = useRef<HTMLInputElement | null>(null);
  const lastExternalSyncSigRef = useRef<string>('');

  const deferredSheetState = useDeferredValue(state);
  const baseSheetWidth = state.orientation === 'landscape' ? 1080 : 780;
  const activePreviewScale = isExportingPdf || isExportingPng ? 1 : previewScale;

  useEffect(() => {
    const frameEl = previewFrameRef.current;
    if (!frameEl || typeof ResizeObserver === 'undefined') return;
    let rafId: number | null = null;
    const updateScale = () => {
      if (frameEl.clientWidth <= 0) return;
      const style = window.getComputedStyle(frameEl);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const avail = Math.max(240, frameEl.clientWidth - padX - 4);
      const next = Math.min(1, Math.max(0.25, Math.round((avail / baseSheetWidth) * 1000) / 1000));
      setPreviewScale((prev) => (Math.abs(prev - next) < 0.004 ? prev : next));
    };
    updateScale();
    const ro = new ResizeObserver(() => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateScale();
      });
    });
    ro.observe(frameEl);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [baseSheetWidth, mobileView]);

  useEffect(() => {
    const el = pdfContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let rafId: number | null = null;
    const updateHeight = () => {
      const h = Math.max(el.scrollHeight, el.offsetHeight);
      if (h > 0) {
        setSheetNaturalHeight((prev) => (Math.abs(prev - h) <= 2 ? prev : h));
      }
    };
    updateHeight();
    const ro = new ResizeObserver(() => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateHeight();
      });
    });
    ro.observe(el);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [state.activeForm, mobileView, baseSheetWidth]);

  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore quota errors
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [state]);

  useEffect(() => {
    const flushState = () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current));
      } catch {
        // Ignore quota errors
      }
    };
    window.addEventListener('beforeunload', flushState);
    return () => {
      window.removeEventListener('beforeunload', flushState);
      flushState();
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const applyLiveProctorsToDailyPages = (
    proc: ProctoringState,
    exam?: ExamScheduleState
  ) => {
    const examData = exam ?? loadSavedExamScheduleForForms(lang);
    const teacherNameSet = new Set(proc.teachers.map((t) => t.name.trim()).filter(Boolean));
    setState((prev) => {
      let changed = false;
      const nextPages = prev.dailyHandover.pages.map((page, pIdx) => ({
        ...page,
        rows: page.rows.map((row) => {
          const resolved = resolveProctorsForDayAndSector(
            proc,
            page.date,
            page.dayName,
            pIdx,
            row.sector,
            '\n',
            examData
          );
          if (!resolved) return row;
          const currentTrimmed = row.proctorNameAndSignGive.trim();
          const currentParts = currentTrimmed
            .split(/\n|\s*\/\s*/)
            .map((s) => s.trim())
            .filter(Boolean);
          const isAutoPopulatedOnly =
            currentTrimmed === '' ||
            (currentParts.length > 0 && currentParts.every((p) => teacherNameSet.has(p)));
          if (isAutoPopulatedOnly && currentTrimmed !== resolved) {
            changed = true;
            return { ...row, proctorNameAndSignGive: resolved };
          }
          return row;
        }),
      }));
      if (!changed) return prev;
      return {
        ...prev,
        dailyHandover: { ...prev.dailyHandover, pages: nextPages },
      };
    });
  };

  const applyLiveProctorsToAbsencePages = (
    proc: ProctoringState,
    exam?: ExamScheduleState
  ) => {
    const examData = exam ?? loadSavedExamScheduleForForms(lang);
    const teacherNameSet = new Set(proc.teachers.map((t) => t.name.trim()).filter(Boolean));
    setState((prev) => {
      let changed = false;
      const nextPages = prev.absences.pages.map((page) => {
        const pageHall = page.sectorOrHall.trim();
        let pageChanged = false;
        const nextRows = page.rows.map((row) => {
          const effectiveHall = pageHall || row.sectorOrHall.trim();
          const alignedHall =
            pageHall && row.sectorOrHall.trim() !== pageHall ? pageHall : row.sectorOrHall;
          if (alignedHall !== row.sectorOrHall) {
            pageChanged = true;
          }
          if (!effectiveHall || !row.examDate.trim()) {
            return alignedHall !== row.sectorOrHall
              ? { ...row, sectorOrHall: alignedHall }
              : row;
          }
          const resolved = resolveProctorsForSectorAndDate(
            proc,
            row.examDate,
            effectiveHall,
            ' / ',
            examData
          );
          const currentTrimmed = row.sectorProctor.trim();
          if (resolved) {
            if (currentTrimmed !== resolved) {
              pageChanged = true;
              return { ...row, sectorOrHall: alignedHall, sectorProctor: resolved };
            }
          } else if (currentTrimmed) {
            const currentParts = currentTrimmed
              .split(/\n|\s*\/\s*/)
              .map((s) => s.trim())
              .filter(Boolean);
            if (currentParts.length > 0 && currentParts.every((p) => teacherNameSet.has(p))) {
              pageChanged = true;
              return { ...row, sectorOrHall: alignedHall, sectorProctor: '' };
            }
          }
          return alignedHall !== row.sectorOrHall
            ? { ...row, sectorOrHall: alignedHall }
            : row;
        });
        if (pageChanged) {
          changed = true;
          return { ...page, rows: nextRows };
        }
        return page;
      });
      if (!changed) return prev;
      return {
        ...prev,
        absences: { ...prev.absences, pages: nextPages },
      };
    });
  };

  const syncHallGradesFromProctoring = (proc: ProctoringState) => {
    setState((prev) => {
      const nextHallGrades: Record<string, string[]> = { ...(prev.absences.hallGrades ?? {}) };
      const changedHallNorms = new Set<string>();
      proc.halls.forEach((h) => {
        if (!Array.isArray(h.grades)) return;
        const matchedKey = findHallKeyMatch(nextHallGrades, h.name) || h.name;
        const current = nextHallGrades[matchedKey] ?? [];
        if (JSON.stringify(current) !== JSON.stringify(h.grades)) {
          nextHallGrades[matchedKey] = h.grades;
          changedHallNorms.add(normStr(h.name));
        }
      });

      const currentPages = prev.absences.pages ?? [];
      const existingHallSet = new Set(currentPages.map((p) => normStr(p.sectorOrHall)));
      const missingHalls = proc.halls.filter(
        (h) => h.name.trim() && !existingHallSet.has(normStr(h.name))
      );

      if (changedHallNorms.size === 0 && missingHalls.length === 0) return prev;

      const exam = loadSavedExamScheduleForForms(lang);
      let nextPages = currentPages.map((p) =>
        changedHallNorms.has(normStr(p.sectorOrHall))
          ? {
              ...p,
              rows: buildRowsForSingleHall({
                hallName: p.sectorOrHall,
                hallGrades: nextHallGrades,
                existingRows: p.rows,
                exam,
                proctoring: proc,
              }),
            }
          : p
      );

      if (missingHalls.length > 0) {
        const extraPages: SectorAbsencePage[] = missingHalls.map((h) => ({
          id: makeId('sa_page'),
          sectorOrHall: h.name,
          note: '',
          rows: buildRowsForSingleHall({
            hallName: h.name,
            hallGrades: nextHallGrades,
            exam,
            proctoring: proc,
          }),
        }));
        nextPages = [...nextPages, ...extraPages];
      }

      const activePageId =
        prev.absences.activePageId &&
        nextPages.some((p) => p.id === prev.absences.activePageId)
          ? prev.absences.activePageId
          : nextPages[0]?.id ?? '';

      return {
        ...prev,
        absences: {
          ...prev.absences,
          hallGrades: nextHallGrades,
          pages: nextPages,
          activePageId,
        },
      };
    });
  };

  const refreshLinkedSchedules = (notify = false) => {
    const proc = loadSavedProctoringForForms(lang);
    const exam = loadSavedExamScheduleForForms(lang);
    setProctoringSource(proc);
    setExamCatalog(extractExamScheduleCatalog(lang));
    applyLiveProctorsToDailyPages(proc, exam);
    syncHallGradesFromProctoring(proc);
    setState((prev) => {
      let changed = false;
      const nextPages = prev.absences.pages.map((p) => ({
        ...p,
        rows: p.rows.map((r) => {
          if (r.examDate.trim() || !r.subject.trim()) return r;
          const resolvedDate = resolveDateForSubjectAndGrade(exam, r.subject, r.gradeSection);
          if (!resolvedDate) return r;
          changed = true;
          const hallName = p.sectorOrHall.trim() || r.sectorOrHall.trim();
          const resolvedProctor = hallName
            ? resolveProctorsForSectorAndDate(proc, resolvedDate, hallName, ' / ', exam)
            : '';
          return {
            ...r,
            examDate: resolvedDate,
            sectorProctor: resolvedProctor || r.sectorProctor,
          };
        }),
      }));
      if (!changed) return prev;
      return {
        ...prev,
        absences: { ...prev.absences, pages: nextPages },
      };
    });
    applyLiveProctorsToAbsencePages(proc, exam);
    if (notify) {
      showToast(uiCopy.toasts.schedulesRefreshed);
    }
  };

  useEffect(() => {
    const refresh = () => {
      let procRaw = '';
      let examRaw = '';
      try {
        procRaw = localStorage.getItem('zend_proctoring_scheduler_v2') ?? '';
        examRaw = localStorage.getItem('zend_exam_schedule_builder_v1') ?? '';
      } catch {
        // Ignore storage read error
      }
      const sig = `${lang}::${procRaw}::${examRaw}`;
      if (sig === lastExternalSyncSigRef.current) return;
      lastExternalSyncSigRef.current = sig;

      const proc = loadSavedProctoringForForms(lang);
      const exam = loadSavedExamScheduleForForms(lang);
      setProctoringSource(proc);
      setExamCatalog(extractExamScheduleCatalog(lang));
      applyLiveProctorsToDailyPages(proc, exam);
      syncHallGradesFromProctoring(proc);
      applyLiveProctorsToAbsencePages(proc, exam);
    };
    refresh();
    const forceRefresh = () => {
      lastExternalSyncSigRef.current = '';
      refresh();
    };
    window.addEventListener('focus', forceRefresh);
    window.addEventListener('storage', forceRefresh);
    return () => {
      window.removeEventListener('focus', forceRefresh);
      window.removeEventListener('storage', forceRefresh);
    };
  }, [state.activeForm, lang]);

  const activeMeta =
    formMeta.find((m) => m.id === state.activeForm) ?? formMeta[0];
  const resolvedActiveTitle =
    state.customTitles?.[state.activeForm]?.trim() || activeMeta.fullTitle;

  const getFormIcon = (id: ExamFormId) => {
    switch (id) {
      case 'audit':
        return <CheckSquare className="h-4 w-4 shrink-0" />;
      case 'booklet-proctor':
        return <BookOpenCheck className="h-4 w-4 shrink-0" />;
      case 'booklet-teacher':
        return <UserCheck className="h-4 w-4 shrink-0" />;
      case 'absences':
        return <UserX className="h-4 w-4 shrink-0" />;
      case 'daily-handover':
        return <CalendarDays className="h-4 w-4 shrink-0" />;
      case 'questions':
        return <FileText className="h-4 w-4 shrink-0" />;
      case 'cover':
        return <BookMarked className="h-4 w-4 shrink-0" />;
    }
  };

  const waitForUnscaledLayout = () =>
    new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

  const handlePrint = () => {
    const target = sheetRef.current ?? pdfContainerRef.current;
    const wasHiddenOnMobile = Boolean(
      target && target.offsetParent === null && mobileView === 'editor'
    );
    if (wasHiddenOnMobile) {
      flushSync(() => {
        setMobileView('preview');
      });
      const restoreMobileView = () => {
        setMobileView('editor');
      };
      window.addEventListener('afterprint', restoreMobileView, { once: true });
    }
    triggerPrintWithPdfFallback(() => {
      void handleDownloadPdf();
    });
  };

  const handleDownloadPng = async () => {
    const sheetCount =
      pdfContainerRef.current?.querySelectorAll('.print-only-sheet').length ?? 0;
    const target =
      sheetCount > 1 && pdfContainerRef.current ? pdfContainerRef.current : sheetRef.current;
    if (!target) return;
    const wasHiddenOnMobile = target.offsetParent === null && mobileView === 'editor';
    setIsExportingPng(true);
    if (wasHiddenOnMobile) {
      setMobileView('preview');
    }
    try {
      await waitForUnscaledLayout();
      if (wasHiddenOnMobile) {
        await waitForUnscaledLayout();
      }
      const selectedAbsCount = resolveSelectedSectionPages(state.absences).length;
      const suffix =
        state.activeForm === 'absences' &&
        !state.absences.combineAllHallsOnOnePage &&
        selectedAbsCount <= 1 &&
        activeAbsencePage?.sectorOrHall
          ? `-${localizeText(activeAbsencePage.sectorOrHall)}`
          : '';
      await exportElementAsPng(
        target,
        `${activeMeta.shortTitle}${suffix}-${localizeText(state.header.schoolName)}.png`
      );
      showToast(t.examForms.toasts.pngOk);
    } catch {
      showToast(t.examForms.toasts.pngErr);
    } finally {
      if (wasHiddenOnMobile) {
        setMobileView('editor');
      }
      setIsExportingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    const target = pdfContainerRef.current ?? sheetRef.current;
    if (!target) return;
    const wasHiddenOnMobile = target.offsetParent === null && mobileView === 'editor';
    setIsExportingPdf(true);
    if (wasHiddenOnMobile) {
      setMobileView('preview');
    }
    try {
      await waitForUnscaledLayout();
      if (wasHiddenOnMobile) {
        await waitForUnscaledLayout();
      }
      const selectedAbsCount = resolveSelectedSectionPages(state.absences).length;
      const isMultiAbsence =
        state.activeForm === 'absences' &&
        (selectedAbsCount > 1 || Boolean(state.absences.combineAllHallsOnOnePage));
      const suffix =
        state.activeForm === 'absences' && !isMultiAbsence && activeAbsencePage?.sectorOrHall
          ? `-${localizeText(activeAbsencePage.sectorOrHall)}`
          : '';
      await exportElementAsPdf(
        target,
        `${activeMeta.shortTitle}${suffix}-${localizeText(state.header.schoolName)}.pdf`,
        {
          format: 'a4',
          orientation: state.orientation,
          marginMm: 7,
        }
      );
      showToast(t.examForms.toasts.pdfOk);
    } catch {
      showToast(t.examForms.toasts.pdfErr);
    } finally {
      if (wasHiddenOnMobile) {
        setMobileView('editor');
      }
      setIsExportingPdf(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = uiCopy.jsonFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(uiCopy.toasts.jsonExported);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<ExamFormsState>;
        if (!parsed.header || !parsed.audit) {
          showToast(uiCopy.toasts.jsonInvalid);
          return;
        }
        setState(normalizeExamFormsState(parsed, lang));
        showToast(uiCopy.toasts.jsonImported);
      } catch {
        showToast(uiCopy.toasts.jsonReadError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    const active = state.activeForm;
    const fresh = createInitialExamFormsState(lang);
    setState({ ...fresh, activeForm: active });
    setShowResetConfirm(false);
    showToast(t.examForms.toasts.resetOk);
  };

  /* ==================== LOGO & COLOR HELPERS ==================== */
  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      setState((prev) => ({
        ...prev,
        logo: { ...prev.logo, dataUrl, show: true },
      }));
      showToast(uiCopy.toasts.logoUploaded);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportLogoFromSchedule = () => {
    const savedExam = loadSavedExamScheduleForForms(lang);
    if (!savedExam.logo?.dataUrl) {
      showToast(uiCopy.toasts.noLogoInSchedule);
      return;
    }
    setState((prev) => ({
      ...prev,
      logo: {
        ...prev.logo,
        dataUrl: savedExam.logo.dataUrl,
        show: true,
        position: savedExam.logo.position ?? prev.logo.position,
        size: savedExam.logo.size ?? prev.logo.size,
      },
    }));
    showToast(uiCopy.toasts.logoImported);
  };

  const handleCoverLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      setState((prev) => ({
        ...prev,
        cover: { ...prev.cover, logoDataUrl: dataUrl, showLogo: true },
      }));
      showToast(uiCopy.toasts.logoUploaded);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportCoverLogo = () => {
    const savedExam = loadSavedExamScheduleForForms(lang);
    const dataUrl = state.logo?.dataUrl || savedExam.logo?.dataUrl || null;
    if (!dataUrl) {
      showToast(uiCopy.coverCopy.noLogoAvailable);
      return;
    }
    setState((prev) => ({
      ...prev,
      cover: { ...prev.cover, logoDataUrl: dataUrl, showLogo: true },
    }));
    showToast(uiCopy.toasts.logoImported);
  };

  const handleSelectThemePreset = (theme: ExamFormPrintTheme) => {
    const p = getPresetFormPalette(theme);
    setState((prev) => ({
      ...prev,
      printTheme: theme,
      colorSettings: {
        ...prev.colorSettings,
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
      },
    }));
  };

  type GlobalColorKey = Exclude<
    keyof ExamFormColorSettings,
    'useCustomColors' | 'columnColors' | 'rowColors'
  >;

  const handleGlobalColorChange = (key: GlobalColorKey, value: string) => {
    setState((prev) => ({
      ...prev,
      colorSettings: {
        ...prev.colorSettings,
        useCustomColors: true,
        [key]: value,
      },
    }));
  };

  const handleColumnColorChange = (formId: ExamFormId, colIdx: number, value: string) => {
    setState((prev) => ({
      ...prev,
      colorSettings: {
        ...prev.colorSettings,
        columnColors: {
          ...prev.colorSettings.columnColors,
          [formId]: {
            ...(prev.colorSettings.columnColors?.[formId] ?? {}),
            [colIdx]: value,
          },
        },
      },
    }));
  };

  const clearColumnColor = (formId: ExamFormId, colIdx: number) => {
    setState((prev) => {
      const nextFormCols = { ...(prev.colorSettings.columnColors?.[formId] ?? {}) };
      delete nextFormCols[colIdx];
      return {
        ...prev,
        colorSettings: {
          ...prev.colorSettings,
          columnColors: {
            ...prev.colorSettings.columnColors,
            [formId]: nextFormCols,
          },
        },
      };
    });
  };

  const handleRowColorChange = (formId: ExamFormId, rowId: string, value: string) => {
    setState((prev) => ({
      ...prev,
      colorSettings: {
        ...prev.colorSettings,
        rowColors: {
          ...prev.colorSettings.rowColors,
          [formId]: {
            ...(prev.colorSettings.rowColors?.[formId] ?? {}),
            [rowId]: value,
          },
        },
      },
    }));
  };

  const clearRowColor = (formId: ExamFormId, rowId: string) => {
    setState((prev) => {
      const nextFormRows = { ...(prev.colorSettings.rowColors?.[formId] ?? {}) };
      delete nextFormRows[rowId];
      return {
        ...prev,
        colorSettings: {
          ...prev.colorSettings,
          rowColors: {
            ...prev.colorSettings.rowColors,
            [formId]: nextFormRows,
          },
        },
      };
    });
  };

  const resetAllColors = () => {
    setState((prev) => ({
      ...prev,
      colorSettings: createDefaultColorSettings(prev.printTheme),
    }));
    showToast(uiCopy.toasts.colorsReset);
  };

  const renderRowColorControl = (formId: ExamFormId, rowId: string) => {
    const customColor = state.colorSettings.rowColors?.[formId]?.[rowId];
    return (
      <div className="inline-flex items-center gap-1 shrink-0">
        <label
          title={uiCopy.rowColorTitle}
          className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:border-indigo-300 cursor-pointer"
        >
          <span
            className="h-2.5 w-2.5 rounded-full border border-slate-300"
            style={{ backgroundColor: customColor || '#ffffff' }}
          />
          <span>{uiCopy.rowColorLabel}</span>
          <input
            type="color"
            value={customColor || '#fef9c3'}
            onChange={(e) => handleRowColorChange(formId, rowId, e.target.value)}
            className="sr-only"
          />
        </label>
        {customColor && (
          <button
            type="button"
            title={uiCopy.removeRowColorTitle}
            onClick={() => clearRowColor(formId, rowId)}
            className="text-slate-400 hover:text-rose-600 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    );
  };

  const duplicateRowsInArray = <T extends { id: string }>(
    rows: T[],
    rowId: string,
    prefix: string,
    count = 1
  ): { nextRows: T[]; clonedIds: string[] } => {
    const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
    const idx = rows.findIndex((r) => r.id === rowId);
    if (idx === -1) return { nextRows: rows, clonedIds: [] };
    const source = rows[idx];
    const clones = Array.from({ length: safeCount }, () => ({
      ...source,
      id: makeId(prefix),
    }));
    return {
      nextRows: [...rows.slice(0, idx + 1), ...clones, ...rows.slice(idx + 1)],
      clonedIds: clones.map((c) => c.id),
    };
  };

  const duplicateFormRow = (
    formId: Exclude<ExamFormId, 'cover'>,
    rowId: string,
    count = 1,
    pageId?: string
  ) => {
    const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
    setState((prev) => {
      let clonedIds: string[] = [];
      let nextState = prev;

      if (formId === 'audit') {
        const res = duplicateRowsInArray(prev.audit.rows, rowId, 'au', safeCount);
        clonedIds = res.clonedIds;
        nextState = { ...prev, audit: { ...prev.audit, rows: res.nextRows } };
      } else if (formId === 'booklet-proctor') {
        const res = duplicateRowsInArray(prev.bookletProctor.rows, rowId, 'bp', safeCount);
        clonedIds = res.clonedIds;
        nextState = {
          ...prev,
          bookletProctor: { ...prev.bookletProctor, rows: res.nextRows },
        };
      } else if (formId === 'booklet-teacher') {
        const res = duplicateRowsInArray(prev.bookletTeacher.rows, rowId, 'bt', safeCount);
        clonedIds = res.clonedIds;
        nextState = {
          ...prev,
          bookletTeacher: { ...prev.bookletTeacher, rows: res.nextRows },
        };
      } else if (formId === 'questions') {
        const res = duplicateRowsInArray(prev.questions.rows, rowId, 'qr', safeCount);
        clonedIds = res.clonedIds;
        nextState = { ...prev, questions: { ...prev.questions, rows: res.nextRows } };
      } else if (formId === 'daily-handover' && pageId) {
        nextState = {
          ...prev,
          dailyHandover: {
            ...prev.dailyHandover,
            pages: prev.dailyHandover.pages.map((p) => {
              if (p.id !== pageId) return p;
              const res = duplicateRowsInArray(p.rows, rowId, 'dh_row', safeCount);
              clonedIds = res.clonedIds;
              return { ...p, rows: res.nextRows };
            }),
          },
        };
      } else if (formId === 'absences' && pageId) {
        const isFirst = prev.absences.pages[0]?.id === pageId;
        let nextPages = prev.absences.pages.map((p) => {
          if (p.id !== pageId) return p;
          const res = duplicateRowsInArray(p.rows, rowId, 'sa', safeCount);
          clonedIds = res.clonedIds;
          return {
            ...p,
            customized: isFirst ? p.customized : true,
            rows: res.nextRows,
          };
        });
        let nextHallGrades = prev.absences.hallGrades ?? {};
        if (isFirst && (prev.absences.mirrorFromFirstHall ?? true)) {
          const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proctoringSource);
          nextPages = mirrored.pages;
          nextHallGrades = mirrored.hallGrades;
        }
        nextState = {
          ...prev,
          absences: {
            ...prev.absences,
            pages: nextPages,
            hallGrades: nextHallGrades,
          },
        };
      }

      if (clonedIds.length === 0) return prev;
      const sourceColor = prev.colorSettings.rowColors?.[formId]?.[rowId];
      if (!sourceColor) return nextState;
      const currentFormColors = { ...(nextState.colorSettings.rowColors?.[formId] ?? {}) };
      clonedIds.forEach((cid) => {
        currentFormColors[cid] = sourceColor;
      });
      return {
        ...nextState,
        colorSettings: {
          ...nextState.colorSettings,
          rowColors: {
            ...nextState.colorSettings.rowColors,
            [formId]: currentFormColors,
          },
        },
      };
    });
    showToast(uiCopy.toasts.rowDuplicated(formatNum(safeCount)));
  };

  const renderRowDuplicateControl = (onDuplicate: (count: number) => void) => (
    <div className="inline-flex items-center rounded border border-indigo-200 bg-white overflow-hidden shrink-0">
      <button
        type="button"
        onClick={() => onDuplicate(1)}
        title={uiCopy.duplicateRowTitle}
        className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
      >
        <Copy className="h-2.5 w-2.5" />
        <span>{uiCopy.duplicateRowBtn}</span>
      </button>
      <select
        value=""
        aria-label={uiCopy.duplicateMultiLabel}
        title={uiCopy.duplicateMultiLabel}
        onChange={(e) => {
          const count = Number(e.target.value);
          if (count > 0) onDuplicate(count);
        }}
        className="border-s border-indigo-200 bg-indigo-50/70 px-1 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-100 cursor-pointer focus:outline-none"
      >
        <option value="">×...</option>
        {[2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 25, 30].map((n) => (
          <option key={n} value={n}>
            ×{formatNum(n)}
          </option>
        ))}
      </select>
    </div>
  );

  const renderMultiGradeSelector = (
    currentValue: string,
    onChange: (nextValue: string) => void,
    availableGrades: string[],
    label = uiCopy.multiGradeLabel
  ) => {
    const cleanGrades = Array.from(new Set(availableGrades.map((g) => g.trim()).filter(Boolean)));
    if (cleanGrades.length === 0) return null;
    const selectedNorms = new Set(parseGradeInputList(currentValue).map(normStr));
    const allSelected = cleanGrades.every((g) => selectedNorms.has(normStr(g)));

    return (
      <div className="col-span-2 flex flex-wrap items-center gap-1 rounded-md border border-slate-200 bg-white/80 px-2 py-1">
        <span className="text-[10px] font-semibold text-slate-600">{label}</span>
        {cleanGrades.map((grade) => {
          const active = selectedNorms.has(normStr(grade));
          return (
            <button
              key={grade}
              type="button"
              onClick={() => onChange(toggleGradeInString(currentValue, grade))}
              className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer transition-colors ${
                active
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-400'
              }`}
            >
              {grade}
            </button>
          );
        })}
        {cleanGrades.length > 1 && (
          <button
            type="button"
            onClick={() => {
              const nonCatalog = parseGradeInputList(currentValue).filter(
                (p) => !cleanGrades.some((cg) => normStr(cg) === normStr(p))
              );
              const next = allSelected
                ? nonCatalog
                : Array.from(new Set([...nonCatalog, ...cleanGrades]));
              onChange(next.join(' / '));
            }}
            className={`rounded border px-1.5 py-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
              allSelected
                ? 'border-purple-700 bg-purple-700 text-white'
                : 'border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100'
            }`}
          >
            {allSelected ? uiCopy.clearAll : uiCopy.selectAll}
          </button>
        )}
      </div>
    );
  };

  /* ==================== SYNC HELPERS FROM SAVED SCHEDULES ==================== */
  const syncSubjectsFromExamSchedule = (
    target:
      | 'audit'
      | 'booklet-proctor'
      | 'booklet-teacher'
      | 'absences'
      | 'questions'
  ) => {
    const exam = loadSavedExamScheduleForForms(lang);
    const freshCatalog = extractExamScheduleCatalog(lang);
    setExamCatalog(freshCatalog);

    const stageName = getPresetStageName(exam.activePreset, lang);
    const seen = new Set<string>();
    const pairs: Array<{ subject: string; grade: string; date: string }> = [];

    exam.rows
      .filter((r) => !r.isOff)
      .forEach((row) => {
        exam.gradeColumns.forEach((col) => {
          const subj = (row.subjects[col.id] ?? '').trim();
          const grade = col.label.trim();
          if (subj && subj !== '—' && subj !== '-') {
            const key = `${subj}||${grade}`;
            if (!seen.has(key)) {
              seen.add(key);
              pairs.push({ subject: subj, grade, date: row.date ?? '' });
            }
          }
        });
      });

    if (pairs.length === 0) {
      showToast(uiCopy.toasts.noSubjectsFound);
      return;
    }

    if (target === 'audit') {
      setState((prev) => ({
        ...prev,
        audit: {
          ...prev.audit,
          rows: pairs.map((p, i) => ({
            id: prev.audit.rows[i]?.id || makeId('au'),
            subject: p.subject,
            gradeLevel: p.grade,
            auditorTeacher: prev.audit.rows[i]?.auditorTeacher ?? '',
            wrongQuestion: prev.audit.rows[i]?.wrongQuestion ?? '',
            wrongScore: prev.audit.rows[i]?.wrongScore ?? '',
            correctedScore: prev.audit.rows[i]?.correctedScore ?? '',
            errorType: prev.audit.rows[i]?.errorType ?? '',
            auditorSign: prev.audit.rows[i]?.auditorSign ?? '',
          })),
        },
      }));
    } else if (target === 'booklet-proctor') {
      setState((prev) => ({
        ...prev,
        bookletProctor: {
          ...prev.bookletProctor,
          rows: pairs.map((p, i) => ({
            id: prev.bookletProctor.rows[i]?.id || makeId('bp'),
            subjectTeacherName: prev.bookletProctor.rows[i]?.subjectTeacherName ?? '',
            subject: p.subject,
            grade: p.grade,
            givenBookletCount: prev.bookletProctor.rows[i]?.givenBookletCount ?? '',
            receiveDate: prev.bookletProctor.rows[i]?.receiveDate ?? '',
            receiverSign: prev.bookletProctor.rows[i]?.receiverSign ?? '',
            giverCommitteeName: prev.bookletProctor.rows[i]?.giverCommitteeName ?? '',
            giverCommitteeSign: prev.bookletProctor.rows[i]?.giverCommitteeSign ?? '',
            returnedBookletCount: prev.bookletProctor.rows[i]?.returnedBookletCount ?? '',
            returnDate: prev.bookletProctor.rows[i]?.returnDate ?? '',
            returnReceiverSign: prev.bookletProctor.rows[i]?.returnReceiverSign ?? '',
          })),
        },
      }));
    } else if (target === 'booklet-teacher') {
      setState((prev) => ({
        ...prev,
        bookletTeacher: {
          ...prev.bookletTeacher,
          rows: pairs.map((p, i) => ({
            id: prev.bookletTeacher.rows[i]?.id || makeId('bt'),
            teacherName: prev.bookletTeacher.rows[i]?.teacherName ?? '',
            subject: p.subject,
            gradeStage: p.grade,
            bookletCount: prev.bookletTeacher.rows[i]?.bookletCount ?? '',
            givenDateTime: prev.bookletTeacher.rows[i]?.givenDateTime ?? '',
            teacherSign: prev.bookletTeacher.rows[i]?.teacherSign ?? '',
            returnDateTime: prev.bookletTeacher.rows[i]?.returnDateTime ?? '',
            returnedCount: prev.bookletTeacher.rows[i]?.returnedCount ?? '',
            absentStudentCount: prev.bookletTeacher.rows[i]?.absentStudentCount ?? '',
            committeeSign: prev.bookletTeacher.rows[i]?.committeeSign ?? '',
          })),
        },
      }));
    } else if (target === 'absences') {
      syncAllAbsencePagesFromSchedules();
      return;
    } else if (target === 'questions') {
      setState((prev) => ({
        ...prev,
        questions: {
          ...prev.questions,
          rows: pairs.map((p, i) => ({
            id: prev.questions.rows[i]?.id || makeId('qr'),
            subject: p.subject,
            stage: stageName,
            grade: p.grade,
            questionAuthor: prev.questions.rows[i]?.questionAuthor ?? '',
            firstRoundSubmitDate: prev.questions.rows[i]?.firstRoundSubmitDate ?? '',
            secondRoundSubmitDate: prev.questions.rows[i]?.secondRoundSubmitDate ?? '',
            teacherSign: prev.questions.rows[i]?.teacherSign ?? '',
          })),
        },
      }));
    }

    showToast(t.examForms.toasts.syncedFromSchedule);
  };

  /* ==================== ROW / PAGE MUTATIONS ==================== */
  const addAuditRows = (count = 1) => {
    const newRows: AuditRecordRow[] = Array.from({ length: count }, () => ({
      id: makeId('au'),
      subject: '',
      gradeLevel: '',
      auditorTeacher: '',
      wrongQuestion: '',
      wrongScore: '',
      correctedScore: '',
      errorType: '',
      auditorSign: '',
    }));
    setState((prev) => ({
      ...prev,
      audit: { ...prev.audit, rows: [...prev.audit.rows, ...newRows] },
    }));
  };

  const addBookletProctorRows = (count = 1) => {
    const newRows: BookletProctorRow[] = Array.from({ length: count }, () => ({
      id: makeId('bp'),
      subjectTeacherName: '',
      subject: '',
      grade: '',
      givenBookletCount: '',
      receiveDate: '',
      receiverSign: '',
      giverCommitteeName: '',
      giverCommitteeSign: '',
      returnedBookletCount: '',
      returnDate: '',
      returnReceiverSign: '',
    }));
    setState((prev) => ({
      ...prev,
      bookletProctor: {
        ...prev.bookletProctor,
        rows: [...prev.bookletProctor.rows, ...newRows],
      },
    }));
  };

  const addBookletTeacherRows = (count = 1) => {
    const newRows: BookletTeacherRow[] = Array.from({ length: count }, () => ({
      id: makeId('bt'),
      teacherName: '',
      subject: '',
      gradeStage: '',
      bookletCount: '',
      givenDateTime: '',
      teacherSign: '',
      returnDateTime: '',
      returnedCount: '',
      absentStudentCount: '',
      committeeSign: '',
    }));
    setState((prev) => ({
      ...prev,
      bookletTeacher: {
        ...prev.bookletTeacher,
        rows: [...prev.bookletTeacher.rows, ...newRows],
      },
    }));
  };

  const syncAllAbsencePagesFromSchedules = () => {
    const proc = loadSavedProctoringForForms(lang);
    setProctoringSource(proc);
    setExamCatalog(extractExamScheduleCatalog(lang));
    const rebuilt = buildAbsencePagesFromSchedules(
      {
        hallGrades: state.absences.hallGrades,
        existingPages: state.absences.pages,
      },
      lang
    );
    setState((prev) => ({
      ...prev,
      absences: {
        ...prev.absences,
        pages: rebuilt,
        activePageId:
          rebuilt.find((p) => p.id === prev.absences.activePageId)?.id ??
          rebuilt[0]?.id ??
          '',
      },
    }));
    showToast(uiCopy.toasts.absencePagesBuilt(formatNum(rebuilt.length)));
  };

  const mirrorFirstHallToPages = (
    pages: SectorAbsencePage[],
    hallGrades: Record<string, string[]> | undefined,
    proc: ProctoringState,
    options?: { forceAll?: boolean; templateGrades?: string[]; targetPageId?: string }
  ): { pages: SectorAbsencePage[]; hallGrades: Record<string, string[]> } => {
    if (pages.length <= 1) {
      return { pages, hallGrades: hallGrades ?? {} };
    }
    const firstPage = pages[0];
    const nextHallGrades: Record<string, string[]> = { ...(hallGrades ?? {}) };
    const firstKey =
      findHallKeyMatch(nextHallGrades, firstPage.sectorOrHall) || firstPage.sectorOrHall;
    const firstGrades =
      options?.templateGrades ??
      nextHallGrades[firstKey] ??
      getGradesForHall(firstPage.sectorOrHall, nextHallGrades, proc);

    const examForMirror = loadSavedExamScheduleForForms(lang);
    const nextPages = pages.map((page, idx) => {
      if (idx === 0) return page;
      if (options?.targetPageId && page.id !== options.targetPageId) return page;
      if (!options?.forceAll && !options?.targetPageId && page.customized) return page;

      const targetHall = page.sectorOrHall;
      const targetKey = findHallKeyMatch(nextHallGrades, targetHall) || targetHall;
      if (firstGrades.length > 0 || options?.templateGrades) {
        nextHallGrades[targetKey] = [...firstGrades];
        syncHallGradesToProctoringStorage(targetHall, [...firstGrades]);
      }

      const mirroredRows: SectorAbsenceRow[] = firstPage.rows.map((tplRow, rIdx) => {
        const existingMatch =
          page.rows.find(
            (er) =>
              (er.studentFullName.trim() || er.absenceReason.trim() || er.signature.trim()) &&
              normStr(er.examDate) === normStr(tplRow.examDate) &&
              normStr(er.gradeSection) === normStr(tplRow.gradeSection)
          ) ??
          (page.rows[rIdx] &&
          (page.rows[rIdx].studentFullName.trim() ||
            page.rows[rIdx].absenceReason.trim() ||
            page.rows[rIdx].signature.trim()) &&
          normStr(page.rows[rIdx].examDate) === normStr(tplRow.examDate)
            ? page.rows[rIdx]
            : undefined);

        const resolvedProctor = tplRow.examDate.trim()
          ? resolveProctorsForSectorAndDate(
              proc,
              tplRow.examDate,
              targetHall,
              ' / ',
              examForMirror
            )
          : '';

        return {
          id: page.rows[rIdx]?.id || makeId('sa'),
          sectorOrHall: targetHall,
          studentFullName: existingMatch?.studentFullName ?? '',
          gradeSection: tplRow.gradeSection,
          subject: tplRow.subject,
          examDate: tplRow.examDate,
          absenceReason: existingMatch?.absenceReason ?? '',
          sectorProctor: resolvedProctor,
          signature: existingMatch?.signature ?? '',
        };
      });

      return {
        ...page,
        customized: options?.forceAll || options?.targetPageId ? false : page.customized,
        note: firstPage.note,
        rows: mirroredRows,
      };
    });

    return { pages: nextPages, hallGrades: nextHallGrades };
  };

  const copyFirstHallToAllHalls = () => {
    const freshProc = loadSavedProctoringForForms(lang);
    setProctoringSource(freshProc);
    setState((prev) => {
      const mirrored = mirrorFirstHallToPages(
        prev.absences.pages,
        prev.absences.hallGrades,
        freshProc,
        { forceAll: true }
      );
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: mirrored.pages,
          hallGrades: mirrored.hallGrades,
        },
      };
    });
    showToast(uiCopy.toasts.hall1CopiedAll);
  };

  const resetHallPageToFirstHall = (pageId: string) => {
    const freshProc = loadSavedProctoringForForms(lang);
    setProctoringSource(freshProc);
    setState((prev) => {
      const mirrored = mirrorFirstHallToPages(
        prev.absences.pages,
        prev.absences.hallGrades,
        freshProc,
        { targetPageId: pageId }
      );
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: mirrored.pages,
          hallGrades: mirrored.hallGrades,
        },
      };
    });
    showToast(uiCopy.toasts.hallResetToFirst);
  };

  const syncSingleAbsencePageFromSchedules = (pageId: string) => {
    const proc = loadSavedProctoringForForms(lang);
    const exam = loadSavedExamScheduleForForms(lang);
    setProctoringSource(proc);
    setExamCatalog(extractExamScheduleCatalog(lang));
    setState((prev) => {
      const isFirst = prev.absences.pages[0]?.id === pageId;
      let nextPages = prev.absences.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              customized: isFirst ? p.customized : true,
              rows: buildRowsForSingleHall({
                hallName: p.sectorOrHall,
                hallGrades: prev.absences.hallGrades,
                existingRows: p.rows,
                exam,
                proctoring: proc,
              }),
            }
          : p
      );
      let nextHallGrades = prev.absences.hallGrades ?? {};
      if (isFirst && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proc);
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: nextPages,
          hallGrades: nextHallGrades,
        },
      };
    });
    showToast(uiCopy.toasts.hallRowsUpdated);
  };

  const addAbsenceHallPage = () => {
    const proc = loadSavedProctoringForForms(lang);
    const exam = loadSavedExamScheduleForForms(lang);
    const nextIdx = state.absences.pages.length + 1;
    const hallName = `${defaults.hallWord} ${formatNum(nextIdx)}`;
    const firstPage = state.absences.pages[0];
    const shouldMirror = (state.absences.mirrorFromFirstHall ?? true) && Boolean(firstPage);
    const newPage: SectorAbsencePage = {
      id: makeId('sa_page'),
      sectorOrHall: hallName,
      note: shouldMirror ? firstPage?.note ?? '' : '',
      rows: shouldMirror && firstPage
        ? firstPage.rows.map((tplRow) => ({
            id: makeId('sa'),
            sectorOrHall: hallName,
            studentFullName: '',
            gradeSection: tplRow.gradeSection,
            subject: tplRow.subject,
            examDate: tplRow.examDate,
            absenceReason: '',
            sectorProctor: tplRow.examDate.trim()
              ? resolveProctorsForSectorAndDate(proc, tplRow.examDate, hallName, ' / ', exam)
              : '',
            signature: '',
          }))
        : buildRowsForSingleHall({
            hallName,
            hallGrades: state.absences.hallGrades,
            exam,
            proctoring: proc,
          }),
    };
    setState((prev) => ({
      ...prev,
      absences: {
        ...prev.absences,
        pages: [...prev.absences.pages, newPage],
        activePageId: newPage.id,
      },
    }));
  };

  const duplicateAbsencePage = (page: SectorAbsencePage) => {
    const copiedName = `${localizeText(page.sectorOrHall)} ${uiCopy.copySuffix}`;
    const cloned: SectorAbsencePage = {
      ...page,
      id: makeId('sa_page'),
      sectorOrHall: copiedName,
      customized: true,
      rows: page.rows.map((r) => ({
        ...r,
        id: makeId('sa'),
        sectorOrHall: copiedName,
      })),
    };
    setState((prev) => ({
      ...prev,
      absences: {
        ...prev.absences,
        pages: [...prev.absences.pages, cloned],
        activePageId: cloned.id,
      },
    }));
  };

  const removeAbsencePage = (pageId: string) => {
    setState((prev) => {
      if (prev.absences.pages.length <= 1) return prev;
      const remaining = prev.absences.pages.filter((p) => p.id !== pageId);
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: remaining,
          activePageId:
            prev.absences.activePageId === pageId
              ? remaining[0]?.id ?? ''
              : prev.absences.activePageId,
        },
      };
    });
  };

  const addAbsenceRows = (count = 1, pageId?: string) => {
    const targetPage =
      state.absences.pages.find((p) => p.id === (pageId ?? state.absences.activePageId)) ??
      state.absences.pages[0];
    if (!targetPage) return;
    const newRows: SectorAbsenceRow[] = Array.from({ length: count }, () => ({
      id: makeId('sa'),
      sectorOrHall: targetPage.sectorOrHall,
      studentFullName: '',
      gradeSection: '',
      subject: '',
      examDate: '',
      absenceReason: '',
      sectorProctor: '',
      signature: '',
    }));
    setState((prev) => {
      const isFirst = prev.absences.pages[0]?.id === targetPage.id;
      let nextPages = prev.absences.pages.map((p) =>
        p.id === targetPage.id
          ? {
              ...p,
              customized: isFirst ? p.customized : true,
              rows: [...p.rows, ...newRows],
            }
          : p
      );
      let nextHallGrades = prev.absences.hallGrades ?? {};
      if (isFirst && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proctoringSource);
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: nextPages,
          hallGrades: nextHallGrades,
        },
      };
    });
  };

  const removeAbsenceRow = (pageId: string, rowId: string) => {
    setState((prev) => {
      const isFirst = prev.absences.pages[0]?.id === pageId;
      let nextPages = prev.absences.pages.map((p) =>
        p.id === pageId
          ? {
              ...p,
              customized: isFirst ? p.customized : true,
              rows: p.rows.filter((r) => r.id !== rowId),
            }
          : p
      );
      let nextHallGrades = prev.absences.hallGrades ?? {};
      if (isFirst && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proctoringSource);
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: nextPages,
          hallGrades: nextHallGrades,
        },
      };
    });
  };

  const quickFillAbsenceRow = (pageId: string, rowId: string, entryId: string) => {
    const entry = examCatalog.entries.find((item) => item.id === entryId);
    if (!entry) return;
    const freshProc = loadSavedProctoringForForms(lang);
    const exam = loadSavedExamScheduleForForms(lang);
    setProctoringSource(freshProc);
    setState((prev) => {
      const isFirst = prev.absences.pages[0]?.id === pageId;
      let nextPages = prev.absences.pages.map((p) => {
        if (p.id !== pageId) return p;
        return {
          ...p,
          customized: isFirst ? p.customized : true,
          rows: p.rows.map((r) => {
            if (r.id !== rowId) return r;
            const effectiveHall = p.sectorOrHall.trim() || r.sectorOrHall.trim();
            const lookupDate = entry.date || r.examDate;
            const resolvedProctor =
              effectiveHall && lookupDate
                ? resolveProctorsForSectorAndDate(
                    freshProc,
                    lookupDate,
                    effectiveHall,
                    ' / ',
                    exam
                  )
                : '';
            return {
              ...r,
              subject: entry.subject,
              gradeSection: entry.grade,
              examDate: entry.date || r.examDate,
              sectorProctor: resolvedProctor || r.sectorProctor,
            };
          }),
        };
      });
      let nextHallGrades = prev.absences.hallGrades ?? {};
      if (isFirst && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proctoringSource);
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: nextPages,
          hallGrades: nextHallGrades,
        },
      };
    });
  };

  const normStr = (val: string) =>
    val
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .trim()
      .toLowerCase();

  const buildRowsForHallAndGrade = (
    hallName: string,
    gradeName: string,
    proc: ProctoringState
  ): SectorAbsenceRow[] => {
    const exam = loadSavedExamScheduleForForms(lang);
    const activeExamRows = exam.rows.filter((r) => !r.isOff);

    const matchingDates = activeExamRows
      .filter((r) => Boolean(resolveSubjectForDateAndGrade(exam, r.date ?? '', gradeName)))
      .map((r) => r.date ?? '')
      .filter(Boolean);

    const datesToUse =
      matchingDates.length > 0
        ? matchingDates
        : activeExamRows.length > 0
        ? activeExamRows.map((r) => r.date ?? '').filter(Boolean)
        : [''];

    const finalDates = datesToUse.length > 0 ? datesToUse : [''];

    return finalDates.map((examDate) => {
      const subject = examDate
        ? resolveSubjectForDateAndGrade(exam, examDate, gradeName)
        : '';
      const sectorProctor = examDate
        ? resolveProctorsForSectorAndDate(proc, examDate, hallName, ' / ', exam)
        : '';
      return {
        id: makeId('sa'),
        sectorOrHall: hallName,
        studentFullName: '',
        gradeSection: gradeName,
        subject,
        examDate,
        absenceReason: '',
        sectorProctor,
        signature: '',
      };
    });
  };

  const applyAddedGradesToAbsenceRows = (
    prevRows: SectorAbsenceRow[],
    hallName: string,
    addedGrades: string[],
    proc: ProctoringState
  ): SectorAbsenceRow[] => {
    let nextRows = [...prevRows];
    addedGrades.forEach((gradeName) => {
      const candidates = buildRowsForHallAndGrade(hallName, gradeName, proc);
      candidates.forEach((candidate) => {
        const alreadyExists = nextRows.some(
          (r) =>
            normStr(r.gradeSection) === normStr(gradeName) &&
            normStr(r.subject) === normStr(candidate.subject) &&
            (!candidate.examDate ||
              !r.examDate ||
              normStr(r.examDate) === normStr(candidate.examDate))
        );
        if (alreadyExists) return;

        const emptyIdx = nextRows.findIndex(
          (r) =>
            !r.studentFullName.trim() &&
            !r.gradeSection.trim() &&
            !r.subject.trim()
        );
        if (emptyIdx !== -1) {
          nextRows[emptyIdx] = { ...candidate, id: nextRows[emptyIdx].id };
          return;
        }

        nextRows.push(candidate);
      });
    });

    // Sort neatly by examDate ascending while keeping empty dates at end
    nextRows.sort((a, b) => {
      if (!a.examDate && !b.examDate) return 0;
      if (!a.examDate) return 1;
      if (!b.examDate) return -1;
      return a.examDate.localeCompare(b.examDate);
    });

    return nextRows;
  };

  const updateHallGrades = (
    hallName: string,
    nextGrades: string[],
    rowSync?: { added?: string[]; removed?: string[] }
  ) => {
    const clean = Array.from(new Set(nextGrades.map((g) => g.trim()).filter(Boolean)));
    syncHallGradesToProctoringStorage(hallName, clean);
    const freshProc = loadSavedProctoringForForms(lang);
    setProctoringSource(freshProc);
    setState((prev) => {
      const existingKey = findHallKeyMatch(prev.absences.hallGrades, hallName) || hallName;
      const prevConfigured = prev.absences.hallGrades?.[existingKey] ?? [];
      const targetHallNorm = normStr(hallName);
      const isFirstHall =
        prev.absences.pages.length > 0 &&
        normStr(prev.absences.pages[0].sectorOrHall) === targetHallNorm;
      const hasHallPage = prev.absences.pages.some(
        (p) => normStr(p.sectorOrHall) === targetHallNorm
      );
      const cleanNorms = new Set(clean.map(normStr));
      const catalogNorms = new Set(examCatalog.grades.map(normStr));

      let nextPages = prev.absences.pages.map((p) => {
        if (normStr(p.sectorOrHall) !== targetHallNorm) return p;
        let nextRows = p.rows;

        if (prevConfigured.length === 0 && clean.length > 0 && rowSync?.added?.length) {
          nextRows = nextRows.filter(
            (r) =>
              r.studentFullName.trim() ||
              !r.gradeSection.trim() ||
              cleanNorms.has(normStr(r.gradeSection)) ||
              !catalogNorms.has(normStr(r.gradeSection))
          );
        }

        if (rowSync?.added && rowSync.added.length > 0) {
          nextRows = applyAddedGradesToAbsenceRows(nextRows, hallName, rowSync.added, freshProc);
        }

        if (rowSync?.removed && rowSync.removed.length > 0) {
          const removedNorms = new Set(rowSync.removed.map(normStr));
          const filtered = nextRows.filter(
            (r) => !(removedNorms.has(normStr(r.gradeSection)) && !r.studentFullName.trim())
          );
          nextRows =
            filtered.length > 0
              ? filtered
              : [
                  {
                    id: makeId('sa'),
                    sectorOrHall: hallName,
                    studentFullName: '',
                    gradeSection: '',
                    subject: '',
                    examDate: '',
                    absenceReason: '',
                    sectorProctor: '',
                    signature: '',
                  },
                ];
        }

        return {
          ...p,
          customized: isFirstHall ? p.customized : true,
          rows: nextRows,
        };
      });

      if (!hasHallPage && rowSync?.added && rowSync.added.length > 0) {
        nextPages = [
          ...nextPages,
          {
            id: makeId('sa_page'),
            sectorOrHall: hallName,
            note: '',
            rows: applyAddedGradesToAbsenceRows([], hallName, rowSync.added, freshProc),
          },
        ];
      }

      let nextHallGrades: Record<string, string[]> = {
        ...(prev.absences.hallGrades ?? {}),
        [existingKey]: clean,
      };

      if (isFirstHall && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, freshProc, {
          templateGrades: clean,
        });
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }

      return {
        ...prev,
        absences: {
          ...prev.absences,
          hallGrades: nextHallGrades,
          pages: nextPages,
        },
      };
    });
  };

  const toggleGradeInHallConfig = (hallName: string, gradeName: string) => {
    const current = getGradesForHall(hallName, state.absences.hallGrades, proctoringSource);
    const exists = current.includes(gradeName);
    const next = exists ? current.filter((g) => g !== gradeName) : [...current, gradeName];
    updateHallGrades(
      hallName,
      next,
      exists ? { removed: [gradeName] } : { added: [gradeName] }
    );
    if (!exists) {
      showToast(uiCopy.toasts.gradeAddedToHall(gradeName, localizeText(hallName)));
    }
  };

  const toggleAllGradesInHallConfig = (hallName: string) => {
    if (examCatalog.grades.length === 0) return;
    const current = getGradesForHall(hallName, state.absences.hallGrades, proctoringSource);
    const hasAll = examCatalog.grades.every((g) => current.includes(g));
    if (hasAll) {
      const customOnly = current.filter((g) => !examCatalog.grades.includes(g));
      updateHallGrades(hallName, customOnly, { removed: examCatalog.grades });
      showToast(uiCopy.toasts.hallGradesCleared(localizeText(hallName)));
    } else {
      const missing = examCatalog.grades.filter((g) => !current.includes(g));
      updateHallGrades(hallName, [...current, ...missing], { added: missing });
      showToast(
        uiCopy.toasts.allGradesAddedToHall(examCatalog.grades.join('، '), localizeText(hallName))
      );
    }
  };

  const applyGradesToAllHalls = (grades: string[]) => {
    const clean = Array.from(new Set(grades.map((g) => g.trim()).filter(Boolean)));
    const allHallNames = Array.from(
      new Set([
        ...proctoringSource.halls.map((h) => h.name.trim()).filter(Boolean),
        ...state.absences.pages.map((p) => p.sectorOrHall.trim()).filter(Boolean),
      ])
    );
    if (allHallNames.length === 0) return;
    allHallNames.forEach((hName) => syncHallGradesToProctoringStorage(hName, clean));
    const freshProc = loadSavedProctoringForForms(lang);
    const exam = loadSavedExamScheduleForForms(lang);
    setProctoringSource(freshProc);
    setState((prev) => {
      const nextHallGrades: Record<string, string[]> = { ...(prev.absences.hallGrades ?? {}) };
      allHallNames.forEach((hName) => {
        const key = findHallKeyMatch(nextHallGrades, hName) || hName;
        nextHallGrades[key] = clean;
      });
      return {
        ...prev,
        absences: {
          ...prev.absences,
          hallGrades: nextHallGrades,
          pages: prev.absences.pages.map((p) => ({
            ...p,
            rows: buildRowsForSingleHall({
              hallName: p.sectorOrHall,
              hallGrades: nextHallGrades,
              existingRows: p.rows,
              exam,
              proctoring: freshProc,
            }),
          })),
        },
      };
    });
    showToast(uiCopy.toasts.gradesAppliedAllHalls(formatNum(allHallNames.length)));
  };

  const addCustomGradesToHallConfig = (hallName: string, rawText: string) => {
    const parts = parseGradeInputList(rawText);
    if (parts.length === 0) return;
    const current = getGradesForHall(hallName, state.absences.hallGrades, proctoringSource);
    const newlyAdded = parts.filter((p) => !current.includes(p));
    updateHallGrades(hallName, [...current, ...parts], { added: newlyAdded });
    setHallGradeDrafts((prev) => ({ ...prev, [hallName]: '' }));
    if (newlyAdded.length > 0) {
      showToast(uiCopy.toasts.customGradesAdded(newlyAdded.join('، '), localizeText(hallName)));
    }
  };

  const handleAutoCompleteAbsences = () => {
    const proc = loadSavedProctoringForForms(lang);
    const exam = loadSavedExamScheduleForForms(lang);
    setProctoringSource(proc);
    setExamCatalog(extractExamScheduleCatalog(lang));
    setState((prev) => {
      const firstId = prev.absences.pages[0]?.id;
      const firstUpdated =
        prev.absences.printAllPages || prev.absences.activePageId === firstId;
      let nextPages = prev.absences.pages.map((p) =>
        prev.absences.printAllPages || p.id === prev.absences.activePageId
          ? {
              ...p,
              rows: autoCompleteAbsenceRows(p.rows, prev.absences.hallGrades, {
                fallbackHall: p.sectorOrHall,
                exam,
                proctoring: proc,
              }),
            }
          : p
      );
      let nextHallGrades = prev.absences.hallGrades ?? {};
      if (firstUpdated && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proc);
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }
      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: nextPages,
          hallGrades: nextHallGrades,
        },
      };
    });
    showToast(uiCopy.toasts.absencesAutoCompleted);
  };

  const updateAbsenceRowSmart = (
    pageId: string,
    rowId: string,
    field: keyof SectorAbsenceRow,
    value: string
  ) => {
    const exam = loadSavedExamScheduleForForms(lang);
    const proc = loadSavedProctoringForForms(lang);
    setProctoringSource(proc);

    setState((prev) => {
      const isFirst = prev.absences.pages[0]?.id === pageId;
      let nextPages = prev.absences.pages.map((p) => {
        if (p.id !== pageId) return p;
        return {
          ...p,
          customized: isFirst ? p.customized : true,
          rows: p.rows.map((r) => {
            if (r.id !== rowId) return r;
            const updated: SectorAbsenceRow = { ...r, [field]: value };
            const effectiveHall = updated.sectorOrHall.trim() || p.sectorOrHall.trim();

            if (field === 'sectorOrHall') {
              const hallGrades = getGradesForHall(value, prev.absences.hallGrades, proc);
              const oldHallGrades = getGradesForHall(
                r.sectorOrHall,
                prev.absences.hallGrades,
                proc
              );
              if (
                hallGrades.length === 1 &&
                (!r.gradeSection.trim() ||
                  (oldHallGrades.length === 1 && r.gradeSection.trim() === oldHallGrades[0]))
              ) {
                updated.gradeSection = hallGrades[0];
              }
              if (updated.examDate.trim() && updated.gradeSection.trim()) {
                const matchedSubject = resolveSubjectForDateAndGrade(
                  exam,
                  updated.examDate,
                  updated.gradeSection
                );
                if (matchedSubject) {
                  updated.subject = matchedSubject;
                }
              }
              if (updated.examDate.trim() && value.trim()) {
                const matchedProctor = resolveProctorsForSectorAndDate(
                  proc,
                  updated.examDate,
                  value,
                  ' / ',
                  exam
                );
                if (matchedProctor) {
                  updated.sectorProctor = matchedProctor;
                }
              }
            } else if (field === 'gradeSection') {
              if (updated.examDate.trim()) {
                const matchedSubject = resolveSubjectForDateAndGrade(
                  exam,
                  updated.examDate,
                  value
                );
                if (matchedSubject) {
                  updated.subject = matchedSubject;
                }
              } else if (updated.subject.trim()) {
                const matchedDate = resolveDateForSubjectAndGrade(
                  exam,
                  updated.subject,
                  value
                );
                if (matchedDate) {
                  updated.examDate = matchedDate;
                  if (effectiveHall) {
                    const matchedProctor = resolveProctorsForSectorAndDate(
                      proc,
                      matchedDate,
                      effectiveHall,
                      ' / ',
                      exam
                    );
                    if (matchedProctor) updated.sectorProctor = matchedProctor;
                  }
                }
              }
            } else if (field === 'subject') {
              const matchedDate = resolveDateForSubjectAndGrade(
                exam,
                value,
                updated.gradeSection
              );
              if (matchedDate) {
                if (!updated.examDate.trim()) {
                  updated.examDate = matchedDate;
                }
                const targetDate = updated.examDate.trim() || matchedDate;
                if (effectiveHall && targetDate) {
                  const matchedProctor = resolveProctorsForSectorAndDate(
                    proc,
                    targetDate,
                    effectiveHall,
                    ' / ',
                    exam
                  );
                  if (matchedProctor) updated.sectorProctor = matchedProctor;
                }
              }
            } else if (field === 'examDate') {
              if (updated.gradeSection.trim()) {
                const matchedSubject = resolveSubjectForDateAndGrade(
                  exam,
                  value,
                  updated.gradeSection
                );
                if (matchedSubject) {
                  updated.subject = matchedSubject;
                }
              }
              if (effectiveHall) {
                const matchedProctor = resolveProctorsForSectorAndDate(
                  proc,
                  value,
                  effectiveHall,
                  ' / ',
                  exam
                );
                if (matchedProctor) {
                  updated.sectorProctor = matchedProctor;
                }
              }
            }

            return updated;
          }),
        };
      });

      let nextHallGrades = prev.absences.hallGrades ?? {};
      const isTemplateField =
        field === 'gradeSection' || field === 'subject' || field === 'examDate';
      if (isFirst && isTemplateField && (prev.absences.mirrorFromFirstHall ?? true)) {
        const mirrored = mirrorFirstHallToPages(nextPages, nextHallGrades, proc);
        nextPages = mirrored.pages;
        nextHallGrades = mirrored.hallGrades;
      }

      return {
        ...prev,
        absences: {
          ...prev.absences,
          pages: nextPages,
          hallGrades: nextHallGrades,
        },
      };
    });
  };

  const syncDailyPagesFromSchedules = (
    mode: DailyHandoverSyncMode = 'per-hall-per-subject'
  ) => {
    setProctoringSource(loadSavedProctoringForForms(lang));
    setExamCatalog(extractExamScheduleCatalog(lang));
    const rebuilt = buildDailyHandoverPagesFromSchedules(state.dailyHandover.pages, mode, lang);
    setState((prev) => ({
      ...prev,
      dailyHandover: {
        ...prev.dailyHandover,
        pages: rebuilt,
        activePageId: rebuilt[0]?.id ?? prev.dailyHandover.activePageId,
      },
    }));
    showToast(
      mode === 'per-subject-only'
        ? uiCopy.toasts.dailyPerSubjectBuilt
        : uiCopy.toasts.dailyPerHallBuilt
    );
  };

  const addDailyHandoverPage = () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const halls =
      proctoringSource.halls.length > 0
        ? proctoringSource.halls
        : [1, 2, 3].map((n) => ({
            id: `h${n}`,
            name: `${defaults.hallWord} ${formatNum(n)}`,
          }));
    const newPage: DailyHandoverPage = {
      id: makeId('dh_page'),
      dayName: getWeekday(todayIso, lang) || t.weekdays[6],
      date: todayIso,
      note: '',
      rows: halls.map((h) => ({
        id: makeId('dh_row'),
        sector: h.name,
        subject: '',
        grade: '',
        givenQuestionsAndBooklets: '',
        proctorNameAndSignGive: '',
        absentStudents: '',
        returnedBooklets: '',
        proctorSignReturn: '',
      })),
    };
    setState((prev) => ({
      ...prev,
      dailyHandover: {
        ...prev.dailyHandover,
        pages: [...prev.dailyHandover.pages, newPage],
        activePageId: newPage.id,
      },
    }));
  };

  const duplicateDailyHandoverPage = (page: DailyHandoverPage) => {
    const cloned: DailyHandoverPage = {
      ...page,
      id: makeId('dh_page'),
      rows: page.rows.map((r) => ({ ...r, id: makeId('dh_row') })),
    };
    setState((prev) => ({
      ...prev,
      dailyHandover: {
        ...prev.dailyHandover,
        pages: [...prev.dailyHandover.pages, cloned],
        activePageId: cloned.id,
      },
    }));
  };

  const removeDailyHandoverPage = (pageId: string) => {
    setState((prev) => {
      if (prev.dailyHandover.pages.length <= 1) return prev;
      const remaining = prev.dailyHandover.pages.filter((p) => p.id !== pageId);
      return {
        ...prev,
        dailyHandover: {
          ...prev.dailyHandover,
          pages: remaining,
          activePageId:
            prev.dailyHandover.activePageId === pageId
              ? remaining[0]?.id ?? ''
              : prev.dailyHandover.activePageId,
        },
      };
    });
  };

  const addRowsToDailyPage = (pageId: string, count = 1) => {
    const extras: DailyHandoverRow[] = Array.from({ length: count }, (_, i) => ({
      id: makeId('dh_row'),
      sector: count === 1 ? `${defaults.hallWord} ${formatNum(i + 1)}` : '',
      subject: '',
      grade: '',
      givenQuestionsAndBooklets: '',
      proctorNameAndSignGive: '',
      absentStudents: '',
      returnedBooklets: '',
      proctorSignReturn: '',
    }));
    setState((prev) => ({
      ...prev,
      dailyHandover: {
        ...prev.dailyHandover,
        pages: prev.dailyHandover.pages.map((p) =>
          p.id === pageId ? { ...p, rows: [...p.rows, ...extras] } : p
        ),
      },
    }));
  };

  const addQuestionRows = (count = 1) => {
    const extras: QuestionsReceiptRow[] = Array.from({ length: count }, () => ({
      id: makeId('qr'),
      subject: '',
      stage: '',
      grade: '',
      questionAuthor: '',
      firstRoundSubmitDate: '',
      secondRoundSubmitDate: '',
      teacherSign: '',
    }));
    setState((prev) => ({
      ...prev,
      questions: { ...prev.questions, rows: [...prev.questions.rows, ...extras] },
    }));
  };

  const activeAbsencePage =
    state.absences.pages.find((p) => p.id === state.absences.activePageId) ??
    state.absences.pages[0];

  const activeDailyPage =
    state.dailyHandover.pages.find((p) => p.id === state.dailyHandover.activePageId) ??
    state.dailyHandover.pages[0];

  return (
    <div dir={dir} className="min-h-screen bg-slate-50 pb-12 print:min-h-0 print:bg-white print:pb-0">
      {/* Dynamic A4 Page Orientation */}
      <style>{`@media print { @page { size: A4 ${state.orientation}; margin: 7mm; } }`}</style>

      {/* Top Action & 7-Forms Bar */}
      <div className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1440px] px-4 py-4 sm:px-6 lg:px-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-naskh text-xl font-bold text-indigo-950">
                {t.shell.nav.examForms}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-indigo-800">
                  {activeMeta.id === 'cover' ? activeMeta.shortTitle : `${activeMeta.letter}.`}
                </span>
                <span>{resolvedActiveTitle}</span>
                <span aria-hidden="true">·</span>
                <span>{uiCopy.printSizeA4}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrintBar((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  showPrintBar
                    ? 'border-purple-600 bg-purple-700 text-white shadow-xs'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                {uiCopy.printSettingsToggle}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-purple-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                {(() => {
                  const multiCount =
                    state.activeForm === 'daily-handover'
                      ? resolveSelectedSectionPages(state.dailyHandover).length
                      : state.activeForm === 'absences' &&
                        !state.absences.combineAllHallsOnOnePage
                      ? resolveSelectedSectionPages(state.absences).length
                      : 1;
                  return multiCount > 1
                    ? uiCopy.printAllCount(formatNum(multiCount))
                    : t.examForms.actions.printCurrent;
                })()}
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={isExportingPng}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                {isExportingPng ? t.examForms.actions.exportingPng : t.examForms.actions.exportPng}
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-700 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5" />
                {isExportingPdf ? t.examForms.actions.exportingPdf : t.examForms.actions.exportPdf}
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileJson className="h-3.5 w-3.5" />
                {uiCopy.backupBtn}
              </button>

              <button
                type="button"
                onClick={() => jsonImportRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {uiCopy.restoreBtn}
              </button>
              <input
                ref={jsonImportRef}
                type="file"
                accept=".json"
                onChange={handleImportJson}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {uiCopy.resetBtn}
              </button>
            </div>
          </div>

          {/* 7 Forms Selector Grid (أ - و + بەرگ) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 rounded-xl border border-amber-200/80 border-t-4 border-t-amber-500 bg-amber-50/40 p-2">
            {formMeta.map((form) => {
              const active = state.activeForm === form.id;
              return (
                <button
                  key={form.id}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, activeForm: form.id }))}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? 'border-amber-600 bg-amber-600 text-white shadow-sm'
                      : 'border-amber-200/80 bg-white text-slate-700 hover:border-amber-400 hover:bg-amber-50'
                  }`}
                >
                  {getFormIcon(form.id)}
                  <span className="truncate">
                    {form.id === 'cover' ? form.shortTitle : `${form.letter}. ${form.shortTitle}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Print, Colors & Logo Quick Controls Bar */}
          {showPrintBar && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-indigo-950">{uiCopy.printPaletteLabel}</span>
                  {themePresets.map((preset) => {
                    const isActive =
                      state.printTheme === preset.id && !state.colorSettings.useCustomColors;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectThemePreset(preset.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                          isActive
                            ? 'bg-purple-700 text-white'
                            : 'bg-white border border-slate-300 text-slate-700 hover:border-indigo-300'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-white/50"
                          style={{ backgroundColor: preset.swatch }}
                        />
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-indigo-950">
                    {t.examForms.designEditor.orientationLabel}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, orientation: 'landscape' }))}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                      state.orientation === 'landscape'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    {t.common.landscape}
                  </button>
                  <button
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, orientation: 'portrait' }))}
                    className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                      state.orientation === 'portrait'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    {t.common.portrait}
                  </button>
                </div>

                <FontSizeControl
                  variant="compact"
                  label={t.examForms.designEditor.fontSizeLabel}
                  min={8}
                  max={20}
                  step={0.5}
                  value={state.fontSize}
                  onChange={(fontSize) => setState((prev) => ({ ...prev, fontSize }))}
                />

                <label className="flex items-center gap-2 font-semibold text-indigo-950 tabular-nums">
                  {t.examForms.designEditor.blankSpaceLabel} ({formatNum(state.minBlankWriteHeight)}px):
                  <input
                    type="range"
                    min={26}
                    max={56}
                    step={2}
                    value={state.minBlankWriteHeight}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        minBlankWriteHeight: Number(e.target.value),
                      }))
                    }
                    className="accent-purple-700"
                  />
                </label>

                {(state.activeForm === 'audit' ||
                  state.activeForm === 'booklet-proctor' ||
                  state.activeForm === 'booklet-teacher' ||
                  state.activeForm === 'questions') && (
                  <label className="flex items-center gap-1.5 font-semibold text-indigo-950">
                    <span>{uiCopy.rowsPerPageLabel}</span>
                    <select
                      value={state.rowsPerPage ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setState((prev) => ({
                          ...prev,
                          rowsPerPage: val > 0 ? val : undefined,
                        }));
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 cursor-pointer"
                    >
                      <option value={0}>{uiCopy.rowsPerPageAuto}</option>
                      <option value={15}>{uiCopy.rowsPerPageOption(15)}</option>
                      <option value={20}>{uiCopy.rowsPerPageOption(20)}</option>
                      <option value={25}>{uiCopy.rowsPerPageOption(25)}</option>
                    </select>
                  </label>
                )}
              </div>

              <div className="border-t border-indigo-200/70 pt-2.5">
                <FontPickerControl
                  variant="compact"
                  value={state.fontFamily ?? 'vazirmatn'}
                  onChange={(fontFamily) => setState((prev) => ({ ...prev, fontFamily }))}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-200/70 pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-indigo-950">{uiCopy.rowColColorsLabel}</span>
                  {(
                    [
                      { key: 'columnHeaderBg', label: t.examForms.designEditor.colHeaderBg },
                      { key: 'columnHeaderText', label: t.examForms.designEditor.colHeaderText },
                      { key: 'evenRowBg', label: t.examForms.designEditor.evenRowBg },
                      { key: 'oddRowBg', label: t.examForms.designEditor.oddRowBg },
                      { key: 'rowTextColor', label: t.examForms.designEditor.textColor },
                      { key: 'borderColor', label: t.examForms.designEditor.borderColor },
                    ] as Array<{ key: GlobalColorKey; label: string }>
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold text-slate-700 cursor-pointer hover:border-indigo-300"
                    >
                      <input
                        type="color"
                        value={state.colorSettings[item.key]}
                        onChange={(e) => handleGlobalColorChange(item.key, e.target.value)}
                        className="h-4 w-4 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditorPane('design')}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white cursor-pointer"
                  >
                    <Palette className="h-3.5 w-3.5" />
                    {uiCopy.perColumnBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorPane('header')}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    {uiCopy.setupLogoBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="no-print fixed bottom-5 end-5 z-50 flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Mobile View Switcher */}
      <div className="no-print mx-auto max-w-[1440px] px-4 pt-3 lg:hidden">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-white p-1.5 border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setMobileView('editor')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
              mobileView === 'editor'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            {t.examForms.mobileView.editor}
          </button>
          <button
            type="button"
            onClick={() => setMobileView('preview')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold cursor-pointer ${
              mobileView === 'preview'
                ? 'bg-purple-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {t.examForms.mobileView.preview}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8 print:max-w-none print:p-0 print:m-0">
        <div className="grid grid-cols-1 lg:grid-cols-[460px_1fr] gap-6 items-start print:block">
          {/* EDITOR PANEL */}
          <div
            className={`no-print space-y-4 ${
              mobileView === 'preview' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Form vs Header+Logo vs Colors+Print Sub-Tabs */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-amber-50/60 p-1.5 border border-amber-200 shadow-xs">
              <button
                type="button"
                onClick={() => setEditorPane('form')}
                className={`flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-xs font-bold cursor-pointer ${
                  editorPane === 'form'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-amber-100/70'
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.examForms.panes.formContent}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorPane('header')}
                className={`flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-xs font-bold cursor-pointer ${
                  editorPane === 'header'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-amber-100/70'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.examForms.panes.officialHeader}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditorPane('design')}
                className={`flex items-center justify-center gap-1 rounded-lg py-2 px-1 text-xs font-bold cursor-pointer ${
                  editorPane === 'design'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-700 hover:bg-amber-100/70'
                }`}
              >
                <Palette className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.examForms.panes.designAndColors}</span>
              </button>
            </div>

            {/* SHARED OFFICIAL HEADER + LOGO EDITOR */}
            {editorPane === 'header' && (
              <div className="space-y-4">
                {/* Logo Uploader Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h2 className="text-sm font-bold text-indigo-950">
                      {t.examForms.headerEditor.logoTitle}
                    </h2>
                    <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={state.logo.show}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            logo: { ...prev.logo, show: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 accent-purple-700"
                      />
                      <span>{t.examForms.headerEditor.showLogo}</span>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uiCopy.chooseLogoBtn}
                    </button>
                    <input
                      ref={logoUploadRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoFileChange}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={handleImportLogoFromSchedule}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {uiCopy.importLogoFromSchedule}
                    </button>

                    {state.logo.dataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => ({
                            ...prev,
                            logo: { ...prev.logo, dataUrl: null, show: false },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-2 font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t.common.removeLogo}
                      </button>
                    )}
                  </div>

                  {state.logo.dataUrl && (
                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      <img
                        src={state.logo.dataUrl}
                        alt={uiCopy.logoPreviewAlt}
                        className="h-12 w-12 rounded-md border border-slate-200 bg-white object-contain p-0.5"
                      />
                      <div className="flex-1 grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {t.examForms.headerEditor.logoPosition}:
                          </label>
                          <select
                            value={state.logo.position}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                logo: {
                                  ...prev.logo,
                                  position: e.target.value as ExamFormLogoPosition,
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5"
                          >
                            <option value="right">{t.examForms.headerEditor.logoRight}</option>
                            <option value="center">{t.examForms.headerEditor.logoCenter}</option>
                            <option value="both">{t.examForms.headerEditor.logoBoth}</option>
                          </select>
                        </div>
                        <div>
                          <LogoSizeControl
                            label={t.examForms.headerEditor.logoSize}
                            value={state.logo.size}
                            min={16}
                            max={220}
                            defaultSize={58}
                            formattedValue={formatNum(state.logo.size)}
                            accentClass="accent-purple-700"
                            onChange={(nextSize) =>
                              setState((prev) => ({
                                ...prev,
                                logo: { ...prev.logo, size: nextSize },
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Official Header Text Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 text-xs">
                  <h2 className="text-sm font-bold text-indigo-950 border-b border-slate-100 pb-2">
                    {uiCopy.officialHeaderCardTitle}
                  </h2>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t.examForms.headerEditor.directorate}:
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.directorate)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, directorate: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t.examForms.headerEditor.schoolName}:
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.schoolName)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, schoolName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t.examForms.headerEditor.examCycle}:
                      </label>
                      <select
                        value={localizeText(state.header.examCycle)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            header: {
                              ...prev.header,
                              examCycle: e.target.value as ExamFormCycle,
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2"
                      >
                        {t.examForms.cycles.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t.examForms.headerEditor.academicYear}:
                      </label>
                      <input
                        type="text"
                        value={formatNum(state.header.academicYear)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            header: { ...prev.header, academicYear: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t.examForms.headerEditor.principalName}:
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.principalName)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, principalName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t.examForms.headerEditor.committeeChairName}:
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.committeeChairName)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, committeeChairName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {t.examForms.headerEditor.subHeaderNote}:
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.subHeaderNote)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, subHeaderNote: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                  </div>

                  <div className="border-t border-slate-100 pt-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-slate-700">
                        {t.examForms.headerEditor.customTitleLabel} ({activeMeta.letter}):
                      </label>
                      {state.customTitles?.[state.activeForm]?.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => {
                              const nextTitles = { ...(prev.customTitles ?? {}) };
                              delete nextTitles[state.activeForm];
                              return { ...prev, customTitles: nextTitles };
                            })
                          }
                          className="text-[11px] font-semibold text-indigo-700 hover:text-purple-700 cursor-pointer"
                        >
                          {uiCopy.restoreDefaultTitle}
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={state.customTitles?.[state.activeForm] ?? activeMeta.fullTitle}
                      placeholder={t.examForms.headerEditor.customTitlePlaceholder}
                      onChange={(e) => {
                        const val = e.target.value;
                        setState((prev) => ({
                          ...prev,
                          customTitles: {
                            ...(prev.customTitles ?? {}),
                            [state.activeForm]: val,
                          },
                        }));
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* COLORS & PRINT DESIGN EDITOR */}
            {editorPane === 'design' && (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h2 className="text-sm font-bold text-indigo-950">
                      {uiCopy.colorsSectionTitle}
                    </h2>
                    <button
                      type="button"
                      onClick={resetAllColors}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t.examForms.designEditor.clearColors}
                    </button>
                  </div>

                  <div>
                    <div className="font-semibold text-slate-700 mb-1.5">
                      {uiCopy.presetPalettesTitle}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {themePresets.map((preset) => {
                        const isActive =
                          state.printTheme === preset.id && !state.colorSettings.useCustomColors;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => handleSelectThemePreset(preset.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                              isActive
                                ? 'bg-purple-700 text-white'
                                : 'bg-slate-50 border border-slate-300 text-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-white/50"
                              style={{ backgroundColor: preset.swatch }}
                            />
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    {(
                      [
                        { key: 'columnHeaderBg', label: uiCopy.colorLabels.columnHeaderBg },
                        { key: 'columnHeaderText', label: uiCopy.colorLabels.columnHeaderText },
                        { key: 'evenRowBg', label: uiCopy.colorLabels.evenRowBg },
                        { key: 'oddRowBg', label: uiCopy.colorLabels.oddRowBg },
                        { key: 'rowTextColor', label: uiCopy.colorLabels.rowTextColor },
                        { key: 'borderColor', label: uiCopy.colorLabels.borderColor },
                        { key: 'headerBg', label: uiCopy.colorLabels.headerBg },
                        { key: 'headerText', label: uiCopy.colorLabels.headerText },
                        { key: 'accentColor', label: uiCopy.colorLabels.accentColor },
                      ] as Array<{ key: GlobalColorKey; label: string }>
                    ).map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-semibold text-slate-700 cursor-pointer hover:border-indigo-300"
                      >
                        <span className="truncate">{item.label}</span>
                        <input
                          type="color"
                          value={state.colorSettings[item.key]}
                          onChange={(e) => handleGlobalColorChange(item.key, e.target.value)}
                          className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5 shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Per-Column Custom Color Picker for Active Form */}
                {formColumns[state.activeForm].length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <h3 className="font-bold text-indigo-950">
                        {uiCopy.perColumnTitle(activeMeta.letter, activeMeta.shortTitle)}
                      </h3>
                      <span className="text-[11px] text-slate-500">{uiCopy.optionalLabel}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {formColumns[state.activeForm].map((colLabel, colIdx) => {
                        const colColor =
                          state.colorSettings.columnColors?.[state.activeForm]?.[colIdx];
                        return (
                          <div
                            key={colIdx}
                            className="flex items-center justify-between gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5"
                          >
                            <span className="truncate font-semibold text-slate-700">
                              {colLabel}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <input
                                type="color"
                                value={colColor || '#eff6ff'}
                                onChange={(e) =>
                                  handleColumnColorChange(state.activeForm, colIdx, e.target.value)
                                }
                                className="h-5 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                              />
                              {colColor && (
                                <button
                                  type="button"
                                  title={uiCopy.removeColColorTitle}
                                  onClick={() => clearColumnColor(state.activeForm, colIdx)}
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Page & Size Settings */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                  <h3 className="font-bold text-indigo-950 border-b border-slate-100 pb-2">
                    {uiCopy.pageAndFontTitle}
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">{uiCopy.a4OrientationLabel}</span>
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, orientation: 'landscape' }))}
                      className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                        state.orientation === 'landscape'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-50 border border-slate-300 text-slate-700'
                      }`}
                    >
                      {uiCopy.landscapeShort}
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, orientation: 'portrait' }))}
                      className={`rounded-lg px-2.5 py-1.5 font-semibold cursor-pointer ${
                        state.orientation === 'portrait'
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-50 border border-slate-300 text-slate-700'
                      }`}
                    >
                      {uiCopy.portraitShort}
                    </button>
                  </div>
                  <FontSizeControl
                    variant="panel"
                    label={t.examForms.designEditor.fontSizeLabel}
                    min={8}
                    max={20}
                    step={0.5}
                    value={state.fontSize}
                    onChange={(fontSize) => setState((prev) => ({ ...prev, fontSize }))}
                  />
                  <label className="flex items-center justify-between gap-2 font-semibold text-slate-700 tabular-nums">
                    <span>
                      {t.examForms.designEditor.blankSpaceLabel} ({formatNum(state.minBlankWriteHeight)}px):
                    </span>
                    <input
                      type="range"
                      min={26}
                      max={56}
                      step={2}
                      value={state.minBlankWriteHeight}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          minBlankWriteHeight: Number(e.target.value),
                        }))
                      }
                      className="w-40 accent-purple-700"
                    />
                  </label>
                  {(state.activeForm === 'audit' ||
                    state.activeForm === 'booklet-proctor' ||
                    state.activeForm === 'booklet-teacher' ||
                    state.activeForm === 'questions') && (
                    <div className="flex items-center justify-between gap-2 font-semibold text-slate-700">
                      <span>{uiCopy.rowsPerPageLabel}</span>
                      <select
                        value={state.rowsPerPage ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setState((prev) => ({
                            ...prev,
                            rowsPerPage: val > 0 ? val : undefined,
                          }));
                        }}
                        className="w-40 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <option value={0}>{uiCopy.rowsPerPageAuto}</option>
                        <option value={15}>{uiCopy.rowsPerPageOption(15)}</option>
                        <option value={20}>{uiCopy.rowsPerPageOption(20)}</option>
                        <option value={25}>{uiCopy.rowsPerPageOption(25)}</option>
                      </select>
                    </div>
                  )}
                  <div className="border-t border-slate-100 pt-3">
                    <FontPickerControl
                      variant="grid"
                      value={state.fontFamily ?? 'vazirmatn'}
                      onChange={(fontFamily) => setState((prev) => ({ ...prev, fontFamily }))}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* FORM-SPECIFIC EDITORS */}
            {editorPane === 'form' && (
              <div className="space-y-4">
                {/* Shared Datalists from Exam & Proctoring Schedules */}
                <datalist id="exam-subjects-datalist">
                  {examCatalog.subjects.map((subj) => (
                    <option key={subj} value={subj} />
                  ))}
                </datalist>
                <datalist id="exam-grades-datalist">
                  {examCatalog.grades.map((g) => (
                    <option key={g} value={g} />
                  ))}
                </datalist>
                <datalist id="exam-stages-datalist">
                  {examCatalog.stageOptions.map((st) => (
                    <option key={st} value={st} />
                  ))}
                </datalist>
                <datalist id="proctor-halls-datalist">
                  {proctoringSource.halls.map((h) => (
                    <option key={h.id} value={localizeText(h.name)} />
                  ))}
                </datalist>
                <datalist id="proctor-teachers-datalist">
                  {proctoringSource.teachers.map((tItem) => (
                    <option key={tItem.id} value={tItem.name} />
                  ))}
                </datalist>

                {/* Live Linked Exam Schedule Strip */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-indigo-950 truncate">
                      {uiCopy.linkedScheduleTitle}
                    </div>
                    <div className="text-[11px] text-indigo-800 mt-0.5 tabular-nums truncate">
                      {uiCopy.stageLabel} {examCatalog.stageName} ·{' '}
                      {formatNum(examCatalog.grades.length)} {uiCopy.gradesCountUnit} ·{' '}
                      {formatNum(examCatalog.subjects.length)} {uiCopy.subjectsCountUnit}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => refreshLinkedSchedules(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white hover:border-purple-700 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    {uiCopy.refreshBtn}
                  </button>
                </div>

                {/* ---------- أ. AUDIT COMMITTEE ---------- */}
                {state.activeForm === 'audit' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <h2 className="text-sm font-bold text-indigo-950">
                        {t.examForms.formMeta.audit.letter}. {t.examForms.formMeta.audit.shortTitle}
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => syncSubjectsFromExamSchedule('audit')}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {t.examForms.actions.syncFromSchedule}
                        </button>
                        <button
                          type="button"
                          onClick={() => addAuditRows(1)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {t.examForms.actions.addRow}
                        </button>
                        <button
                          type="button"
                          onClick={() => addAuditRows(3)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.addThreeEmpty}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pe-1">
                      {state.audit.rows.map((row, idx) => (
                        <div
                          key={row.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 truncate">
                              {uiCopy.rowPrefix} #{formatNum(idx + 1)}{' '}
                              {row.subject ? `— ${row.subject}` : uiCopy.handwrittenBlankNote}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {renderRowDuplicateControl((n) =>
                                duplicateFormRow('audit', row.id, n)
                              )}
                              {renderRowColorControl('audit', row.id)}
                              {state.audit.rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      audit: {
                                        ...prev.audit,
                                        rows: prev.audit.rows.filter((r) => r.id !== row.id),
                                      },
                                    }))
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {examCatalog.entries.length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                const entry = examCatalog.entries.find(
                                  (item) => item.id === e.target.value
                                );
                                if (!entry) return;
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            subject: entry.subject,
                                            gradeLevel: entry.grade,
                                          }
                                        : r
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[11px] font-semibold text-indigo-950"
                            >
                              <option value="">{uiCopy.quickPickSubjectGrade}</option>
                              {examCatalog.entries.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                  {entry.subject} — {entry.grade}
                                </option>
                              ))}
                            </select>
                          )}
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              list="exam-subjects-datalist"
                              value={row.subject}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id ? { ...r, subject: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.subject}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-grades-datalist"
                              value={row.gradeLevel}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id ? { ...r, gradeLevel: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.gradeLevel}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.auditorTeacher}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, auditorTeacher: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.auditorTeacher}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.wrongQuestion}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, wrongQuestion: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.wrongQuestion}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.wrongScore}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id ? { ...r, wrongScore: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.wrongScore}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.correctedScore}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, correctedScore: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.correctedScore}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.errorType}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id ? { ...r, errorType: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.errorType}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.auditorSign}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id ? { ...r, auditorSign: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.audit.fields.auditorSign}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            {renderMultiGradeSelector(
                              row.gradeLevel,
                              (nextVal) =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    rows: prev.audit.rows.map((r) =>
                                      r.id === row.id ? { ...r, gradeLevel: nextVal } : r
                                    ),
                                  },
                                })),
                              examCatalog.grades
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-3">
                      <label className="block font-semibold text-slate-700">
                        {t.examForms.forms.audit.chairLabel}:
                      </label>
                      <input
                        type="text"
                        value={localizeText(state.audit.chairName)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            audit: { ...prev.audit, chairName: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-semibold text-slate-700">
                          {t.examForms.forms.audit.membersLabel}:
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              audit: {
                                ...prev.audit,
                                members: [
                                  ...prev.audit.members,
                                  `${t.examForms.forms.audit.memberPlaceholder} ${formatNum(
                                    prev.audit.members.length + 1
                                  )}`,
                                ],
                              },
                            }))
                          }
                          className="text-indigo-700 font-semibold hover:text-purple-700 cursor-pointer"
                        >
                          + {t.examForms.actions.addMember}
                        </button>
                      </div>
                      {state.audit.members.map((m, i) => (
                        <div key={i} className="flex gap-1.5">
                          <input
                            type="text"
                            value={localizeText(m)}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                audit: {
                                  ...prev.audit,
                                  members: prev.audit.members.map((old, idx) =>
                                    idx === i ? e.target.value : old
                                  ),
                                },
                              }))
                            }
                            className="flex-1 rounded-lg border border-slate-300 px-2 py-1"
                          />
                          {state.audit.members.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  audit: {
                                    ...prev.audit,
                                    members: prev.audit.members.filter((_, idx) => idx !== i),
                                  },
                                }))
                              }
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <label className="block font-semibold text-slate-700 pt-1">
                        {t.examForms.forms.audit.noteLabel}:
                      </label>
                      <textarea
                        rows={2}
                        value={localizeText(state.audit.note)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            audit: { ...prev.audit, note: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- ب. BOOKLET TO PROCTOR ---------- */}
                {state.activeForm === 'booklet-proctor' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <h2 className="text-sm font-bold text-indigo-950">
                        {t.examForms.formMeta['booklet-proctor'].letter}.{' '}
                        {t.examForms.formMeta['booklet-proctor'].shortTitle}
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => syncSubjectsFromExamSchedule('booklet-proctor')}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {t.examForms.actions.syncFromSchedule}
                        </button>
                        <button
                          type="button"
                          onClick={() => addBookletProctorRows(1)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {t.examForms.actions.addRow}
                        </button>
                        <button
                          type="button"
                          onClick={() => addBookletProctorRows(3)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.addThreeEmpty}
                        </button>
                        {state.bookletProctor.rows.some(
                          (r) => r.receiveDate.trim() || r.returnDate.trim()
                        ) && (
                          <button
                            type="button"
                            onClick={() => {
                              setState((prev) => ({
                                ...prev,
                                bookletProctor: {
                                  ...prev.bookletProctor,
                                  rows: prev.bookletProctor.rows.map((r) => ({
                                    ...r,
                                    receiveDate: '',
                                    returnDate: '',
                                  })),
                                },
                              }));
                              showToast(uiCopy.toasts.bookletProctorDatesCleared);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            {uiCopy.clearDatesBtn}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[480px] overflow-y-auto pe-1">
                      {state.bookletProctor.rows.map((row, idx) => (
                        <div
                          key={row.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 truncate">
                              {uiCopy.rowPrefix} #{formatNum(idx + 1)}{' '}
                              {row.subject ? `— ${row.subject}` : ''}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {renderRowDuplicateControl((n) =>
                                duplicateFormRow('booklet-proctor', row.id, n)
                              )}
                              {renderRowColorControl('booklet-proctor', row.id)}
                              {state.bookletProctor.rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      bookletProctor: {
                                        ...prev.bookletProctor,
                                        rows: prev.bookletProctor.rows.filter((r) => r.id !== row.id),
                                      },
                                    }))
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {examCatalog.entries.length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                const entry = examCatalog.entries.find(
                                  (item) => item.id === e.target.value
                                );
                                if (!entry) return;
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            subject: entry.subject,
                                            grade: entry.grade,
                                          }
                                        : r
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[11px] font-semibold text-indigo-950"
                            >
                              <option value="">{uiCopy.quickPickSubjectGrade}</option>
                              {examCatalog.entries.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                  {entry.subject} — {entry.grade}
                                </option>
                              ))}
                            </select>
                          )}
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={row.subjectTeacherName}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, subjectTeacherName: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.subjectTeacherName}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-subjects-datalist"
                              value={row.subject}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id ? { ...r, subject: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.subject}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-grades-datalist"
                              value={row.grade}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id ? { ...r, grade: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.grade}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.givenBookletCount}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, givenBookletCount: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.givenBookletCount}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.receiveDate}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id ? { ...r, receiveDate: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.receiveDate}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.giverCommitteeName}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, giverCommitteeName: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.giverCommitteeName}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.returnedBookletCount}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, returnedBookletCount: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.returnedBookletCount}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.returnDate}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id ? { ...r, returnDate: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletProctor.fields.returnDate}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            {renderMultiGradeSelector(
                              row.grade,
                              (nextVal) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletProctor: {
                                    ...prev.bookletProctor,
                                    rows: prev.bookletProctor.rows.map((r) =>
                                      r.id === row.id ? { ...r, grade: nextVal } : r
                                    ),
                                  },
                                })),
                              examCatalog.grades
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-100 pt-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t.examForms.forms.bookletProctor.noteLabel}:
                      </label>
                      <textarea
                        rows={2}
                        value={localizeText(state.bookletProctor.note)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            bookletProctor: { ...prev.bookletProctor, note: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- ج. BOOKLET TO SUBJECT TEACHER ---------- */}
                {state.activeForm === 'booklet-teacher' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <h2 className="text-sm font-bold text-indigo-950">
                        {t.examForms.formMeta['booklet-teacher'].letter}.{' '}
                        {t.examForms.formMeta['booklet-teacher'].shortTitle}
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => syncSubjectsFromExamSchedule('booklet-teacher')}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {t.examForms.actions.syncFromSchedule}
                        </button>
                        <button
                          type="button"
                          onClick={() => addBookletTeacherRows(1)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {t.examForms.actions.addRow}
                        </button>
                        <button
                          type="button"
                          onClick={() => addBookletTeacherRows(3)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.addThreeEmpty}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[480px] overflow-y-auto pe-1">
                      {state.bookletTeacher.rows.map((row, idx) => (
                        <div
                          key={row.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 truncate">
                              {uiCopy.rowPrefix} #{formatNum(idx + 1)}{' '}
                              {row.subject ? `— ${row.subject}` : ''}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {renderRowDuplicateControl((n) =>
                                duplicateFormRow('booklet-teacher', row.id, n)
                              )}
                              {renderRowColorControl('booklet-teacher', row.id)}
                              {state.bookletTeacher.rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      bookletTeacher: {
                                        ...prev.bookletTeacher,
                                        rows: prev.bookletTeacher.rows.filter((r) => r.id !== row.id),
                                      },
                                    }))
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {examCatalog.entries.length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                const entry = examCatalog.entries.find(
                                  (item) => item.id === e.target.value
                                );
                                if (!entry) return;
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            subject: entry.subject,
                                            gradeStage: entry.grade,
                                          }
                                        : r
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[11px] font-semibold text-indigo-950"
                            >
                              <option value="">{uiCopy.quickPickSubjectGrade}</option>
                              {examCatalog.entries.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                  {entry.subject} — {entry.grade}
                                </option>
                              ))}
                            </select>
                          )}
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              value={row.teacherName}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, teacherName: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.teacherName}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-subjects-datalist"
                              value={row.subject}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, subject: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.subject}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-grades-datalist"
                              value={row.gradeStage}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, gradeStage: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.gradeStage}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.bookletCount}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, bookletCount: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.bookletCount}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.givenDateTime}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, givenDateTime: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.givenDateTime}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.returnDateTime}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, returnDateTime: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.returnDateTime}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.returnedCount}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, returnedCount: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.returnedCount}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.absentStudentCount}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id
                                        ? { ...r, absentStudentCount: e.target.value }
                                        : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.bookletTeacher.fields.absentStudentCount}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            {renderMultiGradeSelector(
                              row.gradeStage,
                              (nextVal) =>
                                setState((prev) => ({
                                  ...prev,
                                  bookletTeacher: {
                                    ...prev.bookletTeacher,
                                    rows: prev.bookletTeacher.rows.map((r) =>
                                      r.id === row.id ? { ...r, gradeStage: nextVal } : r
                                    ),
                                  },
                                })),
                              examCatalog.grades
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-100 pt-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t.examForms.forms.bookletTeacher.noteLabel}:
                      </label>
                      <textarea
                        rows={2}
                        value={localizeText(state.bookletTeacher.note)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            bookletTeacher: { ...prev.bookletTeacher, note: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- د. SECTOR ABSENCES (ONE PAGE PER HALL/SECTOR) ---------- */}
                {state.activeForm === 'absences' && activeAbsencePage && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-indigo-950">
                          {t.examForms.formMeta.absences.letter}.{' '}
                          {t.examForms.formMeta.absences.fullTitle}
                        </h2>
                        <p className="text-[11px] text-slate-500">
                          {t.examForms.formMeta.absences.subtitle}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={syncAllAbsencePagesFromSchedules}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {uiCopy.buildAllHallsBtn(
                            formatNum(proctoringSource.halls.length || 5)
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleAutoCompleteAbsences}
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-300 bg-purple-50 px-2.5 py-1.5 font-semibold text-purple-900 hover:bg-purple-700 hover:text-white cursor-pointer"
                          title={uiCopy.autoCompleteTitle}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {uiCopy.autoCompleteBtn}
                        </button>
                        <button
                          type="button"
                          onClick={addAbsenceHallPage}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {uiCopy.addHallPageBtn}
                        </button>
                      </div>
                    </div>

                    {/* Hall Pages Selector & Print Scope Toggle */}
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-indigo-950">
                          {uiCopy.hallPagesCountLabel(formatNum(state.absences.pages.length))}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                          <label className="inline-flex items-center gap-1.5 font-semibold text-indigo-900 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(state.absences.combineAllHallsOnOnePage)}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  absences: {
                                    ...prev.absences,
                                    combineAllHallsOnOnePage: e.target.checked,
                                  },
                                }))
                              }
                              className="h-4 w-4 accent-purple-700"
                            />
                            {uiCopy.combineAllHallsToggle}
                          </label>
                          {(() => {
                            const absScope = resolveExamFormPageScopeMode(state.absences);
                            const absPickedCount = resolveSelectedSectionPages(state.absences).length;
                            const setAbsScope = (mode: 'single' | 'selected' | 'all') => {
                              setState((prev) => {
                                const prevIds = prev.absences.selectedPageIds ?? [];
                                const validPrev = prevIds.filter((id) =>
                                  prev.absences.pages.some((p) => p.id === id)
                                );
                                return {
                                  ...prev,
                                  absences: {
                                    ...prev.absences,
                                    pageScopeMode: mode,
                                    printAllPages: mode === 'all',
                                    selectedPageIds:
                                      validPrev.length > 0
                                        ? validPrev
                                        : [prev.absences.activePageId || prev.absences.pages[0]?.id].filter(Boolean),
                                  },
                                };
                              });
                            };
                            return (
                              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/90 border border-indigo-200 p-0.5">
                                <button
                                  type="button"
                                  onClick={() => setAbsScope('single')}
                                  className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                    absScope === 'single'
                                      ? 'bg-purple-700 text-white shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {uiCopy.scopeSinglePage}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAbsScope('selected')}
                                  className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer tabular-nums ${
                                    absScope === 'selected'
                                      ? 'bg-indigo-600 text-white shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {uiCopy.scopeSelectedPages}
                                  {absScope === 'selected'
                                    ? ` (${formatNum(absPickedCount)}/${formatNum(state.absences.pages.length)})`
                                    : ''}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAbsScope('all')}
                                  className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                    absScope === 'all'
                                      ? 'bg-purple-700 text-white shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {uiCopy.scopeAllPages}
                                </button>
                              </div>
                            );
                          })()}
                        </div>
                      </div>

                      {resolveExamFormPageScopeMode(state.absences) === 'selected' && (
                        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-2">
                          <span className="text-[11px] font-bold text-indigo-950 me-1">
                            {uiCopy.selectPagesHint}
                          </span>
                          {state.absences.pages.map((p, idx) => {
                            const selectedSet = new Set(
                              state.absences.selectedPageIds && state.absences.selectedPageIds.length > 0
                                ? state.absences.selectedPageIds
                                : [activeAbsencePage.id]
                            );
                            const isPicked = selectedSet.has(p.id);
                            return (
                              <button
                                key={`abs_pick_${p.id}`}
                                type="button"
                                onClick={() => {
                                  setState((prev) => {
                                    const cur = new Set(
                                      prev.absences.selectedPageIds &&
                                        prev.absences.selectedPageIds.length > 0
                                        ? prev.absences.selectedPageIds
                                        : [prev.absences.activePageId || prev.absences.pages[0]?.id].filter(Boolean)
                                    );
                                    if (cur.has(p.id)) {
                                      if (cur.size <= 1) return prev;
                                      cur.delete(p.id);
                                    } else {
                                      cur.add(p.id);
                                    }
                                    return {
                                      ...prev,
                                      absences: {
                                        ...prev.absences,
                                        pageScopeMode: 'selected',
                                        printAllPages: false,
                                        selectedPageIds: Array.from(cur),
                                      },
                                    };
                                  });
                                }}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                                  isPicked
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'border border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-400'
                                }`}
                              >
                                {isPicked && <Check className="h-3 w-3 shrink-0" />}
                                <span>
                                  {localizeText(p.sectorOrHall) ||
                                    uiCopy.hallNumbered(formatNum(idx + 1))}
                                </span>
                              </button>
                            );
                          })}
                          {state.absences.pages.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  absences: {
                                    ...prev.absences,
                                    pageScopeMode: 'selected',
                                    printAllPages: false,
                                    selectedPageIds: prev.absences.pages.map((p) => p.id),
                                  },
                                }))
                              }
                              className="ms-auto rounded-md border border-indigo-300 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                            >
                              {uiCopy.selectAll}
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-200/80 bg-white/80 px-2.5 py-2">
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={state.absences.mirrorFromFirstHall ?? true}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                absences: {
                                  ...prev.absences,
                                  mirrorFromFirstHall: e.target.checked,
                                },
                              }))
                            }
                            className="h-3.5 w-3.5 accent-indigo-600"
                          />
                          {t.examForms.forms.absences.mirrorHall1Toggle}
                        </label>
                        {state.absences.pages.length > 1 && (
                          <button
                            type="button"
                            onClick={copyFirstHallToAllHalls}
                            className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-purple-700 cursor-pointer"
                          >
                            <Copy className="h-3 w-3" />
                            {t.examForms.actions.applyHall1ToAll}
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {state.absences.pages.map((p, idx) => {
                          const isCurrent = p.id === activeAbsencePage.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  absences: {
                                    ...prev.absences,
                                    activePageId: p.id,
                                  },
                                }))
                              }
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer inline-flex items-center gap-1 ${
                                isCurrent
                                  ? 'bg-purple-700 text-white shadow-xs'
                                  : 'bg-white border border-slate-300 text-slate-700 hover:border-indigo-400'
                              }`}
                            >
                              <span>
                                {localizeText(p.sectorOrHall) ||
                                  uiCopy.hallNumbered(formatNum(idx + 1))}
                              </span>
                              {idx > 0 && p.customized && (
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isCurrent ? 'bg-amber-300' : 'bg-amber-500'
                                  }`}
                                  title={t.examForms.forms.absences.customizedBadge}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Hall Page Settings & Direct Grade Assignment */}
                    {(() => {
                      const activeHallName = activeAbsencePage.sectorOrHall;
                      const activeHallDisplay = localizeText(activeHallName);
                      const isFirstHallActive =
                        state.absences.pages[0]?.id === activeAbsencePage.id;
                      const activeHallGrades = activeHallName.trim()
                        ? getGradesForHall(
                            activeHallName,
                            state.absences.hallGrades,
                            proctoringSource
                          )
                        : [];
                      const customActiveGrades = activeHallGrades.filter(
                        (g) => !examCatalog.grades.includes(g)
                      );
                      return (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-indigo-950">
                                {uiCopy.activePageSettings(activeHallDisplay || uiCopy.unnamed)}
                              </span>
                              {isFirstHallActive && (state.absences.mirrorFromFirstHall ?? true) && (
                                <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800">
                                  {uiCopy.mainPageBadge}
                                </span>
                              )}
                              {!isFirstHallActive && activeAbsencePage.customized && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                  {t.examForms.forms.absences.customizedBadge}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              {!isFirstHallActive && activeAbsencePage.customized && (
                                <button
                                  type="button"
                                  onClick={() => resetHallPageToFirstHall(activeAbsencePage.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                                  title={uiCopy.likeHall1Title}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  {uiCopy.likeHall1Btn}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => syncSingleAbsencePageFromSchedules(activeAbsencePage.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-white px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white cursor-pointer"
                                title={uiCopy.refreshScheduleTitle}
                              >
                                <RefreshCw className="h-3 w-3" />
                                {uiCopy.refreshScheduleBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateAbsencePage(activeAbsencePage)}
                                className="rounded p-1 text-slate-500 hover:bg-indigo-100 hover:text-indigo-700 cursor-pointer"
                                title={uiCopy.duplicatePageTitle}
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                              {state.absences.pages.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeAbsencePage(activeAbsencePage.id)}
                                  className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                                  title={uiCopy.deletePageTitle}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="block font-semibold text-slate-600 mb-0.5">
                              {t.examForms.forms.absences.sectorNameLabel}
                            </label>
                            <input
                              type="text"
                              list="proctor-halls-datalist"
                              value={activeHallDisplay}
                              onChange={(e) => {
                                const nextHall = e.target.value;
                                const freshProc = loadSavedProctoringForForms(lang);
                                const exam = loadSavedExamScheduleForForms(lang);
                                setProctoringSource(freshProc);
                                setState((prev) => ({
                                  ...prev,
                                  absences: {
                                    ...prev.absences,
                                    pages: prev.absences.pages.map((p) =>
                                      p.id === activeAbsencePage.id
                                        ? {
                                            ...p,
                                            sectorOrHall: nextHall,
                                            rows: p.rows.map((r) => ({
                                              ...r,
                                              sectorOrHall: nextHall,
                                              sectorProctor: r.examDate
                                                ? resolveProctorsForSectorAndDate(
                                                    freshProc,
                                                    r.examDate,
                                                    nextHall,
                                                    ' / ',
                                                    exam
                                                  ) || r.sectorProctor
                                                : r.sectorProctor,
                                            })),
                                          }
                                        : p
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                            />
                          </div>

                          {/* Clickable grades for THIS hall (click automatically adds rows for all exam days) */}
                          <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-indigo-950">
                                {uiCopy.gradesInHallLabel(activeHallDisplay || uiCopy.thisHall)}
                              </span>
                              <div className="flex flex-wrap items-center gap-1">
                                {examCatalog.grades.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleAllGradesInHallConfig(activeHallName)}
                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                      examCatalog.grades.every((g) => activeHallGrades.includes(g))
                                        ? 'border-purple-700 bg-purple-700 text-white'
                                        : 'border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100'
                                    }`}
                                  >
                                    {examCatalog.grades.every((g) => activeHallGrades.includes(g))
                                      ? uiCopy.clearAll
                                      : uiCopy.selectAllGrades}
                                  </button>
                                )}
                                {activeHallGrades.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => applyGradesToAllHalls(activeHallGrades)}
                                    className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-800 hover:bg-indigo-600 hover:text-white cursor-pointer"
                                    title={uiCopy.applyToAllHallsTitle}
                                  >
                                    {uiCopy.applyToAllHallsBtn}
                                  </button>
                                )}
                              </div>
                            </div>

                            {examCatalog.grades.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {examCatalog.grades.map((grade) => {
                                  const selected = activeHallGrades.includes(grade);
                                  return (
                                    <button
                                      key={grade}
                                      type="button"
                                      onClick={() =>
                                        toggleGradeInHallConfig(activeHallName, grade)
                                      }
                                      className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                                        selected
                                          ? 'border-indigo-600 bg-indigo-600 text-white'
                                          : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-300'
                                      }`}
                                    >
                                      {grade}
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            {customActiveGrades.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {customActiveGrades.map((grade) => (
                                  <span
                                    key={grade}
                                    className="inline-flex items-center gap-1 rounded-md border border-purple-300 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-900"
                                  >
                                    {grade}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleGradeInHallConfig(activeHallName, grade)
                                      }
                                      className="text-purple-500 hover:text-rose-600 cursor-pointer"
                                    >
                                      <X className="h-3 w-3" />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={hallGradeDrafts[activeHallName] ?? ''}
                                onChange={(e) =>
                                  setHallGradeDrafts((prev) => ({
                                    ...prev,
                                    [activeHallName]: e.target.value,
                                  }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addCustomGradesToHallConfig(
                                      activeHallName,
                                      hallGradeDrafts[activeHallName] ?? ''
                                    );
                                  }
                                }}
                                placeholder={t.examForms.forms.absences.addCustomGradePlaceholder}
                                className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] focus:border-indigo-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  addCustomGradesToHallConfig(
                                    activeHallName,
                                    hallGradeDrafts[activeHallName] ?? ''
                                  )
                                }
                                className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-purple-700 cursor-pointer shrink-0"
                              >
                                {t.examForms.forms.absences.addCustomGradeBtn}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Optional All-Halls Grades Configuration */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                      <button
                        type="button"
                        onClick={() => setShowHallGradesPanel((v) => !v)}
                        className="w-full flex items-center justify-between text-start font-bold text-indigo-950 cursor-pointer"
                      >
                        <span>{uiCopy.allHallsGradesTitle}</span>
                        <span className="text-[11px] font-semibold text-indigo-700">
                          {showHallGradesPanel ? t.common.hide : t.common.show}
                        </span>
                      </button>

                      {showHallGradesPanel && (
                        <div className="space-y-2 pt-1 max-h-[240px] overflow-y-auto pe-1">
                          {Array.from(
                            new Set([
                              ...proctoringSource.halls.map((h) => h.name.trim()).filter(Boolean),
                              ...state.absences.pages
                                .map((p) => p.sectorOrHall.trim())
                                .filter(Boolean),
                              ...Object.keys(state.absences.hallGrades ?? {}),
                            ])
                          ).map((hallName) => {
                            const currentHallGrades = getGradesForHall(
                              hallName,
                              state.absences.hallGrades,
                              proctoringSource
                            );
                            const customHallGrades = currentHallGrades.filter(
                              (g) => !examCatalog.grades.includes(g)
                            );
                            return (
                              <div
                                key={hallName}
                                className="rounded-lg border border-slate-200 bg-white p-2 space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-indigo-950">
                                    {localizeText(hallName)}
                                  </span>
                                  <span className="text-[10px] text-slate-500">
                                    {currentHallGrades.length > 0
                                      ? uiCopy.gradesCountLabel(formatNum(currentHallGrades.length))
                                      : uiCopy.unspecifiedLabel}
                                  </span>
                                </div>

                                {examCatalog.grades.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {examCatalog.grades.map((grade) => {
                                      const selected = currentHallGrades.includes(grade);
                                      return (
                                        <button
                                          key={grade}
                                          type="button"
                                          onClick={() => toggleGradeInHallConfig(hallName, grade)}
                                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                            selected
                                              ? 'border-indigo-600 bg-indigo-600 text-white'
                                              : 'border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-300'
                                          }`}
                                        >
                                          {grade}
                                        </button>
                                      );
                                    })}
                                    {examCatalog.grades.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => toggleAllGradesInHallConfig(hallName)}
                                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                          examCatalog.grades.every((g) =>
                                            currentHallGrades.includes(g)
                                          )
                                            ? 'border-purple-700 bg-purple-700 text-white'
                                            : 'border-purple-300 bg-purple-50 text-purple-900'
                                        }`}
                                      >
                                        {examCatalog.grades.every((g) =>
                                          currentHallGrades.includes(g)
                                        )
                                          ? uiCopy.deselectShort
                                          : uiCopy.selectAll}
                                      </button>
                                    )}
                                  </div>
                                )}

                                {customHallGrades.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {customHallGrades.map((grade) => (
                                      <span
                                        key={grade}
                                        className="inline-flex items-center gap-1 rounded-md border border-purple-300 bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-900"
                                      >
                                        {grade}
                                        <button
                                          type="button"
                                          onClick={() => toggleGradeInHallConfig(hallName, grade)}
                                          className="text-purple-500 hover:text-rose-600 cursor-pointer"
                                        >
                                          <X className="h-2.5 w-2.5" />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}

                                <div className="flex items-center gap-1">
                                  <input
                                    type="text"
                                    value={hallGradeDrafts[hallName] ?? ''}
                                    onChange={(e) =>
                                      setHallGradeDrafts((prev) => ({
                                        ...prev,
                                        [hallName]: e.target.value,
                                      }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addCustomGradesToHallConfig(
                                          hallName,
                                          hallGradeDrafts[hallName] ?? ''
                                        );
                                      }
                                    }}
                                    placeholder={uiCopy.typeGradeShortPlaceholder}
                                    className="w-full rounded border border-slate-300 bg-white px-2 py-1 text-[10px]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      addCustomGradesToHallConfig(
                                        hallName,
                                        hallGradeDrafts[hallName] ?? ''
                                      )
                                    }
                                    className="rounded bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-purple-700 cursor-pointer shrink-0"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Rows Header & Add Buttons for Active Hall Page */}
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                      <span className="font-bold text-indigo-950">
                        {uiCopy.hallRowsHeader(
                          localizeText(activeAbsencePage.sectorOrHall),
                          formatNum(activeAbsencePage.rows.length)
                        )}
                      </span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => addAbsenceRows(1, activeAbsencePage.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {t.examForms.actions.addRow}
                        </button>
                        <button
                          type="button"
                          onClick={() => addAbsenceRows(3, activeAbsencePage.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.addThreeEmpty}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[420px] overflow-y-auto pe-1">
                      {activeAbsencePage.rows.map((row, idx) => {
                        const effectiveHall =
                          row.sectorOrHall.trim() || activeAbsencePage.sectorOrHall;
                        const rowHallGrades = effectiveHall
                          ? getGradesForHall(
                              effectiveHall,
                              state.absences.hallGrades,
                              proctoringSource
                            )
                          : [];
                        const hallGradesDatalistId = `absence-hall-grades-${row.id}`;
                        return (
                          <div
                            key={row.id}
                            className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-indigo-950 truncate">
                                {uiCopy.rowPrefix} #{formatNum(idx + 1)}{' '}
                                {row.studentFullName
                                  ? `— ${row.studentFullName}`
                                  : row.subject
                                  ? `— ${row.subject}`
                                  : ''}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {renderRowDuplicateControl((n) =>
                                  duplicateFormRow('absences', row.id, n, activeAbsencePage.id)
                                )}
                                {renderRowColorControl('absences', row.id)}
                                {activeAbsencePage.rows.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeAbsenceRow(activeAbsencePage.id, row.id)}
                                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            {examCatalog.entries.length > 0 && (
                              <select
                                value=""
                                onChange={(e) =>
                                  quickFillAbsenceRow(activeAbsencePage.id, row.id, e.target.value)
                                }
                                className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[11px] font-semibold text-indigo-950"
                              >
                                <option value="">{uiCopy.quickPickSubjectGradeDate}</option>
                                {examCatalog.entries.map((entry) => (
                                  <option key={entry.id} value={entry.id}>
                                    {entry.subject} — {entry.grade}
                                    {entry.date ? ` (${entry.date})` : ''}
                                  </option>
                                ))}
                              </select>
                            )}
                            {Array.from(new Set([...rowHallGrades, ...examCatalog.grades])).length >
                              0 && (
                              <>
                                <datalist id={hallGradesDatalistId}>
                                  {Array.from(
                                    new Set([...rowHallGrades, ...examCatalog.grades])
                                  ).map((g) => (
                                    <option key={g} value={g} />
                                  ))}
                                </datalist>
                                {renderMultiGradeSelector(
                                  row.gradeSection,
                                  (nextVal) =>
                                    updateAbsenceRowSmart(
                                      activeAbsencePage.id,
                                      row.id,
                                      'gradeSection',
                                      nextVal
                                    ),
                                  Array.from(new Set([...rowHallGrades, ...examCatalog.grades])),
                                  uiCopy.multiGradeForHall(localizeText(effectiveHall))
                                )}
                              </>
                            )}
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                list={
                                  rowHallGrades.length > 0
                                    ? hallGradesDatalistId
                                    : 'exam-grades-datalist'
                                }
                                value={row.gradeSection}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'gradeSection',
                                    e.target.value
                                  )
                                }
                                placeholder={t.examForms.forms.absences.fields.gradeSection}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                              <input
                                type="text"
                                list="exam-subjects-datalist"
                                value={row.subject}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'subject',
                                    e.target.value
                                  )
                                }
                                placeholder={t.examForms.forms.absences.fields.subject}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                              <input
                                type="date"
                                value={row.examDate}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'examDate',
                                    e.target.value
                                  )
                                }
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                              <input
                                type="text"
                                value={row.studentFullName}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'studentFullName',
                                    e.target.value
                                  )
                                }
                                placeholder={t.examForms.forms.absences.fields.studentFullName}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                              <input
                                type="text"
                                value={row.absenceReason}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'absenceReason',
                                    e.target.value
                                  )
                                }
                                placeholder={t.examForms.forms.absences.fields.absenceReason}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                              <input
                                type="text"
                                list="proctor-teachers-datalist"
                                value={row.sectorProctor}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'sectorProctor',
                                    e.target.value
                                  )
                                }
                                placeholder={t.examForms.forms.absences.fields.sectorProctor}
                                className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                              <input
                                type="text"
                                value={row.signature}
                                onChange={(e) =>
                                  updateAbsenceRowSmart(
                                    activeAbsencePage.id,
                                    row.id,
                                    'signature',
                                    e.target.value
                                  )
                                }
                                placeholder={t.examForms.forms.absences.fields.signature}
                                className="col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-2">
                      <label className="block font-semibold text-slate-700">
                        {t.examForms.forms.absences.committeeRepLabel}:
                      </label>
                      <input
                        type="text"
                        value={localizeText(state.absences.committeeRepName)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            absences: { ...prev.absences, committeeRepName: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                      <label className="block font-semibold text-slate-700">
                        {t.examForms.forms.absences.noteLabel}:
                      </label>
                      <textarea
                        rows={2}
                        value={localizeText(state.absences.note)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            absences: { ...prev.absences, note: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- هـ. DAILY HANDOVER (ONE PAGE PER EXAM DAY) ---------- */}
                {state.activeForm === 'daily-handover' && activeDailyPage && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-indigo-950">
                          {t.examForms.formMeta['daily-handover'].letter}.{' '}
                          {t.examForms.formMeta['daily-handover'].shortTitle}
                        </h2>
                        <p className="text-[11px] text-slate-500">{uiCopy.dailySubtitle}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => syncDailyPagesFromSchedules('per-hall-per-subject')}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {uiCopy.hallXSubjectBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => syncDailyPagesFromSchedules('per-subject-only')}
                          className="inline-flex items-center gap-1 rounded-lg border border-purple-300 bg-purple-50 px-2.5 py-1.5 font-semibold text-purple-900 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.oneRowPerSubjectBtn}
                        </button>
                        <button
                          type="button"
                          onClick={addDailyHandoverPage}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {uiCopy.addDayPageBtn}
                        </button>
                      </div>
                    </div>

                    {/* Day Pages Selector & Print Scope Toggle */}
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-indigo-950">
                          {uiCopy.dayPagesCountLabel(formatNum(state.dailyHandover.pages.length))}
                        </span>
                        {(() => {
                          const dailyScope = resolveExamFormPageScopeMode(state.dailyHandover);
                          const dailyPickedCount = resolveSelectedSectionPages(state.dailyHandover).length;
                          const setDailyScope = (mode: 'single' | 'selected' | 'all') => {
                            setState((prev) => {
                              const prevIds = prev.dailyHandover.selectedPageIds ?? [];
                              const validPrev = prevIds.filter((id) =>
                                prev.dailyHandover.pages.some((p) => p.id === id)
                              );
                              return {
                                ...prev,
                                dailyHandover: {
                                  ...prev.dailyHandover,
                                  pageScopeMode: mode,
                                  printAllPages: mode === 'all',
                                  selectedPageIds:
                                    validPrev.length > 0
                                      ? validPrev
                                      : [
                                          prev.dailyHandover.activePageId ||
                                            prev.dailyHandover.pages[0]?.id,
                                        ].filter(Boolean),
                                },
                              };
                            });
                          };
                          return (
                            <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/90 border border-indigo-200 p-0.5">
                              <button
                                type="button"
                                onClick={() => setDailyScope('single')}
                                className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                  dailyScope === 'single'
                                    ? 'bg-purple-700 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {uiCopy.scopeSinglePage}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDailyScope('selected')}
                                className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer tabular-nums ${
                                  dailyScope === 'selected'
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {uiCopy.scopeSelectedPages}
                                {dailyScope === 'selected'
                                  ? ` (${formatNum(dailyPickedCount)}/${formatNum(state.dailyHandover.pages.length)})`
                                  : ''}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDailyScope('all')}
                                className={`rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                  dailyScope === 'all'
                                    ? 'bg-purple-700 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {uiCopy.scopeAllPages}
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      {resolveExamFormPageScopeMode(state.dailyHandover) === 'selected' && (
                        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-2">
                          <span className="text-[11px] font-bold text-indigo-950 me-1">
                            {uiCopy.selectPagesHint}
                          </span>
                          {state.dailyHandover.pages.map((p, idx) => {
                            const selectedSet = new Set(
                              state.dailyHandover.selectedPageIds &&
                                state.dailyHandover.selectedPageIds.length > 0
                                ? state.dailyHandover.selectedPageIds
                                : [activeDailyPage.id]
                            );
                            const isPicked = selectedSet.has(p.id);
                            return (
                              <button
                                key={`dh_pick_${p.id}`}
                                type="button"
                                onClick={() => {
                                  setState((prev) => {
                                    const cur = new Set(
                                      prev.dailyHandover.selectedPageIds &&
                                        prev.dailyHandover.selectedPageIds.length > 0
                                        ? prev.dailyHandover.selectedPageIds
                                        : [
                                            prev.dailyHandover.activePageId ||
                                              prev.dailyHandover.pages[0]?.id,
                                          ].filter(Boolean)
                                    );
                                    if (cur.has(p.id)) {
                                      if (cur.size <= 1) return prev;
                                      cur.delete(p.id);
                                    } else {
                                      cur.add(p.id);
                                    }
                                    return {
                                      ...prev,
                                      dailyHandover: {
                                        ...prev.dailyHandover,
                                        pageScopeMode: 'selected',
                                        printAllPages: false,
                                        selectedPageIds: Array.from(cur),
                                      },
                                    };
                                  });
                                }}
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                                  isPicked
                                    ? 'bg-indigo-600 text-white shadow-xs'
                                    : 'border border-slate-300 bg-slate-50 text-slate-700 hover:border-indigo-400'
                                }`}
                              >
                                {isPicked && <Check className="h-3 w-3 shrink-0" />}
                                <span>
                                  {uiCopy.dayLabel(
                                    formatNum(idx + 1),
                                    localizeText(p.dayName) || uiCopy.unnamed
                                  )}
                                </span>
                              </button>
                            );
                          })}
                          {state.dailyHandover.pages.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pageScopeMode: 'selected',
                                    printAllPages: false,
                                    selectedPageIds: prev.dailyHandover.pages.map((p) => p.id),
                                  },
                                }))
                              }
                              className="ms-auto rounded-md border border-indigo-300 bg-indigo-50 px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                            >
                              {uiCopy.selectAll}
                            </button>
                          )}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {state.dailyHandover.pages.map((p, idx) => {
                          const isCurrent = p.id === activeDailyPage.id;
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    activePageId: p.id,
                                  },
                                }))
                              }
                              className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                                isCurrent
                                  ? 'bg-purple-700 text-white shadow-xs'
                                  : 'bg-white border border-slate-300 text-slate-700 hover:border-indigo-400'
                              }`}
                            >
                              {uiCopy.dayLabel(
                                formatNum(idx + 1),
                                localizeText(p.dayName) || uiCopy.unnamed
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Active Day Page Metadata & Actions */}
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-950">
                          {uiCopy.activeDaySettings(localizeText(activeDailyPage.dayName))}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => duplicateDailyHandoverPage(activeDailyPage)}
                            className="rounded p-1 text-slate-500 hover:bg-indigo-100 hover:text-indigo-700 cursor-pointer"
                            title={uiCopy.duplicatePageTitle}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {state.dailyHandover.pages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeDailyHandoverPage(activeDailyPage.id)}
                              className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                              title={uiCopy.deletePageTitle}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-semibold text-slate-600 mb-0.5">
                            {t.examForms.forms.dailyHandover.dateLabel}
                          </label>
                          <input
                            type="date"
                            value={activeDailyPage.date}
                            onChange={(e) => {
                              const date = e.target.value;
                              const nextDayName =
                                getWeekday(date, lang) || activeDailyPage.dayName;
                              const teacherNameSet = new Set(
                                proctoringSource.teachers.map((tc) => tc.name.trim()).filter(Boolean)
                              );
                              setState((prev) => ({
                                ...prev,
                                dailyHandover: {
                                  ...prev.dailyHandover,
                                  pages: prev.dailyHandover.pages.map((p, pIdx) =>
                                    p.id === activeDailyPage.id
                                      ? {
                                          ...p,
                                          date,
                                          dayName: nextDayName,
                                          rows: p.rows.map((r) => {
                                            const resolved = resolveProctorsForDayAndSector(
                                              proctoringSource,
                                              date,
                                              nextDayName,
                                              pIdx,
                                              r.sector
                                            );
                                            const parts = r.proctorNameAndSignGive
                                              .trim()
                                              .split(/\n|\s*\/\s*/)
                                              .map((s) => s.trim())
                                              .filter(Boolean);
                                            const canAutoUpdate =
                                              r.proctorNameAndSignGive.trim() === '' ||
                                              (parts.length > 0 &&
                                                parts.every((pt) => teacherNameSet.has(pt)));
                                            return canAutoUpdate && resolved
                                              ? { ...r, proctorNameAndSignGive: resolved }
                                              : r;
                                          }),
                                        }
                                      : p
                                  ),
                                },
                              }));
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-600 mb-0.5">
                            {t.examForms.forms.dailyHandover.dayNameLabel}
                          </label>
                          <input
                            type="text"
                            value={localizeText(activeDailyPage.dayName)}
                            onChange={(e) => {
                              const nextDayName = e.target.value;
                              const teacherNameSet = new Set(
                                proctoringSource.teachers.map((tc) => tc.name.trim()).filter(Boolean)
                              );
                              setState((prev) => ({
                                ...prev,
                                dailyHandover: {
                                  ...prev.dailyHandover,
                                  pages: prev.dailyHandover.pages.map((p, pIdx) =>
                                    p.id === activeDailyPage.id
                                      ? {
                                          ...p,
                                          dayName: nextDayName,
                                          rows: p.rows.map((r) => {
                                            const resolved = resolveProctorsForDayAndSector(
                                              proctoringSource,
                                              p.date,
                                              nextDayName,
                                              pIdx,
                                              r.sector
                                            );
                                            const parts = r.proctorNameAndSignGive
                                              .trim()
                                              .split(/\n|\s*\/\s*/)
                                              .map((s) => s.trim())
                                              .filter(Boolean);
                                            const canAutoUpdate =
                                              r.proctorNameAndSignGive.trim() === '' ||
                                              (parts.length > 0 &&
                                                parts.every((pt) => teacherNameSet.has(pt)));
                                            return canAutoUpdate && resolved
                                              ? { ...r, proctorNameAndSignGive: resolved }
                                              : r;
                                          }),
                                        }
                                      : p
                                  ),
                                },
                              }));
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                          />
                        </div>
                      </div>
                      {examCatalog.days.length > 0 && (
                        <div className="pt-1">
                          <select
                            value=""
                            onChange={(e) => {
                              const pickedDay = examCatalog.days.find(
                                (d) => `${d.date}||${d.dayName}` === e.target.value
                              );
                              if (!pickedDay) return;
                              const rebuiltPages = buildDailyHandoverPagesFromSchedules(
                                state.dailyHandover.pages,
                                'per-hall-per-subject',
                                lang
                              );
                              const matchedBuilt = rebuiltPages.find(
                                (bp) =>
                                  (pickedDay.date && bp.date === pickedDay.date) ||
                                  bp.dayName === pickedDay.dayName
                              );
                              setState((prev) => ({
                                ...prev,
                                dailyHandover: {
                                  ...prev.dailyHandover,
                                  pages: prev.dailyHandover.pages.map((p) =>
                                    p.id === activeDailyPage.id
                                      ? {
                                          ...p,
                                          date: pickedDay.date || p.date,
                                          dayName: pickedDay.dayName || p.dayName,
                                          rows: matchedBuilt
                                            ? matchedBuilt.rows.map((r) => ({
                                                ...r,
                                                id: makeId('dh_row'),
                                              }))
                                            : pickedDay.items.map((item, i) => ({
                                                id: makeId('dh_row'),
                                                sector:
                                                  proctoringSource.halls[i]?.name ||
                                                  `${defaults.hallWord} ${formatNum(i + 1)}`,
                                                subject: item.subject,
                                                grade: item.grade,
                                                givenQuestionsAndBooklets: '',
                                                proctorNameAndSignGive: '',
                                                absentStudents: '',
                                                returnedBooklets: '',
                                                proctorSignReturn: '',
                                              })),
                                        }
                                      : p
                                  ),
                                },
                              }));
                              showToast(uiCopy.toasts.dayImported(localizeText(pickedDay.dayName)));
                            }}
                            className="w-full rounded-lg border border-indigo-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-indigo-950"
                          >
                            <option value="">{uiCopy.fillFromScheduleDayPlaceholder}</option>
                            {examCatalog.days.map((d) => (
                              <option key={`${d.date}||${d.dayName}`} value={`${d.date}||${d.dayName}`}>
                                {localizeText(d.dayName)} ({d.date}) — {d.subjectsSummary || uiCopy.noSubjectTag}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-700">{uiCopy.dailyRowsHeading}</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => addRowsToDailyPage(activeDailyPage.id, 1)}
                          className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          {uiCopy.addSectorRowBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => addRowsToDailyPage(activeDailyPage.id, 3)}
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-300 bg-white px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.addThreeEmpty}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto pe-1">
                      {activeDailyPage.rows.map((row, rIdx) => {
                        const matchingDay =
                          examCatalog.days.find(
                            (d) =>
                              (activeDailyPage.date && d.date === activeDailyPage.date) ||
                              (activeDailyPage.dayName && d.dayName === activeDailyPage.dayName)
                          ) ?? examCatalog.days[0];
                        return (
                        <div
                          key={row.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 truncate">
                              #{formatNum(rIdx + 1)}{' '}
                              {localizeText(row.sector) || uiCopy.newSectorFallback}
                              {row.subject ? ` — ${row.subject}` : ''}
                              {row.grade ? ` (${row.grade})` : ''}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {renderRowDuplicateControl((n) =>
                                duplicateFormRow('daily-handover', row.id, n, activeDailyPage.id)
                              )}
                              {renderRowColorControl('daily-handover', row.id)}
                              {activeDailyPage.rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      dailyHandover: {
                                        ...prev.dailyHandover,
                                        pages: prev.dailyHandover.pages.map((p) =>
                                          p.id === activeDailyPage.id
                                            ? { ...p, rows: p.rows.filter((r) => r.id !== row.id) }
                                            : p
                                        ),
                                      },
                                    }))
                                  }
                                  className="text-slate-400 hover:text-rose-600 shrink-0 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {examCatalog.entries.length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                const val = e.target.value;
                                if (!val) return;
                                let nextSubject = '';
                                let nextGrade = '';
                                if (val.startsWith('dayitem::') && matchingDay) {
                                  const idxStr = val.replace('dayitem::', '');
                                  const picked = matchingDay.items[Number(idxStr)];
                                  if (!picked) return;
                                  nextSubject = picked.subject;
                                  nextGrade = picked.grade;
                                } else {
                                  const entry = examCatalog.entries.find((item) => item.id === val);
                                  if (!entry) return;
                                  nextSubject = entry.subject;
                                  nextGrade = entry.grade;
                                }
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, subject: nextSubject, grade: nextGrade }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[11px] font-semibold text-indigo-950"
                            >
                              <option value="">{uiCopy.quickPickDailySubject}</option>
                              {matchingDay &&
                                matchingDay.items.map((item, itemIdx) => (
                                  <option key={`day_${itemIdx}`} value={`dayitem::${itemIdx}`}>
                                    {uiCopy.thisDayPrefix} {item.subject} — {item.grade}
                                  </option>
                                ))}
                              {examCatalog.entries.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                  {entry.subject} — {entry.grade}
                                </option>
                              ))}
                            </select>
                          )}
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              list="proctor-halls-datalist"
                              value={localizeText(row.sector)}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id ? { ...r, sector: e.target.value } : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.dailyHandover.fields.sector}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-subjects-datalist"
                              value={row.subject}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, subject: e.target.value }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.dailyHandover.fields.subject}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-grades-datalist"
                              value={row.grade}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id ? { ...r, grade: e.target.value } : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.dailyHandover.fields.grade}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.givenQuestionsAndBooklets}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, givenQuestionsAndBooklets: e.target.value }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={
                                t.examForms.forms.dailyHandover.fields.givenQuestionsAndBooklets
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <textarea
                              rows={2}
                              value={row.proctorNameAndSignGive}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, proctorNameAndSignGive: e.target.value }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={
                                t.examForms.forms.dailyHandover.fields.proctorNameAndSignGive
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1 col-span-2"
                            />
                            <input
                              type="text"
                              value={row.absentStudents}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, absentStudents: e.target.value }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.dailyHandover.fields.absentStudents}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.returnedBooklets}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, returnedBooklets: e.target.value }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.dailyHandover.fields.returnedBooklets}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.proctorSignReturn}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id
                                                ? { ...r, proctorSignReturn: e.target.value }
                                                : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.dailyHandover.fields.proctorSignReturn}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            {renderMultiGradeSelector(
                              row.grade,
                              (nextVal) =>
                                setState((prev) => ({
                                  ...prev,
                                  dailyHandover: {
                                    ...prev.dailyHandover,
                                    pages: prev.dailyHandover.pages.map((p) =>
                                      p.id === activeDailyPage.id
                                        ? {
                                            ...p,
                                            rows: p.rows.map((r) =>
                                              r.id === row.id ? { ...r, grade: nextVal } : r
                                            ),
                                          }
                                        : p
                                    ),
                                  },
                                }))
                              ,
                              examCatalog.grades
                            )}
                          </div>
                        </div>
                      );
                      })}
                    </div>

                    <div className="border-t border-slate-100 pt-2">
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t.examForms.forms.dailyHandover.noteLabel}:
                      </label>
                      <textarea
                        rows={2}
                        value={localizeText(activeDailyPage.note)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            dailyHandover: {
                              ...prev.dailyHandover,
                              pages: prev.dailyHandover.pages.map((p) =>
                                p.id === activeDailyPage.id ? { ...p, note: e.target.value } : p
                              ),
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- و. QUESTIONS RECEIPT ---------- */}
                {state.activeForm === 'questions' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <h2 className="text-sm font-bold text-indigo-950">
                        {t.examForms.formMeta.questions.letter}.{' '}
                        {t.examForms.formMeta.questions.shortTitle}
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => syncSubjectsFromExamSchedule('questions')}
                          className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2.5 py-1.5 font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {t.examForms.actions.syncFromSchedule}
                        </button>
                        <button
                          type="button"
                          onClick={() => addQuestionRows(1)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {t.examForms.actions.addRow}
                        </button>
                        <button
                          type="button"
                          onClick={() => addQuestionRows(3)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-800 hover:bg-purple-700 hover:text-white cursor-pointer"
                        >
                          {uiCopy.addThreeEmpty}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2.5 max-h-[440px] overflow-y-auto pe-1">
                      {state.questions.rows.map((row, idx) => (
                        <div
                          key={row.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-indigo-950 truncate">
                              {uiCopy.subjectItemTitle(formatNum(idx + 1), row.subject)}
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {renderRowDuplicateControl((n) =>
                                duplicateFormRow('questions', row.id, n)
                              )}
                              {renderRowColorControl('questions', row.id)}
                              {state.questions.rows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      questions: {
                                        ...prev.questions,
                                        rows: prev.questions.rows.filter((r) => r.id !== row.id),
                                      },
                                    }))
                                  }
                                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          {examCatalog.entries.length > 0 && (
                            <select
                              value=""
                              onChange={(e) => {
                                const entry = examCatalog.entries.find(
                                  (item) => item.id === e.target.value
                                );
                                if (!entry) return;
                                setState((prev) => ({
                                  ...prev,
                                  questions: {
                                    ...prev.questions,
                                    rows: prev.questions.rows.map((r) =>
                                      r.id === row.id
                                        ? {
                                            ...r,
                                            subject: entry.subject,
                                            stage: entry.stage,
                                            grade: entry.grade,
                                          }
                                        : r
                                    ),
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2 py-1 text-[11px] font-semibold text-indigo-950"
                            >
                              <option value="">{uiCopy.quickPickSubjectStageGrade}</option>
                              {examCatalog.entries.map((entry) => (
                                <option key={entry.id} value={entry.id}>
                                  {entry.subject} — {entry.grade} ({entry.stage})
                                </option>
                              ))}
                            </select>
                          )}
                          <div className="grid grid-cols-2 gap-1.5">
                            <input
                              type="text"
                              list="exam-subjects-datalist"
                              value={row.subject}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  questions: {
                                    ...prev.questions,
                                    rows: prev.questions.rows.map((r) =>
                                      r.id === row.id ? { ...r, subject: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.questions.fields.subject}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-stages-datalist"
                              value={row.stage}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  questions: {
                                    ...prev.questions,
                                    rows: prev.questions.rows.map((r) =>
                                      r.id === row.id ? { ...r, stage: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.questions.fields.stage}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              list="exam-grades-datalist"
                              value={row.grade}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  questions: {
                                    ...prev.questions,
                                    rows: prev.questions.rows.map((r) =>
                                      r.id === row.id ? { ...r, grade: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.questions.fields.grade}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <input
                              type="text"
                              value={row.questionAuthor}
                              onChange={(e) =>
                                setState((prev) => ({
                                  ...prev,
                                  questions: {
                                    ...prev.questions,
                                    rows: prev.questions.rows.map((r) =>
                                      r.id === row.id ? { ...r, questionAuthor: e.target.value } : r
                                    ),
                                  },
                                }))
                              }
                              placeholder={t.examForms.forms.questions.fields.questionAuthor}
                              className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                            />
                            <div>
                              <label className="block text-[10px] text-slate-500">
                                {t.examForms.forms.questions.fields.firstRoundSubmitDate}
                              </label>
                              <input
                                type="date"
                                value={row.firstRoundSubmitDate}
                                onChange={(e) =>
                                  setState((prev) => ({
                                    ...prev,
                                    questions: {
                                      ...prev.questions,
                                      rows: prev.questions.rows.map((r) =>
                                        r.id === row.id
                                          ? { ...r, firstRoundSubmitDate: e.target.value }
                                          : r
                                      ),
                                    },
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] text-slate-500">
                                {t.examForms.forms.questions.fields.secondRoundSubmitDate}
                              </label>
                              <input
                                type="date"
                                value={row.secondRoundSubmitDate}
                                onChange={(e) =>
                                  setState((prev) => ({
                                    ...prev,
                                    questions: {
                                      ...prev.questions,
                                      rows: prev.questions.rows.map((r) =>
                                        r.id === row.id
                                          ? { ...r, secondRoundSubmitDate: e.target.value }
                                          : r
                                      ),
                                    },
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1"
                              />
                            </div>
                            {renderMultiGradeSelector(
                              row.grade,
                              (nextVal) =>
                                setState((prev) => ({
                                  ...prev,
                                  questions: {
                                    ...prev.questions,
                                    rows: prev.questions.rows.map((r) =>
                                      r.id === row.id ? { ...r, grade: nextVal } : r
                                    ),
                                  },
                                })),
                              examCatalog.grades
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-slate-100 pt-2">
                      <label className="block font-semibold text-slate-700">
                        {t.examForms.forms.questions.receiverLabel}:
                      </label>
                      <input
                        type="text"
                        value={localizeText(state.questions.receiverCommitteeName)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            questions: {
                              ...prev.questions,
                              receiverCommitteeName: e.target.value,
                            },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                      <label className="block font-semibold text-slate-700">
                        {t.examForms.forms.questions.noteLabel}:
                      </label>
                      <textarea
                        rows={2}
                        value={localizeText(state.questions.note)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            questions: { ...prev.questions, note: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                      />
                    </div>
                  </div>
                )}

                {/* ---------- ز. COVER PAGE GENERATOR (بەرگ) ---------- */}
                {state.activeForm === 'cover' && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-indigo-950">
                          {t.examForms.formMeta.cover.fullTitle}
                        </h2>
                        <p className="text-[11px] text-slate-500">{uiCopy.coverCopy.subtitle}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              cover: {
                                ...prev.cover,
                                schoolName: prev.header.schoolName,
                                academicYear: prev.header.academicYear,
                                subtitle: prev.header.examCycle,
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white cursor-pointer"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {uiCopy.coverCopy.copyFromHeaderBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              cover: {
                                ...prev.cover,
                                ministry: '',
                                generalDirectorate: '',
                                directorate: '',
                                schoolName: '',
                                formName: '',
                                subtitle: '',
                                academicYear: '',
                                footerNote: '',
                              },
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {uiCopy.coverCopy.clearAllBtn}
                        </button>
                      </div>
                    </div>

                    {/* Quick Pick Form Name from أ - و */}
                    <div>
                      <select
                        value=""
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setState((prev) => ({
                            ...prev,
                            cover: { ...prev.cover, formName: e.target.value },
                          }));
                        }}
                        className="w-full rounded-lg border border-indigo-200 bg-indigo-50/60 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-950"
                      >
                        <option value="">{uiCopy.coverCopy.pickExistingFormPlaceholder}</option>
                        {formMeta
                          .filter((m) => m.id !== 'cover')
                          .map((m) => (
                            <option key={m.id} value={m.fullTitle}>
                              {m.letter}. {m.fullTitle}
                            </option>
                          ))}
                      </select>
                    </div>

                    {/* Official Cover Text Inputs */}
                    <div className="space-y-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {uiCopy.coverCopy.ministryLabel}
                        </label>
                        <input
                          type="text"
                          value={localizeText(state.cover.ministry)}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              cover: { ...prev.cover, ministry: e.target.value },
                            }))
                          }
                          placeholder={uiCopy.coverCopy.ministryPlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {uiCopy.coverCopy.generalDirLabel}
                        </label>
                        <input
                          type="text"
                          value={localizeText(state.cover.generalDirectorate)}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              cover: { ...prev.cover, generalDirectorate: e.target.value },
                            }))
                          }
                          placeholder={uiCopy.coverCopy.generalDirPlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {uiCopy.coverCopy.directorateLabel}
                        </label>
                        <input
                          type="text"
                          value={localizeText(state.cover.directorate)}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              cover: { ...prev.cover, directorate: e.target.value },
                            }))
                          }
                          placeholder={uiCopy.coverCopy.directoratePlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {uiCopy.coverCopy.schoolLabel}
                        </label>
                        <input
                          type="text"
                          value={localizeText(state.cover.schoolName)}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              cover: { ...prev.cover, schoolName: e.target.value },
                            }))
                          }
                          placeholder={uiCopy.coverCopy.schoolPlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-indigo-950 mb-1">
                          {uiCopy.coverCopy.formNameLabel}
                        </label>
                        <input
                          type="text"
                          value={localizeText(state.cover.formName)}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              cover: { ...prev.cover, formName: e.target.value },
                            }))
                          }
                          placeholder={uiCopy.coverCopy.formNamePlaceholder}
                          className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 font-bold text-indigo-950"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {uiCopy.coverCopy.subtitleLabel}
                          </label>
                          <input
                            type="text"
                            value={localizeText(state.cover.subtitle)}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                cover: { ...prev.cover, subtitle: e.target.value },
                              }))
                            }
                            placeholder={uiCopy.coverCopy.subtitlePlaceholder}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            {uiCopy.coverCopy.academicYearLabel}
                          </label>
                          <input
                            type="text"
                            value={localizeText(state.cover.academicYear)}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                cover: { ...prev.cover, academicYear: e.target.value },
                              }))
                            }
                            placeholder={uiCopy.coverCopy.academicYearPlaceholder}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          {uiCopy.coverCopy.footerNoteLabel}
                        </label>
                        <textarea
                          rows={2}
                          value={localizeText(state.cover.footerNote)}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              cover: { ...prev.cover, footerNote: e.target.value },
                            }))
                          }
                          placeholder={uiCopy.coverCopy.footerNotePlaceholder}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                        />
                      </div>
                    </div>

                    {/* Cover Logo Controls */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-indigo-950">
                          {uiCopy.coverCopy.logoSectionTitle}
                        </span>
                        <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={state.cover.showLogo}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                cover: { ...prev.cover, showLogo: e.target.checked },
                              }))
                            }
                            className="h-4 w-4 accent-indigo-600"
                          />
                          {uiCopy.coverCopy.showLogoLabel}
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => coverLogoUploadRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 font-semibold text-white hover:bg-purple-700 cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          {uiCopy.coverCopy.uploadLogoBtn}
                        </button>
                        <input
                          ref={coverLogoUploadRef}
                          type="file"
                          accept="image/*"
                          onChange={handleCoverLogoFileChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={handleImportCoverLogo}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white cursor-pointer"
                        >
                          <ImageIcon className="h-3.5 w-3.5" />
                          {uiCopy.coverCopy.importLogoBtn}
                        </button>
                        {state.cover.logoDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                cover: { ...prev.cover, logoDataUrl: null, showLogo: false },
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            {uiCopy.coverCopy.removeLogoBtn}
                          </button>
                        )}
                      </div>

                      {state.cover.logoDataUrl && (
                        <div className="flex items-center gap-3 pt-1">
                          <img
                            src={state.cover.logoDataUrl}
                            alt={uiCopy.logoPreviewAlt}
                            className="h-12 w-12 rounded-lg border border-slate-200 bg-white object-contain p-1 shrink-0"
                          />
                          <div className="flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-slate-600">
                                {uiCopy.coverCopy.logoPlacementLabel}
                              </span>
                              {(
                                [
                                  { id: 'top', label: uiCopy.coverCopy.placeTop },
                                  { id: 'above-title', label: uiCopy.coverCopy.placeAboveTitle },
                                  { id: 'corners', label: uiCopy.coverCopy.placeCorners },
                                ] as Array<{ id: CoverLogoPlacement; label: string }>
                              ).map((pl) => (
                                <button
                                  key={pl.id}
                                  type="button"
                                  onClick={() =>
                                    setState((prev) => ({
                                      ...prev,
                                      cover: { ...prev.cover, logoPlacement: pl.id },
                                    }))
                                  }
                                  className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                                    state.cover.logoPlacement === pl.id
                                      ? 'bg-indigo-600 text-white'
                                      : 'border border-slate-300 bg-white text-slate-700 hover:border-indigo-300'
                                  }`}
                                >
                                  {pl.label}
                                </button>
                              ))}
                            </div>
                            <LogoSizeControl
                              label={uiCopy.coverCopy.logoSizeLabel}
                              value={state.cover.logoSize}
                              min={20}
                              max={280}
                              defaultSize={88}
                              formattedValue={formatNum(state.cover.logoSize)}
                              accentClass="accent-indigo-600"
                              onChange={(nextSize) =>
                                setState((prev) => ({
                                  ...prev,
                                  cover: { ...prev.cover, logoSize: nextSize },
                                }))
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* White Cover Frame & Ink Style */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                      <span className="block font-bold text-indigo-950">
                        {uiCopy.coverCopy.styleSectionTitle}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-600">
                          {uiCopy.coverCopy.borderStyleLabel}
                        </span>
                        {(
                          [
                            { id: 'double-classic', label: uiCopy.coverCopy.borderDouble },
                            { id: 'single', label: uiCopy.coverCopy.borderSingle },
                            { id: 'none', label: uiCopy.coverCopy.borderNone },
                          ] as Array<{ id: CoverBorderStyle; label: string }>
                        ).map((bs) => (
                          <button
                            key={bs.id}
                            type="button"
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                cover: { ...prev.cover, borderStyle: bs.id },
                              }))
                            }
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                              state.cover.borderStyle === bs.id
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-300 bg-white text-slate-700 hover:border-indigo-300'
                            }`}
                          >
                            {bs.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-600">
                            {uiCopy.coverCopy.inkColorLabel}
                          </span>
                          {['#0f172a', '#0f1e38', '#065f46', '#4c1d95'].map((swatch) => (
                            <button
                              key={swatch}
                              type="button"
                              onClick={() =>
                                setState((prev) => ({
                                  ...prev,
                                  cover: { ...prev.cover, accentColor: swatch },
                                }))
                              }
                              className={`h-5 w-5 rounded-full border-2 cursor-pointer ${
                                state.cover.accentColor === swatch
                                  ? 'border-amber-500 scale-110'
                                  : 'border-slate-300'
                              }`}
                              style={{ backgroundColor: swatch }}
                            />
                          ))}
                          <input
                            type="color"
                            value={state.cover.accentColor || '#0f172a'}
                            onChange={(e) =>
                              setState((prev) => ({
                                ...prev,
                                cover: { ...prev.cover, accentColor: e.target.value },
                              }))
                            }
                            className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                          />
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="font-semibold text-slate-600">
                            {uiCopy.a4OrientationLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setState((prev) => ({ ...prev, orientation: 'portrait' }))
                            }
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              state.orientation === 'portrait'
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {uiCopy.portraitShort}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setState((prev) => ({ ...prev, orientation: 'landscape' }))
                            }
                            className={`rounded-md px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              state.orientation === 'landscape'
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {uiCopy.landscapeShort}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}
          </div>

          {/* LIVE A4 PRINT PREVIEW */}
          <div
            className={`${
              mobileView === 'editor' ? 'hidden lg:block print:block' : 'block'
            } pb-8 space-y-3 print:pb-0 print:space-y-0`}
          >
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
              <FontPickerControl
                variant="compact"
                value={state.fontFamily ?? 'vazirmatn'}
                onChange={(fontFamily) => setState((prev) => ({ ...prev, fontFamily }))}
              />
              <FontSizeControl
                variant="compact"
                min={8}
                max={20}
                step={0.5}
                value={state.fontSize}
                onChange={(fontSize) => setState((prev) => ({ ...prev, fontSize }))}
              />
            </div>
            <div
              ref={previewFrameRef}
              className="rounded-xl border border-slate-200 bg-slate-200/60 p-2 sm:p-4 overflow-x-auto print:border-none print:bg-transparent print:p-0 print:overflow-visible"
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
                  ref={pdfContainerRef}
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
                  <ExamFormSheet
                    state={isExportingPdf || isExportingPng ? state : deferredSheetState}
                    proctoring={proctoringSource}
                    sheetRef={sheetRef}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-rose-100 p-2 text-rose-600 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {t.examForms.actions.resetConfirmTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {t.examForms.actions.resetConfirmBody}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                {t.common.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
