import { SheetFontFamily } from '../utils/fontRegistry';

export type ExamFormId =
  | 'audit'
  | 'booklet-proctor'
  | 'booklet-teacher'
  | 'absences'
  | 'daily-handover'
  | 'questions'
  | 'cover';

export type ExamFormCycle = string;

export type ExamFormPrintTheme =
  | 'navy-gold'
  | 'lapis-slate'
  | 'emerald-official'
  | 'royal-purple'
  | 'formal-bw';

export type ExamFormLogoPosition = 'right' | 'center' | 'both';

export interface ExamFormLogoConfig {
  dataUrl: string | null;
  show: boolean;
  position: ExamFormLogoPosition;
  size: number;
}

export interface ExamFormColorSettings {
  useCustomColors: boolean;
  headerBg: string;
  headerText: string;
  columnHeaderBg: string;
  columnHeaderText: string;
  evenRowBg: string;
  oddRowBg: string;
  rowTextColor: string;
  borderColor: string;
  accentColor: string;
  columnColors: Partial<Record<ExamFormId, Record<number, string>>>;
  rowColors: Partial<Record<ExamFormId, Record<string, string>>>;
}

export interface ExamFormOfficialHeader {
  directorate: string;
  schoolName: string;
  academicYear: string;
  examCycle: ExamFormCycle;
  principalName: string;
  committeeChairName: string;
  subHeaderNote: string;
}

/* أ. تۆماری لیژنەی ووردبینی */
export interface AuditRecordRow {
  id: string;
  subject: string;
  gradeLevel: string;
  auditorTeacher: string;
  wrongQuestion: string;
  wrongScore: string;
  correctedScore: string;
  errorType: string;
  auditorSign: string;
}

/* ب. تۆماری وەرگرتن و پێدانی تیانووس بە مامۆستای بابەت لەلایەن لیژنەی ووردبینی */
export interface BookletProctorRow {
  id: string;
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
}

/* ج. تۆماری وەرگرتن و پێدانی تیانووس بە مامۆستای بابەت */
export interface BookletTeacherRow {
  id: string;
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
}

/* د. تۆماری خوێندکارانی نەهاتووی کەرتەکان (لاپەڕەیەک بۆ یەک هۆڵ/کەرت) */
export interface SectorAbsenceRow {
  id: string;
  sectorOrHall: string;
  studentFullName: string;
  gradeSection: string;
  subject: string;
  examDate: string;
  absenceReason: string;
  sectorProctor: string;
  signature: string;
}

export interface SectorAbsencePage {
  id: string;
  sectorOrHall: string;
  rows: SectorAbsenceRow[];
  note?: string;
  customized?: boolean;
}

/* هـ. فۆڕمی پێدان و وەرگرتنەوەی تیانووسی تاقیکردنەوەکان (لاپەڕەیەک بۆ یەک ڕۆژ) */
export interface DailyHandoverRow {
  id: string;
  sector: string;
  subject: string;
  grade: string;
  givenQuestionsAndBooklets: string;
  proctorNameAndSignGive: string;
  absentStudents: string;
  returnedBooklets: string;
  proctorSignReturn: string;
}

export interface DailyHandoverPage {
  id: string;
  dayName: string;
  date: string;
  rows: DailyHandoverRow[];
  note: string;
}

/* و. تۆماری وەرگرتنی پرسیارەکانی خولی یەکەم و خولی دووەم */
export interface QuestionsReceiptRow {
  id: string;
  subject: string;
  stage: string;
  grade: string;
  questionAuthor: string;
  firstRoundSubmitDate: string;
  secondRoundSubmitDate: string;
  teacherSign: string;
}

/* ز. بەرگی فۆڕمەکان */
export type CoverBorderStyle = 'double-classic' | 'single' | 'none';
export type CoverLogoPlacement = 'top' | 'above-title' | 'corners';

export interface CoverPageConfig {
  ministry: string;
  generalDirectorate: string;
  directorate: string;
  schoolName: string;
  formName: string;
  subtitle: string;
  academicYear: string;
  footerNote: string;
  logoDataUrl: string | null;
  showLogo: boolean;
  logoSize: number;
  logoPlacement: CoverLogoPlacement;
  borderStyle: CoverBorderStyle;
  accentColor: string;
}

export interface ExamFormsState {
  activeForm: ExamFormId;
  printTheme: ExamFormPrintTheme;
  orientation: 'landscape' | 'portrait';
  fontSize: number;
  fontFamily?: SheetFontFamily;
  rowPadding: number;
  minBlankWriteHeight: number;
  rowsPerPage?: number;
  header: ExamFormOfficialHeader;
  customTitles?: Partial<Record<ExamFormId, string>>;
  logo: ExamFormLogoConfig;
  colorSettings: ExamFormColorSettings;

  audit: {
    rows: AuditRecordRow[];
    chairName: string;
    members: string[];
    note: string;
  };

  bookletProctor: {
    noAutoDateMigrated?: boolean;
    rows: BookletProctorRow[];
    note: string;
  };

  bookletTeacher: {
    rows: BookletTeacherRow[];
    note: string;
  };

  absences: {
    activePageId: string;
    printAllPages: boolean;
    pageScopeMode?: 'single' | 'selected' | 'all';
    selectedPageIds?: string[];
    combineAllHallsOnOnePage?: boolean;
    mirrorFromFirstHall?: boolean;
    noAutoDateMigrated?: boolean;
    scheduleDateRestoredMigrated?: boolean;
    pages: SectorAbsencePage[];
    rows: SectorAbsenceRow[];
    hallGrades?: Record<string, string[]>;
    committeeRepName: string;
    note: string;
  };

  dailyHandover: {
    activePageId: string;
    printAllPages: boolean;
    pageScopeMode?: 'single' | 'selected' | 'all';
    selectedPageIds?: string[];
    pages: DailyHandoverPage[];
  };

  questions: {
    rows: QuestionsReceiptRow[];
    receiverCommitteeName: string;
    note: string;
  };

  cover: CoverPageConfig;
}
