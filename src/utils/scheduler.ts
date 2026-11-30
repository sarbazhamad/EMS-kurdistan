import { ExamDay, ExamHall, ScheduleMap, Teacher } from '../types/schedule';

export interface GenerationResult {
  schedule: ScheduleMap;
  totalSlots: number;
  filledSlots: number;
  unfilledSlots: number;
  fairnessSpread: number;
}

/**
 * Deterministic PRNG (Mulberry32) so reshuffling with a new seed yields
 * clean, reproducible, varied fair distributions.
 */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getTeacherWeight(teacher: Teacher): number {
  switch (teacher.loadType) {
    case 'exempt':
      return 0;
    case 'reduced':
      return 0.5;
    case 'custom':
      return teacher.maxDuties && teacher.maxDuties > 0 ? 0.75 : 0;
    case 'normal':
    default:
      return 1;
  }
}

function getTeacherHardCap(teacher: Teacher, totalDays: number): number {
  if (teacher.loadType === 'exempt') return 0;
  if (teacher.loadType === 'custom') {
    return Math.max(0, Math.min(totalDays, teacher.maxDuties ?? 0));
  }
  return totalDays;
}

export function generateFairSchedule(
  teachers: Teacher[],
  halls: ExamHall[],
  days: ExamDay[],
  proctorsPerHall: number,
  seed: number = Date.now()
): GenerationResult {
  const rand = createSeededRandom(seed);
  const schedule: ScheduleMap = {};
  const totalSlots = days.length * halls.length * proctorsPerHall;

  // Initialize empty schedule structure
  for (const day of days) {
    schedule[day.id] = {};
    for (const hall of halls) {
      schedule[day.id][hall.id] = Array.from({ length: proctorsPerHall }, () => null);
    }
  }

  if (teachers.length === 0 || halls.length === 0 || days.length === 0 || proctorsPerHall <= 0) {
    return {
      schedule,
      totalSlots,
      filledSlots: 0,
      unfilledSlots: totalSlots,
      fairnessSpread: 0,
    };
  }

  // Active eligible teachers
  const activeTeachers = teachers.filter((t) => t.loadType !== 'exempt' && getTeacherHardCap(t, days.length) > 0);
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));

  // Calculate soft fair target for each teacher
  const totalWeight = activeTeachers.reduce((sum, t) => sum + getTeacherWeight(t), 0);
  const targetMap = new Map<string, number>();
  for (const t of activeTeachers) {
    const cap = getTeacherHardCap(t, days.length);
    const availableDaysCount = days.filter((d) => !t.unavailableDayIds.includes(d.id)).length;
    const maxFeasible = Math.min(cap, availableDaysCount);

    if (t.loadType === 'custom') {
      targetMap.set(t.id, maxFeasible);
    } else if (totalWeight > 0) {
      const proportional = (getTeacherWeight(t) / totalWeight) * totalSlots;
      targetMap.set(t.id, Math.min(maxFeasible, Math.max(0.25, proportional)));
    } else {
      targetMap.set(t.id, 0);
    }
  }

  // Tracking maps for smart scoring
  const dutyCount = new Map<string, number>();
  const hallHistory = new Map<string, Map<string, number>>();
  const partnerHistory = new Map<string, Map<string, number>>();
  const dayAssignments = new Map<string, Set<string>>();
  const dayIndexById = new Map<string, number>(days.map((d, idx) => [d.id, idx]));

  for (const t of teachers) {
    dutyCount.set(t.id, 0);
    hallHistory.set(t.id, new Map());
    partnerHistory.set(t.id, new Map());
  }
  for (const d of days) {
    dayAssignments.set(d.id, new Set());
  }

  // Order days by scarcity (fewest available teachers first) to avoid dead-ends
  const orderedDays = [...days].sort((a, b) => {
    const availA = activeTeachers.filter((t) => !t.unavailableDayIds.includes(a.id)).length;
    const availB = activeTeachers.filter((t) => !t.unavailableDayIds.includes(b.id)).length;
    if (availA !== availB) return availA - availB;
    return (dayIndexById.get(a.id) ?? 0) - (dayIndexById.get(b.id) ?? 0);
  });

  // Assign random tie-breaker priority per teacher per run so reshuffles are genuinely distinct
  const baseNoise = new Map<string, number>();
  for (const t of activeTeachers) {
    baseNoise.set(t.id, rand());
  }

  let filledSlots = 0;

  for (const day of orderedDays) {
    const assignedToday = dayAssignments.get(day.id)!;
    const currentDayIdx = dayIndexById.get(day.id) ?? 0;
    const prevDayId = currentDayIdx > 0 ? days[currentDayIdx - 1].id : null;
    const nextDayId = currentDayIdx < days.length - 1 ? days[currentDayIdx + 1].id : null;

    // Shuffle hall order slightly per day to distribute hall slots evenly
    const shuffledHalls = [...halls].sort(() => rand() - 0.5);

    for (const hall of shuffledHalls) {
      const hallProctors: string[] = [];

      for (let slotIndex = 0; slotIndex < proctorsPerHall; slotIndex++) {
        // Filter hard-valid candidates
        const candidates = activeTeachers.filter((t) => {
          if (assignedToday.has(t.id)) return false;
          if (t.unavailableDayIds.includes(day.id)) return false;
          const current = dutyCount.get(t.id) ?? 0;
          const cap = getTeacherHardCap(t, days.length);
          if (current >= cap) return false;
          return true;
        });

        if (candidates.length === 0) {
          schedule[day.id][hall.id][slotIndex] = null;
          continue;
        }

        // Score candidates (lower score = better choice)
        let bestTeacher = candidates[0];
        let bestScore = Number.POSITIVE_INFINITY;

        for (const candidate of candidates) {
          const current = dutyCount.get(candidate.id) ?? 0;
          const target = Math.max(0.25, targetMap.get(candidate.id) ?? 1);
          const weight = getTeacherWeight(candidate);

          // 1. Primary fairness term: ratio of current duties to target (dominant weight)
          const ratio = current / target;
          // Also penalize absolute duty count scaled by inverse weight for exact integer fairness
          const normalizedCount = current / Math.max(0.25, weight);
          let score = ratio * 100 + normalizedCount * 35;

          // 2. Penalize exceeding reduced target sharply unless everyone else is already over
          if (candidate.loadType === 'reduced' && current >= Math.round(target)) {
            score += 45;
          }

          // 3. Hall diversity: prefer teachers who haven't been in this hall yet
          const timesInHall = hallHistory.get(candidate.id)?.get(hall.id) ?? 0;
          score += timesInHall * 6.5;

          // 4. Partner diversity: avoid pairing exact same proctors together repeatedly
          for (const partnerId of hallProctors) {
            const pairedBefore = partnerHistory.get(candidate.id)?.get(partnerId) ?? 0;
            score += pairedBefore * 5.0;
          }

          // 5. Adjacent-day rest preference (gentle tie-breaker)
          if (prevDayId && dayAssignments.get(prevDayId)?.has(candidate.id)) {
            score += 1.6;
          }
          if (nextDayId && dayAssignments.get(nextDayId)?.has(candidate.id)) {
            score += 1.6;
          }

          // 6. Seeded randomness for varied reshuffles while preserving strict fairness
          score += rand() * 2.2 + (baseNoise.get(candidate.id) ?? 0) * 0.4;

          if (score < bestScore) {
            bestScore = score;
            bestTeacher = candidate;
          }
        }

        // Commit assignment
        schedule[day.id][hall.id][slotIndex] = bestTeacher.id;
        assignedToday.add(bestTeacher.id);
        dutyCount.set(bestTeacher.id, (dutyCount.get(bestTeacher.id) ?? 0) + 1);
        filledSlots++;

        // Update hall history
        const hMap = hallHistory.get(bestTeacher.id)!;
        hMap.set(hall.id, (hMap.get(hall.id) ?? 0) + 1);

        // Update partner history
        for (const partnerId of hallProctors) {
          const pMapA = partnerHistory.get(bestTeacher.id)!;
          pMapA.set(partnerId, (pMapA.get(partnerId) ?? 0) + 1);
          const pMapB = partnerHistory.get(partnerId)!;
          pMapB.set(bestTeacher.id, (pMapB.get(bestTeacher.id) ?? 0) + 1);
        }
        hallProctors.push(bestTeacher.id);
      }
    }
  }

  // Local balancing refinement pass for normal-load teachers:
  // If any normal teacher has >= 2 more duties than another normal teacher, try direct valid transfer
  const normalTeachers = activeTeachers.filter((t) => t.loadType === 'normal');
  let improved = true;
  let guard = 0;

  while (improved && guard < 120 && normalTeachers.length >= 2) {
    improved = false;
    guard++;

    normalTeachers.sort((a, b) => (dutyCount.get(a.id) ?? 0) - (dutyCount.get(b.id) ?? 0));
    const lowest = normalTeachers[0];
    const highest = normalTeachers[normalTeachers.length - 1];
    const lowCount = dutyCount.get(lowest.id) ?? 0;
    const highCount = dutyCount.get(highest.id) ?? 0;

    if (highCount - lowCount < 2) break;

    // Look for a day where highest is assigned and lowest is free & available
    for (const day of days) {
      const assignedToday = dayAssignments.get(day.id)!;
      if (!assignedToday.has(highest.id)) continue;
      if (assignedToday.has(lowest.id)) continue;
      if (lowest.unavailableDayIds.includes(day.id)) continue;

      // Transfer slot from highest to lowest
      let swapped = false;
      for (const hall of halls) {
        const slots = schedule[day.id][hall.id];
        const idx = slots.indexOf(highest.id);
        if (idx !== -1) {
          slots[idx] = lowest.id;
          assignedToday.delete(highest.id);
          assignedToday.add(lowest.id);
          dutyCount.set(highest.id, highCount - 1);
          dutyCount.set(lowest.id, lowCount + 1);
          swapped = true;
          improved = true;
          break;
        }
      }
      if (swapped) break;
    }
  }

  // Compute fairness spread across normal active teachers who aren't heavily blocked by leave
  const fullyAvailableNormals = normalTeachers.filter((t) => t.unavailableDayIds.length === 0);
  const spreadPool = fullyAvailableNormals.length >= 2 ? fullyAvailableNormals : normalTeachers;
  const counts = spreadPool.map((t) => dutyCount.get(t.id) ?? 0);
  const fairnessSpread = counts.length >= 2 ? Math.max(...counts) - Math.min(...counts) : 0;

  // Ensure teacherMap is referenced cleanly (no unused var warning)
  void teacherMap;

  return {
    schedule,
    totalSlots,
    filledSlots,
    unfilledSlots: totalSlots - filledSlots,
    fairnessSpread,
  };
}
