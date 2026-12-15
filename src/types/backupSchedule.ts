import { ExamScheduleState } from './examSchedule';
import { ProctoringState } from './proctoring';
import { SheetFontFamily } from '../utils/fontRegistry';

export type SubstitutionStatus = 'planned' | 'applied';

export interface SubstitutionEntry {
  id: string;
  dayId: string;
  hallId: string;
  slotIndex: number;
  absentTeacherId: string;
  absentTeacherName: string;
  substituteTeacherId: string;
  substituteTeacherName: string;
  reason: string;
  status: SubstitutionStatus;
  updatedAt: string;
}

export type ExamContingencyStatus = 'standby' | 'applied';

export interface ExamContingencyOverride {
  id: string;
  examRowId: string;
  originalDayName: string;
  originalDate: string;
  backupDate: string;
  backupDayName: string;
  gradeId: string;
  gradeLabel: string;
  subject: string;
  backupSupervisorId: string;
  backupSupervisorName: string;
  reason: string;
  status: ExamContingencyStatus;
  updatedAt: string;
}

export interface ScheduleBackupSnapshot {
  id: string;
  label: string;
  reason: string;
  createdAt: string;
  teacherCount: number;
  dayCount: number;
  hallCount: number;
  examRowCount: number;
  proctoringState: ProctoringState | null;
  examScheduleState: ExamScheduleState | null;
}

export interface BackupManagerState {
  reservesByDay: Record<string, string[]>;
  reserveCountPerDay: number;
  substitutions: SubstitutionEntry[];
  examContingencies: ExamContingencyOverride[];
  snapshots: ScheduleBackupSnapshot[];
  paperSize: 'A4' | 'A3';
  orientation: 'landscape' | 'portrait';
  fontSize?: number;
  fontFamily?: SheetFontFamily;
  sheetTitle?: string;
  footerNote?: string;
}

export interface AbsenceImpactItem {
  key: string;
  dayId: string;
  dayTitle: string;
  dayDate: string;
  session: string;
  hallId: string;
  hallName: string;
  slotIndex: number;
  absentTeacherId: string;
  absentTeacherName: string;
  impactType: 'absent-teacher' | 'empty-slot';
}

export interface SubstituteCandidate {
  teacherId: string;
  teacherName: string;
  currentShifts: number;
  maxShifts?: number;
  reducedDuty: boolean;
  isDesignatedReserve: boolean;
  reserveOrder: number; // 0-based index if designated reserve, -1 otherwise
  sameHallRepeat: boolean;
  alreadyAssignedToday: boolean;
  tier: 1 | 2 | 3 | 4; // 1 = Free Designated Reserve, 2 = Free Eligible Teacher, 3 = Free Repeat/Reduced, 4 = Double-shift Fallback
}
