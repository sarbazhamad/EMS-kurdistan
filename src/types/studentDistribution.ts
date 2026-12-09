import { ExamFormLogoConfig, ExamFormPrintTheme } from './examForms';
import { SheetFontFamily } from '../utils/fontRegistry';

export type DistributionMode = 'interleaved' | 'alphabetical' | 'random';

export type DeskNumberingMode = 'per-hall' | 'continuous';

export type BenchMode = 'single' | 'paired';

export type SeatingPrintView = 'master' | 'per-hall' | 'seat-map';

export type StudentGender = 'unspecified' | 'male' | 'female';

export type HallTargetGroup = 'all' | 'male' | 'female' | 'external';

export type GenderSeparationMode = 'none' | 'separate-in-hall';

export type ExternalPlacementMode = 'auto' | 'front' | 'back';

export interface ManualSeatPin {
  hallId: string;
  slotIndex: number; // 0-based physical seat index inside the hall
}

export interface StudentEntry {
  id: string;
  fullName: string;
  grade: string; // پۆل (e.g., دەیەمی زانستی)
  section: string; // هۆبە (e.g., أ، ب، ١)
  gradeSection: string; // Combined display label
  gender?: StudentGender; // کوڕ / کچ / دیارینەکراو
  isExternal?: boolean; // قوتابی دەرەکی
}

export interface HallSeatingConfig {
  id: string;
  name: string;
  rows: number; // ژمارەی ڕیزەکان لە ناو هۆڵدا
  columns: number; // ژمارەی ستوونەکان لە ناو هۆڵدا
  capacity: number; // توانای هەڵگرتنی قوتابی (جیاواز بۆ هەر هۆڵێک)
  targetGroup?: HallTargetGroup; // هەمووان / کوڕان / کچان / دەرەکی
}

export interface StudentDistributionHeader {
  directorate: string;
  schoolName: string;
  academicYear: string;
  examType: string;
  principalName: string;
  committeeNote: string;
}

export interface StudentDistributionState {
  header: StudentDistributionHeader;
  halls: HallSeatingConfig[];
  students: StudentEntry[];
  distributionMode: DistributionMode;
  deskNumberingMode: DeskNumberingMode;
  benchMode: BenchMode;
  avoidAdjacentSameGrade: boolean;
  genderSeparationMode: GenderSeparationMode;
  externalPlacementMode: ExternalPlacementMode;
  manualSeatAssignments: Record<string, ManualSeatPin>;
  shuffleSeed: number;
  printView: SeatingPrintView;
  orientation: 'portrait' | 'landscape';
  printTheme: ExamFormPrintTheme;
  fontFamily: SheetFontFamily;
  fontSize: number;
  rowsPerPage: number;
  showHallSummaryInPrint: boolean;
  logo?: ExamFormLogoConfig;
}

export interface AssignedSeat {
  globalIndex: number;
  hallId: string;
  hallName: string;
  slotIndex: number; // 0-based physical seat slot inside hall
  hallSeatIndex: number; // 1-based position inside the hall
  deskNumber: number; // Displayed desk number (per-hall or continuous)
  benchNumber: number; // 1-based desk/bench unit index inside hall
  rowNumber: number; // 1-based physical row inside hall
  columnNumber: number; // 1-based physical column inside hall
  seatSide?: 'A' | 'B';
  student: StudentEntry;
  hasSameGradePrev: boolean;
  isPinned?: boolean;
}

export interface HallGradeCount {
  grade: string;
  count: number;
}

export interface HallAssignmentSummary {
  hallId: string;
  hallName: string;
  targetGroup: HallTargetGroup;
  capacity: number;
  rows: number;
  columns: number;
  assignedCount: number;
  maleCount: number;
  femaleCount: number;
  externalCount: number;
  remainingSeats: number;
  gradeBreakdown: HallGradeCount[];
  adjacentConflicts: number;
  benchConflicts: number;
  seats: AssignedSeat[];
}

export interface StudentDistributionResult {
  totalStudents: number;
  totalCapacity: number;
  assignedCount: number;
  assignedSeats: AssignedSeat[];
  hallSummaries: HallAssignmentSummary[];
  overflowStudents: StudentEntry[];
  gradeTotals: HallGradeCount[];
  sectionTotals: HallGradeCount[];
  totalAdjacentConflicts: number;
  totalBenchConflicts: number;
  pinnedCount: number;
  duplicateNameKeys: Set<string>;
  duplicateCount: number;
}
