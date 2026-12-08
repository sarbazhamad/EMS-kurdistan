export type StagePresetId = 'basic' | 'highschool' | 'university';

export type ScheduleThemeId =
  | 'modern-navy'
  | 'royal-emerald'
  | 'burgundy-prestige'
  | 'imperial-indigo'
  | 'slate-charcoal'
  | 'soft-academic'
  | 'amber-warm'
  | 'clean-minimal';

export type ScheduleDesignLayout =
  | 'classic-official'
  | 'royal-frame'
  | 'modern-card'
  | 'minimal-executive'
  | 'ribbon-banner'
  | 'split-badge';

export type PageFrameStyle = 'none' | 'simple' | 'double' | 'ornate';

export type TableStyleMode = 'classic' | 'rounded' | 'horizontal-lines';

import type { SheetFontFamily } from '../utils/fontRegistry';

export type { SheetFontFamily };

export type LogoPosition = 'right' | 'center' | 'both';

export interface CustomScheduleColors {
  primary: string;
  accent: string;
  headerText: string;
  titleAccent: string;
  zebraBg: string;
  borderColor: string;
  pageBg: string;
  textColor: string;
}

export interface ScheduleDesignOptions {
  layout: ScheduleDesignLayout;
  frameStyle: PageFrameStyle;
  tableStyle: TableStyleMode;
  fontFamily: SheetFontFamily;
  headerGradient: boolean;
  headerPattern: boolean;
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  showStampBox: boolean;
  isCustomColor: boolean;
  colors: CustomScheduleColors;
}

export interface GradeColumn {
  id: string;
  label: string;
}

export interface ExamScheduleRow {
  id: string;
  dayName: string;
  date: string;
  /** Map from GradeColumn.id to subject string */
  subjects: Record<string, string>;
  optionalNote: string;
  isOff?: boolean;
}

export interface ExamScheduleHeader {
  directorate: string;
  institutionName: string;
  examTitle: string;
  academicYear: string;
  stageLabel: string;
  examTimeBadge?: string;
}

export interface ExamLogoConfig {
  dataUrl: string | null;
  show: boolean;
  position: LogoPosition;
  size: number;
}

export interface ExamGuidelinesConfig {
  show: boolean;
  title: string;
  items: string[];
}

export interface ExamSignaturesConfig {
  show: boolean;
  committeeChairLabel: string;
  committeeChairName: string;
  directorLabel: string;
  directorName: string;
}

export interface ExamScheduleState {
  activePreset: StagePresetId;
  header: ExamScheduleHeader;
  logo: ExamLogoConfig;
  gradeColumns: GradeColumn[];
  rows: ExamScheduleRow[];
  showOptionalColumn: boolean;
  optionalColumnTitle: string;
  guidelines: ExamGuidelinesConfig;
  signatures: ExamSignaturesConfig;
  theme: ScheduleThemeId;
  design?: ScheduleDesignOptions;
  orientation: 'portrait' | 'landscape';
  fontSize: number;
  rowPadding: number;
}
