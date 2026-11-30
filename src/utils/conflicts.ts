import {
  CellConflict,
  ExamDay,
  ExamHall,
  ScheduleMap,
  Teacher,
  TeacherAssignmentRecord,
  TeacherStats,
} from '../types/schedule';
import { toKurdishDigits } from './kurdishNumbers';

export interface ScheduleAudit {
  conflicts: CellConflict[];
  cellConflictMap: Map<string, CellConflict[]>;
  teacherStats: TeacherStats[];
  totalSlots: number;
  filledSlots: number;
  emptySlots: number;
  hardConflictCount: number;
  normalAverage: number;
  normalMin: number;
  normalMax: number;
  fairnessSpread: number;
}

export function getCellKey(dayId: string, hallId: string, slotIndex: number): string {
  return `${dayId}::${hallId}::${slotIndex}`;
}

export function auditSchedule(
  schedule: ScheduleMap,
  teachers: Teacher[],
  halls: ExamHall[],
  days: ExamDay[],
  proctorsPerHall: number
): ScheduleAudit {
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));
  const conflicts: CellConflict[] = [];
  const cellConflictMap = new Map<string, CellConflict[]>();

  const assignmentsByTeacher = new Map<string, TeacherAssignmentRecord[]>();
  const conflictsByTeacher = new Map<string, number>();

  for (const t of teachers) {
    assignmentsByTeacher.set(t.id, []);
    conflictsByTeacher.set(t.id, 0);
  }

  const pushConflict = (conflict: CellConflict) => {
    conflicts.push(conflict);
    const key = getCellKey(conflict.dayId, conflict.hallId, conflict.slotIndex);
    const existing = cellConflictMap.get(key) ?? [];
    existing.push(conflict);
    cellConflictMap.set(key, existing);

    if (conflict.teacherId) {
      conflictsByTeacher.set(
        conflict.teacherId,
        (conflictsByTeacher.get(conflict.teacherId) ?? 0) + 1
      );
    }
  };

  let totalSlots = 0;
  let filledSlots = 0;
  let emptySlots = 0;

  for (const day of days) {
    // Track all occurrences of each teacher on this day for duplicate detection
    const dayOccurrences = new Map<
      string,
      Array<{ hallId: string; hallName: string; slotIndex: number }>
    >();

    for (const hall of halls) {
      const slots = schedule[day.id]?.[hall.id] ?? [];

      for (let slotIndex = 0; slotIndex < proctorsPerHall; slotIndex++) {
        totalSlots++;
        const teacherId = slots[slotIndex] ?? null;

        if (!teacherId || !teacherMap.has(teacherId)) {
          emptySlots++;
          pushConflict({
            type: 'empty_slot',
            dayId: day.id,
            hallId: hall.id,
            slotIndex,
            teacherId: null,
            message: `شوێنی چاودێر لە ${hall.name} (${day.dayName} - ${day.subject}) بەتاڵە`,
          });
          continue;
        }

        filledSlots++;
        const teacher = teacherMap.get(teacherId)!;

        // Record teacher assignment
        assignmentsByTeacher.get(teacherId)?.push({
          dayId: day.id,
          dayName: day.dayName,
          date: day.date,
          subject: day.subject,
          hallId: hall.id,
          hallName: hall.name,
          slotIndex,
        });

        // Track occurrence on this day
        const occ = dayOccurrences.get(teacherId) ?? [];
        occ.push({ hallId: hall.id, hallName: hall.name, slotIndex });
        dayOccurrences.set(teacherId, occ);

        // Check leave/unavailability
        if (teacher.unavailableDayIds.includes(day.id)) {
          pushConflict({
            type: 'unavailable_day',
            dayId: day.id,
            hallId: hall.id,
            slotIndex,
            teacherId,
            message: `${teacher.name} لە ڕۆژی ${day.dayName} (${day.date}) مۆڵەت/نەبوونی تۆمارکراوە`,
          });
        }

        // Check exempt status
        if (teacher.loadType === 'exempt') {
          pushConflict({
            type: 'exempt_assigned',
            dayId: day.id,
            hallId: hall.id,
            slotIndex,
            teacherId,
            message: `${teacher.name} لە چاودێری بەخشراوە بەڵام لە ${hall.name} دانراوە`,
          });
        }
      }
    }

    // Flag same-day duplicate assignments across halls or within same hall
    for (const [teacherId, occurrences] of dayOccurrences.entries()) {
      if (occurrences.length > 1) {
        const teacher = teacherMap.get(teacherId)!;
        const hallNames = occurrences.map((o) => o.hallName).join(' و ');
        for (const occ of occurrences) {
          pushConflict({
            type: 'duplicate_day',
            dayId: day.id,
            hallId: occ.hallId,
            slotIndex: occ.slotIndex,
            teacherId,
            message: `بەرکەوتن: ${teacher.name} لە هەمان ڕۆژ (${day.dayName}) لە زیاتر لە شوێنێک دانراوە (${hallNames})`,
          });
        }
      }
    }
  }

  // Check custom maxDuties limits
  for (const teacher of teachers) {
    if (teacher.loadType === 'custom' && typeof teacher.maxDuties === 'number') {
      const assigned = assignmentsByTeacher.get(teacher.id) ?? [];
      if (assigned.length > teacher.maxDuties) {
        for (const rec of assigned.slice(teacher.maxDuties)) {
          pushConflict({
            type: 'exceeds_limit',
            dayId: rec.dayId,
            hallId: rec.hallId,
            slotIndex: rec.slotIndex,
            teacherId: teacher.id,
            message: `${teacher.name} سنووری چاودێری (${toKurdishDigits(teacher.maxDuties)}) تێپەڕاندووە (${toKurdishDigits(assigned.length)} دانراوە)`,
          });
        }
      }
    }
  }

  // Compute normal teachers statistics
  const normalTeachers = teachers.filter((t) => t.loadType === 'normal');
  const normalCounts = normalTeachers.map(
    (t) => (assignmentsByTeacher.get(t.id) ?? []).length
  );
  const normalAverage =
    normalCounts.length > 0
      ? normalCounts.reduce((a, b) => a + b, 0) / normalCounts.length
      : 0;
  const normalMin = normalCounts.length > 0 ? Math.min(...normalCounts) : 0;
  const normalMax = normalCounts.length > 0 ? Math.max(...normalCounts) : 0;
  const fairnessSpread = normalCounts.length >= 2 ? normalMax - normalMin : 0;

  const teacherStats: TeacherStats[] = teachers.map((teacher) => {
    const assignments = assignmentsByTeacher.get(teacher.id) ?? [];
    const totalDuties = assignments.length;
    const uniqueHallsCount = new Set(assignments.map((a) => a.hallId)).size;
    const conflictCount = conflictsByTeacher.get(teacher.id) ?? 0;

    let status: TeacherStats['status'] = 'balanced';
    if (teacher.loadType === 'exempt') {
      status = totalDuties > 0 ? 'over_limit' : 'exempt';
    } else if (
      teacher.loadType === 'custom' &&
      typeof teacher.maxDuties === 'number' &&
      totalDuties > teacher.maxDuties
    ) {
      status = 'over_limit';
    } else if (teacher.loadType === 'normal' && normalCounts.length >= 2) {
      if (totalDuties - normalAverage >= 1.5) status = 'high';
      else if (normalAverage - totalDuties >= 1.5) status = 'low';
    }

    return {
      teacher,
      totalDuties,
      assignments,
      uniqueHallsCount,
      conflictCount,
      status,
    };
  });

  const hardConflictCount = conflicts.filter((c) => c.type !== 'empty_slot').length;

  return {
    conflicts,
    cellConflictMap,
    teacherStats,
    totalSlots,
    filledSlots,
    emptySlots,
    hardConflictCount,
    normalAverage,
    normalMin,
    normalMax,
    fairnessSpread,
  };
}
