import { ExamFormLogoConfig, ExamFormPrintTheme } from './examForms';
import { SheetFontFamily } from '../utils/fontRegistry';

export type SeatingDistributionMode = 'sequential' | 'random';

export type SeatingDoorPosition = 'right' | 'center' | 'left' | 'none';

export type SeatingHallScopeMode = 'single' | 'selected' | 'all';

export interface SeatingStudent {
  id: string;
  fullName: string;
  grade: string; // قۆناغ / پۆل (e.g., دەیەم، یازدەیەم، دوازدەیەم)
  branch: string; // لق / هۆبە (e.g., زانستی - أ، وێژەیی - ب)
}

export interface SeatingHall {
  id: string;
  name: string;
  rows: number;
  columns: number;
  doorPosition?: SeatingDoorPosition;
  disabledSlots?: number[];
}

export interface SeatingHeaderConfig {
  directorate: string;
  schoolName: string;
  examCycle: string;
  academicYear: string;
  principalName: string;
  committeeChairName: string;
  subHeaderNote: string;
}

export interface SeatingColorSettings {
  useCustomColors: boolean;
  headerBg: string;
  headerText: string;
  columnHeaderBg: string;
  columnHeaderText: string;
  cellBg: string;
  emptyCellBg: string;
  cellTextColor: string;
  borderColor: string;
  accentColor: string;
}

/**
 * Keyed by `${hallId}::${slotIndex}` -> studentId.
 * Guarantees each seat holds at most one student and enables strict zero-duplicate checks.
 */
export type SeatingPlacements = Record<string, string>;

export interface StudentSeatingState {
  students: SeatingStudent[];
  halls: SeatingHall[];
  placements: SeatingPlacements;
  activeHallId: string;
  printAllHalls: boolean;
  hallSelectionMode?: SeatingHallScopeMode;
  selectedHallIds?: string[];
  avoidSameGradeAdjacent: boolean;
  continuousDeskNumbering: boolean;
  colorByGrade?: boolean;
  printTheme: ExamFormPrintTheme;
  paperSize: 'a4' | 'a3';
  orientation: 'landscape' | 'portrait';
  fontSize: number;
  fontFamily?: SheetFontFamily;
  cellPadding: number;
  header: SeatingHeaderConfig;
  logo: ExamFormLogoConfig;
  colorSettings: SeatingColorSettings;
}

export interface HallStageBreakdown {
  grade: string;
  count: number;
  branches: Array<{ branch: string; count: number }>;
}

export interface HallComputedSummary {
  hallId: string;
  hallName: string;
  rows: number;
  columns: number;
  capacity: number;
  seatedCount: number;
  emptyCount: number;
  adjacentConflicts: number;
  stageBreakdown: HallStageBreakdown[];
}
