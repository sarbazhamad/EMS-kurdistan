export type AppLanguage = 'ckb' | 'badini' | 'ar' | 'en';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  shortLabel: string;
  dir: 'rtl' | 'ltr';
  htmlLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'ckb',
    nativeLabel: 'کوردی (سۆرانی)',
    shortLabel: 'سۆرانی',
    dir: 'rtl',
    htmlLang: 'ckb',
  },
  {
    code: 'badini',
    nativeLabel: 'کوردی (بادینی)',
    shortLabel: 'بادینی',
    dir: 'rtl',
    htmlLang: 'ku',
  },
  {
    code: 'ar',
    nativeLabel: 'العربية',
    shortLabel: 'العربية',
    dir: 'rtl',
    htmlLang: 'ar',
  },
  {
    code: 'en',
    nativeLabel: 'English',
    shortLabel: 'EN',
    dir: 'ltr',
    htmlLang: 'en',
  },
];

export interface TranslationDictionary {
  meta: {
    appTitle: string;
    appDescription: string;
    languageLabel: string;
    selectLanguage: string;
  };
  shell: {
    brandTitle: string;
    brandFallbackLetter: string;
    iconAlt: string;
    nav: {
      proctoring: string;
      examSchedule: string;
      examForms: string;
      studentSeating: string;
      studentLookup: string;
      backupManager: string;
      conflictSolver: string;
      proctoringShort: string;
      examScheduleShort: string;
      examFormsShort: string;
      studentSeatingShort: string;
      studentLookupShort: string;
      backupManagerShort: string;
      conflictSolverShort: string;
    };
    footer: {
      schoolName: string;
      principal: string;
      autoSaveNote: string;
    };
    splash: {
      subtitle: string;
      status: string;
    };
    pwa: {
      installed: string;
      installApp: string;
      installShort: string;
      oneClickInstall: string;
      bannerReadyDesc: string;
      offlineHint: string;
      modalTitle: string;
      close: string;
      browserHint: string;
      iosStep1Prefix: string;
      iosStep1Share: string;
      iosStep1Suffix: string;
      iosStep2Prefix: string;
      iosStep2Add: string;
      desktopStep1: string;
      desktopStep2: string;
      desktopStep3: string;
      firefoxHint: string;
      macSafariTitle: string;
      macSafariStep1: string;
      macSafariStep2: string;
      iframeNotice: string;
      openNewTab: string;
      gotIt: string;
      offlineBanner: string;
    };
  };
  weekdays: [string, string, string, string, string, string, string];
  common: {
    print: string;
    save: string;
    cancel: string;
    close: string;
    delete: string;
    edit: string;
    add: string;
    reset: string;
    confirmReset: string;
    unassigned: string;
    empty: string;
    offDay: string;
    yes: string;
    no: string;
    notes: string;
    signature: string;
    date: string;
    day: string;
    time: string;
    subject: string;
    grade: string;
    hall: string;
    sector: string;
    teacher: string;
    principal: string;
    committeeChair: string;
    academicYear: string;
    examCycle: string;
    directorate: string;
    schoolName: string;
    pageOf: string;
    from: string;
    to: string;
    and: string;
    numberSign: string;
    search: string;
    all: string;
    actions: string;
    show: string;
    hide: string;
    uploadLogo: string;
    removeLogo: string;
    customColors: string;
    presets: string;
    landscape: string;
    portrait: string;
  };
  proctoring: {
    tabs: {
      schedule: string;
      teachers: string;
      setup: string;
      stats: string;
    };
    emptyHintTitle: string;
    emptyHintBody: string;
    emptyHintAction: string;
    autoSaveReady: string;
    quickStats: {
      teachersCount: string;
      examDaysCount: string;
      hallsAndProctors: string;
      perHallSuffix: string;
      balanceCount: string;
      conflictsCount: string;
    };
    actions: {
      generateSchedule: string;
      regenerateSchedule: string;
      clearAssignments: string;
      printSchedule: string;
      printSelectedDay: string;
      exportPng: string;
      exportingPng: string;
      exportPdf: string;
      exportingPdf: string;
      exportExcel: string;
      exportCsv: string;
      resetAll: string;
      resetConfirmTitle: string;
      resetConfirmBody: string;
    };
    warningsTitle: string;
    conflictsTitle: string;
    andMoreConflicts: string;
    printSection: {
      scheduleTitlePrefix: string;
      directorateFallback: string;
      schoolFallback: string;
      academicYearPrefix: string;
      dayCol: string;
      dateCol: string;
      timeCol: string;
      unassignedSlot: string;
      emptyOption: string;
      absentBadge: string;
      absentSuffix: string;
      duplicateAlert: string;
      signatureFooter: string;
      principalSignature: string;
      committeeSignature: string;
      notesLabel: string;
      paperSizeLabel: string;
      scopeLabel: string;
      allDaysOption: string;
      singleDayBadgePrefix: string;
      fitOnePageBadge: string;
      noRepeatInHallLabel: string;
      repeatInHallSuffix: string;
    };
    teachersTab: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      namePlaceholder: string;
      specialtyPlaceholder: string;
      maxShiftsPlaceholder: string;
      reducedDutyLabel: string;
      addTeacher: string;
      addModalTitle: string;
      editModalTitle: string;
      bulkTitle: string;
      bulkHint: string;
      bulkPlaceholder: string;
      bulkSubmit: string;
      colIndex: string;
      colName: string;
      colSpecialty: string;
      colDutyType: string;
      colMaxShifts: string;
      colAbsentDays: string;
      colAssignedCount: string;
      colActions: string;
      regularDuty: string;
      reducedDuty: string;
      noLimit: string;
      selectAbsentDays: string;
      noTeachersFound: string;
      deleteTeacher: string;
    };
    setupTab: {
      headerCardTitle: string;
      directorateLabel: string;
      schoolLabel: string;
      examTypeLabel: string;
      academicYearLabel: string;
      principalLabel: string;
      footerNoteLabel: string;
      logoLabel: string;
      hallsCardTitle: string;
      proctorsPerHallLabel: string;
      hallNamePlaceholder: string;
      addHall: string;
      removeHall: string;
      daysCardTitle: string;
      startDateLabel: string;
      daysCountLabel: string;
      skipFridayLabel: string;
      generateDaysBtn: string;
      addSingleDay: string;
      dayTitlePlaceholder: string;
      sessionPlaceholder: string;
      offDayToggle: string;
    };
    statsTab: {
      title: string;
      subtitle: string;
      colTeacher: string;
      colSpecialty: string;
      colStatus: string;
      colAssigned: string;
      colShare: string;
      reducedTag: string;
      regularTag: string;
      noData: string;
    };
    toasts: {
      generatedOk: string;
      generatedWithWarnings: string;
      clearedOk: string;
      pngOk: string;
      pngErr: string;
      pdfOk: string;
      pdfErr: string;
      excelOk: string;
      csvOk: string;
      resetOk: string;
      teacherAdded: string;
      teachersBulkAdded: string;
      daysGenerated: string;
      copiedHint: string;
    };
    algorithm: {
      unfilledWarning: string;
      absentConflict: string;
      doubleBookedConflict: string;
      overLimitConflict: string;
      repeatHallConflict: string;
      repeatHallWarning: string;
      fallbackTeacher: string;
    };
    exports: {
      csvFileName: string;
      excelFileName: string;
      pngFileName: string;
      pdfFileName: string;
      csvHeaders: {
        day: string;
        date: string;
        session: string;
      };
      academicYearPrefix: string;
      principalPrefix: string;
      unassigned: string;
      empty: string;
    };
  };
  examSchedule: {
    presetsCardTitle: string;
    presets: {
      basic: string;
      highschool: string;
      university: string;
    };
    actions: {
      print: string;
      exportPng: string;
      exportingPng: string;
      exportPdf: string;
      exportingPdf: string;
      reset: string;
      resetConfirmTitle: string;
      resetConfirmBody: string;
      addRow: string;
      addColumn: string;
      addGuideline: string;
      applyReadyGuidelines: string;
      clearGuidelines: string;
    };
    sections: {
      design: string;
      header: string;
      table: string;
      guidelines: string;
      layout: string;
    };
    design: {
      themePresetsLabel: string;
      layoutStylesLabel: string;
      customColorsToggle: string;
      customColors: {
        headerBg: string;
        headerText: string;
        columnBg: string;
        columnText: string;
        evenRowBg: string;
        oddRowBg: string;
        textColor: string;
        borderColor: string;
        accentColor: string;
      };
      fontSize: string;
      frameStyle: string;
      frameClassic: string;
      frameModern: string;
      frameMinimal: string;
      headerRibbonLabel: string;
      logoConfig: string;
      showLogo: string;
      logoPosition: string;
      logoRight: string;
      logoCenter: string;
      logoBoth: string;
      logoSize: string;
      watermarkLabel: string;
      showWatermark: string;
      watermarkText: string;
    };
    headerFields: {
      countryOrMinistry: string;
      directorate: string;
      schoolName: string;
      scheduleTitle: string;
      examTerm: string;
      academicYear: string;
      examTimeLabel: string;
      hallNoteLabel: string;
    };
    tableEditor: {
      columnsTitle: string;
      rowsTitle: string;
      colNamePlaceholder: string;
      colTypeGrade: string;
      colTypeNote: string;
      showDayCol: string;
      showDateCol: string;
      dayColTitle: string;
      dateColTitle: string;
      dayNamePlaceholder: string;
      offDayLabel: string;
      offDayTextPlaceholder: string;
      subjectPlaceholder: string;
      rowColorLabel: string;
      colColorLabel: string;
      duplicateRow: string;
    };
    guidelinesFields: {
      sectionTitle: string;
      guidelinesTitleLabel: string;
      guidelinePlaceholder: string;
      footerRightLabel: string;
      footerLeftLabel: string;
      stampLabel: string;
      showStamp: string;
      stampTextLabel: string;
    };
    layoutFields: {
      orientation: string;
      rowPadding: string;
      fitSinglePageNote: string;
      overflowWarningTitle: string;
      overflowWarningBody: string;
    };
    sheet: {
      officialLabel: string;
      examTimePrefix: string;
      hallNotePrefix: string;
      offDayFallback: string;
      noSubjectDash: string;
      stampFallback: string;
    };
    toasts: {
      presetApplied: string;
      pngOk: string;
      pngErr: string;
      pdfOk: string;
      pdfErr: string;
      resetOk: string;
      guidelinesApplied: string;
    };
  };
  examForms: {
    formMeta: Record<
      'audit' | 'booklet-proctor' | 'booklet-teacher' | 'absences' | 'daily-handover' | 'questions' | 'cover',
      {
        letter: string;
        shortTitle: string;
        fullTitle: string;
        subtitle: string;
        badgeLabel: string;
      }
    >;
    cycles: [string, string, string, string];
    themeLabels: {
      'navy-gold': string;
      'lapis-slate': string;
      'emerald-official': string;
      'royal-purple': string;
      'formal-bw': string;
    };
    actions: {
      printCurrent: string;
      printAllPages: string;
      exportPng: string;
      exportingPng: string;
      exportPdf: string;
      exportingPdf: string;
      resetForms: string;
      resetConfirmTitle: string;
      resetConfirmBody: string;
      addRow: string;
      syncFromSchedule: string;
      syncFromProctoring: string;
      addMember: string;
      addPage: string;
      removePage: string;
      syncAllHalls: string;
      applyHall1ToAll: string;
      resetPageCustomization: string;
    };
    panes: {
      formContent: string;
      officialHeader: string;
      designAndColors: string;
    };
    mobileView: {
      editor: string;
      preview: string;
    };
    headerEditor: {
      directorate: string;
      schoolName: string;
      academicYear: string;
      examCycle: string;
      principalName: string;
      committeeChairName: string;
      subHeaderNote: string;
      customTitleLabel: string;
      customTitlePlaceholder: string;
      logoTitle: string;
      showLogo: string;
      logoPosition: string;
      logoRight: string;
      logoCenter: string;
      logoBoth: string;
      logoSize: string;
    };
    designEditor: {
      themeLabel: string;
      orientationLabel: string;
      fontSizeLabel: string;
      rowPaddingLabel: string;
      blankSpaceLabel: string;
      customColorsTitle: string;
      useCustomColors: string;
      headerBg: string;
      headerText: string;
      colHeaderBg: string;
      colHeaderText: string;
      evenRowBg: string;
      oddRowBg: string;
      textColor: string;
      borderColor: string;
      accentColor: string;
      columnColorsTitle: string;
      rowColorsTitle: string;
      clearColors: string;
    };
    forms: {
      audit: {
        chairLabel: string;
        membersLabel: string;
        memberPlaceholder: string;
        noteLabel: string;
        fields: {
          subject: string;
          gradeLevel: string;
          auditorTeacher: string;
          wrongQuestion: string;
          wrongScore: string;
          correctedScore: string;
          errorType: string;
          auditorSign: string;
        };
      };
      bookletProctor: {
        noteLabel: string;
        fields: {
          subjectTeacherName: string;
          subject: string;
          grade: string;
          givenBookletCount: string;
          receiveDate: string;
          receiverSign: string;
          giverCommitteeName: string;
          giverCommitteeSign: string;
          returnedBookletCount: string;
          returnDate: string;
          returnReceiverSign: string;
        };
      };
      bookletTeacher: {
        noteLabel: string;
        fields: {
          teacherName: string;
          subject: string;
          gradeStage: string;
          bookletCount: string;
          givenDateTime: string;
          teacherSign: string;
          returnDateTime: string;
          returnedCount: string;
          absentStudentCount: string;
          committeeSign: string;
        };
      };
      absences: {
        hallPagesTitle: string;
        printModeSingle: string;
        printModeAll: string;
        mirrorHall1Toggle: string;
        mirrorHall1Hint: string;
        hallGradesTitle: string;
        hallGradesHint: string;
        clickGradeHint: string;
        addCustomGradePlaceholder: string;
        addCustomGradeBtn: string;
        applyScheduleSubjectsBtn: string;
        committeeRepLabel: string;
        noteLabel: string;
        sectorNameLabel: string;
        customizedBadge: string;
        fields: {
          sectorOrHall: string;
          studentFullName: string;
          gradeSection: string;
          subject: string;
          examDate: string;
          absenceReason: string;
          sectorProctor: string;
          signature: string;
        };
        sheet: {
          hallBadgePrefix: string;
          gradesTagPrefix: string;
          repLabel: string;
        };
      };
      dailyHandover: {
        dayPagesTitle: string;
        printModeSingle: string;
        printModeAll: string;
        dayNameLabel: string;
        dateLabel: string;
        noteLabel: string;
        syncDayBtn: string;
        fields: {
          sector: string;
          subject: string;
          grade: string;
          givenQuestionsAndBooklets: string;
          proctorNameAndSignGive: string;
          absentStudents: string;
          returnedBooklets: string;
          proctorSignReturn: string;
        };
        sheet: {
          dayLabel: string;
          dateLabel: string;
          dateFallback: string;
        };
      };
      questions: {
        receiverLabel: string;
        noteLabel: string;
        fields: {
          subject: string;
          stage: string;
          grade: string;
          questionAuthor: string;
          firstRoundSubmitDate: string;
          secondRoundSubmitDate: string;
          teacherSign: string;
        };
      };
    };
    sheet: {
      recordNoCol: string;
      directoratePrefix: string;
      academicYearPrefix: string;
      committeeMembersTitle: string;
      committeeChairTitle: string;
      principalTitle: string;
      committeeRepTitle: string;
      questionsReceiverTitle: string;
      examCommitteeTitle: string;
      signatureLine: string;
      totalRowsFooter: string;
      autoRecordBadge: string;
      pagesCountBadge: string;
    };
    toasts: {
      syncedFromSchedule: string;
      syncedFromProctoring: string;
      hall1Applied: string;
      pngOk: string;
      pngErr: string;
      pdfOk: string;
      pdfErr: string;
      resetOk: string;
    };
  };
}
