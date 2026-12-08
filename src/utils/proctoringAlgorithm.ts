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

export interface GenerationOptions {
  noRepeatInSameHall?: boolean;
}

/**
 * Generates a fair, randomized proctoring schedule respecting:
 * 1. No teacher assigned to multiple halls on the same day.
 * 2. Teacher leave/absence days strictly respected.
 * 3. No teacher repeats in the same hall across the entire exam period (when enabled).
 * 4. Reduced duty / max shift caps respected and balanced across regular teachers.
 * 5. Minimizes repeated co-proctor pairings and randomizes among equally-eligible teachers.
 */
export function generateFairSchedule(
  teachers: Teacher[],
  days: ExamDay[],
  halls: ExamHall[],
  proctorsPerHall: number,
  lang: AppLanguage = 'ckb',
  options?: GenerationOptions
): GenerationResult {
  const noRepeatInSameHall = options?.noRepeatInSameHall ?? true;
  const activeDays = days.filter((d) => !d.isOff);
  const totalSlotsNeeded = activeDays.length * halls.length * proctorsPerHall;
  const avgPerTeacher = teachers.length > 0 ? totalSlotsNeeded / teachers.length : 0;
  const defaultReducedCap = Math.max(1, Math.floor(avgPerTeacher * 0.55));

  const getExplicitCap = (t: Teacher): number | null =>
    typeof t.maxShifts === 'number' && t.maxShifts >= 0 ? t.maxShifts : null;

  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));

  const runSingleTrial = () => {
    const assignments: ProctoringAssignments = {};
    const counts: Record<string, number> = {};
    const hallCounts: Record<string, Record<string, number>> = {};
    const pairHistory: Record<string, Record<string, number>> = {};
    const assignedByDay: Record<string, Set<string>> = {};

    teachers.forEach((t) => {
      counts[t.id] = 0;
      hallCounts[t.id] = {};
      pairHistory[t.id] = {};
    });

    days.forEach((day) => {
      assignments[day.id] = {};
      assignedByDay[day.id] = new Set<string>();
      halls.forEach((hall) => {
        assignments[day.id][hall.id] = Array(proctorsPerHall).fill('');
      });
    });

    let unfilledCount = 0;

    // Order active days by scarcity (fewest available non-absent teachers first), randomized on ties
    const orderedDays = shuffleArray(activeDays).sort((a, b) => {
      const availA = teachers.filter((t) => !t.absentDayIds.includes(a.id)).length;
      const availB = teachers.filter((t) => !t.absentDayIds.includes(b.id)).length;
      return availA - availB;
    });

    orderedDays.forEach((day) => {
      const assignedToday = assignedByDay[day.id];
      const remainingHalls = shuffleArray(halls);

      while (remainingHalls.length > 0) {
        // Pick the most constrained hall next (MRV: fewest non-repeating candidates left today)
        let chosenHallIdx = 0;
        if (noRepeatInSameHall && remainingHalls.length > 1) {
          let minFreshCandidates = Number.MAX_SAFE_INTEGER;
          for (let hIdx = 0; hIdx < remainingHalls.length; hIdx++) {
            const candidateHall = remainingHalls[hIdx];
            let freshCount = 0;
            for (const t of teachers) {
              if (
                !t.absentDayIds.includes(day.id) &&
                !assignedToday.has(t.id) &&
                (hallCounts[t.id][candidateHall.id] ?? 0) === 0
              ) {
                freshCount++;
              }
            }
            if (freshCount < minFreshCandidates) {
              minFreshCandidates = freshCount;
              chosenHallIdx = hIdx;
            }
          }
        }

        const [hall] = remainingHalls.splice(chosenHallIdx, 1);
        const hallTeam: string[] = [];

        for (let slot = 0; slot < proctorsPerHall; slot++) {
          const availableToday = teachers.filter(
            (t) => !t.absentDayIds.includes(day.id) && !assignedToday.has(t.id)
          );

          if (availableToday.length === 0) {
            hallTeam.push('');
            unfilledCount++;
            continue;
          }

          const scored = shuffleArray(availableToday).map((t) => {
            const explicitCap = getExplicitCap(t);
            const sameHallCount = hallCounts[t.id][hall.id] ?? 0;

            const explicitOverPenalty =
              explicitCap !== null && counts[t.id] >= explicitCap ? 250000 : 0;
            const repeatHallPenalty = noRepeatInSameHall ? sameHallCount * 100000 : 0;
            const reducedOverPenalty =
              explicitCap === null && t.reducedDuty && counts[t.id] >= defaultReducedCap
                ? 2000
                : 0;
            const effectiveWeight = t.reducedDuty ? 2.0 : 1.0;
            const loadScore = counts[t.id] * effectiveWeight * 10;

            let pairPenalty = 0;
            hallTeam.forEach((partnerId) => {
              if (partnerId) {
                pairPenalty += pairHistory[t.id]?.[partnerId] ?? 0;
              }
            });

            return {
              teacher: t,
              score:
                explicitOverPenalty +
                repeatHallPenalty +
                reducedOverPenalty +
                loadScore +
                pairPenalty * 2 +
                Math.random() * 0.4,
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
          hallCounts[chosen.id][hall.id] = (hallCounts[chosen.id][hall.id] ?? 0) + 1;
        }

        assignments[day.id][hall.id] = hallTeam;
      }
    });

    // Local repair passes to eliminate avoidable same-hall repeats while keeping all same-day and leave invariants intact
    if (noRepeatInSameHall && activeDays.length > 1) {
      for (let pass = 0; pass < 8; pass++) {
        let improved = false;

        // Pass A: Replace a repeating teacher with an idle eligible teacher on the same day
        for (const day of activeDays) {
          const assignedToday = assignedByDay[day.id];
          for (const hall of halls) {
            const slots = assignments[day.id][hall.id];
            for (let s = 0; s < slots.length; s++) {
              const tid = slots[s];
              if (!tid || (hallCounts[tid]?.[hall.id] ?? 0) <= 1) continue;

              const idleCandidates = teachers.filter((c) => {
                if (c.absentDayIds.includes(day.id) || assignedToday.has(c.id)) return false;
                if ((hallCounts[c.id]?.[hall.id] ?? 0) > 0) return false;
                const explicitCap = getExplicitCap(c);
                if (explicitCap !== null && counts[c.id] >= explicitCap) return false;
                return true;
              });

              if (idleCandidates.length === 0) continue;

              idleCandidates.sort((a, b) => {
                const penA =
                  (a.reducedDuty && counts[a.id] >= defaultReducedCap ? 2000 : 0) +
                  counts[a.id] * (a.reducedDuty ? 2 : 1) * 10;
                const penB =
                  (b.reducedDuty && counts[b.id] >= defaultReducedCap ? 2000 : 0) +
                  counts[b.id] * (b.reducedDuty ? 2 : 1) * 10;
                return penA - penB;
              });

              const replacement = idleCandidates[0];
              slots[s] = replacement.id;
              assignedToday.delete(tid);
              assignedToday.add(replacement.id);
              counts[tid]--;
              counts[replacement.id]++;
              hallCounts[tid][hall.id]--;
              hallCounts[replacement.id][hall.id] =
                (hallCounts[replacement.id][hall.id] ?? 0) + 1;
              improved = true;
            }
          }
        }

        // Pass B: Cross-hall same-day swap to resolve remaining same-hall repeats without changing daily shifts or absences
        for (const day of activeDays) {
          for (let h1Idx = 0; h1Idx < halls.length; h1Idx++) {
            const h1 = halls[h1Idx];
            const slots1 = assignments[day.id][h1.id];
            for (let s1 = 0; s1 < slots1.length; s1++) {
              const tidA = slots1[s1];
              if (!tidA || (hallCounts[tidA]?.[h1.id] ?? 0) <= 1) continue;

              let swapped = false;
              for (let h2Idx = 0; h2Idx < halls.length && !swapped; h2Idx++) {
                if (h2Idx === h1Idx) continue;
                const h2 = halls[h2Idx];
                const slots2 = assignments[day.id][h2.id];
                for (let s2 = 0; s2 < slots2.length && !swapped; s2++) {
                  const tidB = slots2[s2];
                  if (!tidB) continue;

                  const cA1 = hallCounts[tidA][h1.id] ?? 0;
                  const cA2 = hallCounts[tidA][h2.id] ?? 0;
                  const cB2 = hallCounts[tidB][h2.id] ?? 0;
                  const cB1 = hallCounts[tidB][h1.id] ?? 0;

                  const deltaRepeat =
                    (cA1 >= 2 ? -1 : 0) +
                    (cA2 >= 1 ? 1 : 0) +
                    (cB2 >= 2 ? -1 : 0) +
                    (cB1 >= 1 ? 1 : 0);

                  if (deltaRepeat < 0) {
                    slots1[s1] = tidB;
                    slots2[s2] = tidA;
                    hallCounts[tidA][h1.id] = cA1 - 1;
                    hallCounts[tidA][h2.id] = cA2 + 1;
                    hallCounts[tidB][h2.id] = cB2 - 1;
                    hallCounts[tidB][h1.id] = cB1 + 1;
                    improved = true;
                    swapped = true;
                  }
                }
              }
            }
          }
        }

        if (!improved) break;
      }
    }

    // Score the completed trial
    let sameHallRepeatExcess = 0;
    let explicitOver = 0;
    let reducedOver = 0;
    const regularCounts: number[] = [];

    teachers.forEach((t) => {
      const explicitCap = getExplicitCap(t);
      if (explicitCap !== null && counts[t.id] > explicitCap) {
        explicitOver += counts[t.id] - explicitCap;
      } else if (t.reducedDuty && counts[t.id] > defaultReducedCap) {
        reducedOver += counts[t.id] - defaultReducedCap;
      } else if (explicitCap === null && !t.reducedDuty) {
        regularCounts.push(counts[t.id]);
      }

      if (noRepeatInSameHall) {
        halls.forEach((h) => {
          const c = hallCounts[t.id]?.[h.id] ?? 0;
          if (c > 1) sameHallRepeatExcess += c - 1;
        });
      }
    });

    const spread =
      regularCounts.length > 1
        ? Math.max(...regularCounts) - Math.min(...regularCounts)
        : 0;

    // Count co-proctoring repeats for subtle quality tie-breaking
    let pairRepeats = 0;
    const finalPairs: Record<string, Record<string, number>> = {};
    activeDays.forEach((day) => {
      halls.forEach((hall) => {
        const team = (assignments[day.id]?.[hall.id] ?? []).filter(Boolean);
        for (let i = 0; i < team.length; i++) {
          for (let j = i + 1; j < team.length; j++) {
            const a = team[i];
            const b = team[j];
            if (!teacherMap.has(a) || !teacherMap.has(b)) continue;
            finalPairs[a] = finalPairs[a] ?? {};
            const nextVal = (finalPairs[a][b] ?? 0) + 1;
            finalPairs[a][b] = nextVal;
            if (nextVal > 1) pairRepeats++;
          }
        }
      });
    });

    const objective =
      explicitOver * 1_000_000 +
      sameHallRepeatExcess * 100_000 +
      unfilledCount * 50_000 +
      reducedOver * 2_000 +
      spread * 25 +
      pairRepeats * 2;

    return {
      assignments,
      unfilledCount,
      sameHallRepeatExcess,
      objective,
    };
  };

  const numTrials = totalSlotsNeeded <= 350 ? 24 : 8;
  let best = runSingleTrial();
  for (let trial = 1; trial < numTrials; trial++) {
    const candidate = runSingleTrial();
    if (candidate.objective < best.objective) {
      best = candidate;
    }
  }

  const warnings: string[] = [];
  if (best.unfilledCount > 0) {
    warnings.push(
      TRANSLATIONS[lang].proctoring.algorithm.unfilledWarning.replace(
        '{count}',
        String(best.unfilledCount)
      )
    );
  }
  if (noRepeatInSameHall && best.sameHallRepeatExcess > 0) {
    warnings.push(
      TRANSLATIONS[lang].proctoring.algorithm.repeatHallWarning.replace(
        '{count}',
        String(best.sameHallRepeatExcess)
      )
    );
  }

  return {
    assignments: best.assignments,
    unfilledCount: best.unfilledCount,
    warnings,
  };
}

export function analyzeSchedule(
  assignments: ProctoringAssignments,
  teachers: Teacher[],
  days: ExamDay[],
  halls: ExamHall[],
  proctorsPerHall: number,
  lang: AppLanguage = 'ckb',
  noRepeatInSameHall = true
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

  // Track occurrences per (hallId -> teacherId -> occurrences[])
  const hallSeen = new Map<
    string,
    Map<string, Array<{ dayId: string; dayTitle: string; slotIndex: number }>>
  >();
  halls.forEach((h) => hallSeen.set(h.id, new Map()));

  activeDays.forEach((day) => {
    const daySeen = new Map<string, Array<{ hallId: string; hallName: string; slotIndex: number }>>();
    const dayTitle = localizeBuiltInText(day.title, lang);

    halls.forEach((hall) => {
      const slots = assignments[day.id]?.[hall.id] ?? [];
      const hallTitle = localizeBuiltInText(hall.name, lang);
      const teacherMapForHall = hallSeen.get(hall.id)!;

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

        const hallOccs = teacherMapForHall.get(teacherId) ?? [];
        hallOccs.push({ dayId: day.id, dayTitle, slotIndex: i });
        teacherMapForHall.set(teacherId, hallOccs);
      }
    });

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

  // Check same-hall repeats across different exam days
  if (noRepeatInSameHall) {
    const daySeparator = lang === 'en' ? ', ' : '، ';
    halls.forEach((hall) => {
      const hallTitle = localizeBuiltInText(hall.name, lang);
      const teacherMapForHall = hallSeen.get(hall.id);
      if (!teacherMapForHall) return;

      teacherMapForHall.forEach((occurrences, teacherId) => {
        const distinctDays = new Set(occurrences.map((o) => o.dayId));
        if (distinctDays.size > 1) {
          const teacher = teacherMap.get(teacherId);
          const dayNames = Array.from(new Set(occurrences.map((o) => o.dayTitle))).join(daySeparator);
          occurrences.forEach((occ) => {
            conflicts.push({
              dayId: occ.dayId,
              hallId: hall.id,
              slotIndex: occ.slotIndex,
              teacherId,
              type: 'repeat-hall',
              message: algT.repeatHallConflict
                .replace('{teacher}', teacher?.name ?? algT.fallbackTeacher)
                .replace('{hall}', hallTitle)
                .replace('{days}', dayNames),
            });
          });
        }
      });
    });
  }

  // Check custom max shifts if specified
  teachers.forEach((t) => {
    if (typeof t.maxShifts === 'number' && countsByTeacherId[t.id] > t.maxShifts) {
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
