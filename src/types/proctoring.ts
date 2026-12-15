import { SheetFontFamily } from '../utils/fontRegistry';
import { ExamLogoConfig } from './examSchedule';

export interface ProctoringHeader {
  directorate: string;
  schoolName: string;
  principalName: string;
  academicYear: string;
  examType: string;
  footerNote: string;
}

export interface Teacher {
  id: string;
  name: string;
  absentDayIds: string[];
  reducedDuty: boolean;
  maxShifts?: number;
  note?: string;
}

export interface ExamDay {
  id: string;
  title: string;
  date: string;
  session: string;
  subjectNote?: string;
  isOff?: boolean;
}

export interface ExamHall {
  id: string;
  name: string;
  grades?: string[];
}

/**
 * schedule[dayId][hallId] = array of teacherIds (length === proctorsPerHall)
 * Empty string '' indicates an unassigned slot.
 */
export type ProctoringAssignments = Record<string, Record<string, string[]>>;

export interface ProctoringState {
  header: ProctoringHeader;
  teachers: Teacher[];
  days: ExamDay[];
  halls: ExamHall[];
  proctorsPerHall: number;
  assignments: ProctoringAssignments;
  orientation: 'landscape' | 'portrait';
  paperSize?: 'A4' | 'A3';
  noRepeatInSameHall?: boolean;
  fontFamily?: SheetFontFamily;
  fontSize?: number;
  rowPadding?: number;
  sheetScale?: number;
  logo?: ExamLogoConfig;
}

export type ConflictType = 'double-booked' | 'absent-day' | 'over-limit' | 'repeat-hall';

export interface ScheduleConflict {
  dayId: string;
  hallId: string;
  slotIndex: number;
  teacherId: string;
  type: ConflictType;
  message: string;
}

export interface ScheduleAnalysis {
  countsByTeacherId: Record<string, number>;
  conflicts: ScheduleConflict[];
  unfilledSlots: number;
  totalSlots: number;
  minCount: number;
  maxCount: number;
}
