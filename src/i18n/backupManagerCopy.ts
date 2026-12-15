import { AppLanguage } from './types';

export interface BackupManagerCopy {
  pageTitle: string;
  pageSubtitle: string;
  tabs: {
    coverage: string;
    reserves: string;
    examContingency: string;
    snapshots: string;
    printSheet: string;
  };
  kpis: {
    totalTeachers: string;
    uncoveredAbsences: string;
    allCoveredLabel: string;
    dailyReservesConfigured: string;
    savedSnapshots: string;
  };
  actions: {
    refreshLive: string;
    saveSnapshotNow: string;
    autoAssignSubstitutes: string;
    applyAllToLive: string;
    applySingleToLive: string;
    autoBuildReserves: string;
    markAbsentBtn: string;
    clearAbsentBtn: string;
    restoreSnapshot: string;
    deleteSnapshot: string;
    exportJson: string;
    importJson: string;
    printSheet: string;
    exportPdf: string;
    exportPng: string;
    exportExcel: string;
    exportCsv: string;
    addExamContingency: string;
    applyContingencyToLive: string;
    removeRow: string;
  };
  quickAbsence: {
    heading: string;
    dayLabel: string;
    teacherLabel: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    selectDayPlaceholder: string;
    selectTeacherPlaceholder: string;
    noDaysAvailable: string;
    noTeachersAvailable: string;
  };
  coverage: {
    heading: string;
    filterAll: string;
    filterPending: string;
    filterApplied: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    noProctoringTitle: string;
    noProctoringBody: string;
    columns: {
      dayDate: string;
      hallSlot: string;
      absentSupervisor: string;
      substituteSupervisor: string;
      reason: string;
      status: string;
      actions: string;
    };
    slotLabel: string;
    emptySlotLabel: string;
    absentOnLeaveLabel: string;
    selectSubstitute: string;
    tierReserve: string;
    tierFree: string;
    tierRepeat: string;
    tierDouble: string;
    shiftsUnit: string;
    statusUncovered: string;
    statusPlanned: string;
    statusApplied: string;
    absentTeachersListTitle: string;
    assignedInHallsCount: string;
    unassignedOnDay: string;
  };
  reserves: {
    heading: string;
    subtitle: string;
    countPerDayLabel: string;
    reserveSlotPrefix: string;
    freePoolLabel: string;
    noFreeTeachers: string;
    selectReserve: string;
    dayColumn: string;
    assignedCountColumn: string;
    freeCountColumn: string;
    reservesColumn: string;
  };
  contingency: {
    heading: string;
    subtitle: string;
    examRowLabel: string;
    gradeLabel: string;
    backupDateLabel: string;
    backupSupervisorLabel: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    selectExamRow: string;
    selectGrade: string;
    allSubjects: string;
    selectSupervisor: string;
    emptyTitle: string;
    emptyBody: string;
    noExamScheduleNote: string;
    statusStandby: string;
    statusApplied: string;
    originalCol: string;
    backupDateCol: string;
    subjectGradeCol: string;
    supervisorCol: string;
    reasonCol: string;
    statusCol: string;
    actionsCol: string;
  };
  snapshots: {
    heading: string;
    subtitle: string;
    labelInputLabel: string;
    labelPlaceholder: string;
    noteInputLabel: string;
    notePlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    createdCol: string;
    labelCol: string;
    summaryCol: string;
    actionsCol: string;
    teachersUnit: string;
    daysUnit: string;
    hallsUnit: string;
    examsUnit: string;
    confirmRestorePrefix: string;
    confirmRestoreAction: string;
    cancelAction: string;
  };
  sheet: {
    defaultTitle: string;
    defaultFooterNote: string;
    sheetTitleLabel: string;
    footerNoteLabel: string;
    paperSizeLabel: string;
    orientationLabel: string;
    portrait: string;
    landscape: string;
    reserveTableTitle: string;
    substitutionTableTitle: string;
    contingencyTableTitle: string;
    committeeSignature: string;
    principalSignature: string;
    dayCol: string;
    dateCol: string;
    sessionCol: string;
    activeSupervisorsCol: string;
    reservesCol: string;
    notesCol: string;
    hallCol: string;
    absentCol: string;
    replacementCol: string;
    statusCol: string;
    nonePlanned: string;
  };
  toasts: {
    refreshed: string;
    markedAbsent: string;
    clearedAbsent: string;
    reservesBuilt: string;
    autoAssigned: string;
    appliedSingle: string;
    appliedAll: string;
    snapshotSaved: string;
    snapshotRestored: string;
    snapshotDeleted: string;
    jsonImported: string;
    jsonImportError: string;
    contingencyAdded: string;
    contingencyApplied: string;
    exportError: string;
  };
}

export const BACKUP_MANAGER_COPY: Record<AppLanguage, BackupManagerCopy> = {
  ckb: {
    pageTitle: 'بەڕێوەبەری خشتەی یەدەگ و چاودێرانی جێگرەوە',
    pageSubtitle: 'ڕێکخستنی چاودێرانی یەدەگ، جێگرتنەوەی خێرای مامۆستای نەهاتوو، و پاراستنی وێنەی یەدەگی خشتەکان',
    tabs: {
      coverage: 'نەهاتن و جێگرتنەوە',
      reserves: 'چاودێرانی یەدەگی ڕۆژانە',
      examContingency: 'خشتەی یەدەگی تاقیکردنەوە',
      snapshots: 'وێنەی یەدەگ و گەڕاندنەوە',
      printSheet: 'ڕاپۆرت و چاپی یەدەگ',
    },
    kpis: {
      totalTeachers: 'کۆی مامۆستایان',
      uncoveredAbsences: 'جێگای پڕنەکراوە / نەهاتوو',
      allCoveredLabel: 'هەمووی پڕکراوەتەوە',
      dailyReservesConfigured: 'چاودێرانی یەدەگی دیاریکراو',
      savedSnapshots: 'وێنەی یەدەگی هەڵگیراو',
    },
    actions: {
      refreshLive: 'نوێکردنەوە لە خشتەکانەوە',
      saveSnapshotNow: 'هەڵگرتنی وێنەی یەدەگ',
      autoAssignSubstitutes: 'دیاریکردنی جێگرەوە بە خۆکار',
      applyAllToLive: 'جێبەجێکردنی هەمووی لە خشتەی سەرەکی',
      applySingleToLive: 'جێبەجێکردن لە خشتە',
      autoBuildReserves: 'دروستکردنی خشتەی یەدەگ بە خۆکار',
      markAbsentBtn: 'تۆمارکردنی نەهاتن',
      clearAbsentBtn: 'لابردنی نەهاتن',
      restoreSnapshot: 'گەڕاندنەوە بۆ خشتەی سەرەکی',
      deleteSnapshot: 'سڕینەوە',
      exportJson: 'دابەزاندنی فایل (JSON)',
      importJson: 'هاوردەکردنی فایل (JSON)',
      printSheet: 'چاپکردن',
      exportPdf: 'داگرتنی PDF',
      exportPng: 'داگرتنی وێنە (PNG)',
      exportExcel: 'ئێکسڵ (Excel)',
      exportCsv: 'فایلی CSV',
      addExamContingency: 'زیادکردنی گۆڕانکاری یەدەگ',
      applyContingencyToLive: 'جێبەجێکردن لە خشتەی تاقیکردنەوە',
      removeRow: 'لابردن',
    },
    quickAbsence: {
      heading: 'تۆمارکردنی خێرای نەهاتنی مامۆستا لە ڕۆژێکی دیاریکراودا',
      dayLabel: 'ڕۆژی تاقیکردنەوە',
      teacherLabel: 'مامۆستای چاودێر',
      reasonLabel: 'هۆکاری نەهاتن (ئارەزوومەندانە)',
      reasonPlaceholder: 'بۆ نموونە: مۆڵەتی نەخۆشی، کێشەی تایبەت...',
      selectDayPlaceholder: 'ڕۆژ هەڵبژێرە...',
      selectTeacherPlaceholder: 'مامۆستا هەڵبژێرە...',
      noDaysAvailable: 'هیچ ڕۆژێکی تاقیکردنەوە نییە',
      noTeachersAvailable: 'هیچ مامۆستایەک تۆمار نەکراوە',
    },
    coverage: {
      heading: 'ئەو هۆڵانەی پێویستیان بە چاودێری جێگرەوە هەیە',
      filterAll: 'هەمووی',
      filterPending: 'چاوەڕوان / پڕنەکراوە',
      filterApplied: 'جێبەجێکراو',
      searchPlaceholder: 'گەڕان بەدوای ناوی مامۆستا یان هۆڵ...',
      emptyTitle: 'هیچ چاودێرێکی نەهاتوو یان هۆڵی پڕنەکراوە نییە',
      emptyBody: 'هەموو هۆڵەکان مامۆستای چاودێریان هەیە. دەتوانیت لە سەرەوە هەر مامۆستایەک وەک نەهاتوو تۆمار بکەیت بۆ بینینی هۆڵە کاریگەرەکان.',
      noProctoringTitle: 'هێشتا مامۆستایان یان هۆڵەکان تۆمار نەکراون',
      noProctoringBody: 'سەرەتا لە بەشی (خشتەی چاودێری هۆڵەکان) مامۆستایان و ڕۆژ و هۆڵەکان دابنێ بۆ ئەوەی لێرە یەدەگ و جێگرەوەیان بۆ ڕێکبخەیت.',
      columns: {
        dayDate: 'ڕۆژ و بەروار',
        hallSlot: 'هۆڵ و جێگا',
        absentSupervisor: 'مامۆستای نەهاتوو',
        substituteSupervisor: 'مامۆستای جێگرەوە',
        reason: 'هۆکار',
        status: 'دۆخ',
        actions: 'کردار',
      },
      slotLabel: 'چاودێری',
      emptySlotLabel: 'جێگای بەتاڵ (پڕنەکراوە)',
      absentOnLeaveLabel: 'نەهاتوو لەم ڕۆژەدا',
      selectSubstitute: 'چاودێری جێگرەوە هەڵبژێرە...',
      tierReserve: 'یەدەگی ڕۆژ',
      tierFree: 'بەردەست و بەتاڵ',
      tierRepeat: 'دووبارەبوونەوەی هۆڵ / کەم',
      tierDouble: 'چاودێری دووەمجار',
      shiftsUnit: 'ئەرک',
      statusUncovered: 'پڕنەکراوەتەوە',
      statusPlanned: 'ئامادەی جێبەجێکردن',
      statusApplied: 'جێبەجێکرا لە خشتەدا',
      absentTeachersListTitle: 'ئەو مامۆستایانەی نەهاتوون لەم ڕۆژانەدا',
      assignedInHallsCount: 'ئەرکی هۆڵ:',
      unassignedOnDay: 'بێ ئەرکی هۆڵ بوو',
    },
    reserves: {
      heading: 'لیستی چاودێرانی یەدەگ بۆ هەر ڕۆژێکی تاقیکردنەوە',
      subtitle: 'ئەو مامۆستایانەی لە ڕۆژێکی دیاریکراودا چاودێری هۆڵیان نییە، وەک تیمی یەدەگ بە ڕیزبەندی دیاری دەکرێن.',
      countPerDayLabel: 'ژمارەی یەدەگ بۆ هەر ڕۆژێک:',
      reserveSlotPrefix: 'یەدەگی',
      freePoolLabel: 'مامۆستای بەردەست لەم ڕۆژەدا:',
      noFreeTeachers: 'مامۆستای بەتاڵ نییە',
      selectReserve: 'دیاریکردنی یەدەگ...',
      dayColumn: 'ڕۆژ و بەروار',
      assignedCountColumn: 'سەرەکی لە هۆڵ',
      freeCountColumn: 'بەردەستی بێ هۆڵ',
      reservesColumn: 'چاودێرانی یەدەگ (بە پێشینە)',
    },
    contingency: {
      heading: 'پلانی یەدەگی خشتەی تاقیکردنەوەکان (گواستنەوە و جێگرەوە)',
      subtitle: 'لە کاتی نەهاتنی زۆری مامۆستایان یان پشوو و کێشەی خشتە، دەتوانیت بەرواری یەدەگ یان چاودێری بابەت تۆمار بکەیت.',
      examRowLabel: 'ڕۆژی خشتەی تاقیکردنەوە',
      gradeLabel: 'قۆناغ / پۆل',
      backupDateLabel: 'بەرواری جێگرەوە (یەدەگ)',
      backupSupervisorLabel: 'سەرپەرشتیار / مامۆستای جێگرەوە',
      reasonLabel: 'تێبینی و هۆکار',
      reasonPlaceholder: 'بۆ نموونە: کەمی چاودێر لەم ڕۆژەدا، دواخستن بۆ بەرواری یەدەگ...',
      selectExamRow: 'ڕۆژی تاقیکردنەوە هەڵبژێرە...',
      selectGrade: 'پۆل هەڵبژێرە...',
      allSubjects: 'هەموو پۆلەکانی ئەو ڕۆژە',
      selectSupervisor: 'دیاریکردنی مامۆستا...',
      emptyTitle: 'هیچ پلانێکی یەدەگ بۆ خشتەی تاقیکردنەوە تۆمار نەکراوە',
      emptyBody: 'فۆڕمی سەرەوە بەکاربهێنە بۆ دانانی بەرواری یەدەگ یان مامۆستای جێگرەوە بۆ هەر تاقیکردنەوەیەک.',
      noExamScheduleNote: 'هیچ ڕیزێک لە خشتەی تاقیکردنەوەکان نەدۆزرایەوە؛ دەتوانیت لە بەشی (دروستکردنی خشتەی تاقیکردنەوەکان) زیادیان بکەیت.',
      statusStandby: 'ئامادە (یەدەگ)',
      statusApplied: 'جێبەجێکرا لە خشتەدا',
      originalCol: 'بەرواری سەرەکی',
      backupDateCol: 'بەرواری یەدەگ',
      subjectGradeCol: 'قۆناغ و بابەت',
      supervisorCol: 'سەرپەرشتیاری یەدەگ',
      reasonCol: 'هۆکار',
      statusCol: 'دۆخ',
      actionsCol: 'کردار',
    },
    snapshots: {
      heading: 'وێنە هەڵگیراوەکانی خشتەی چاودێری و تاقیکردنەوە',
      subtitle: 'پێش هەر گۆڕانکارییەکی بەپەلە وێنەیەکی خشتەکان هەڵبگرە بۆ ئەوەی هەر کاتێک بتەوێت بیگەڕێنیتەوە.',
      labelInputLabel: 'ناوی وێنەی یەدەگ',
      labelPlaceholder: 'بۆ نموونە: خشتەی پەسەندکراوی پێش گۆڕانکاری',
      noteInputLabel: 'تێبینی',
      notePlaceholder: 'تێبینی سەبارەت بەم وێنەیە...',
      emptyTitle: 'هیچ وێنەیەکی یەدەگ هەڵنەگیراوە',
      emptyBody: 'دوگمەی هەڵگرتنی وێنەی یەدەگ دابگرە بۆ پاراستنی دۆخی ئێستای هەموو خشتەکان.',
      createdCol: 'کات و بەروار',
      labelCol: 'ناو و تێبینی',
      summaryCol: 'پوختەی داتا',
      actionsCol: 'کردار',
      teachersUnit: 'مامۆستا',
      daysUnit: 'ڕۆژ',
      hallsUnit: 'هۆڵ',
      examsUnit: 'ڕۆژی تاقیکردنەوە',
      confirmRestorePrefix: 'ئەم وێنەیە دەگەڕێندرێتەوە سەر خشتەی سەرەکی؟',
      confirmRestoreAction: 'بەڵێ، بیگەڕێنەوە',
      cancelAction: 'پاشگەزبوونەوە',
    },
    sheet: {
      defaultTitle: 'خشتەی فەرمی چاودێرانی یەدەگ و جێگرتنەوەی نەهاتن',
      defaultFooterNote: 'تێبینی: پێویستە چاودێرانی یەدەگ ٣٠ خولەک پێش دەستپێکردنی تاقیکردنەوە لە هۆڵی بەڕێوەبەرایەتی ئامادە بن.',
      sheetTitleLabel: 'ناونیشانی خشتەی یەدەگ',
      footerNoteLabel: 'تێبینی خوارەوەی لاپەڕە',
      paperSizeLabel: 'قەبارەی کاغەز',
      orientationLabel: 'ئاڕاستەی لاپەڕە',
      portrait: 'ستوونی',
      landscape: 'ئاسۆیی',
      reserveTableTitle: 'یەکەم: دابەشکردنی چاودێرانی یەدەگی ڕۆژانە',
      substitutionTableTitle: 'دووەم: تۆماری جێگرتنەوەی چاودێرانی نەهاتوو',
      contingencyTableTitle: 'سێیەم: گۆڕانکاری یەدەگی خشتەی تاقیکردنەوەکان',
      committeeSignature: 'سەرۆکی لیژنەی تاقیکردنەوەکان',
      principalSignature: 'بەڕێوەبەری قوتابخانە',
      dayCol: 'ڕۆژ',
      dateCol: 'بەروار',
      sessionCol: 'دەوام / کات',
      activeSupervisorsCol: 'چاودێری هۆڵ',
      reservesCol: 'چاودێرانی یەدەگ (بە ڕیزبەندی)',
      notesCol: 'تێبینی',
      hallCol: 'هۆڵ',
      absentCol: 'مامۆستای نەهاتوو',
      replacementCol: 'مامۆستای جێگرەوە',
      statusCol: 'دۆخ',
      nonePlanned: 'هیچ تۆمارێک نییە',
    },
    toasts: {
      refreshed: 'داتاکان لە خشتەی چاودێری و تاقیکردنەوەکانەوە نوێ کرانەوە.',
      markedAbsent: 'نەهاتنی مامۆستاکە تۆمار کرا و هۆڵە کاریگەرەکان دیاری کران.',
      clearedAbsent: 'نەهاتنەکە لابرا.',
      reservesBuilt: 'خشتەی چاودێرانی یەدەگ بە شێوەیەکی دادپەروەرانە دروست کرا.',
      autoAssigned: 'جێگرەوەی چاودێرانی نەهاتوو بە خۆکار دیاری کران.',
      appliedSingle: 'جێگرەوەکە لە خشتەی سەرەکی چاودێریدا جێگیر کرا (وێنەیەکی یەدەگیش هەڵگیرا).',
      appliedAll: 'هەموو جێگرەوە ئامادەکراوەکان لە خشتەی سەرەکیدا جێگیر کران.',
      snapshotSaved: 'وێنەی یەدەگی خشتەکان بە سەرکەوتوویی هەڵگیرا.',
      snapshotRestored: 'وێنەی یەدەگ گەڕێندرایەوە سەر خشتەکانی ئێستا.',
      snapshotDeleted: 'وێنەی یەدەگ سڕایەوە.',
      jsonImported: 'فایلی یەدەگ بە سەرکەوتوویی هاوردە کرا.',
      jsonImportError: 'فایلەکە دروست نییە یان نەتوانرا بخوێندرێتەوە.',
      contingencyAdded: 'پلانی یەدەگی خشتەی تاقیکردنەوە زیاد کرا.',
      contingencyApplied: 'بەرواری یەدەگ لە خشتەی تاقیکردنەوەکاندا جێبەجێ کرا.',
      exportError: 'کێشەیەک لە کاتی هەناردەکردندا ڕوویدا.',
    },
  },
  badini: {
    pageTitle: 'رێڤەبەرێ خشتەیێ یەدەگ و چاڤدێرێن جێگر',
    pageSubtitle: 'رێکخستنا چاڤدێرێن یەدەگ، جێگرکرنا ب لەز یا مامۆستایێن نەهاتی، و پاراستنا وێنەیێن یەدەگ',
    tabs: {
      coverage: 'نەهاتن و جێگرکرن',
      reserves: 'چاڤدێرێن یەدەگێن رۆژانە',
      examContingency: 'خشتەیێ یەدەگێ ئەزموونان',
      snapshots: 'وێنەیێن یەدەگ و ڤەگەڕاندن',
      printSheet: 'راپۆرت و چاپا یەدەگ',
    },
    kpis: {
      totalTeachers: 'کۆیا مامۆستایان',
      uncoveredAbsences: 'جهێن نەپڕکری / نەهاتی',
      allCoveredLabel: 'هەمی پڕکرینە',
      dailyReservesConfigured: 'چاڤدێرێن یەدەگێن دیارکری',
      savedSnapshots: 'وێنەیێن یەدەگێن پاراستی',
    },
    actions: {
      refreshLive: 'نوییکرن ژ خشتەیان',
      saveSnapshotNow: 'پاراستنا وێنەیێ یەدەگ',
      autoAssignSubstitutes: 'دیارکرنا جێگران ب خۆکار',
      applyAllToLive: 'بجهئینانا هەمیان د خشتەیێ سەرەکیدا',
      applySingleToLive: 'بجهئینان د خشتەیدا',
      autoBuildReserves: 'چێکرنا خشتەیێ یەدەگ ب خۆکار',
      markAbsentBtn: 'تۆمارکرنا نەهاتنێ',
      clearAbsentBtn: 'لابرنا نەهاتنێ',
      restoreSnapshot: 'ڤەگەڕاندن بۆ خشتەیێ سەرەکی',
      deleteSnapshot: 'ژێبرن',
      exportJson: 'داگرتنا فایلی (JSON)',
      importJson: 'هاوردەکرنا فایلی (JSON)',
      printSheet: 'چاپکرن',
      exportPdf: 'داگرتنا PDF',
      exportPng: 'داگرتنا وێنەی (PNG)',
      exportExcel: 'ئێکسل (Excel)',
      exportCsv: 'فایلێ CSV',
      addExamContingency: 'زێدەکرنا گوهۆڕینا یەدەگ',
      applyContingencyToLive: 'بجهئینان د خشتەیێ ئەزمووناندا',
      removeRow: 'لابرن',
    },
    quickAbsence: {
      heading: 'تۆمارکرنا ب لەز یا نەهاتنا مامۆستای د رۆژەکا دیارکریدا',
      dayLabel: 'رۆژا ئەزموونێ',
      teacherLabel: 'مامۆستایێ چاڤدێر',
      reasonLabel: 'ئەگەرێ نەهاتنێ (ئارەزوومەندانە)',
      reasonPlaceholder: 'بۆ نموونە: مۆلەتا نەخۆشیێ، ئەگەرێ تایبەت...',
      selectDayPlaceholder: 'رۆژێ هەلبژێرە...',
      selectTeacherPlaceholder: 'مامۆستای هەلبژێرە...',
      noDaysAvailable: 'چ رۆژێن ئەزموونێ نینن',
      noTeachersAvailable: 'چ مامۆستا تۆمار نەکرینە',
    },
    coverage: {
      heading: 'ئەو هۆلێن پێدڤی ب چاڤدێرێ جێگر هەی',
      filterAll: 'هەمی',
      filterPending: 'چاڤەڕێ / نەپڕکری',
      filterApplied: 'بجهئینای',
      searchPlaceholder: 'گەڕیان ل ناڤێ مامۆستای یان هۆلێ...',
      emptyTitle: 'چ چاڤدێرێن نەهاتی یان هۆلێن نەپڕکری نینن',
      emptyBody: 'هەمی هۆلان چاڤدێر هەنە. دشێی ل سەری هەر مامۆستایەکی وەک نەهاتی تۆمار بکەی.',
      noProctoringTitle: 'هێشتا مامۆستا یان هۆل تۆمار نەکرینە',
      noProctoringBody: 'دەستپێکێ د بەشێ (خشتەیێ چاڤدێریا هۆلان) دا مامۆستایان و رۆژ و هۆلان بدانە.',
      columns: {
        dayDate: 'رۆژ و رێککەفت',
        hallSlot: 'هۆل و جهـ',
        absentSupervisor: 'مامۆستایێ نەهاتی',
        substituteSupervisor: 'مامۆستایێ جێگر',
        reason: 'ئەگەر',
        status: 'رەوش',
        actions: 'کردار',
      },
      slotLabel: 'چاڤدێرێ',
      emptySlotLabel: 'جهێ ڤالا (نەپڕکری)',
      absentOnLeaveLabel: 'نەهاتی د ڤێ رۆژێدا',
      selectSubstitute: 'چاڤدێرێ جێگر هەلبژێرە...',
      tierReserve: 'یەدەگێ رۆژێ',
      tierFree: 'بەردەست و ڤالا',
      tierRepeat: 'دووبارەبوونا هۆلێ / کێم',
      tierDouble: 'چاڤدێریا دووجار',
      shiftsUnit: 'ئەرک',
      statusUncovered: 'نەپڕکرییە',
      statusPlanned: 'بەرهەڤ بۆ بجهئینانێ',
      statusApplied: 'د خشتەیدا هاتە بجهئینان',
      absentTeachersListTitle: 'ئەو مامۆستایێن د ڤان رۆژاندا نەهاتین',
      assignedInHallsCount: 'ئەرکێ هۆلێ:',
      unassignedOnDay: 'بێ ئەرکێ هۆلێ بوو',
    },
    reserves: {
      heading: 'لیستا چاڤدێرێن یەدەگ بۆ هەر رۆژەکا ئەزموونێ',
      subtitle: 'ئەو مامۆستایێن د رۆژەکێدا چاڤدێریا هۆلان نەبیت وەک تیمێ یەدەگ دهێنە رێزکرن.',
      countPerDayLabel: 'هژمارا یەدەگان بۆ هەر رۆژەکێ:',
      reserveSlotPrefix: 'یەدەگێ',
      freePoolLabel: 'مامۆستایێن بەردەست د ڤێ رۆژێدا:',
      noFreeTeachers: 'چ مامۆستایێن ڤالا نینن',
      selectReserve: 'دیارکرنا یەدەگی...',
      dayColumn: 'رۆژ و رێککەفت',
      assignedCountColumn: 'سەرەکی د هۆلاندا',
      freeCountColumn: 'بەردەستێ بێ هۆل',
      reservesColumn: 'چاڤدێرێن یەدەگ (ب پێشینە)',
    },
    contingency: {
      heading: 'پلانا یەدەگ یا خشتەیێ ئەزموونان',
      subtitle: 'د دەمێ نەهاتنا زێدە یا مامۆستایان یان پاشخستنێدا، دشێی رێککەفتێ یەدەگ یان سەرپەرشتیاری تۆمار بکەی.',
      examRowLabel: 'رۆژا خشتەیێ ئەزموونێ',
      gradeLabel: 'قۆناغ / پۆل',
      backupDateLabel: 'رێککەفتێ جێگر (یەدەگ)',
      backupSupervisorLabel: 'سەرپەرشتیار / مامۆستایێ جێگر',
      reasonLabel: 'تێبینی و ئەگەر',
      reasonPlaceholder: 'بۆ نموونە: کێمبوونا چاڤدێران، پاشخستن بۆ رێککەفتێ یەدەگ...',
      selectExamRow: 'رۆژا ئەزموونێ هەلبژێرە...',
      selectGrade: 'پۆلێ هەلبژێرە...',
      allSubjects: 'هەمی پۆلێن ڤێ رۆژێ',
      selectSupervisor: 'دیارکرنا مامۆستای...',
      emptyTitle: 'چ پلانەکا یەدەگ بۆ خشتەیێ ئەزموونان تۆمار نەکرییە',
      emptyBody: 'فۆرمێ سەری بکاربینە بۆ دانانا رێککەفتێ یەدەگ یان مامۆستایێ جێگر.',
      noExamScheduleNote: 'چ رێز د خشتەیێ ئەزمووناندا نەهاتنە دیتن.',
      statusStandby: 'ئامادە (یەدەگ)',
      statusApplied: 'د خشتەیدا هاتە بجهئینان',
      originalCol: 'رێککەفتێ سەرەکی',
      backupDateCol: 'رێککەفتێ یەدەگ',
      subjectGradeCol: 'قۆناغ و بابەت',
      supervisorCol: 'سەرپەرشتیارێ یەدەگ',
      reasonCol: 'ئەگەر',
      statusCol: 'رەوش',
      actionsCol: 'کردار',
    },
    snapshots: {
      heading: 'وێنەیێن پاراستی یێن خشتەیێن چاڤدێری و ئەزموونان',
      subtitle: 'بەری هەر گوهۆڕینەکێ وێنەیەکێ خشتەیان بپارێزە دا هەر دەمێ بڤێی ڤەگەڕینی.',
      labelInputLabel: 'ناڤێ وێنەیێ یەدەگ',
      labelPlaceholder: 'بۆ نموونە: خشتەیێ پەسەندکری بەری گوهۆڕینێ',
      noteInputLabel: 'تێبینی',
      notePlaceholder: 'تێبینی لسەر ڤی وێنەی...',
      emptyTitle: 'چ وێنەیێن یەدەگ نەهاتینە پاراستن',
      emptyBody: 'کلێک ل دوگما پاراستنا وێنەیێ یەدەگ بکە بۆ پاراستنا رەوشا نوکە.',
      createdCol: 'دەم و رێککەفت',
      labelCol: 'ناڤ و تێبینی',
      summaryCol: 'کورتیا داتایان',
      actionsCol: 'کردار',
      teachersUnit: 'مامۆستا',
      daysUnit: 'رۆژ',
      hallsUnit: 'هۆل',
      examsUnit: 'رۆژا ئەزموونێ',
      confirmRestorePrefix: 'ئەڤ وێنەیە بهێتە ڤەگەڕاندن بۆ خشتەیێ سەرەکی؟',
      confirmRestoreAction: 'بەلێ، ڤەگەڕینە',
      cancelAction: 'پەشیمانبوون',
    },
    sheet: {
      defaultTitle: 'خشتەیێ فەرمی یێ چاڤدێرێن یەدەگ و جێگرکرنێ',
      defaultFooterNote: 'تێبینی: پێدڤییە چاڤدێرێن یەدەگ ٣٠ خولەکان بەری دەستپێکرنا ئەزموونێ ل رێڤەبەریێ ئامادە بن.',
      sheetTitleLabel: 'ناڤنیشانێ خشتەیێ یەدەگ',
      footerNoteLabel: 'تێبینییا بنێ لاپەڕەی',
      paperSizeLabel: 'قەبارێ کاغەزی',
      orientationLabel: 'ئاراستێ لاپەڕەی',
      portrait: 'ستوونی',
      landscape: 'ئاسۆیی',
      reserveTableTitle: 'ئێکەم: دابەشکرنا چاڤدێرێن یەدەگێن رۆژانە',
      substitutionTableTitle: 'دووەم: تۆمارا جێگرکرنا چاڤدێرێن نەهاتی',
      contingencyTableTitle: 'سێیەم: گوهۆڕینێن یەدەگ یێن خشتەیێ ئەزموونان',
      committeeSignature: 'سەرۆکێ لژنا ئەزموونان',
      principalSignature: 'رێڤەبەرێ قوتابخانێ',
      dayCol: 'رۆژ',
      dateCol: 'رێککەفت',
      sessionCol: 'دەوام / دەم',
      activeSupervisorsCol: 'چاڤدێرێن هۆلێ',
      reservesCol: 'چاڤدێرێن یەدەگ (ب رێزبەندی)',
      notesCol: 'تێبینی',
      hallCol: 'هۆل',
      absentCol: 'مامۆستایێ نەهاتی',
      replacementCol: 'مامۆستایێ جێگر',
      statusCol: 'رەوش',
      nonePlanned: 'چ تۆمار نینن',
    },
    toasts: {
      refreshed: 'داتا ژ خشتەیان هاتنە نوییکرن.',
      markedAbsent: 'نەهاتنا مامۆستای هاتە تۆمارکرن و هۆلێن کاریگەر هاتنە دیارکرن.',
      clearedAbsent: 'نەهاتن هاتە لابرن.',
      reservesBuilt: 'خشتەیێ چاڤدێرێن یەدەگ ب دادپەروەری هاتە چێکرن.',
      autoAssigned: 'جێگرێن چاڤدێرێن نەهاتی ب خۆکار هاتنە دیارکرن.',
      appliedSingle: 'جێگر د خشتەیێ سەرەکیدا هاتە بجهئینان.',
      appliedAll: 'هەمی جێگر د خشتەیێ سەرەکیدا هاتنە بجهئینان.',
      snapshotSaved: 'وێنەیێ یەدەگ ب سەرکەوتوویی هاتە پاراستن.',
      snapshotRestored: 'وێنەیێ یەدەگ هاتە ڤەگەڕاندن.',
      snapshotDeleted: 'وێنەیێ یەدەگ هاتە ژێبرن.',
      jsonImported: 'فایلێ یەدەگ ب سەرکەوتوویی هاتە هاوردەکرن.',
      jsonImportError: 'فایل دروست نینە یان نەهاتە خواندن.',
      contingencyAdded: 'پلانا یەدەگ یا خشتەیێ ئەزموونێ هاتە زێدەکرن.',
      contingencyApplied: 'رێککەفتێ یەدەگ د خشتەیێ ئەزمووناندا هاتە بجهئینان.',
      exportError: 'ئاریشەیەک د هەناردەکرنێدا چێبوو.',
    },
  },
  ar: {
    pageTitle: 'مدير الجدول الاحتياطي ومراقبي البدلاء',
    pageSubtitle: 'تنظيم مراقبي الاحتياط، الاستبدال الفوري عند غياب المعلم، وحفظ نسخ احتياطية للجداول',
    tabs: {
      coverage: 'الغياب والاستبدال',
      reserves: 'المراقبون الاحتياطيون',
      examContingency: 'بدائل جدول الامتحانات',
      snapshots: 'النسخ الاحتياطية والاستعادة',
      printSheet: 'طباعة وتصدير الاحتياط',
    },
    kpis: {
      totalTeachers: 'إجمالي المعلمين',
      uncoveredAbsences: 'مواقع غير مغطاة / غياب',
      allCoveredLabel: 'مغطاة بالكامل',
      dailyReservesConfigured: 'مراقبو الاحتياط المحددون',
      savedSnapshots: 'النسخ الاحتياطية المحفوظة',
    },
    actions: {
      refreshLive: 'تحديث من الجداول',
      saveSnapshotNow: 'حفظ نسخة احتياطية',
      autoAssignSubstitutes: 'تعيين البدلاء تلقائياً',
      applyAllToLive: 'تطبيق الكل على الجدول الأساسي',
      applySingleToLive: 'تطبيق في الجدول',
      autoBuildReserves: 'توزيع الاحتياط تلقائياً',
      markAbsentBtn: 'تسجيل غياب',
      clearAbsentBtn: 'إلغاء الغياب',
      restoreSnapshot: 'استعادة إلى الجدول الأساسي',
      deleteSnapshot: 'حذف',
      exportJson: 'تصدير ملف (JSON)',
      importJson: 'استيراد ملف (JSON)',
      printSheet: 'طباعة',
      exportPdf: 'تصدير PDF',
      exportPng: 'حفظ صورة (PNG)',
      exportExcel: 'إكسل (Excel)',
      exportCsv: 'ملف CSV',
      addExamContingency: 'إضافة تعديل احتياطي',
      applyContingencyToLive: 'تطبيق على جدول الامتحانات',
      removeRow: 'إزالة',
    },
    quickAbsence: {
      heading: 'تسجيل غياب سريع لمراقب في يوم امتحاني محدد',
      dayLabel: 'يوم الامتحان',
      teacherLabel: 'المعلم المراقب',
      reasonLabel: 'سبب الغياب (اختياري)',
      reasonPlaceholder: 'مثال: إجازة مرضية، ظرف طارئ...',
      selectDayPlaceholder: 'اختر اليوم...',
      selectTeacherPlaceholder: 'اختر المعلم...',
      noDaysAvailable: 'لا توجد أيام امتحان',
      noTeachersAvailable: 'لم يتم إضافة معلمين',
    },
    coverage: {
      heading: 'القاعات التي تحتاج إلى مراقب بديل',
      filterAll: 'الكل',
      filterPending: 'قيد الانتظار / غير مغطاة',
      filterApplied: 'تم التحديث في الجدول',
      searchPlaceholder: 'بحث باسم المعلم أو القاعة...',
      emptyTitle: 'لا توجد حالات غياب أو مواقع مراقبة شاغرة',
      emptyBody: 'جميع القاعات مغطاة بمراقبين متواجدين. يمكنك تسجيل غياب أي معلم أعلاه لرؤية القاعات المتأثرة فوراً.',
      noProctoringTitle: 'لم يتم إعداد المعلمين أو القاعات بعد',
      noProctoringBody: 'يرجى إضافة المعلمين والأيام والقاعات في قسم (جدول مراقبة القاعات) أولاً لتفعيل التبديل والاحتياط.',
      columns: {
        dayDate: 'اليوم والتاريخ',
        hallSlot: 'القاعة والموقع',
        absentSupervisor: 'المراقب الغائب',
        substituteSupervisor: 'المراقب البديل',
        reason: 'السبب',
        status: 'الحالة',
        actions: 'إجراء',
      },
      slotLabel: 'مراقب',
      emptySlotLabel: 'شاغر (غير معيّن)',
      absentOnLeaveLabel: 'غائب في هذا اليوم',
      selectSubstitute: 'اختر مراقباً بديلاً...',
      tierReserve: 'احتياط اليوم',
      tierFree: 'متاح ومتفرغ',
      tierRepeat: 'تكرار قاعة / مخفف',
      tierDouble: 'مراقبة إضافية',
      shiftsUnit: 'مهام',
      statusUncovered: 'غير مغطى',
      statusPlanned: 'جاهز للتطبيق',
      statusApplied: 'مطبّق في الجدول',
      absentTeachersListTitle: 'المعلمون المسجّل غيابهم حسب اليوم',
      assignedInHallsCount: 'مكلف بقاعات:',
      unassignedOnDay: 'بدون قاعة في ذلك اليوم',
    },
    reserves: {
      heading: 'قائمة المراقبين الاحتياطيين لكل يوم امتحاني',
      subtitle: 'يتم ترتيب المعلمين غير المكلفين بمراقبة القاعات في كل يوم كفريق احتياط رسمي حسب الأولوية.',
      countPerDayLabel: 'عدد الاحتياط لكل يوم:',
      reserveSlotPrefix: 'احتياطي',
      freePoolLabel: 'المعلمون المتفرغون في هذا اليوم:',
      noFreeTeachers: 'لا يوجد معلمون متفرغون',
      selectReserve: 'تعيين احتياطي...',
      dayColumn: 'اليوم والتاريخ',
      assignedCountColumn: 'أساسي بالقاعات',
      freeCountColumn: 'متاح بدون قاعة',
      reservesColumn: 'المراقبون الاحتياطيون (بالأولوية)',
    },
    contingency: {
      heading: 'خطة الطوارئ لجدول الامتحانات (تأجيل أو بديل إشراف)',
      subtitle: 'عند حدوث نقص حاد في المراقبين أو ظروف طارئة، يمكن تحديد تاريخ بديل للامتحان أو مشرف احتياطي وتطبيقه مباشرة.',
      examRowLabel: 'صف جدول الامتحان',
      gradeLabel: 'الصف / المرحلة',
      backupDateLabel: 'التاريخ البديل (الاحتياطي)',
      backupSupervisorLabel: 'المشرف / المعلم البديل',
      reasonLabel: 'السبب والملاحظة',
      reasonPlaceholder: 'مثال: نقص المراقبين، ترحيل للموعد الاحتياطي...',
      selectExamRow: 'اختر يوم الامتحان...',
      selectGrade: 'اختر الصف...',
      allSubjects: 'جميع الصفوف في ذلك اليوم',
      selectSupervisor: 'اختر معلماً...',
      emptyTitle: 'لا توجد تعديلات احتياطية لجدول الامتحانات',
      emptyBody: 'استخدم النموذج أعلاه لإضافة تاريخ بديل أو معلم احتياطي لأي مادة امتحانية.',
      noExamScheduleNote: 'لم يتم العثور على صفوف في جدول الامتحانات؛ أنشئ الجدول أولاً من قسم جدول الامتحانات.',
      statusStandby: 'احتياطي (جاهز)',
      statusApplied: 'مطبّق في الجدول',
      originalCol: 'الموعد الأصلي',
      backupDateCol: 'الموعد البديل',
      subjectGradeCol: 'الصف والمادة',
      supervisorCol: 'المشرف الاحتياطي',
      reasonCol: 'السبب',
      statusCol: 'الحالة',
      actionsCol: 'إجراء',
    },
    snapshots: {
      heading: 'النسخ الاحتياطية المحفوظة لجداول المراقبة والامتحانات',
      subtitle: 'احفظ نسخة كاملة قبل إجراء أي تغييرات طارئة لتتمكن من استعادتها بنقرة واحدة.',
      labelInputLabel: 'اسم النسخة الاحتياطية',
      labelPlaceholder: 'مثال: الجدول المعتمد قبل التعديل',
      noteInputLabel: 'ملاحظات',
      notePlaceholder: 'تفاصيل إضافية حول هذه النسخة...',
      emptyTitle: 'لا توجد نسخ احتياطية محفوظة بعد',
      emptyBody: 'اضغط على زر حفظ نسخة احتياطية للاحتفاظ بالحالة الحالية لجميع الجداول.',
      createdCol: 'التاريخ والوقت',
      labelCol: 'الاسم والملاحظات',
      summaryCol: 'ملخص البيانات',
      actionsCol: 'إجراء',
      teachersUnit: 'معلم',
      daysUnit: 'يوم',
      hallsUnit: 'قاعة',
      examsUnit: 'أيام امتحان',
      confirmRestorePrefix: 'هل تريد استعادة هذه النسخة إلى الجداول الحالية؟',
      confirmRestoreAction: 'نعم، استعادة',
      cancelAction: 'إلغاء',
    },
    sheet: {
      defaultTitle: 'الجدول الرسمي للمراقبين الاحتياطيين وحالات الاستبدال',
      defaultFooterNote: 'ملاحظة: يجب تواجد المراقبين الاحتياطيين في غرفة الإدارة قبل موعد الامتحان بـ ٣٠ دقيقة.',
      sheetTitleLabel: 'عنوان كشف الاحتياط',
      footerNoteLabel: 'ملاحظة أسفل الورقة',
      paperSizeLabel: 'حجم الورق',
      orientationLabel: 'اتجاه الصفحة',
      portrait: 'عمودي',
      landscape: 'أفقي',
      reserveTableTitle: 'أولاً: توزيع المراقبين الاحتياطيين اليومي',
      substitutionTableTitle: 'ثانياً: سجل استبدال المراقبين الغائبين',
      contingencyTableTitle: 'ثالثاً: التعديلات الاحتياطية لجدول الامتحانات',
      committeeSignature: 'رئيس اللجنة الامتحانية',
      principalSignature: 'مدير المدرسة',
      dayCol: 'اليوم',
      dateCol: 'التاريخ',
      sessionCol: 'الفترة / الوقت',
      activeSupervisorsCol: 'مكلفون بالقاعات',
      reservesCol: 'المراقبون الاحتياطيون (بالترتيب)',
      notesCol: 'ملاحظات',
      hallCol: 'القاعة',
      absentCol: 'المراقب الغائب',
      replacementCol: 'المراقب البديل',
      statusCol: 'الحالة',
      nonePlanned: 'لا توجد سجلات',
    },
    toasts: {
      refreshed: 'تم تحديث البيانات من جداول المراقبة والامتحانات.',
      markedAbsent: 'تم تسجيل غياب المعلم ورصد القاعات المتأثرة.',
      clearedAbsent: 'تم إلغاء الغياب.',
      reservesBuilt: 'تم بناء جدول المراقبين الاحتياطيين بعدالة وتوازن.',
      autoAssigned: 'تم تعيين البدلاء للمواقع الشاغرة تلقائياً.',
      appliedSingle: 'تم اعتماد البديل في جدول المراقبة الرئيسي (مع حفظ نسخة أمان).',
      appliedAll: 'تم تطبيق جميع البدلاء في جدول المراقبة الرئيسي.',
      snapshotSaved: 'تم حفظ النسخة الاحتياطية بنجاح.',
      snapshotRestored: 'تمت استعادة النسخة الاحتياطية إلى الجداول الحالية.',
      snapshotDeleted: 'تم حذف النسخة الاحتياطية.',
      jsonImported: 'تم استيراد ملف النسخة الاحتياطية بنجاح.',
      jsonImportError: 'تعذر قراءة الملف أو تنسيقه غير صالح.',
      contingencyAdded: 'تمت إضافة خطة البديل لجدول الامتحانات.',
      contingencyApplied: 'تم تطبيق الموعد الاحتياطي في جدول الامتحانات.',
      exportError: 'حدث خطأ أثناء التصدير.',
    },
  },
  en: {
    pageTitle: 'Backup Schedule & Reserve Supervisor Manager',
    pageSubtitle: 'Manage standby reserve supervisors, handle teacher absences instantly, and maintain restorable schedule snapshots',
    tabs: {
      coverage: 'Absence & Substitutions',
      reserves: 'Daily Reserve Pool',
      examContingency: 'Exam Contingency Plan',
      snapshots: 'Snapshots & Restore',
      printSheet: 'Printable Reserve Sheet',
    },
    kpis: {
      totalTeachers: 'Total Teachers',
      uncoveredAbsences: 'Uncovered / Absent Slots',
      allCoveredLabel: 'All covered',
      dailyReservesConfigured: 'Daily Reserve Assignments',
      savedSnapshots: 'Saved Backup Snapshots',
    },
    actions: {
      refreshLive: 'Sync Live Data',
      saveSnapshotNow: 'Save Backup Snapshot',
      autoAssignSubstitutes: 'Auto-Assign Substitutes',
      applyAllToLive: 'Apply All to Live Schedule',
      applySingleToLive: 'Apply to Live',
      autoBuildReserves: 'Auto-Build Reserve Pools',
      markAbsentBtn: 'Mark Absent',
      clearAbsentBtn: 'Clear Absence',
      restoreSnapshot: 'Restore to Live',
      deleteSnapshot: 'Delete',
      exportJson: 'Export JSON Backup',
      importJson: 'Import JSON Backup',
      printSheet: 'Print',
      exportPdf: 'Export PDF',
      exportPng: 'Export PNG',
      exportExcel: 'Export Excel',
      exportCsv: 'Export CSV',
      addExamContingency: 'Add Contingency Plan',
      applyContingencyToLive: 'Apply to Exam Timetable',
      removeRow: 'Remove',
    },
    quickAbsence: {
      heading: 'Report Supervisor Absence for an Exam Day',
      dayLabel: 'Exam Day',
      teacherLabel: 'Supervisor',
      reasonLabel: 'Reason (Optional)',
      reasonPlaceholder: 'e.g., Medical leave, emergency...',
      selectDayPlaceholder: 'Select exam day...',
      selectTeacherPlaceholder: 'Select teacher...',
      noDaysAvailable: 'No active exam days configured',
      noTeachersAvailable: 'No teachers registered yet',
    },
    coverage: {
      heading: 'Impacted Hall Slots Requiring Replacement',
      filterAll: 'All',
      filterPending: 'Pending / Uncovered',
      filterApplied: 'Applied to Live',
      searchPlaceholder: 'Search teacher or hall name...',
      emptyTitle: 'No Absentee Conflicts or Empty Hall Slots',
      emptyBody: 'All scheduled halls are currently staffed by available supervisors. Report an absence above to plan instant substitutions.',
      noProctoringTitle: 'No Proctoring Schedule Configured Yet',
      noProctoringBody: 'Add teachers, exam days, and halls in the Proctoring Schedule module first so reserves and replacements can be managed here.',
      columns: {
        dayDate: 'Day & Date',
        hallSlot: 'Hall & Slot',
        absentSupervisor: 'Absent / Missing',
        substituteSupervisor: 'Substitute Supervisor',
        reason: 'Reason',
        status: 'Status',
        actions: 'Actions',
      },
      slotLabel: 'Slot',
      emptySlotLabel: 'Unfilled Slot',
      absentOnLeaveLabel: 'Marked absent',
      selectSubstitute: 'Choose substitute...',
      tierReserve: 'Day Reserve',
      tierFree: 'Free & Eligible',
      tierRepeat: 'Same-hall / Reduced',
      tierDouble: 'Extra Duty',
      shiftsUnit: 'shifts',
      statusUncovered: 'Needs Replacement',
      statusPlanned: 'Ready to Apply',
      statusApplied: 'Applied to Live',
      absentTeachersListTitle: 'Teachers Marked Absent by Day',
      assignedInHallsCount: 'Hall duties:',
      unassignedOnDay: 'No hall assigned that day',
    },
    reserves: {
      heading: 'Daily Standby Reserve Supervisors',
      subtitle: 'Teachers without hall assignments on a given exam day are organized into a priority standby reserve roster.',
      countPerDayLabel: 'Reserves per day:',
      reserveSlotPrefix: 'Reserve',
      freePoolLabel: 'Available unassigned teachers:',
      noFreeTeachers: 'No unassigned teachers',
      selectReserve: 'Assign reserve...',
      dayColumn: 'Day & Date',
      assignedCountColumn: 'Assigned',
      freeCountColumn: 'Unassigned',
      reservesColumn: 'Priority Standby Reserves',
    },
    contingency: {
      heading: 'Exam Timetable Contingency Overrides',
      subtitle: 'Plan backup exam dates or alternate subject supervisors when widespread teacher absences impact scheduled exams.',
      examRowLabel: 'Exam Timetable Day',
      gradeLabel: 'Grade / Stage',
      backupDateLabel: 'Backup Date',
      backupSupervisorLabel: 'Backup Subject Supervisor',
      reasonLabel: 'Reason / Contingency Note',
      reasonPlaceholder: 'e.g., Proctor shortage, moved to backup exam window...',
      selectExamRow: 'Select exam row...',
      selectGrade: 'Select grade...',
      allSubjects: 'All grades on this day',
      selectSupervisor: 'Select backup supervisor...',
      emptyTitle: 'No Exam Contingency Overrides Recorded',
      emptyBody: 'Use the form above to stage backup dates or alternate subject supervisors for any scheduled exam.',
      noExamScheduleNote: 'No rows found in the Exam Timetable Builder yet.',
      statusStandby: 'Standby Plan',
      statusApplied: 'Applied to Timetable',
      originalCol: 'Original Date',
      backupDateCol: 'Backup Date',
      subjectGradeCol: 'Grade & Subject',
      supervisorCol: 'Backup Supervisor',
      reasonCol: 'Reason',
      statusCol: 'Status',
      actionsCol: 'Actions',
    },
    snapshots: {
      heading: 'Schedule Backup Snapshots & Version Restore',
      subtitle: 'Save timestamped checkpoints of both your Proctoring Schedule and Exam Timetable before making emergency edits.',
      labelInputLabel: 'Snapshot Title',
      labelPlaceholder: 'e.g., Approved schedule before Day 2 adjustments',
      noteInputLabel: 'Notes',
      notePlaceholder: 'Optional notes about this backup...',
      emptyTitle: 'No Backup Snapshots Saved Yet',
      emptyBody: 'Click Save Backup Snapshot to preserve the current state of your proctoring and exam schedules.',
      createdCol: 'Created At',
      labelCol: 'Snapshot & Notes',
      summaryCol: 'Contents',
      actionsCol: 'Actions',
      teachersUnit: 'teachers',
      daysUnit: 'days',
      hallsUnit: 'halls',
      examsUnit: 'exam rows',
      confirmRestorePrefix: 'Restore this snapshot to live schedules?',
      confirmRestoreAction: 'Yes, Restore',
      cancelAction: 'Cancel',
    },
    sheet: {
      defaultTitle: 'Official Reserve Supervisors & Substitution Roster',
      defaultFooterNote: 'Note: Standby reserve supervisors must report to the examination committee office 30 minutes prior to start time.',
      sheetTitleLabel: 'Sheet Title',
      footerNoteLabel: 'Footer Note',
      paperSizeLabel: 'Paper Size',
      orientationLabel: 'Orientation',
      portrait: 'Portrait',
      landscape: 'Landscape',
      reserveTableTitle: '1. Daily Standby Reserve Supervisors',
      substitutionTableTitle: '2. Confirmed Absence & Substitution Log',
      contingencyTableTitle: '3. Exam Timetable Contingency Adjustments',
      committeeSignature: 'Examination Committee Chair',
      principalSignature: 'School Principal',
      dayCol: 'Day',
      dateCol: 'Date',
      sessionCol: 'Session',
      activeSupervisorsCol: 'Hall Proctors',
      reservesCol: 'Standby Reserves (Priority Order)',
      notesCol: 'Notes',
      hallCol: 'Hall',
      absentCol: 'Absent Supervisor',
      replacementCol: 'Substitute Supervisor',
      statusCol: 'Status',
      nonePlanned: 'No records',
    },
    toasts: {
      refreshed: 'Live data synced from Proctoring and Exam Timetable modules.',
      markedAbsent: 'Supervisor marked absent and impacted halls detected.',
      clearedAbsent: 'Absence cleared.',
      reservesBuilt: 'Daily standby reserve pools balanced and populated.',
      autoAssigned: 'Available substitutes auto-assigned to uncovered slots.',
      appliedSingle: 'Substitution applied to live Proctoring Schedule (safety backup saved).',
      appliedAll: 'All planned substitutions applied to live Proctoring Schedule.',
      snapshotSaved: 'Backup snapshot saved successfully.',
      snapshotRestored: 'Backup snapshot restored to live schedules.',
      snapshotDeleted: 'Snapshot deleted.',
      jsonImported: 'Backup JSON file imported successfully.',
      jsonImportError: 'Could not read backup JSON file.',
      contingencyAdded: 'Exam contingency plan added.',
      contingencyApplied: 'Backup exam adjustment applied to live Exam Timetable.',
      exportError: 'Export failed. Please try again.',
    },
  },
};
