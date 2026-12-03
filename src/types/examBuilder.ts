export type EducationStageId = 'primary' | 'highschool' | 'university';

export type SheetThemeId = 'navy' | 'minimal' | 'academic';

export type SheetOrientation = 'portrait' | 'landscape';

export type LogoPosition = 'right' | 'center' | 'both';

export type GuidelineListStyle = 'numbered' | 'bulleted';

export interface GradeColumn {
  id: string;
  label: string;
}

export interface ExamScheduleHeader {
  directorateSubtitle: string;
  institutionName: string;
  examTitle: string;
  academicYear: string;
  stageLabel: string;
  showLogo: boolean;
  logoDataUrl: string | null;
  logoPosition: LogoPosition;
  logoSize: number;
}

export interface ExamScheduleRow {
  id: string;
  date: string; // YYYY-MM-DD or custom Kurdish text
  dayName: string;
  /** Map of gradeColumn.id -> subject name for that grade/stage on this day */
  subjectsByGrade: Record<string, string>;
  extraNote: string;
  /** Legacy field preserved strictly for migrating older saved JSON/localStorage */
  subject?: string;
}

export interface ExamGuidelineItem {
  id: string;
  text: string;
}

export interface ExamSignatureConfig {
  showSignatures: boolean;
  rightRole: string;
  rightName: string;
  leftRole: string;
  leftName: string;
}

export interface ExamSheetAppearance {
  theme: SheetThemeId;
  orientation: SheetOrientation;
  fontScale: number; // 0.85 to 1.15
  rowPadding: number; // 4 to 14 (px)
}

export interface ExamBuilderState {
  stagePreset: EducationStageId;
  header: ExamScheduleHeader;
  gradeColumns: GradeColumn[];
  showExtraColumn: boolean;
  extraColumnTitle: string;
  rows: ExamScheduleRow[];
  showGuidelines: boolean;
  guidelinesTitle: string;
  guidelinesStyle: GuidelineListStyle;
  guidelines: ExamGuidelineItem[];
  signatures: ExamSignatureConfig;
  appearance: ExamSheetAppearance;
}
