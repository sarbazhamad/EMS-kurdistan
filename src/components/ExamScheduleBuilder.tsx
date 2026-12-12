import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileDown,
  FileJson,
  Image as ImageIcon,
  Layers,
  ListChecks,
  Palette,
  PenLine,
  Plus,
  Power,
  PowerOff,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  createPresetSchedule,
  getDefaultDesignOptions,
  getReadyGuidelines,
  getScheduleDesignLayouts,
  getScheduleThemePresets,
  normalizeExamScheduleState,
} from '../data/sampleData';
import { AppLanguage } from '../i18n/types';
import {
  CustomScheduleColors,
  ExamScheduleRow,
  ExamScheduleState,
  LogoPosition,
  PageFrameStyle,
  ScheduleDesignLayout,
  ScheduleDesignOptions,
  ScheduleThemeId,
  SheetFontFamily,
  StagePresetId,
  TableStyleMode,
} from '../types/examSchedule';
import {
  exportElementAsPdf,
  exportElementAsPng,
  formatKurdishDate,
  generateSequentialDates,
  getWeekday,
  triggerPrintWithPdfFallback,
} from '../utils/exportHelpers';
import { ExamScheduleSheet } from './ExamScheduleSheet';
import { FontPickerControl } from './FontPickerControl';
import { LogoSizeControl } from './AnchoredLogo';

const STORAGE_KEY = 'zend_exam_schedule_builder_v1';

interface BuilderExtraCopy {
  importJson: string;
  importJsonTitle: string;
  exportJsonTitle: string;
  pngFilename: string;
  jsonFilename: string;
  presetLoadedPrefix: string;
  logoUploaded: string;
  minColumnWarning: string;
  autoDatesFilled: string;
  jsonExported: string;
  jsonImported: string;
  jsonInvalid: string;
  jsonReadError: string;
  autoFitApplied: string;
  autoFitBtn: string;
  columnsHeading: string;
  deleteColTitle: string;
  addColPlaceholder: string;
  addColBtn: string;
  activeDaysCount: (active: number, total: number) => string;
  autoFillDatesLabel: string;
  skipFriday: string;
  cascadeAfterDay1: string;
  dayIndexPrefix: string;
  offBadge: string;
  enableDayTitle: string;
  disableDayTitle: string;
  enableDayBtn: string;
  offBtn: string;
  moveUp: string;
  moveDown: string;
  duplicate: string;
  offHiddenNote: string;
  dateAutoDayLabel: string;
  subjectForColPrefix: string;
  subjectPlaceholder: string;
  headerInfoTitle: string;
  directorateOptional: string;
  institutionLabel: string;
  examTitleLabel: string;
  stageLabel: string;
  examTimeOptional: string;
  examTimePlaceholder: string;
  logoTitle: string;
  selectLogoBtn: string;
  showInSheet: string;
  guidelinesCardTitle: string;
  signaturesCardTitle: string;
  showSignatures: string;
  templatesTitle: string;
  customThemeBadge: string;
  restoreThemeColors: string;
  manualColorsTitle: string;
  colorLabels: Record<keyof CustomScheduleColors, string>;
  finishingTitle: string;
  fontFamilyLabel: string;
  fonts: Array<{ id: SheetFontFamily; label: string }>;
  frameStyleLabel: string;
  frames: Array<{ id: PageFrameStyle; label: string }>;
  tableStyleLabel: string;
  tableStyles: Array<{ id: TableStyleMode; label: string }>;
  toggleGradient: string;
  togglePattern: string;
  toggleStamp: string;
  toggleWatermark: string;
  watermarkTextDesc: string;
  watermarkOpacityLabel: string;
}

const BUILDER_COPY: Record<AppLanguage, BuilderExtraCopy> = {
  ckb: {
    importJson: 'هاوردەکردن',
    importJsonTitle: 'گەڕاندنەوەی فایلی JSON',
    exportJsonTitle: 'هەناردەکردنی پاشەکەوت (JSON)',
    pngFilename: 'خشتەی-تاقیکردنەوەکان.png',
    jsonFilename: 'پاشەکەوتی-خشتەی-تاقیکردنەوە.json',
    presetLoadedPrefix: 'قاڵبی',
    logoUploaded: 'لۆگۆ بە سەرکەوتوویی بارکرا.',
    minColumnWarning: 'دەبێت بەلایەنی کەمەوە یەک ستوونی پۆل/قۆناغ بمێنێتەوە.',
    autoDatesFilled: 'بەروار و ڕۆژەکان بە شێوەیەکی خۆکار پڕ کرانەوە.',
    jsonExported: 'فایلی پاشەکەوتی JSON هەناردە کرا.',
    jsonImported: 'پاشەکەوتی خشتەکە بە سەرکەوتوویی گەڕێندرایەوە.',
    jsonInvalid: 'فایلەکە شێوازێکی دروستی خشتەی نییە.',
    jsonReadError: 'خوێندنەوەی فایلی JSON سەرکەوتوو نەبوو.',
    autoFitApplied: 'قەبارەی فۆنت و بۆشاییەکان بۆ گونجاندن لە یەک لاپەڕەدا ڕێکخران.',
    autoFitBtn: 'گونجاندنی خۆکار لە ١ لاپەڕەدا',
    columnsHeading: 'ستوونی پۆل / قۆناغەکان لەم خشتەیەدا',
    deleteColTitle: 'سڕینەوەی ستوون',
    addColPlaceholder: 'ناوی پۆل یان قۆناغی نوێ (نموونە: پۆلی ١٠ زانستی)',
    addColBtn: 'زیادکردنی پۆل',
    activeDaysCount: (a, total) => `${a} ڕۆژی چالاک لە ${total}`,
    autoFillDatesLabel: 'پڕکردنەوەی خۆکاری ڕۆژ و بەروار:',
    skipFriday: 'تێپەڕاندنی هەینی (پشوو)',
    cascadeAfterDay1: 'گۆڕینی خۆکار لە دوای ڕۆژی ١',
    dayIndexPrefix: 'ڕۆژی',
    offBadge: '· ئۆف کراوە (تاقیکردنەوە نییە)',
    enableDayTitle: 'چالاککردنەوەی ئەم ڕۆژە',
    disableDayTitle: 'ئەم ڕۆژە بکە بە ئۆف و لای ببە',
    enableDayBtn: 'چالاککردنەوە',
    offBtn: 'ئۆف',
    moveUp: 'بردنە سەرەوە',
    moveDown: 'بردنە خوارەوە',
    duplicate: 'دووبارەکردنەوە',
    offHiddenNote: 'لە خشتەی چاپکراودا دەرناکەوێت',
    dateAutoDayLabel: 'بەروار (ڕۆژ خۆکارانە دادەنرێت)',
    subjectForColPrefix: 'وانەی',
    subjectPlaceholder: 'ناوی وانە یان پشوو...',
    headerInfoTitle: 'زانیارییەکانی سەردێڕی خشتە',
    directorateOptional: 'بەڕێوەبەرێتی / وەزارەت (ئارەزوومەندانە)',
    institutionLabel: 'ناوی خوێندنگا / کۆلێژ / پەیمانگا',
    examTitleLabel: 'ناونیشانی تاقیکردنەوە',
    stageLabel: 'قۆناغ / پۆل / بەش',
    examTimeOptional: 'کاتی دەستپێکی تاقیکردنەوە لە سەردێڕ (ئارەزوومەندانە)',
    examTimePlaceholder: 'نموونە: کاتژمێر ٨:٣٠ـی بەیانی',
    logoTitle: 'لۆگۆی خوێندنگا / دامەزراوە',
    selectLogoBtn: 'هەڵبژاردنی وێنەی لۆگۆ',
    showInSheet: 'نیشاندان لە خشتەدا',
    guidelinesCardTitle: 'ڕێنماییەکانی لیژنەی تاقیکردنەوەکان',
    signaturesCardTitle: 'واژۆکانی خوارەوەی پەڕە',
    showSignatures: 'نیشاندانی واژۆکان',
    templatesTitle: 'شێواز و قاڵبی دیزاینی خشتە (٦ دیزاینی ناوازە)',
    customThemeBadge: 'ڕەنگی تایبەت',
    restoreThemeColors: 'گەڕاندنەوەی ڕەنگی قاڵب',
    manualColorsTitle: 'دەستکاریکردنی هەر ڕەنگێک بە جیا:',
    colorLabels: {
      primary: 'ڕەنگی سەرەکی (سەردێڕ و خشتە)',
      accent: 'ڕەنگی دووەم و نەخش (زێڕین)',
      headerText: 'دەقی ناو سەردێڕ',
      titleAccent: 'ناونیشانی تاقیکردنەوە',
      zebraBg: 'باکگراوندی ڕیزە جووتەکان',
      borderColor: 'هێڵەکانی خشتە و چوارچێوە',
      pageBg: 'باکگراوندی گشتی لاپەڕە',
      textColor: 'ڕەنگی نووسینی وانەکان',
    },
    finishingTitle: 'وردەکاری نەخش، چوارچێوە، فۆنت و نیشانەی ئاوی',
    fontFamilyLabel: 'جۆری فۆنت لەسەر لاپەڕەکە',
    fonts: [
      { id: 'vazirmatn', label: 'مۆدێرن (Vazirmatn)' },
      { id: 'naskh', label: 'فەرمی (نەسخ)' },
      { id: 'sans', label: 'ڕوون (Sans)' },
    ],
    frameStyleLabel: 'چوارچێوەی دەرەوەی لاپەڕە',
    frames: [
      { id: 'none', label: 'بێ چوارچێوە' },
      { id: 'simple', label: 'تاک هێڵ' },
      { id: 'double', label: 'دووانە' },
      { id: 'ornate', label: 'گۆشە نەخشاو' },
    ],
    tableStyleLabel: 'شێوازی خانە و گۆشەکانی خشتە',
    tableStyles: [
      { id: 'classic', label: 'کلاسیک (تەواو)' },
      { id: 'rounded', label: 'گۆشە خڕ' },
      { id: 'horizontal-lines', label: 'تەنها هێڵی ئاسۆیی' },
    ],
    toggleGradient: 'تێکەڵکردنی ڕەنگی سەردێڕ (Gradient)',
    togglePattern: 'نەخشی ئەندازەیی لە سەردێڕدا',
    toggleStamp: 'بازنەی «مۆری فەرمی» لە خوارەوە',
    toggleWatermark: 'نیشانەی ئاوی کاڵ لە باکگراوند',
    watermarkTextDesc: 'دەقی نیشانەی ئاوی (لەگەڵ لۆگۆ بە کاڵی دەردەکەوێت)',
    watermarkOpacityLabel: 'ڕادەی دیاربوونی نیشانەی ئاوی',
  },
  badini: {
    importJson: 'ئینان',
    importJsonTitle: 'ڤەگەڕاندنا فایلێ JSON',
    exportJsonTitle: 'هناردنا پاشکەفتێ (JSON)',
    pngFilename: 'خشتەیێ-ئەزموونان.png',
    jsonFilename: 'پاشکەفتێ-خشتەیێ-ئەزموونان.json',
    presetLoadedPrefix: 'قالبا',
    logoUploaded: 'لۆگۆ ب سەرکەفتی هاتە بارکرن.',
    minColumnWarning: 'پێدڤییە ب کێمی ئێک ستوونا پۆل/قۆناغ بمینیت.',
    autoDatesFilled: 'رێککەفت و رۆژ ب شێوەیەکێ خۆکار هاتنە پڕکرن.',
    jsonExported: 'فایلێ پاشکەفتێ JSON هاتە هناردن.',
    jsonImported: 'پاشکەفتێ خشتەیی ب سەرکەفتی هاتە ڤەگەڕاندن.',
    jsonInvalid: 'فایل د شێوازێ دروست یێ خشتەیی دا نینە.',
    jsonReadError: 'خواندنا فایلێ JSON سەرکەفتی نەبوو.',
    autoFitApplied: 'قەبارێ فۆنتی و بۆشایی بۆ گونجاندن د ئێک لاپەڕە دا هاتنە رێکخستن.',
    autoFitBtn: 'گونجاندنا خۆکار د ١ لاپەڕە دا',
    columnsHeading: 'ستوونێن پۆل / قۆناغان د ڤی خشتەیی دا',
    deleteColTitle: 'ژێبرنا ستوونێ',
    addColPlaceholder: 'ناڤێ پۆل یان قۆناغا نوو (نموونە: پۆلا ١٠ زانستی)',
    addColBtn: 'زێدەکرنا پۆلێ',
    activeDaysCount: (a, total) => `${a} رۆژێن چالاک ژ ${total}`,
    autoFillDatesLabel: 'پڕکرنا خۆکار یا رۆژ و رێککەفتان:',
    skipFriday: 'دەربازکرنا رۆژا ئەینی (بێهنڤەدان)',
    cascadeAfterDay1: 'گوهۆڕینا خۆکار پشتی رۆژا ١',
    dayIndexPrefix: 'رۆژا',
    offBadge: '· ئۆف کرییە (ئەزموون نینە)',
    enableDayTitle: 'چالاککرنەڤەیا ڤێ رۆژێ',
    disableDayTitle: 'ڤێ رۆژێ بکە ئۆف و لادە',
    enableDayBtn: 'چالاککرنەڤە',
    offBtn: 'ئۆف',
    moveUp: 'برنا سەری',
    moveDown: 'برنا خوارێ',
    duplicate: 'دووبارەکرن',
    offHiddenNote: 'د خشتەیێ چاپکری دا ناهێتە نیشاندان',
    dateAutoDayLabel: 'رێککەفت (رۆژ خۆکار دهێتە دانان)',
    subjectForColPrefix: 'وانا',
    subjectPlaceholder: 'ناڤێ وانێ یان بێهنڤەدان...',
    headerInfoTitle: 'زانیاریێن سەرپەڕێ خشتەیی',
    directorateOptional: 'رێڤەبەری / وەزارەت (ئارەزوومەندانە)',
    institutionLabel: 'ناڤێ قوتابخانە / کۆلیژ / پەیمانگەهێ',
    examTitleLabel: 'ناڤونیشانێ ئەزموونێ',
    stageLabel: 'قۆناغ / پۆل / بەش',
    examTimeOptional: 'دەمێ دەستپێکرنا ئەزموونێ د سەرپەڕی دا (ئارەزوومەندانە)',
    examTimePlaceholder: 'نموونە: دەمژمێر ٨:٣٠ سپێدێ',
    logoTitle: 'لۆگۆیێ قوتابخانە / دامەزراوەی',
    selectLogoBtn: 'هەلبژارتنا وێنەیێ لۆگۆیی',
    showInSheet: 'نیشاندان د خشتەیی دا',
    guidelinesCardTitle: 'رێنماییێن لیژنا ئەزموونان',
    signaturesCardTitle: 'ئیمزایێن خوارێ یێن لاپەڕەی',
    showSignatures: 'نیشاندانا ئیمزایان',
    templatesTitle: 'شێواز و قالبێن دیزاینا خشتەیی (٦ دیزاینێن تایبەت)',
    customThemeBadge: 'رەنگێ تایبەت',
    restoreThemeColors: 'ڤەگەڕاندنا رەنگێ قالبێ',
    manualColorsTitle: 'دەستکاریکرنا هەر رەنگەکی ب جودا:',
    colorLabels: {
      primary: 'رەنگێ سەرەکی (سەرپەڕە و خشتە)',
      accent: 'رەنگێ دووەم و نەخش (زێڕین)',
      headerText: 'دەقێ ناڤ سەرپەڕی',
      titleAccent: 'ناڤونیشانێ ئەزموونێ',
      zebraBg: 'باکگراوندێ رێزێن جووت',
      borderColor: 'هێلێن خشتەیی و چارچۆڤەی',
      pageBg: 'باکگراوندێ گشتی یێ لاپەڕەی',
      textColor: 'رەنگێ نڤیسینا وانان',
    },
    finishingTitle: 'وردەکاریا نەخشی، چارچۆڤە، فۆنت و نیشانا ئاڤێ',
    fontFamilyLabel: 'جۆرێ فۆنتی ل سەر لاپەڕەی',
    fonts: [
      { id: 'vazirmatn', label: 'مۆدێرن (Vazirmatn)' },
      { id: 'naskh', label: 'فەرمی (نەسخ)' },
      { id: 'sans', label: 'رۆهن (Sans)' },
    ],
    frameStyleLabel: 'چارچۆڤەیێ دەرڤە یێ لاپەڕەی',
    frames: [
      { id: 'none', label: 'بێ چارچۆڤە' },
      { id: 'simple', label: 'تاک هێل' },
      { id: 'double', label: 'دووانە' },
      { id: 'ornate', label: 'گۆشە نەخشکری' },
    ],
    tableStyleLabel: 'شێوازێ خانە و گۆشێن خشتەیی',
    tableStyles: [
      { id: 'classic', label: 'کلاسیک (تەمام)' },
      { id: 'rounded', label: 'گۆشە خڕ' },
      { id: 'horizontal-lines', label: 'بتنێ هێلا ئاسۆیی' },
    ],
    toggleGradient: 'تێکەلکرنا رەنگێ سەرپەڕی (Gradient)',
    togglePattern: 'نەخشێ ئەندازەیی د سەرپەڕی دا',
    toggleStamp: 'بازنەیا «مۆرا فەرمی» ل خوارێ',
    toggleWatermark: 'نیشانا ئاڤێ یا کاڵ د باکگراوندی دا',
    watermarkTextDesc: 'دەقێ نیشانا ئاڤێ (دگەل لۆگۆیی ب کاڵی دهێتە دیتن)',
    watermarkOpacityLabel: 'رادا دیاربوونا نیشانا ئاڤێ',
  },
  ar: {
    importJson: 'استيراد',
    importJsonTitle: 'استعادة ملف JSON',
    exportJsonTitle: 'تصدير نسخة احتياطية (JSON)',
    pngFilename: 'جدول-الامتحانات.png',
    jsonFilename: 'نسخة-جدول-الامتحانات.json',
    presetLoadedPrefix: 'تم تحميل قالب',
    logoUploaded: 'تم تحميل الشعار بنجاح.',
    minColumnWarning: 'يجب أن يبقى عمود واحد على الأقل للصفوف / المراحل.',
    autoDatesFilled: 'تم ملء التواريخ والأيام تلقائياً.',
    jsonExported: 'تم تصدير ملف النسخ الاحتياطي JSON.',
    jsonImported: 'تمت استعادة الجدول بنجاح.',
    jsonInvalid: 'الملف لا يحتوي على تنسيق جدول صالح.',
    jsonReadError: 'فشل قراءة ملف JSON.',
    autoFitApplied: 'تم ضبط حجم الخط والتباعد ليلائم صفحة واحدة.',
    autoFitBtn: 'ملاءمة تلقائية في صفحة واحدة',
    columnsHeading: 'أعمدة الصفوف / المراحل في هذا الجدول',
    deleteColTitle: 'حذف العمود',
    addColPlaceholder: 'اسم الصف أو المرحلة الجديدة (مثال: الصف ١٠ العلمي)',
    addColBtn: 'إضافة صف',
    activeDaysCount: (a, total) => `${a} يوم نشط من ${total}`,
    autoFillDatesLabel: 'الملء التلقائي للأيام والتواريخ:',
    skipFriday: 'تجاوز يوم الجمعة (عطلة)',
    cascadeAfterDay1: 'تحديث تلقائي بعد اليوم ١',
    dayIndexPrefix: 'اليوم',
    offBadge: '· معطّل (لا يوجد امتحان)',
    enableDayTitle: 'تفعيل هذا اليوم',
    disableDayTitle: 'تعطيل هذا اليوم وإخفاؤه',
    enableDayBtn: 'تفعيل',
    offBtn: 'معطّل',
    moveUp: 'تحريك للأعلى',
    moveDown: 'تحريك للأسفل',
    duplicate: 'تكرار',
    offHiddenNote: 'لن يظهر في الجدول المطبوع',
    dateAutoDayLabel: 'التاريخ (يُحسب اليوم تلقائياً)',
    subjectForColPrefix: 'مادة',
    subjectPlaceholder: 'اسم المادة أو عطلة...',
    headerInfoTitle: 'بيانات ترويسة الجدول',
    directorateOptional: 'المديرية / الوزارة (اختياري)',
    institutionLabel: 'اسم المدرسة / الكلية / المعهد',
    examTitleLabel: 'عنوان الامتحان',
    stageLabel: 'المرحلة / الصف / القسم',
    examTimeOptional: 'وقت بدء الامتحان في الترويسة (اختياري)',
    examTimePlaceholder: 'مثال: الساعة ٨:٣٠ صباحاً',
    logoTitle: 'شعار المدرسة / المؤسسة',
    selectLogoBtn: 'اختيار صورة الشعار',
    showInSheet: 'إظهار في الجدول',
    guidelinesCardTitle: 'تعليمات اللجنة الامتحانية',
    signaturesCardTitle: 'التواقيع أسفل الصفحة',
    showSignatures: 'إظهار التواقيع',
    templatesTitle: 'قوالب وأنماط تصميم الجدول (٦ تصاميم)',
    customThemeBadge: 'ألوان مخصصة',
    restoreThemeColors: 'استعادة ألوان القالب',
    manualColorsTitle: 'تخصيص كل لون بشكل منفصل:',
    colorLabels: {
      primary: 'اللون الأساسي (الترويسة والجدول)',
      accent: 'اللون الثانوي والزخرفة (ذهبي)',
      headerText: 'نص الترويسة',
      titleAccent: 'عنوان الامتحان',
      zebraBg: 'خلفية الصفوف الزوجية',
      borderColor: 'حدود الجدول والإطار',
      pageBg: 'الخلفية العامة للصفحة',
      textColor: 'لون نصوص المواد',
    },
    finishingTitle: 'تفاصيل الزخرفة، الإطار، الخط والعلامة المائية',
    fontFamilyLabel: 'نوع الخط في الصفحة',
    fonts: [
      { id: 'vazirmatn', label: 'عصري (Vazirmatn)' },
      { id: 'naskh', label: 'رسمي (نسخ)' },
      { id: 'sans', label: 'واضح (Sans)' },
    ],
    frameStyleLabel: 'الإطار الخارجي للصفحة',
    frames: [
      { id: 'none', label: 'بدون إطار' },
      { id: 'simple', label: 'خط مفرد' },
      { id: 'double', label: 'مزدوج' },
      { id: 'ornate', label: 'زوايا مزخرفة' },
    ],
    tableStyleLabel: 'نمط خلايا وزوايا الجدول',
    tableStyles: [
      { id: 'classic', label: 'كلاسيكي (كامل)' },
      { id: 'rounded', label: 'زوايا مستديرة' },
      { id: 'horizontal-lines', label: 'خطوط أفقية فقط' },
    ],
    toggleGradient: 'تدرج لوني في الترويسة (Gradient)',
    togglePattern: 'نقش هندسي في الترويسة',
    toggleStamp: 'دائرة «الختم الرسمي» في الأسفل',
    toggleWatermark: 'علامة مائية خفيفة في الخلفية',
    watermarkTextDesc: 'نص العلامة المائية (يظهر مع الشعار بشكل خفيف)',
    watermarkOpacityLabel: 'درجة وضوح العلامة المائية',
  },
  en: {
    importJson: 'Import',
    importJsonTitle: 'Restore JSON backup',
    exportJsonTitle: 'Export JSON backup',
    pngFilename: 'exam-timetable.png',
    jsonFilename: 'exam-timetable-backup.json',
    presetLoadedPrefix: 'Loaded preset:',
    logoUploaded: 'Logo uploaded successfully.',
    minColumnWarning: 'At least one grade/stage column must remain.',
    autoDatesFilled: 'Dates and weekdays populated automatically.',
    jsonExported: 'JSON backup exported.',
    jsonImported: 'Timetable backup restored successfully.',
    jsonInvalid: 'File does not match a valid timetable format.',
    jsonReadError: 'Failed to read JSON file.',
    autoFitApplied: 'Font size and padding adjusted to fit one page.',
    autoFitBtn: 'Auto-fit onto 1 page',
    columnsHeading: 'Grade / Stage Columns in Timetable',
    deleteColTitle: 'Delete column',
    addColPlaceholder: 'New grade or stage (e.g. Grade 10 Science)',
    addColBtn: 'Add Grade',
    activeDaysCount: (a, total) => `${a} active days of ${total}`,
    autoFillDatesLabel: 'Auto-fill weekdays & dates:',
    skipFriday: 'Skip Fridays (Weekend)',
    cascadeAfterDay1: 'Auto-cascade from Day 1',
    dayIndexPrefix: 'Day',
    offBadge: '· Off (No exam)',
    enableDayTitle: 'Re-enable this day',
    disableDayTitle: 'Mark this day off & hide from print',
    enableDayBtn: 'Enable',
    offBtn: 'Off',
    moveUp: 'Move up',
    moveDown: 'Move down',
    duplicate: 'Duplicate',
    offHiddenNote: 'Hidden on printed timetable',
    dateAutoDayLabel: 'Date (day updates automatically)',
    subjectForColPrefix: 'Subject:',
    subjectPlaceholder: 'Subject name or holiday...',
    headerInfoTitle: 'Timetable Header Details',
    directorateOptional: 'Directorate / Ministry (optional)',
    institutionLabel: 'School / College / Institute Name',
    examTitleLabel: 'Examination Title',
    stageLabel: 'Stage / Grades / Section',
    examTimeOptional: 'Exam Start Time in Header (optional)',
    examTimePlaceholder: 'e.g. 8:30 AM',
    logoTitle: 'School / Institution Logo',
    selectLogoBtn: 'Choose Logo Image',
    showInSheet: 'Show on sheet',
    guidelinesCardTitle: 'Examination Committee Guidelines',
    signaturesCardTitle: 'Footer Signatures',
    showSignatures: 'Show signatures',
    templatesTitle: 'Timetable Design Templates (6 Styles)',
    customThemeBadge: 'Custom Colors',
    restoreThemeColors: 'Reset Theme Colors',
    manualColorsTitle: 'Customize individual colors:',
    colorLabels: {
      primary: 'Primary (Header & Table)',
      accent: 'Secondary Accent (Gold)',
      headerText: 'Header Text',
      titleAccent: 'Exam Title Color',
      zebraBg: 'Alternate Row Bg',
      borderColor: 'Borders & Frame',
      pageBg: 'Page Background',
      textColor: 'Subject Text Color',
    },
    finishingTitle: 'Frame, Table Style, Typography & Watermark',
    fontFamilyLabel: 'Page Font Family',
    fonts: [
      { id: 'vazirmatn', label: 'Modern (Vazirmatn)' },
      { id: 'naskh', label: 'Formal (Naskh)' },
      { id: 'sans', label: 'Clean (Sans)' },
    ],
    frameStyleLabel: 'Outer Page Frame',
    frames: [
      { id: 'none', label: 'No Frame' },
      { id: 'simple', label: 'Single Line' },
      { id: 'double', label: 'Double Border' },
      { id: 'ornate', label: 'Ornate Corners' },
    ],
    tableStyleLabel: 'Table Cell & Corner Style',
    tableStyles: [
      { id: 'classic', label: 'Classic Grid' },
      { id: 'rounded', label: 'Rounded Corners' },
      { id: 'horizontal-lines', label: 'Horizontal Lines Only' },
    ],
    toggleGradient: 'Header Color Gradient',
    togglePattern: 'Geometric Header Pattern',
    toggleStamp: 'Official Stamp Circle at Bottom',
    toggleWatermark: 'Subtle Background Watermark',
    watermarkTextDesc: 'Watermark Text (rendered softly with logo)',
    watermarkOpacityLabel: 'Watermark Opacity',
  },
};

export const ExamScheduleBuilder: React.FC = () => {
  const { lang, dir, t, localizeText, formatNum } = useLanguage();
  const c = BUILDER_COPY[lang];
  const themePresets = getScheduleThemePresets(lang);
  const designLayouts = getScheduleDesignLayouts(lang);
  const readyGuidelines = getReadyGuidelines(lang);

  const [state, setState] = useState<ExamScheduleState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ExamScheduleState;
        if (parsed && parsed.header && Array.isArray(parsed.gradeColumns)) {
          return normalizeExamScheduleState(parsed, lang);
        }
      }
    } catch {
      // Fallback to default preset
    }
    return createPresetSchedule('highschool', undefined, lang);
  });

  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [editorSection, setEditorSection] = useState<
    'header' | 'rows' | 'guidelines' | 'appearance'
  >('rows');
  const [newColLabel, setNewColLabel] = useState('');
  const [newRuleText, setNewRuleText] = useState('');
  const [showReadyRules, setShowReadyRules] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [overflowWarning, setOverflowWarning] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [skipFriday, setSkipFriday] = useState(true);
  const [autoCascadeDates, setAutoCascadeDates] = useState(true);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Detect if the A4 sheet overflows 1 single page
  useEffect(() => {
    const checkOverflow = () => {
      const el = sheetRef.current;
      if (!el) return;
      const maxSinglePageHeight = state.orientation === 'landscape' ? 810 : 1140;
      setOverflowWarning(el.scrollHeight > maxSinglePageHeight);
    };
    const timer = setTimeout(checkOverflow, 120);
    return () => clearTimeout(timer);
  }, [state]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleApplyPreset = (preset: StagePresetId) => {
    setState((prev) => createPresetSchedule(preset, prev, lang));
    showToast(`${c.presetLoadedPrefix} ${t.examSchedule.presets[preset]}`);
  };

  // Logo Upload via FileReader -> Data URL
  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setState((prev) => ({
          ...prev,
          logo: { ...prev.logo, dataUrl: reader.result as string, show: true },
        }));
        showToast(c.logoUploaded);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Grade Columns CRUD (Multi-Stage in 1 Page)
  const handleAddGradeColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newColLabel.trim();
    if (!label) return;
    const colId = `col_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      gradeColumns: [...prev.gradeColumns, { id: colId, label }],
    }));
    setNewColLabel('');
  };

  const handleRenameGradeColumn = (colId: string, label: string) => {
    setState((prev) => ({
      ...prev,
      gradeColumns: prev.gradeColumns.map((col) => (col.id === colId ? { ...col, label } : col)),
    }));
  };

  const handleDeleteGradeColumn = (colId: string) => {
    if (state.gradeColumns.length <= 1) {
      showToast(c.minColumnWarning);
      return;
    }
    setState((prev) => ({
      ...prev,
      gradeColumns: prev.gradeColumns.filter((col) => col.id !== colId),
    }));
  };

  // Exam Rows CRUD
  const handleAddRow = () => {
    const newRow: ExamScheduleRow = {
      id: `row_${Date.now()}`,
      dayName: t.weekdays[6],
      date: '',
      subjects: {},
      optionalNote: '',
    };
    setState((prev) => ({
      ...prev,
      rows: [...prev.rows, newRow],
    }));
  };

  const handleDuplicateRow = (idx: number) => {
    setState((prev) => {
      const target = prev.rows[idx];
      const copy: ExamScheduleRow = {
        ...target,
        id: `row_${Date.now()}`,
        subjects: { ...target.subjects },
      };
      const nextRows = [...prev.rows];
      nextRows.splice(idx + 1, 0, copy);
      return { ...prev, rows: nextRows };
    });
  };

  const handleMoveRow = (idx: number, direction: -1 | 1) => {
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= state.rows.length) return;
    setState((prev) => {
      const next = [...prev.rows];
      [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
      return { ...prev, rows: next };
    });
  };

  const handleDeleteRow = (rowId: string) => {
    setState((prev) => ({
      ...prev,
      rows: prev.rows.filter((r) => r.id !== rowId),
    }));
  };

  const handleUpdateRow = (rowId: string, patch: Partial<ExamScheduleRow>) => {
    setState((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    }));
  };

  const handleUpdateSubject = (rowId: string, colId: string, value: string) => {
    setState((prev) => ({
      ...prev,
      rows: prev.rows.map((r) =>
        r.id === rowId
          ? { ...r, subjects: { ...r.subjects, [colId]: value } }
          : r
      ),
    }));
  };

  const handleAutoFillDates = (startDate: string, shouldSkipFriday = skipFriday) => {
    if (!startDate) return;
    setState((prev) => {
      const activeCount = prev.rows.filter((r) => !r.isOff).length;
      const generated = generateSequentialDates(startDate, activeCount, shouldSkipFriday, lang);
      let cursor = 0;
      const nextRows = prev.rows.map((r) => {
        if (r.isOff) return r;
        const item = generated[cursor++];
        return item ? { ...r, date: item.date, dayName: item.dayName || r.dayName } : r;
      });
      return { ...prev, rows: nextRows };
    });
    showToast(c.autoDatesFilled);
  };

  const handleToggleRowOff = (rowId: string) => {
    setState((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.id === rowId ? { ...r, isOff: !r.isOff } : r)),
    }));
  };

  // Guidelines CRUD
  const handleAddRule = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      guidelines: {
        ...prev.guidelines,
        show: true,
        items: [...prev.guidelines.items, trimmed],
      },
    }));
    setNewRuleText('');
  };

  const handleMoveRule = (idx: number, dirStep: -1 | 1) => {
    const target = idx + dirStep;
    if (target < 0 || target >= state.guidelines.items.length) return;
    setState((prev) => {
      const next = [...prev.guidelines.items];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, guidelines: { ...prev.guidelines, items: next } };
    });
  };

  const waitForNextFrames = () =>
    new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );

  // Export PNG / Print / JSON Backup
  const handleDownloadPng = async () => {
    if (!sheetRef.current) return;
    const wasHiddenOnMobile =
      sheetRef.current.offsetParent === null && mobileView === 'editor';
    setIsExportingPng(true);
    if (wasHiddenOnMobile) {
      setMobileView('preview');
    }
    try {
      if (wasHiddenOnMobile) {
        await waitForNextFrames();
      }
      await exportElementAsPng(sheetRef.current, c.pngFilename);
      showToast(t.examSchedule.toasts.pngOk);
    } catch {
      showToast(t.examSchedule.toasts.pngErr);
    } finally {
      if (wasHiddenOnMobile) {
        setMobileView('editor');
      }
      setIsExportingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
    const wasHiddenOnMobile =
      sheetRef.current.offsetParent === null && mobileView === 'editor';
    setIsExportingPdf(true);
    if (wasHiddenOnMobile) {
      setMobileView('preview');
    }
    try {
      if (wasHiddenOnMobile) {
        await waitForNextFrames();
      }
      const pdfFilename = c.pngFilename.replace(/\.png$/i, '.pdf');
      await exportElementAsPdf(sheetRef.current, pdfFilename, {
        format: 'a4',
        orientation: state.orientation,
        marginMm: 6,
      });
      showToast(t.examSchedule.toasts.pdfOk);
    } catch {
      showToast(t.examSchedule.toasts.pdfErr);
    } finally {
      if (wasHiddenOnMobile) {
        setMobileView('editor');
      }
      setIsExportingPdf(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = c.jsonFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(c.jsonExported);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ExamScheduleState;
        if (parsed && parsed.header && Array.isArray(parsed.gradeColumns) && Array.isArray(parsed.rows)) {
          setState(normalizeExamScheduleState(parsed, lang));
          showToast(c.jsonImported);
        } else {
          showToast(c.jsonInvalid);
        }
      } catch {
        showToast(c.jsonReadError);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    setState(createPresetSchedule(state.activePreset, undefined, lang));
    setShowResetConfirm(false);
    showToast(t.examSchedule.toasts.resetOk);
  };

  const currentDesign: ScheduleDesignOptions =
    state.design ?? getDefaultDesignOptions(state.theme, state.header.institutionName, lang);

  const updateDesign = (patch: Partial<ScheduleDesignOptions>) => {
    setState((prev) => {
      const base =
        prev.design ?? getDefaultDesignOptions(prev.theme, prev.header.institutionName, lang);
      return {
        ...prev,
        design: { ...base, ...patch },
      };
    });
  };

  const handleSelectThemePreset = (themeId: ScheduleThemeId) => {
    const presetColors = themePresets[themeId].colors;
    setState((prev) => {
      const base =
        prev.design ?? getDefaultDesignOptions(themeId, prev.header.institutionName, lang);
      return {
        ...prev,
        theme: themeId,
        design: {
          ...base,
          isCustomColor: false,
          colors: { ...presetColors },
          layout:
            themeId === 'clean-minimal'
              ? 'minimal-executive'
              : base.layout === 'minimal-executive'
              ? 'modern-card'
              : base.layout,
        },
      };
    });
  };

  const handleCustomColorChange = (key: keyof CustomScheduleColors, value: string) => {
    setState((prev) => {
      const base =
        prev.design ?? getDefaultDesignOptions(prev.theme, prev.header.institutionName, lang);
      return {
        ...prev,
        design: {
          ...base,
          isCustomColor: true,
          colors: {
            ...base.colors,
            [key]: value,
          },
        },
      };
    });
  };

  const handleAutoFitPage = () => {
    setState((prev) => ({
      ...prev,
      fontSize: Math.max(10.5, Number((prev.fontSize - 1).toFixed(1))),
      rowPadding: Math.max(5, prev.rowPadding - 2),
    }));
    showToast(c.autoFitApplied);
  };

  const printPageCss = `@media print { @page { size: A4 ${state.orientation}; margin: 6mm; } }`;

  return (
    <div dir={dir} className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0 print:m-0">
      <style>{printPageCss}</style>

      {/* Top Action & Preset Bar */}
      <div className="no-print mb-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs xl:flex-row xl:items-center xl:justify-between">
        {/* Stage Presets (All Grades in One Page) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 me-1">{t.examSchedule.presetsCardTitle}:</span>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleApplyPreset('basic')}
              className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.activePreset === 'basic'
                  ? 'bg-gradient-to-l from-indigo-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-800'
              }`}
            >
              {t.examSchedule.presets.basic}
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('highschool')}
              className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.activePreset === 'highschool'
                  ? 'bg-gradient-to-l from-indigo-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-800'
              }`}
            >
              {t.examSchedule.presets.highschool}
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('university')}
              className={`rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                state.activePreset === 'university'
                  ? 'bg-gradient-to-l from-indigo-600 to-purple-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-800'
              }`}
            >
              {t.examSchedule.presets.university}
            </button>
          </div>
        </div>

        {/* Export / Print / Backup Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExportingPng}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Download className="h-4 w-4 text-amber-300" />
            <span>{isExportingPng ? t.examSchedule.actions.exportingPng : t.examSchedule.actions.exportPng}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-rose-700 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <FileDown className="h-4 w-4" />
            <span>{isExportingPdf ? t.examSchedule.actions.exportingPdf : t.examSchedule.actions.exportPdf}</span>
          </button>

          <button
            type="button"
            onClick={() => triggerPrintWithPdfFallback(() => { void handleDownloadPdf(); })}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="h-4 w-4 text-indigo-600" />
            <span>{t.examSchedule.actions.print}</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
            title={c.exportJsonTitle}
          >
            <FileJson className="h-4 w-4 text-indigo-600" />
            <span>JSON</span>
          </button>

          <button
            type="button"
            onClick={() => jsonImportRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 whitespace-nowrap cursor-pointer"
            title={c.importJsonTitle}
          >
            <Upload className="h-4 w-4 text-indigo-600" />
            <span>{c.importJson}</span>
          </button>
          <input
            ref={jsonImportRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t.examSchedule.actions.reset}</span>
          </button>
        </div>
      </div>

      {/* Toast Message */}
      {toastMsg && (
        <div className="no-print mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Mobile Tab Switcher */}
      <div className="no-print mb-4 flex lg:hidden rounded-lg bg-slate-200 p-1">
        <button
          type="button"
          onClick={() => setMobileView('editor')}
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
            mobileView === 'editor' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
          }`}
        >
          <PenLine className="h-4 w-4" />
          <span>{t.examForms.mobileView.editor}</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition-colors cursor-pointer ${
            mobileView === 'preview' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
          }`}
        >
          <Eye className="h-4 w-4" />
          <span>{t.examForms.mobileView.preview}</span>
        </button>
      </div>

      {/* Responsive Split-Screen Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start print:block">
        {/* EDITOR PANEL - 5 Columns on Desktop */}
        <div
          className={`no-print lg:col-span-5 space-y-4 ${
            mobileView === 'editor' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Editor Section Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl border border-emerald-200 border-t-4 border-t-emerald-600 bg-white p-1.5 shadow-xs">
            <button
              type="button"
              onClick={() => setEditorSection('rows')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                editorSection === 'rows'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t.examSchedule.sections.table}</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorSection('header')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                editorSection === 'header'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>{t.examSchedule.sections.header}</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorSection('guidelines')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                editorSection === 'guidelines'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>{t.examSchedule.sections.guidelines}</span>
            </button>
            <button
              type="button"
              onClick={() => setEditorSection('appearance')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                editorSection === 'appearance'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>{t.examSchedule.sections.design}</span>
            </button>
          </div>

          {/* SECTION 1: GRADE COLUMNS & EXAM ROWS */}
          {editorSection === 'rows' && (
            <div className="space-y-4">
              {/* Grade / Stage Columns Manager */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0f1e38]">
                    {c.columnsHeading} ({formatNum(state.gradeColumns.length)})
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {state.gradeColumns.map((col) => (
                    <div
                      key={col.id}
                      className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1"
                    >
                      <input
                        type="text"
                        value={localizeText(col.label)}
                        onChange={(e) => handleRenameGradeColumn(col.id, e.target.value)}
                        className="w-full bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteGradeColumn(col.id)}
                        className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                        title={c.deleteColTitle}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddGradeColumn} className="flex gap-2">
                  <input
                    type="text"
                    value={newColLabel}
                    onChange={(e) => setNewColLabel(e.target.value)}
                    placeholder={c.addColPlaceholder}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{c.addColBtn}</span>
                  </button>
                </form>
              </div>

              {/* Exam Schedule Rows */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <h3 className="text-sm font-bold text-[#0f1e38]">
                    {t.examSchedule.tableEditor.rowsTitle} (
                    {formatNum(
                      c.activeDaysCount(
                        state.rows.filter((r) => !r.isOff).length,
                        state.rows.length
                      )
                    )}
                    )
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-300" />
                    <span>{t.examSchedule.actions.addRow}</span>
                  </button>
                </div>

                {/* Auto-Fill Sequential Dates Control */}
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      {c.autoFillDatesLabel}
                    </span>
                    <input
                      type="date"
                      value={state.rows.find((r) => !r.isOff)?.date ?? ''}
                      onChange={(e) => handleAutoFillDates(e.target.value)}
                      className="rounded border border-slate-300 bg-white px-2 py-1 text-xs tabular-nums focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-700">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skipFriday}
                        onChange={(e) => {
                          const nextSkip = e.target.checked;
                          setSkipFriday(nextSkip);
                          const firstDate = state.rows.find((r) => !r.isOff)?.date;
                          if (firstDate) handleAutoFillDates(firstDate, nextSkip);
                        }}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-[#0f1e38]"
                      />
                      <span>{c.skipFriday}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoCascadeDates}
                        onChange={(e) => setAutoCascadeDates(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-[#0f1e38]"
                      />
                      <span>{formatNum(c.cascadeAfterDay1)}</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-3 max-h-[620px] overflow-y-auto pe-1">
                  {state.rows.map((row, idx) => (
                    <div
                      key={row.id}
                      className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
                        row.isOff
                          ? 'border-rose-200 bg-rose-50/40 opacity-85'
                          : 'border-slate-200 bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#0f1e38] tabular-nums">
                            {c.dayIndexPrefix} {formatNum(idx + 1)}
                          </span>
                          {row.isOff && (
                            <span className="text-[11px] font-semibold text-rose-700">
                              {c.offBadge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleRowOff(row.id)}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                              row.isOff
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                            }`}
                            title={row.isOff ? c.enableDayTitle : c.disableDayTitle}
                          >
                            {row.isOff ? (
                              <>
                                <Power className="h-3 w-3" />
                                <span>{c.enableDayBtn}</span>
                              </>
                            ) : (
                              <>
                                <PowerOff className="h-3 w-3" />
                                <span>{c.offBtn}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveRow(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                            title={c.moveUp}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveRow(idx, 1)}
                            disabled={idx === state.rows.length - 1}
                            className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                            title={c.moveDown}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateRow(idx)}
                            className="rounded p-1 text-slate-500 hover:bg-white cursor-pointer"
                            title={c.duplicate}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRow(row.id)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title={t.common.delete}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {row.isOff ? (
                        <div className="text-xs text-slate-600 flex items-center justify-between">
                          <span>
                            {localizeText(row.dayName)}{' '}
                            {row.date ? `(${formatKurdishDate(row.date, lang)})` : ''} — {c.offHiddenNote}
                          </span>
                        </div>
                      ) : (
                        <>
                          {/* Date & Auto-filled Weekday */}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                {t.common.day}
                              </label>
                              <input
                                type="text"
                                value={localizeText(row.dayName)}
                                onChange={(e) => handleUpdateRow(row.id, { dayName: e.target.value })}
                                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                                {c.dateAutoDayLabel}
                              </label>
                              <input
                                type="date"
                                value={row.date}
                                onChange={(e) => {
                                  const dateVal = e.target.value;
                                  if (idx === 0 && autoCascadeDates && dateVal) {
                                    handleAutoFillDates(dateVal);
                                    return;
                                  }
                                  const autoDay = getWeekday(dateVal, lang);
                                  handleUpdateRow(row.id, {
                                    date: dateVal,
                                    dayName: autoDay || row.dayName,
                                  });
                                }}
                                className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs tabular-nums focus:border-[#0f1e38] focus:outline-none"
                              />
                            </div>
                          </div>

                          {/* Subject per Grade Column */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {state.gradeColumns.map((col) => (
                              <div key={col.id}>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-0.5 truncate">
                                  {c.subjectForColPrefix} {formatNum(localizeText(col.label))}
                                </label>
                                <input
                                  type="text"
                                  value={row.subjects[col.id] ?? ''}
                                  onChange={(e) =>
                                    handleUpdateSubject(row.id, col.id, e.target.value)
                                  }
                                  placeholder={c.subjectPlaceholder}
                                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: HEADER & LOGO */}
          {editorSection === 'header' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <h3 className="text-sm font-bold text-[#0f1e38] border-b border-slate-100 pb-2">
                  {c.headerInfoTitle}
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.directorateOptional}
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
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.institutionLabel}
                  </label>
                  <input
                    type="text"
                    value={localizeText(state.header.institutionName)}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        header: { ...prev.header, institutionName: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.examTitleLabel}
                  </label>
                  <input
                    type="text"
                    value={localizeText(state.header.examTitle)}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        header: { ...prev.header, examTitle: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.examSchedule.headerFields.academicYear}
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.academicYear)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, academicYear: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {c.stageLabel}
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.header.stageLabel)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          header: { ...prev.header, stageLabel: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {c.examTimeOptional}
                  </label>
                  <input
                    type="text"
                    value={localizeText(state.header.examTimeBadge ?? '')}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        header: { ...prev.header, examTimeBadge: e.target.value },
                      }))
                    }
                    placeholder={c.examTimePlaceholder}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>
              </div>

              {/* Logo Uploader */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-[#0f1e38]">{c.logoTitle}</h3>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.logo.show}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          logo: { ...prev.logo, show: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                    />
                    <span>{t.examSchedule.design.showLogo}</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => logoUploadRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <Upload className="h-4 w-4 text-[#0f1e38]" />
                    <span>{c.selectLogoBtn}</span>
                  </button>
                  <input
                    ref={logoUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />

                  {state.logo.dataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          logo: { ...prev.logo, dataUrl: null },
                        }))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t.common.removeLogo}</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t.examSchedule.design.logoPosition}
                    </label>
                    <select
                      value={state.logo.position}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          logo: { ...prev.logo, position: e.target.value as LogoPosition },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#0f1e38] focus:outline-none"
                    >
                      <option value="right">{t.examSchedule.design.logoRight}</option>
                      <option value="center">{t.examSchedule.design.logoCenter}</option>
                      <option value="both">{t.examSchedule.design.logoBoth}</option>
                    </select>
                  </div>

                  <div>
                    <LogoSizeControl
                      label={t.examSchedule.design.logoSize}
                      value={state.logo.size}
                      min={16}
                      max={220}
                      defaultSize={58}
                      formattedValue={formatNum(state.logo.size)}
                      accentClass="accent-[#0f1e38]"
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
            </div>
          )}

          {/* SECTION 3: GUIDELINES & SIGNATURES */}
          {editorSection === 'guidelines' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-[#0f1e38]">
                    {c.guidelinesCardTitle}
                  </h3>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.guidelines.show}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          guidelines: { ...prev.guidelines, show: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                    />
                    <span>{c.showInSheet}</span>
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t.examSchedule.guidelinesFields.guidelinesTitleLabel}
                  </label>
                  <input
                    type="text"
                    value={localizeText(state.guidelines.title)}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        guidelines: { ...prev.guidelines, title: e.target.value },
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>

                <div className="space-y-2">
                  {state.guidelines.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2"
                    >
                      <span className="mt-1.5 text-xs font-bold text-slate-500 tabular-nums">
                        {formatNum(idx + 1)}.
                      </span>
                      <textarea
                        rows={2}
                        value={localizeText(item)}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            guidelines: {
                              ...prev.guidelines,
                              items: prev.guidelines.items.map((r, i) =>
                                i === idx ? e.target.value : r
                              ),
                            },
                          }))
                        }
                        className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                      />
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveRule(idx, -1)}
                          disabled={idx === 0}
                          className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveRule(idx, 1)}
                          disabled={idx === state.guidelines.items.length - 1}
                          className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => ({
                              ...prev,
                              guidelines: {
                                ...prev.guidelines,
                                items: prev.guidelines.items.filter((_, i) => i !== idx),
                              },
                            }))
                          }
                          className="rounded p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Custom Rule */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newRuleText}
                    onChange={(e) => setNewRuleText(e.target.value)}
                    placeholder={t.examSchedule.guidelinesFields.guidelinePlaceholder}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#0f1e38] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddRule(newRuleText)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t.common.add}</span>
                  </button>
                </div>

                {/* Preset Rules Picker */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowReadyRules((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-semibold text-purple-900 hover:bg-purple-100 cursor-pointer"
                  >
                    <ListChecks className="h-4 w-4 text-purple-700" />
                    <span>{t.examSchedule.actions.applyReadyGuidelines}</span>
                  </button>

                  {showReadyRules && (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      {readyGuidelines.map((rule, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleAddRule(rule)}
                          className="block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-start text-xs text-slate-700 hover:border-[#0f1e38] hover:bg-slate-50 cursor-pointer"
                        >
                          + {rule}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Signatures */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-[#0f1e38]">{c.signaturesCardTitle}</h3>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={state.signatures.show}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          signatures: { ...prev.signatures, show: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                    />
                    <span>{c.showSignatures}</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {t.examSchedule.guidelinesFields.footerRightLabel}
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.signatures.committeeChairLabel)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          signatures: {
                            ...prev.signatures,
                            committeeChairLabel: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {t.common.committeeChair}
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.signatures.committeeChairName)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          signatures: {
                            ...prev.signatures,
                            committeeChairName: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {t.examSchedule.guidelinesFields.footerLeftLabel}
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.signatures.directorLabel)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          signatures: { ...prev.signatures, directorLabel: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {t.common.principal}
                    </label>
                    <input
                      type="text"
                      value={localizeText(state.signatures.directorName)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          signatures: { ...prev.signatures, directorName: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: RICH DESIGN TEMPLATES, CUSTOM COLORS & PAGE FIT */}
          {editorSection === 'appearance' && (
            <div className="space-y-4">
              {/* 1. 6 Architectural Design Templates */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-[#0f1e38] flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <span>{formatNum(c.templatesTitle)}</span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {designLayouts.map((tpl) => {
                    const active = currentDesign.layout === tpl.id;
                    const pColor = currentDesign.colors.primary;
                    const aColor = currentDesign.colors.accent;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => updateDesign({ layout: tpl.id as ScheduleDesignLayout })}
                        className={`flex flex-col gap-2 rounded-xl border p-2.5 text-start transition-all cursor-pointer ${
                          active
                            ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/25'
                            : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-indigo-50/30'
                        }`}
                      >
                        {/* Mini Visual Wireframe Preview */}
                        <div
                          className="w-full h-14 rounded-md border border-slate-200 bg-white p-1.5 flex flex-col justify-between overflow-hidden relative"
                          style={{
                            borderStyle: tpl.id === 'royal-frame' ? 'double' : 'solid',
                            borderWidth: tpl.id === 'royal-frame' ? '3px' : '1px',
                            borderColor: tpl.id === 'royal-frame' ? aColor : '#cbd5e1',
                          }}
                        >
                          {tpl.id === 'split-badge' ? (
                            <div className="space-y-1">
                              <div className="h-2 w-2/3 mx-auto rounded-xs bg-slate-300" />
                              <div
                                className="h-3 w-full rounded-xs"
                                style={{ backgroundColor: pColor }}
                              />
                            </div>
                          ) : tpl.id === 'minimal-executive' ? (
                            <div
                              className="h-4 w-full pb-1 flex items-center justify-center"
                              style={{ borderBottom: `2px double ${pColor}` }}
                            >
                              <div className="h-1.5 w-1/2 rounded-xs bg-slate-700" />
                            </div>
                          ) : (
                            <div
                              className="h-4.5 w-full flex items-center justify-center"
                              style={{
                                backgroundColor: pColor,
                                borderRadius: tpl.id === 'modern-card' ? '5px' : '2px',
                                borderBottom: `2px solid ${aColor}`,
                              }}
                            >
                              <div className="h-1 w-1/2 rounded-xs bg-white/80" />
                            </div>
                          )}
                          <div className="grid grid-cols-4 gap-1">
                            <div className="h-2 rounded-xs" style={{ backgroundColor: aColor, opacity: 0.3 }} />
                            <div className="h-2 rounded-xs bg-slate-200" />
                            <div className="h-2 rounded-xs bg-slate-200" />
                            <div className="h-2 rounded-xs bg-slate-200" />
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-indigo-950">{tpl.label}</span>
                            {active && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-purple-700 shrink-0" />
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                            {tpl.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. 8 Color Presets + Full Custom Color Studio */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-sm font-bold text-[#0f1e38]">
                    {t.examSchedule.design.themePresetsLabel}
                  </h3>
                  {currentDesign.isCustomColor && (
                    <span className="text-[11px] font-bold text-purple-800 bg-purple-50 border border-purple-200 rounded px-2 py-0.5">
                      {c.customThemeBadge}
                    </span>
                  )}
                </div>

                {/* 8 Preset Swatches */}
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(themePresets) as ScheduleThemeId[]).map((tId) => {
                    const preset = themePresets[tId];
                    const isActive = state.theme === tId && !currentDesign.isCustomColor;
                    return (
                      <button
                        key={tId}
                        type="button"
                        onClick={() => handleSelectThemePreset(tId)}
                        className={`flex items-center gap-2 rounded-lg border p-2 text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'border-indigo-600 bg-indigo-50/70 text-indigo-900 ring-1 ring-indigo-500/25'
                            : 'border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40'
                        }`}
                      >
                        <span className="flex items-center shrink-0">
                          <span
                            className="h-4 w-4 rounded-full border border-slate-300"
                            style={{ backgroundColor: preset.colors.primary }}
                          />
                          <span
                            className="h-4 w-4 -ms-1.5 rounded-full border border-white"
                            style={{ backgroundColor: preset.colors.accent }}
                          />
                        </span>
                        <span className="truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Pickers */}
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      {c.manualColorsTitle}
                    </span>
                    {currentDesign.isCustomColor && (
                      <button
                        type="button"
                        onClick={() => handleSelectThemePreset(state.theme)}
                        className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        {c.restoreThemeColors}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {(Object.keys(c.colorLabels) as Array<keyof CustomScheduleColors>).map(
                      (key) => (
                        <label
                          key={key}
                          className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 cursor-pointer hover:border-indigo-300"
                        >
                          <span className="text-[11px] font-medium text-slate-700 leading-tight">
                            {c.colorLabels[key]}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-[10px] font-mono text-slate-400 hidden sm:inline">
                              {currentDesign.colors[key]}
                            </span>
                            <input
                              type="color"
                              value={currentDesign.colors[key]}
                              onChange={(e) => handleCustomColorChange(key, e.target.value)}
                              className="h-6 w-7 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                            />
                          </div>
                        </label>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Finishing Controls */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
                <h3 className="text-sm font-bold text-[#0f1e38] border-b border-slate-100 pb-2">
                  {c.finishingTitle}
                </h3>

                {/* Font Family */}
                <div>
                  <FontPickerControl
                    variant="grid"
                    label={c.fontFamilyLabel}
                    value={currentDesign.fontFamily}
                    onChange={(fontFamily) => updateDesign({ fontFamily })}
                  />
                </div>

                {/* Page Frame Style */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {c.frameStyleLabel}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {c.frames.map((fr) => (
                      <button
                        key={fr.id}
                        type="button"
                        onClick={() => updateDesign({ frameStyle: fr.id })}
                        className={`rounded-lg border py-1.5 px-2 text-[11px] font-semibold cursor-pointer ${
                          currentDesign.frameStyle === fr.id
                            ? 'border-indigo-600 bg-gradient-to-l from-indigo-600 to-purple-600 text-white'
                            : 'border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        {fr.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Table Style */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {c.tableStyleLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {c.tableStyles.map((ts) => (
                      <button
                        key={ts.id}
                        type="button"
                        onClick={() => updateDesign({ tableStyle: ts.id })}
                        className={`rounded-lg border py-1.5 px-2 text-[11px] font-semibold cursor-pointer ${
                          currentDesign.tableStyle === ts.id
                            ? 'border-indigo-600 bg-gradient-to-l from-indigo-600 to-purple-600 text-white'
                            : 'border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                        }`}
                      >
                        {ts.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Header Effects & Stamp Toggles */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentDesign.headerGradient}
                      onChange={(e) => updateDesign({ headerGradient: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                    />
                    <span>{c.toggleGradient}</span>
                  </label>

                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentDesign.headerPattern}
                      onChange={(e) => updateDesign({ headerPattern: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                    />
                    <span>{c.togglePattern}</span>
                  </label>

                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentDesign.showStampBox}
                      onChange={(e) => updateDesign({ showStampBox: e.target.checked })}
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                    />
                    <span>{c.toggleStamp}</span>
                  </label>

                  <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentDesign.watermarkEnabled}
                      onChange={(e) =>
                        updateDesign({
                          watermarkEnabled: e.target.checked,
                          watermarkText:
                            currentDesign.watermarkText || state.header.institutionName,
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-indigo-600"
                    />
                    <span>{c.toggleWatermark}</span>
                  </label>
                </div>

                {/* Watermark Text & Opacity */}
                {currentDesign.watermarkEnabled && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {c.watermarkTextDesc}
                      </label>
                      <input
                        type="text"
                        value={localizeText(currentDesign.watermarkText)}
                        onChange={(e) => updateDesign({ watermarkText: e.target.value })}
                        placeholder={localizeText(state.header.institutionName)}
                        className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>{c.watermarkOpacityLabel}</span>
                        <span className="tabular-nums">
                          {formatNum(Math.round(currentDesign.watermarkOpacity * 100))}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.03}
                        max={0.16}
                        step={0.01}
                        value={currentDesign.watermarkOpacity}
                        onChange={(e) =>
                          updateDesign({ watermarkOpacity: Number(e.target.value) })
                        }
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* 4. Page Orientation, Font Size & Spacing */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-[#0f1e38] mb-2">
                    {t.examSchedule.layoutFields.orientation}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, orientation: 'portrait' }))}
                      className={`rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                        state.orientation === 'portrait'
                          ? 'border-indigo-600 bg-gradient-to-l from-indigo-600 to-purple-600 text-white'
                          : 'border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                      }`}
                    >
                      {t.common.portrait}
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((prev) => ({ ...prev, orientation: 'landscape' }))}
                      className={`rounded-lg border py-2 text-xs font-semibold cursor-pointer ${
                        state.orientation === 'landscape'
                          ? 'border-indigo-600 bg-gradient-to-l from-indigo-600 to-purple-600 text-white'
                          : 'border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                      }`}
                    >
                      {t.common.landscape}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>{t.examSchedule.design.fontSize}</span>
                    <span className="tabular-nums">{formatNum(state.fontSize)}px</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={16}
                    step={0.5}
                    value={state.fontSize}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, fontSize: Number(e.target.value) }))
                    }
                    className="w-full accent-[#0f1e38]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                    <span>{t.examSchedule.layoutFields.rowPadding}</span>
                    <span className="tabular-nums">{formatNum(state.rowPadding)}px</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={18}
                    step={1}
                    value={state.rowPadding}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, rowPadding: Number(e.target.value) }))
                    }
                    className="w-full accent-[#0f1e38]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* LIVE A4 PREVIEW - 7 Columns on Desktop */}
        <div
          className={`lg:col-span-7 print:w-full ${
            mobileView === 'preview' ? 'block' : 'hidden lg:block print:block'
          }`}
        >
          {overflowWarning && (
            <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-900">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                <span>{t.examSchedule.layoutFields.overflowWarningBody}</span>
              </div>
              <button
                type="button"
                onClick={handleAutoFitPage}
                className="rounded-md bg-amber-700 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer shrink-0"
              >
                {formatNum(c.autoFitBtn)}
              </button>
            </div>
          )}

          <div className="no-print mb-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
            <FontPickerControl
              variant="compact"
              label={c.fontFamilyLabel}
              value={currentDesign.fontFamily}
              onChange={(fontFamily) => updateDesign({ fontFamily })}
            />
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-200/70 p-3 sm:p-5 print:overflow-visible print:border-none print:bg-transparent print:p-0">
            <div className="min-w-fit print:min-w-0 print:w-full">
              <ExamScheduleSheet state={state} sheetRef={sheetRef} />
            </div>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              {t.examSchedule.actions.resetConfirmTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {t.examSchedule.actions.resetConfirmBody}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.common.no}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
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
