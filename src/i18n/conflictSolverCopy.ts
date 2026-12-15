import { AppLanguage } from './types';

export interface ConflictSolverCopy {
  pageTitle: string;
  pageSubtitle: string;
  tabs: {
    proctoring: string;
    seating: string;
    history: string;
  };
  actions: {
    syncLive: string;
    solveAllOneClick: string;
    runProctoringSolver: string;
    applyProctoringSolution: string;
    runSeatingSolver: string;
    applySeatingSolution: string;
    rollbackEntry: string;
    clearHistory: string;
  };
  kpis: {
    proctoringConflicts: string;
    seatingConflicts: string;
    unfilledAndUnplaced: string;
    undoCheckpoints: string;
    cleanLabel: string;
  };
  proctoring: {
    optionsHeading: string;
    optAbsent: string;
    optDoubleBooked: string;
    optOverLimit: string;
    optRepeatHall: string;
    optFillEmpty: string;
    optRebalance: string;
    beforeLabel: string;
    afterLabel: string;
    conflictsMetric: string;
    unfilledMetric: string;
    workloadSpreadMetric: string;
    changesHeading: string;
    remainingHeading: string;
    noPreviewTitle: string;
    noPreviewBody: string;
    noChangesNeededTitle: string;
    noChangesNeededBody: string;
    noProctoringTitle: string;
    noProctoringBody: string;
    cols: {
      day: string;
      hallSlot: string;
      previous: string;
      replacement: string;
      strategy: string;
    };
    strategies: {
      'direct-fill': string;
      'cross-hall-swap': string;
      'two-hop-relocation': string;
      'workload-rebalance': string;
      'cleared-invalid': string;
    };
    unassigned: string;
    slotWord: string;
  };
  seating: {
    optionsHeading: string;
    optAvoidSameGrade: string;
    optPreferDifferentBranch: string;
    optMinimizeDiagonal: string;
    optAllowCrossHall: string;
    optPlaceUnplaced: string;
    adjacentSameGradeMetric: string;
    diagonalMetric: string;
    unplacedMetric: string;
    duplicatesInvalidMetric: string;
    hallBreakdownHeading: string;
    movesHeading: string;
    remainingHeading: string;
    noPreviewTitle: string;
    noPreviewBody: string;
    noSeatingTitle: string;
    noSeatingBody: string;
    noMovesNeededTitle: string;
    noMovesNeededBody: string;
    cols: {
      student: string;
      grade: string;
      fromSeat: string;
      toSeat: string;
      type: string;
    };
    moveTypes: {
      'placed-unplaced': string;
      'moved-to-empty': string;
      swapped: string;
      'evacuated-invalid': string;
    };
    conflictKinds: {
      'same-grade-adjacent': string;
      'same-branch-adjacent': string;
      'diagonal-same-grade': string;
      'duplicate-student': string;
      'disabled-or-invalid-seat': string;
      'unplaced-student': string;
    };
    unplacedSource: string;
    seatCoord: string;
  };
  history: {
    heading: string;
    subtitle: string;
    emptyTitle: string;
    emptyBody: string;
    domainProctoring: string;
    domainSeating: string;
    createdCol: string;
    domainCol: string;
    summaryCol: string;
    actionCol: string;
  };
  toasts: {
    synced: string;
    proctoringSolvedPreview: string;
    proctoringApplied: string;
    seatingSolvedPreview: string;
    seatingApplied: string;
    solvedBothAndPreviewed: string;
    rolledBack: string;
  };
}

export const CONFLICT_SOLVER_COPY: Record<AppLanguage, ConflictSolverCopy> = {
  ckb: {
    pageTitle: 'چارەسەرکەری زیرەکی پێکدادان (دانیشتن و چاودێری)',
    pageSubtitle: 'دۆزینەوە و چارەسەرکردنی خۆکاری پێکدادانەکانی دابەشکردنی خوێندکاران و خشتەی چاودێرانی هۆڵەکان',
    tabs: {
      proctoring: 'چارەسەرکەری چاودێری هۆڵەکان',
      seating: 'چارەسەرکەری دانیشتنی خوێندکاران',
      history: 'مێژوو و گەڕاندنەوە',
    },
    actions: {
      syncLive: 'نوێکردنەوەی داتاکان',
      solveAllOneClick: 'چارەسەرکردنی هەمووی بە یەک کلیک',
      runProctoringSolver: 'شیکردنەوە و چارەسەرکردنی چاودێری',
      applyProctoringSolution: 'جێبەجێکردن لە خشتەی چاودێری',
      runSeatingSolver: 'شیکردنەوە و باشترکردنی دانیشتن',
      applySeatingSolution: 'جێبەجێکردن لە نەخشەی خوێندکاران',
      rollbackEntry: 'گەڕاندنەوە بۆ پێش گۆڕانکاری',
      clearHistory: 'پاککردنەوەی مێژوو',
    },
    kpis: {
      proctoringConflicts: 'پێکدادانەکانی چاودێری',
      seatingConflicts: 'پێکدادانەکانی دانیشتن',
      unfilledAndUnplaced: 'جێگای بەتاڵ / خوێندکاری بێ شوێن',
      undoCheckpoints: 'خاڵی گەڕاندنەوە (Undo)',
      cleanLabel: 'بێ پێکدادان',
    },
    proctoring: {
      optionsHeading: 'ڕێساکانی چارەسەرکەری خشتەی چاودێری',
      optAbsent: 'لابردن و جێگرتنەوەی مامۆستای نەهاتوو',
      optDoubleBooked: 'لابردنی دووبارەبوونەوە لە هەمان ڕۆژدا',
      optOverLimit: 'ڕەچاوکردنی زۆرترین ژمارەی ئەرک',
      optRepeatHall: 'چارەسەرکردنی دووبارەبوونەوە لە هەمان هۆڵ (گۆڕینەوەی زنجیرەیی)',
      optFillEmpty: 'پڕکردنەوەی جێگە بەتاڵەکان',
      optRebalance: 'هاوسەنگکردنی ژمارەی ئەرکی مامۆستایان',
      beforeLabel: 'پێش چارەسەر',
      afterLabel: 'پاش چارەسەر',
      conflictsMetric: 'پێکدادانەکان',
      unfilledMetric: 'جێگای بەتاڵ',
      workloadSpreadMetric: 'جیاوازی ئەرک (کەمترین-زۆرترین)',
      changesHeading: 'گۆڕانکارییە پێشنیارکراوەکان',
      remainingHeading: 'پێکدادانی ماوە (بەهۆی کەمی ستاف یان مەرجی قورس)',
      noPreviewTitle: 'ئامادەیە بۆ شیکردنەوە و چارەسەرکردن',
      noPreviewBody: 'دوگمەی (شیکردنەوە و چارەسەرکردنی چاودێری) دابگرە بۆ پێشنیارکردنی باشترین چارەسەر پێش جێبەجێکردنی لە خشتەی سەرەکی.',
      noChangesNeededTitle: 'خشتەی چاودێری بێ کێشە و هاوسەنگە',
      noChangesNeededBody: 'هیچ پێکدادان یان جێگەی بەتاڵ لە خشتەی چاودێریدا نەدۆزرایەوە.',
      noProctoringTitle: 'هیچ خشتەیەکی چاودێری نەدۆزرایەوە',
      noProctoringBody: 'سەرەتا مامۆستایان و هۆڵەکان لە بەشی (خشتەی چاودێری هۆڵەکان) تۆمار بکە.',
      cols: {
        day: 'ڕۆژ و بەروار',
        hallSlot: 'هۆڵ و جێگا',
        previous: 'چاودێری پێشوو',
        replacement: 'چاودێری نوێ',
        strategy: 'شێوازی چارەسەر',
      },
      strategies: {
        'direct-fill': 'دیاریکردنی ڕاستەوخۆ',
        'cross-hall-swap': 'گۆڕینەوەی نێوان دوو هۆڵ',
        'two-hop-relocation': 'گۆڕینەوەی زنجیرەیی (٢ قۆناغ)',
        'workload-rebalance': 'هاوسەنگکردنی ئەرک',
        'cleared-invalid': 'پاککردنەوەی تۆماری هەڵە',
      },
      unassigned: 'بێ چاودێر',
      slotWord: 'جێگای',
    },
    seating: {
      optionsHeading: 'ڕێساکانی چارەسەرکەری دابەشکردنی خوێندکاران',
      optAvoidSameGrade: 'دوورخستنەوەی هاوپۆلەکان لە تەنیشت یەکتر (ئاسۆیی/ستوونی)',
      optPreferDifferentBranch: 'جیاکردنەوەی هۆبە/لقە هاوبەشەکانیش لە تەنیشت یەک',
      optMinimizeDiagonal: 'کەمکردنەوەی نزیکی لاری (گۆشە بە گۆشە) بۆ هەمان قۆناغ',
      optAllowCrossHall: 'ڕێگەدان بە گواستنەوەی خوێندکار لە نێوان هۆڵەکاندا',
      optPlaceUnplaced: 'دابەشکردنی خوێندکارە بێ شوێنەکان لە کورسی بەتاڵەکاندا',
      adjacentSameGradeMetric: 'تەنیشت یەکی هەمان قۆناغ',
      diagonalMetric: 'نزیکی لاری (گۆشە)',
      unplacedMetric: 'بێ شوێن',
      duplicatesInvalidMetric: 'دووبارە / کورسی ناچالاک',
      hallBreakdownHeading: 'دۆخی پێکدادان بەپێی هۆڵەکان',
      movesHeading: 'ئاڵوگۆڕ و گواستنەوە پێشنیارکراوەکان',
      remainingHeading: 'پێکدادانە ماوەکان',
      noPreviewTitle: 'ئامادەیە بۆ چارەسەرکردنی نەخشەی دانیشتن',
      noPreviewBody: 'دوگمەی (شیکردنەوە و باشترکردنی دانیشتن) دابگرە بۆ کەمکردنەوەی تەنیشت یەکی هاوپۆلەکان و چارەسەری کورسییەکان.',
      noSeatingTitle: 'هیچ خوێندکار یان هۆڵێکی دانیشتن نییە',
      noSeatingBody: 'سەرەتا لە بەشی (دابەشکردنی خوێندکاران) خوێندکاران و هۆڵەکان دابنێ.',
      noMovesNeededTitle: 'نەخشەی دانیشتنی خوێندکاران بێ پێکدادانە',
      noMovesNeededBody: 'هەموو کورسییەکان بەبێ تەنیشت یەکی هەمان قۆناغ یان دووبارەبوونەوە ڕێکخراون.',
      cols: {
        student: 'ناوی خوێندکار',
        grade: 'قۆناغ / پۆل',
        fromSeat: 'شوێنی پێشوو',
        toSeat: 'شوێنی نوێ',
        type: 'جۆری گۆڕانکاری',
      },
      moveTypes: {
        'placed-unplaced': 'دابەشکردنی خوێندکاری بێ شوێن',
        'moved-to-empty': 'گواستنەوە بۆ کورسی بەتاڵ',
        swapped: 'ئاڵوگۆڕی دوو خوێندکار',
        'evacuated-invalid': 'گواستنەوە لە کورسی ناچالاکەوە',
      },
      conflictKinds: {
        'same-grade-adjacent': 'تەنیشت یەکی هەمان قۆناغ',
        'same-branch-adjacent': 'تەنیشت یەکی هەمان قۆناغ و لق',
        'diagonal-same-grade': 'نزیکی لاری هەمان قۆناغ',
        'duplicate-student': 'خوێندکاری دووبارە لە دوو کورسی',
        'disabled-or-invalid-seat': 'لەسەر کورسی ناچالاک یان هەڵە',
        'unplaced-student': 'بێ شوێنی دانیشتن',
      },
      unplacedSource: 'لیستی بێ شوێنەکان',
      seatCoord: '{hall} · ڕیز {row} ستون {col}',
    },
    history: {
      heading: 'تۆماری گۆڕانکارییەکان و گەڕاندنەوە (Undo)',
      subtitle: 'هەر کاتێک چارەسەرێک جێبەجێ دەکرێت، وێنەی پێش گۆڕانکارییەکە لێرە دەپارێزرێت.',
      emptyTitle: 'هیچ تۆمارێکی جێبەجێکراو نییە',
      emptyBody: 'پاش جێبەجێکردنی چارەسەرێک بۆ چاودێری یان دانیشتن، خاڵی گەڕاندنەوە لێرە دەردەکەوێت.',
      domainProctoring: 'خشتەی چاودێری هۆڵەکان',
      domainSeating: 'نەخشەی دانیشتنی خوێندکاران',
      createdCol: 'کات و بەروار',
      domainCol: 'بەش',
      summaryCol: 'پوختەی پێش گۆڕانکاری',
      actionCol: 'کردار',
    },
    toasts: {
      synced: 'داتاکانی چاودێری و دانیشتنی خوێندکاران نوێ کرانەوە.',
      proctoringSolvedPreview: 'پێشبینی چارەسەری چاودێری ئامادە کرا؛ تکایە پێش جێبەجێکردن پشکنینی بکە.',
      proctoringApplied: 'چارەسەری چاودێری بە سەرکەوتوویی لە خشتەی سەرەکیدا جێگیر کرا.',
      seatingSolvedPreview: 'پێشبینی چارەسەری دانیشتنی خوێندکاران ئامادە کرا.',
      seatingApplied: 'نەخشەی دانیشتنی باشترکراو لە دابەشکردنی خوێندکاراندا جێگیر کرا.',
      solvedBothAndPreviewed: 'شیکردنەوە و چارەسەری هەردوو بەشەکە ئامادە کرا.',
      rolledBack: 'دۆخی پێش گۆڕانکاری بە سەرکەوتوویی گەڕێندرایەوە.',
    },
  },
  badini: {
    pageTitle: 'چارەسەرکەرێ زیرەک یێ تێکەلبوونێ (ڕوونشتن و چاڤدێری)',
    pageSubtitle: 'دیتن و چارەسەرکرنا خۆکار یا ئاریشەیێن دابەشکرنا قوتابیان و خشتەیێ چاڤدێران',
    tabs: {
      proctoring: 'چارەسەرکەرێ چاڤدێریا هۆلان',
      seating: 'چارەسەرکەرێ ڕوونشتنا قوتابیان',
      history: 'مێژوو و ڤەگەڕاندن',
    },
    actions: {
      syncLive: 'نوییکرنا داتایان',
      solveAllOneClick: 'چارەسەرکرنا هەمیان ب ئێک کلێک',
      runProctoringSolver: 'شیکردن و چارەسەرکرنا چاڤدێریێ',
      applyProctoringSolution: 'بجهئینان د خشتەیێ چاڤدێریێدا',
      runSeatingSolver: 'شیکردن و باشترکرنا ڕوونشتنێ',
      applySeatingSolution: 'بجهئینان د نەخشێ قوتابیاندا',
      rollbackEntry: 'ڤەگەڕاندن بۆ بەری گوهۆڕینێ',
      clearHistory: 'پاقژکرنا مێژوویێ',
    },
    kpis: {
      proctoringConflicts: 'ئاریشەیێن چاڤدێریێ',
      seatingConflicts: 'ئاریشەیێن ڕوونشتنێ',
      unfilledAndUnplaced: 'جهێن ڤالا / قوتابیێن بێ جهـ',
      undoCheckpoints: 'خاڵێن ڤەگەڕاندنێ',
      cleanLabel: 'بێ ئاریشە',
    },
    proctoring: {
      optionsHeading: 'مەرجێن چارەسەرکەرێ خشتەیێ چاڤدێریێ',
      optAbsent: 'لابرن و جێگرکرنا مامۆستایێ نەهاتی',
      optDoubleBooked: 'لابرنا دووبارەبوونێ د ئێک رۆژدا',
      optOverLimit: 'پاراستنا زۆرترین هژمارا ئەرکان',
      optRepeatHall: 'چارەسەرکرنا دووبارەبوونێ د هەمان هۆلدا',
      optFillEmpty: 'پڕکرنا جهێن ڤالا',
      optRebalance: 'دادپەروەرکرنا هژمارا ئەرکێن مامۆستایان',
      beforeLabel: 'بەری چارەسەریێ',
      afterLabel: 'پشتی چارەسەریێ',
      conflictsMetric: 'ئاریشە',
      unfilledMetric: 'جهێن ڤالا',
      workloadSpreadMetric: 'جیاوازیا ئەرکان',
      changesHeading: 'گوهۆڕینێن پێشنیارکری',
      remainingHeading: 'ئاریشەیێن ماین',
      noPreviewTitle: 'ئامادەیە بۆ شیکردن و چارەسەرکرنێ',
      noPreviewBody: 'کلێک ل دوگما چارەسەرکرنا چاڤدێریێ بکە بۆ دیتنا باشترین پێشنیار.',
      noChangesNeededTitle: 'خشتەیێ چاڤدێریێ بێ ئاریشەیە',
      noChangesNeededBody: 'چ ئاریشە یان جهێن ڤالا د خشتەیێ چاڤدێریێدا نەهاتنە دیتن.',
      noProctoringTitle: 'چ خشتەیێ چاڤدێریێ نەهاتییە دیتن',
      noProctoringBody: 'دەستپێکێ مامۆستا و هۆلان د بەشێ چاڤدێریا هۆلاندا زێدە بکە.',
      cols: {
        day: 'رۆژ و رێککەفت',
        hallSlot: 'هۆل و جهـ',
        previous: 'چاڤدێرێ بەری نوکە',
        replacement: 'چاڤدێرێ نوی',
        strategy: 'رێکا چارەسەریێ',
      },
      strategies: {
        'direct-fill': 'دیارکرنا راستەوخۆ',
        'cross-hall-swap': 'گوهۆڕینا ناڤبەرا دوو هۆلان',
        'two-hop-relocation': 'گوهۆڕینا زنجیرەیی',
        'workload-rebalance': 'رێکخستنا ئەرکان',
        'cleared-invalid': 'پاقژکرنا تۆمارا شاش',
      },
      unassigned: 'بێ چاڤدێر',
      slotWord: 'جهێ',
    },
    seating: {
      optionsHeading: 'مەرجێن چارەسەرکەرێ دابەشکرنا قوتابیان',
      optAvoidSameGrade: 'دویرخستنا هەمان پۆل ل تەنشت ئێک',
      optPreferDifferentBranch: 'جوداکرنا لقێن هەڤبەش ل تەنشت ئێک',
      optMinimizeDiagonal: 'کێمکرنا نێزیکبوونا گۆشە ب گۆشە بۆ هەمان قۆناغ',
      optAllowCrossHall: 'رێدان ب ڤەگوهاستنێ د ناڤبەرا هۆلاندا',
      optPlaceUnplaced: 'دابەشکرنا قوتابیێن بێ جهـ د کورسیێن ڤالادا',
      adjacentSameGradeMetric: 'تەنشت ئێکێن هەمان قۆناغ',
      diagonalMetric: 'نێزیکبوونا گۆشەیان',
      unplacedMetric: 'بێ جهـ',
      duplicatesInvalidMetric: 'دووبارە / کورسیێن گرتی',
      hallBreakdownHeading: 'رەوشا ئاریشەیان ل دویڤ هۆلان',
      movesHeading: 'گوهۆڕین و ڤەگوهاستنێن پێشنیارکری',
      remainingHeading: 'ئاریشەیێن ماین',
      noPreviewTitle: 'ئامادەیە بۆ چارەسەرکرنا نەخشێ ڕوونشتنێ',
      noPreviewBody: 'دوگما شیکردن و باشترکرنێ بگرە بۆ چارەسەرکرنا ئاریشەیێن ڕوونشتنێ.',
      noSeatingTitle: 'چ قوتابی یان هۆلێن ڕوونشتنێ نینن',
      noSeatingBody: 'دەستپێکێ د بەشێ دابەشکرنا قوتابیاندا زانیاریان تۆمار بکە.',
      noMovesNeededTitle: 'نەخشێ ڕوونشتنێ بێ ئاریشەیە',
      noMovesNeededBody: 'هەمی قوتابی بێ تەنشت ئێکی یان دووبارەبوون هاتینە دابەشکرن.',
      cols: {
        student: 'ناڤێ قوتابی',
        grade: 'قۆناغ / پۆل',
        fromSeat: 'جهێ بەرێ',
        toSeat: 'جهێ نوی',
        type: 'جۆرێ گوهۆڕینێ',
      },
      moveTypes: {
        'placed-unplaced': 'دابەشکرنا قوتابیێ بێ جهـ',
        'moved-to-empty': 'ڤەگوهاستن بۆ کورسییا ڤالا',
        swapped: 'گوهۆڕینا دوو قوتابیان',
        'evacuated-invalid': 'ڤەگوهاستن ژ کورسییا نەکارا',
      },
      conflictKinds: {
        'same-grade-adjacent': 'تەنشت ئێکێن هەمان قۆناغ',
        'same-branch-adjacent': 'تەنشت ئێکێن هەمان قۆناغ و لق',
        'diagonal-same-grade': 'نێزیکبوونا گۆشە یا هەمان قۆناغ',
        'duplicate-student': 'قوتابیێ دووبارە د دوو کورسیاندا',
        'disabled-or-invalid-seat': 'ل سەر کورسییا نەکارا',
        'unplaced-student': 'بێ جهێ ڕوونشتنێ',
      },
      unplacedSource: 'لیستا بێ جهان',
      seatCoord: '{hall} · رێز {row} ستوون {col}',
    },
    history: {
      heading: 'تۆمارا گوهۆڕینان و ڤەگەڕاندن',
      subtitle: 'بەری هەر بجهئینانەکێ وێنەیەک بۆ ڤەگەڕاندنێ دهێتە پاراستن.',
      emptyTitle: 'چ تۆمار نەهاتینە بجهئینان',
      emptyBody: 'پشتی بجهئینانا هەر چارەسەریەکێ خاڵا ڤەگەڕاندنێ دێ ل ڤێرێ دیار بیت.',
      domainProctoring: 'خشتەیێ چاڤدێریا هۆلان',
      domainSeating: 'نەخشێ ڕوونشتنا قوتابیان',
      createdCol: 'دەم و رێککەفت',
      domainCol: 'بەش',
      summaryCol: 'کورتییا بەری گوهۆڕینێ',
      actionCol: 'کردار',
    },
    toasts: {
      synced: 'داتایێن چاڤدێری و ڕوونشتنا قوتابیان هاتنە نوییکرن.',
      proctoringSolvedPreview: 'پێشبینییا چارەسەرا چاڤدێریێ ئامادە بوو.',
      proctoringApplied: 'چارەسەرا چاڤدێریێ د خشتەیێ سەرەکیدا هاتە بجهئینان.',
      seatingSolvedPreview: 'پێشبینییا چارەسەرا ڕوونشتنێ ئامادە بوو.',
      seatingApplied: 'نەخشێ ڕوونشتنێ د دابەشکرنا قوتابیاندا هاتە بجهئینان.',
      solvedBothAndPreviewed: 'شیکردن و چارەسەرا هەردوو بەشان ئامادە بوو.',
      rolledBack: 'رەوشا بەری گوهۆڕینێ ب سەرکەوتوویی هاتە ڤەگەڕاندن.',
    },
  },
  ar: {
    pageTitle: 'محلّل التعارضات التلقائي (توزيع الجلوس والمراقبين)',
    pageSubtitle: 'كشف وحل تعارضات جلوس الطلاب وتوزيع المراقبين تلقائياً بأمثل الخوارزميات مع إمكانية المعاينة والتراجع',
    tabs: {
      proctoring: 'حل تعارضات المراقبين',
      seating: 'حل تعارضات جلوس الطلاب',
      history: 'السجل والتراجع',
    },
    actions: {
      syncLive: 'مزامنة البيانات',
      solveAllOneClick: 'حل جميع التعارضات بنقرة واحدة',
      runProctoringSolver: 'تحليل وحل جدول المراقبة',
      applyProctoringSolution: 'اعتماد الحل في جدول المراقبة',
      runSeatingSolver: 'تحليل وتحسين توزيع الطلاب',
      applySeatingSolution: 'اعتماد الحل في خريطة الجلوس',
      rollbackEntry: 'التراجع لما قبل التعديل',
      clearHistory: 'مسح السجل',
    },
    kpis: {
      proctoringConflicts: 'تعارضات المراقبة',
      seatingConflicts: 'تعارضات الجلوس',
      unfilledAndUnplaced: 'مواقع شاغرة / طلاب بلا مقعد',
      undoCheckpoints: 'نقاط التراجع (Undo)',
      cleanLabel: 'خالي من التعارضات',
    },
    proctoring: {
      optionsHeading: 'قيود محلّل جدول المراقبين',
      optAbsent: 'استبدال المعلمين الغائبين',
      optDoubleBooked: 'منع تكليف المعلم في قاعتين بنفس اليوم',
      optOverLimit: 'الالتزام بالحد الأقصى للنوبات',
      optRepeatHall: 'إزالة تكرار القاعة الواحدة (تبادل متسلسل)',
      optFillEmpty: 'ملء المواقع الشاغرة تلقائياً',
      optRebalance: 'موازنة وتقليل تفاوت المهام بين المعلمين',
      beforeLabel: 'قبل الحل',
      afterLabel: 'بعد الحل',
      conflictsMetric: 'التعارضات',
      unfilledMetric: 'الشواغر',
      workloadSpreadMetric: 'تفاوت المهام (أقل-أكثر)',
      changesHeading: 'التعديلات المقترحة',
      remainingHeading: 'التعارضات المتبقية',
      noPreviewTitle: 'جاهز للتحليل وحل التعارضات',
      noPreviewBody: 'اضغط على زر تحليل وحل جدول المراقبة لمعاينة التعديلات المقترحة قبل اعتمادها.',
      noChangesNeededTitle: 'جدول المراقبة متوازن وخالي من التعارضات',
      noChangesNeededBody: 'لا توجد تعارضات غياب أو تكرار أو شواغر في جدول المراقبة الحالي.',
      noProctoringTitle: 'لا يوجد جدول مراقبة بعد',
      noProctoringBody: 'يرجى إعداد المعلمين والأيام والقاعات في قسم جدول مراقبة القاعات أولاً.',
      cols: {
        day: 'اليوم والتاريخ',
        hallSlot: 'القاعة والموقع',
        previous: 'المراقب السابق',
        replacement: 'المراقب الجديد',
        strategy: 'آلية الحل',
      },
      strategies: {
        'direct-fill': 'تعيين مباشر',
        'cross-hall-swap': 'تبديل بين قاعتين',
        'two-hop-relocation': 'تبديل متسلسل (خطوتان)',
        'workload-rebalance': 'موازنة العبء',
        'cleared-invalid': 'تنظيف سجل غير صالح',
      },
      unassigned: 'شاغر',
      slotWord: 'مراقب',
    },
    seating: {
      optionsHeading: 'قيود محلّل جلوس الطلاب',
      optAvoidSameGrade: 'منع تجاور طلاب نفس الصف (أفقياً وعمودياً)',
      optPreferDifferentBranch: 'تفضيل فصل الشُعب والفروع المتشابهة أيضاً',
      optMinimizeDiagonal: 'تقليل التجاور القطري (زاوية لزاوية) لنفس الصف',
      optAllowCrossHall: 'السماح بنقل الطلاب بين القاعات عند الحاجة',
      optPlaceUnplaced: 'تسكين الطلاب غير الموزعين في المقاعد الفارغة',
      adjacentSameGradeMetric: 'تجاور نفس الصف',
      diagonalMetric: 'تجاور قطري',
      unplacedMetric: 'بلا مقعد',
      duplicatesInvalidMetric: 'مكرر / مقعد معطّل',
      hallBreakdownHeading: 'تعارضات التجاور حسب القاعة',
      movesHeading: 'التنقلات والتبديلات المقترحة',
      remainingHeading: 'التعارضات المتبقية',
      noPreviewTitle: 'جاهز لتحسين خريطة الجلوس',
      noPreviewBody: 'اضغط على تحليل وتحسين توزيع الطلاب لتقليل تجاور نفس الصف وتسكين المقاعد الشاغرة.',
      noSeatingTitle: 'لا يوجد طلاب أو قاعات جلوس',
      noSeatingBody: 'يرجى إضافة الطلاب والقاعات في قسم توزيع الطلاب أولاً.',
      noMovesNeededTitle: 'خريطة الجلوس خالية من التعارضات',
      noMovesNeededBody: 'تم توزيع جميع الطلاب دون تجاور غير مرغوب أو تكرار.',
      cols: {
        student: 'اسم الطالب',
        grade: 'الصف / المرحلة',
        fromSeat: 'الموقع السابق',
        toSeat: 'الموقع الجديد',
        type: 'نوع الإجراء',
      },
      moveTypes: {
        'placed-unplaced': 'تسكين طالب بلا مقعد',
        'moved-to-empty': 'نقل لمقعد فارغ',
        swapped: 'تبديل مقعدي طالبين',
        'evacuated-invalid': 'نقل من مقعد معطّل',
      },
      conflictKinds: {
        'same-grade-adjacent': 'تجاور نفس الصف',
        'same-branch-adjacent': 'تجاور نفس الصف والشعبة',
        'diagonal-same-grade': 'تجاور قطري لنفس الصف',
        'duplicate-student': 'طالب مكرر في مقعدين',
        'disabled-or-invalid-seat': 'موضوع على مقعد معطّل',
        'unplaced-student': 'غير موزّع',
      },
      unplacedSource: 'قائمة غير الموزعين',
      seatCoord: '{hall} · صف {row} عمود {col}',
    },
    history: {
      heading: 'سجل الحلول المطبّقة والتراجع (Undo)',
      subtitle: 'يتم حفظ نقطة استعادة تلقائياً قبل اعتماد أي حل تلقائي.',
      emptyTitle: 'لا توجد عمليات مطبّقة بعد',
      emptyBody: 'عند اعتماد حل للمراقبة أو الجلوس ستظهر نقطة التراجع هنا.',
      domainProctoring: 'جدول مراقبة القاعات',
      domainSeating: 'توزيع جلوس الطلاب',
      createdCol: 'التاريخ والوقت',
      domainCol: 'القسم',
      summaryCol: 'حالة ما قبل التعديل',
      actionCol: 'إجراء',
    },
    toasts: {
      synced: 'تمت مزامنة أحدث بيانات المراقبة والجلوس.',
      proctoringSolvedPreview: 'تم تجهيز حل تعارضات المراقبة للمعاينة.',
      proctoringApplied: 'تم اعتماد الحل في جدول المراقبة الرئيسي.',
      seatingSolvedPreview: 'تم تجهيز حل تعارضات جلوس الطلاب للمعاينة.',
      seatingApplied: 'تم اعتماد خريطة الجلوس المحسّنة.',
      solvedBothAndPreviewed: 'تم تحليل وتجهيز الحلول لكل من المراقبة والجلوس.',
      rolledBack: 'تم التراجع بنجاح إلى الحالة السابقة.',
    },
  },
  en: {
    pageTitle: 'Automated Conflict Solver (Seating & Supervisors)',
    pageSubtitle: 'Constraint-based solver to detect and resolve supervisor scheduling clashes and student seating adjacency conflicts with preview and 1-click rollback',
    tabs: {
      proctoring: 'Supervisor Allocation Solver',
      seating: 'Exam Seating Solver',
      history: 'History & Rollback',
    },
    actions: {
      syncLive: 'Sync Live Data',
      solveAllOneClick: 'Solve All Conflicts',
      runProctoringSolver: 'Analyze & Solve Supervisors',
      applyProctoringSolution: 'Apply to Proctoring Schedule',
      runSeatingSolver: 'Analyze & Optimize Seating',
      applySeatingSolution: 'Apply to Student Seating',
      rollbackEntry: 'Rollback Change',
      clearHistory: 'Clear History',
    },
    kpis: {
      proctoringConflicts: 'Supervisor Conflicts',
      seatingConflicts: 'Seating Conflicts',
      unfilledAndUnplaced: 'Unfilled Slots / Unplaced',
      undoCheckpoints: 'Undo Checkpoints',
      cleanLabel: 'Conflict-free',
    },
    proctoring: {
      optionsHeading: 'Supervisor Allocation Constraints',
      optAbsent: 'Replace absent-day supervisors',
      optDoubleBooked: 'Eliminate same-day double bookings',
      optOverLimit: 'Enforce explicit max shift caps',
      optRepeatHall: 'Resolve same-hall repeats via swap chains',
      optFillEmpty: 'Fill empty hall slots',
      optRebalance: 'Rebalance duty spread across regular staff',
      beforeLabel: 'Before Solver',
      afterLabel: 'After Solver',
      conflictsMetric: 'Conflicts',
      unfilledMetric: 'Unfilled Slots',
      workloadSpreadMetric: 'Workload Spread (Min-Max)',
      changesHeading: 'Proposed Allocation Repairs',
      remainingHeading: 'Remaining Unresolvable Conflicts',
      noPreviewTitle: 'Ready to Analyze Supervisor Schedule',
      noPreviewBody: 'Click Analyze & Solve Supervisors to preview surgical swaps, reassignments, and workload improvements before applying.',
      noChangesNeededTitle: 'Supervisor Schedule is Balanced & Conflict-Free',
      noChangesNeededBody: 'Zero absence clashes, double bookings, same-hall repeats, or unfilled slots detected.',
      noProctoringTitle: 'No Proctoring Schedule Configured Yet',
      noProctoringBody: 'Register teachers, exam days, and halls in the Proctoring Schedule module first.',
      cols: {
        day: 'Day & Date',
        hallSlot: 'Hall & Slot',
        previous: 'Previous',
        replacement: 'Proposed',
        strategy: 'Resolution Strategy',
      },
      strategies: {
        'direct-fill': 'Direct Assignment',
        'cross-hall-swap': 'Cross-Hall Swap',
        'two-hop-relocation': '2-Hop Swap Chain',
        'workload-rebalance': 'Workload Rebalance',
        'cleared-invalid': 'Cleared Stale Slot',
      },
      unassigned: 'Unassigned',
      slotWord: 'Slot',
    },
    seating: {
      optionsHeading: 'Exam Seating Optimization Constraints',
      optAvoidSameGrade: 'Separate same-grade orthogonal neighbors',
      optPreferDifferentBranch: 'Separate same grade & branch neighbors',
      optMinimizeDiagonal: 'Minimize diagonal same-grade proximity',
      optAllowCrossHall: 'Allow cross-hall student relocation',
      optPlaceUnplaced: 'Assign unplaced students to open seats',
      adjacentSameGradeMetric: 'Same-Grade Adjacent',
      diagonalMetric: 'Diagonal Same-Grade',
      unplacedMetric: 'Unplaced',
      duplicatesInvalidMetric: 'Duplicate / Disabled',
      hallBreakdownHeading: 'Hall-by-Hall Conflict Impact',
      movesHeading: 'Proposed Seat Relocations & Swaps',
      remainingHeading: 'Remaining Seating Conflicts',
      noPreviewTitle: 'Ready to Optimize Exam Seating',
      noPreviewBody: 'Click Analyze & Optimize Seating to run multi-pass conflict elimination and preview exact seat moves.',
      noSeatingTitle: 'No Seating Students or Halls Configured',
      noSeatingBody: 'Add students and exam halls in the Student Seating module first.',
      noMovesNeededTitle: 'Exam Seating Map is Already Optimal',
      noMovesNeededBody: 'No same-grade adjacency, duplicate placements, or invalid seat conflicts remain.',
      cols: {
        student: 'Student',
        grade: 'Grade / Stage',
        fromSeat: 'From Seat',
        toSeat: 'To Seat',
        type: 'Move Type',
      },
      moveTypes: {
        'placed-unplaced': 'Placed Unplaced Student',
        'moved-to-empty': 'Moved to Empty Seat',
        swapped: 'Pairwise Swap',
        'evacuated-invalid': 'Evacuated Disabled Seat',
      },
      conflictKinds: {
        'same-grade-adjacent': 'Same-Grade Adjacent',
        'same-branch-adjacent': 'Same-Grade & Branch Adjacent',
        'diagonal-same-grade': 'Diagonal Same-Grade',
        'duplicate-student': 'Duplicate Placement',
        'disabled-or-invalid-seat': 'Disabled / Invalid Seat',
        'unplaced-student': 'Unplaced Student',
      },
      unplacedSource: 'Unplaced Pool',
      seatCoord: '{hall} · Row {row} Col {col}',
    },
    history: {
      heading: 'Solver Rollback Checkpoints',
      subtitle: 'A pre-change checkpoint is automatically saved whenever you apply an automated solution.',
      emptyTitle: 'No Applied Solver Solutions Yet',
      emptyBody: 'Once you apply a supervisor or seating solution, its undo checkpoint will appear here.',
      domainProctoring: 'Proctoring Schedule',
      domainSeating: 'Student Seating',
      createdCol: 'Applied At',
      domainCol: 'Module',
      summaryCol: 'Pre-Change Summary',
      actionCol: 'Action',
    },
    toasts: {
      synced: 'Live proctoring and seating data synced.',
      proctoringSolvedPreview: 'Supervisor conflict resolution preview ready.',
      proctoringApplied: 'Supervisor solution applied to live Proctoring Schedule.',
      seatingSolvedPreview: 'Exam seating optimization preview ready.',
      seatingApplied: 'Optimized seating map applied to live Student Seating.',
      solvedBothAndPreviewed: 'Analyzed and generated solutions for both supervisors and seating.',
      rolledBack: 'Successfully rolled back to pre-change state.',
    },
  },
};
