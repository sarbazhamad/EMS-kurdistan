import { ProctoringState, ScheduleAnalysis } from './proctoring';
import { StudentSeatingState } from './studentSeating';

export interface ProctoringSolverOptions {
  resolveAbsent: boolean;
  resolveDoubleBooked: boolean;
  resolveOverLimit: boolean;
  resolveRepeatHall: boolean;
  fillEmptySlots: boolean;
  rebalanceWorkload: boolean;
}

export type ProctoringResolutionStrategy =
  | 'direct-fill'
  | 'cross-hall-swap'
  | 'two-hop-relocation'
  | 'workload-rebalance'
  | 'cleared-invalid';

export interface ProctoringSolverChange {
  id: string;
  dayId: string;
  dayLabel: string;
  dayDate: string;
  hallId: string;
  hallLabel: string;
  slotIndex: number;
  previousTeacherId: string;
  previousTeacherName: string;
  nextTeacherId: string;
  nextTeacherName: string;
  strategy: ProctoringResolutionStrategy;
  reason: string;
}

export interface ProctoringSolverResult {
  beforeState: ProctoringState;
  afterState: ProctoringState;
  beforeAnalysis: ScheduleAnalysis;
  afterAnalysis: ScheduleAnalysis;
  changes: ProctoringSolverChange[];
  conflictsResolvedCount: number;
  slotsFilledCount: number;
  remainingConflictsCount: number;
}

export interface SeatingSolverOptions {
  avoidSameGradeAdjacent: boolean;
  preferDifferentBranch: boolean;
  minimizeDiagonalSameGrade: boolean;
  allowCrossHallMoves: boolean;
  placeUnplacedStudents: boolean;
}

export type SeatingConflictKind =
  | 'same-grade-adjacent'
  | 'same-branch-adjacent'
  | 'diagonal-same-grade'
  | 'duplicate-student'
  | 'disabled-or-invalid-seat'
  | 'unplaced-student';

export interface SeatingConflictItem {
  id: string;
  kind: SeatingConflictKind;
  hallId: string;
  hallName: string;
  slotIndex?: number;
  neighborSlotIndex?: number;
  studentId: string;
  studentName: string;
  studentGrade: string;
  neighborName?: string;
}

export interface SeatingDiagnostics {
  totalSeated: number;
  totalCapacity: number;
  sameGradeAdjacentCount: number;
  sameBranchAdjacentCount: number;
  diagonalSameGradeCount: number;
  duplicateStudentCount: number;
  invalidSeatCount: number;
  unplacedCount: number;
  totalHardConflicts: number;
  byHall: Array<{
    hallId: string;
    hallName: string;
    seated: number;
    capacity: number;
    adjacentConflicts: number;
  }>;
  items: SeatingConflictItem[];
}

export interface SeatingSolverMove {
  id: string;
  studentId: string;
  studentName: string;
  studentGrade: string;
  fromHallName: string;
  fromSlotIndex: number | null;
  toHallName: string;
  toSlotIndex: number;
  moveType: 'placed-unplaced' | 'moved-to-empty' | 'swapped' | 'evacuated-invalid';
}

export interface SeatingSolverResult {
  beforeState: StudentSeatingState;
  afterState: StudentSeatingState;
  beforeDiagnostics: SeatingDiagnostics;
  afterDiagnostics: SeatingDiagnostics;
  moves: SeatingSolverMove[];
  conflictsResolvedCount: number;
  studentsPlacedCount: number;
}

export interface SolverRollbackEntry {
  id: string;
  domain: 'proctoring' | 'seating';
  createdAt: string;
  summary: string;
  proctoringState?: ProctoringState;
  seatingState?: StudentSeatingState;
}
