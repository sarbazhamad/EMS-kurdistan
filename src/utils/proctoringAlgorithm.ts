import { AppLanguage, localizeBuiltInText, TRANSLATIONS } from '../i18n/translations';
import {
  ExamDay,
  ExamHall,
  ProctoringAssignments,
  ScheduleAnalysis,
  ScheduleConflict,
  Teacher,
} from '../types/proctoring';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface GenerationResult {
  assignments: ProctoringAssignments;
  unfilledCount: number;
  warnings: string[];
}

/**
 * Generates a fair, randomized proctoring schedule respecting:
 * 1. No teacher assigned to multiple halls on the same day.
 * 2. Teacher leave/absence days strictly respected.
 * 3. Reduced duty / max shift caps respected and balanced across regular teachers.
 * 4. Minimizes repeated hall pairings and randomizes among equally-eligible teachers.
 */
export function generateFairSchedule(
  teachers: Teacher[],
  days: ExamDay[],
  halls: ExamHall[],
  proctorsPerHall: number,
  lang: AppLanguage = 'ckb'
): GenerationResult {
  const assignments: ProctoringAssignments = {};
  const counts: Record<string, number> = {};
  const pairHistory: Record<string, Record<string, number>> = {};

  teachers.forEach((t) => {
    counts[t.id] = 0;
    pairHistory[t.id] = {};
  });

  const activeDays = days.filter((d) => !d.isOff);

  // Calculate default reduced cap if reducedDuty is checked without explicit maxShifts
  const totalSlotsNeeded = activeDays.length * halls.length * proctorsPerHall;
  const avgPerTeacher = teachers.length > 0 ? totalSlotsNeeded / teachers.length : 0;
  const defaultReducedCap = Math.max(1, Math.floor(avgPerTeacher * 0.55));

  const getEffectiveCap = (t: Teacher): number => {
    if (typeof t.maxShifts === 'number' && t.maxShifts >= 0) {
      return t.maxShifts;
    }
    if (t.reducedDuty) {
      return defaultReducedCap;
    }
    return Number.MAX_SAFE_INTEGER;
  };

  let unfilledCount = 0;
  const warnings: string[] = [];

  // Order active days slightly by scarcity (days with fewer available teachers first) to avoid dead ends
  const orderedDays = [...activeDays].sort((a, b) => {
    const availA = teachers.filter((t) => !t.absentDayIds.includes(a.id)).length;
    const availB = teachers.filter((t) => !t.absentDayIds.includes(b.id)).length;
    return availA - availB;
  });

  days.forEach((day) => {
    assignments[day.id] = {};
    halls.forEach((hall) => {
      assignments[day.id][hall.id] = Array(proctorsPerHall).fill('');
    });
  });

  orderedDays.forEach((day) => {
    const assignedToday = new Set<string>();
    const shuffledHalls = shuffleArray(halls);

    shuffledHalls.forEach((hall) => {
      const hallTeam: string[] = [];

      for (let slot = 0; slot < proctorsPerHall; slot++) {
        // Eligible: not absent today, not already assigned today
        const availableToday = teachers.filter(
          (t) => !t.absentDayIds.includes(day.id) && !assignedToday.has(t.id)
        );

        // Prefer teachers strictly under their reduced cap
        const underCap = availableToday.filter((t) => counts[t.id] < getEffectiveCap(t));
        const pool = underCap.length > 0 ? underCap : availableToday;

        if (pool.length === 0) {
          hallTeam.push('');
          unfilledCount++;
          continue;
        }

        // Score candidates: primary = normalized load ratio / raw count, secondary = repeated pairing penalty, tertiary = random
        const scored = shuffleArray(pool).map((t) => {
          const cap = getEffectiveCap(t);
          // Reduced duty teachers get higher virtual weight per shift so they stay balanced at lower counts
          const effectiveWeight = t.reducedDuty ? 2.0 : 1.0;
          const loadScore = counts[t.id] * effectiveWeight;
          const overCapPenalty = counts[t.id] >= cap ? 1000 : 0;

          let pairPenalty = 0;
          hallTeam.forEach((partnerId) => {
            if (partnerId) {
              pairPenalty += pairHistory[t.id]?.[partnerId] ?? 0;
            }
          });

          return {
            teacher: t,
            score: overCapPenalty + loadScore * 10 + pairPenalty * 2 + Math.random() * 0.5,
          };
        });

        scored.sort((a, b) => a.score - b.score);
        const chosen = scored[0].teacher;

        hallTeam.forEach((partnerId) => {
          if (partnerId) {
            pairHistory[chosen.id][partnerId] = (pairHistory[chosen.id][partnerId] ?? 0) + 1;
            pairHistory[partnerId][chosen.id] = (pairHistory[partnerId][chosen.id] ?? 0) + 1;
          }
        });

        hallTeam.push(chosen.id);
        assignedToday.add(chosen.id);
        counts[chosen.id]++;
      }

      assignments[day.id][hall.id] = hallTeam;
    });
  });

  if (unfilledCount > 0) {
    warnings.push(
      TRANSLATIONS[lang].proctoring.algorithm.unfilledWarning.replace(
        '{count}',
        String(unfilledCount)
      )
    );
  }

  return { assignments, unfilledCount, warnings };
}

export function analyzeSchedule(
  assignments: ProctoringAssignments,
  teachers: Teacher[],
  days: ExamDay[],
  halls: ExamHall[],
  proctorsPerHall: number,
  lang: AppLanguage = 'ckb'
): ScheduleAnalysis {
  const algT = TRANSLATIONS[lang].proctoring.algorithm;
  const countsByTeacherId: Record<string, number> = {};
  const teacherMap = new Map<string, Teacher>();
  teachers.forEach((t) => {
    countsByTeacherId[t.id] = 0;
    teacherMap.set(t.id, t);
  });

  const activeDays = days.filter((d) => !d.isOff);
  const conflicts: ScheduleConflict[] = [];
  let unfilledSlots = 0;
  const totalSlots = activeDays.length * halls.length * proctorsPerHall;

  activeDays.forEach((day) => {
    const daySeen = new Map<string, Array<{ hallId: string; hallName: string; slotIndex: number }>>();

    halls.forEach((hall) => {
      const slots = assignments[day.id]?.[hall.id] ?? [];
      for (let i = 0; i < proctorsPerHall; i++) {
        const teacherId = slots[i] ?? '';
        if (!teacherId) {
          unfilledSlots++;
          continue;
        }

        if (countsByTeacherId[teacherId] !== undefined) {
          countsByTeacherId[teacherId]++;
        } else {
          // Teacher deleted after generation
          unfilledSlots++;
          continue;
        }

        const teacher = teacherMap.get(teacherId);
        const dayTitle = localizeBuiltInText(day.title, lang);
        const hallTitle = localizeBuiltInText(hall.name, lang);
        if (teacher && teacher.absentDayIds.includes(day.id)) {
          conflicts.push({
            dayId: day.id,
            hallId: hall.id,
            slotIndex: i,
            teacherId,
            type: 'absent-day',
            message: algT.absentConflict
              .replace('{teacher}', teacher.name)
              .replace('{day}', dayTitle)
              .replace('{hall}', hallTitle),
          });
        }

        const occurrences = daySeen.get(teacherId) ?? [];
        occurrences.push({ hallId: hall.id, hallName: hallTitle, slotIndex: i });
        daySeen.set(teacherId, occurrences);
      }
    });

    const dayTitle = localizeBuiltInText(day.title, lang);
    daySeen.forEach((occurrences, teacherId) => {
      if (occurrences.length > 1) {
        const teacher = teacherMap.get(teacherId);
        const hallNames = occurrences
          .map((o) => o.hallName)
          .join(` ${TRANSLATIONS[lang].common.and} `);
        occurrences.forEach((occ) => {
          conflicts.push({
            dayId: day.id,
            hallId: occ.hallId,
            slotIndex: occ.slotIndex,
            teacherId,
            type: 'double-booked',
            message: algT.doubleBookedConflict
              .replace('{teacher}', teacher?.name ?? algT.fallbackTeacher)
              .replace('{day}', dayTitle)
              .replace('{halls}', hallNames),
          });
        });
      }
    });
  });

  // Check custom max shifts if specified
  teachers.forEach((t) => {
    if (typeof t.maxShifts === 'number' && countsByTeacherId[t.id] > t.maxShifts) {
      // Find first occurrence to highlight or report
      activeDays.forEach((day) => {
        halls.forEach((hall) => {
          const slots = assignments[day.id]?.[hall.id] ?? [];
          slots.forEach((tid, slotIndex) => {
            if (tid === t.id) {
              conflicts.push({
                dayId: day.id,
                hallId: hall.id,
                slotIndex,
                teacherId: t.id,
                type: 'over-limit',
                message: algT.overLimitConflict
                  .replace('{teacher}', t.name)
                  .replace('{max}', String(t.maxShifts))
                  .replace('{count}', String(countsByTeacherId[t.id])),
              });
            }
          });
        });
      });
    }
  });

  const activeCounts = Object.values(countsByTeacherId);
  const minCount = activeCounts.length > 0 ? Math.min(...activeCounts) : 0;
  const maxCount = activeCounts.length > 0 ? Math.max(...activeCounts) : 0;

  return {
    countsByTeacherId,
    conflicts,
    unfilledSlots,
    totalSlots,
    minCount,
    maxCount,
  };
}
