export type LoadType = 'normal' | 'reduced' | 'custom' | 'exempt';

export interface Teacher {
  id: string;
  name: string;
  loadType: LoadType;
  maxDuties?: number;
  unavailableDayIds: string[];
  note: string;
}

export interface ExamHall {
  id: string;
  name: string;
  location?: string;
}

export interface ExamDay {
  id: string;
  dayName: string;
  date: string;
  subject: string;
  session: string;
}

export interface OfficialHeader {
  regionTitle: string;
  ministryTitle: string;
  directorateName: string;
  schoolName: string;
  academicYear: string;
  examType: string;
  principalName: string;
  committeeName: string;
  docNumber: string;
  issueDate: string;
  footerNote: string;
}

/**
 * schedule[dayId][hallId] = array of teacher IDs (or null if unassigned)
 * with length equal to proctorsPerHall
 */
export type ScheduleMap = Record<string, Record<string, (string | null)[]>>;

export type ConflictType =
  | 'duplicate_day'
  | 'unavailable_day'
  | 'exceeds_limit'
  | 'exempt_assigned'
  | 'empty_slot';

export interface CellConflict {
  type: ConflictType;
  dayId: string;
  hallId: string;
  slotIndex: number;
  teacherId: string | null;
  message: string;
}

export interface TeacherAssignmentRecord {
  dayId: string;
  dayName: string;
  date: string;
  subject: string;
  hallId: string;
  hallName: string;
  slotIndex: number;
}

export interface TeacherStats {
  teacher: Teacher;
  totalDuties: number;
  assignments: TeacherAssignmentRecord[];
  uniqueHallsCount: number;
  conflictCount: number;
  status: 'balanced' | 'high' | 'low' | 'exempt' | 'over_limit';
}

export interface PrintSettings {
  orientation: 'landscape' | 'portrait';
  includeStats: boolean;
  includeSignatures: boolean;
}

export interface AppState {
  header: OfficialHeader;
  teachers: Teacher[];
  halls: ExamHall[];
  days: ExamDay[];
  proctorsPerHall: number;
  schedule: ScheduleMap;
  printSettings: PrintSettings;
  lastGeneratedAt: string | null;
}

export type ActiveTab = 'schedule' | 'teachers' | 'settings' | 'stats' | 'examBuilder';
