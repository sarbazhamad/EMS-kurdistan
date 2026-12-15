import { AppLanguage, localizeBuiltInText } from '../i18n/translations';
import {
  ProctoringResolutionStrategy,
  ProctoringSolverChange,
  ProctoringSolverOptions,
  ProctoringSolverResult,
  SeatingConflictItem,
  SeatingDiagnostics,
  SeatingSolverMove,
  SeatingSolverOptions,
  SeatingSolverResult,
  SolverRollbackEntry,
} from '../types/conflictSolver';
import { ProctoringAssignments, ProctoringState, Teacher } from '../types/proctoring';
import { SeatingHall, SeatingPlacements, SeatingStudent, StudentSeatingState } from '../types/studentSeating';
import { analyzeSchedule } from '../utils/proctoringAlgorithm';
import { getWeekday } from '../utils/exportHelpers';
import {
  getHallDisabledSet,
  makePlacementKey,
  normalizeStudentSeatingState,
  normalizeTextKey,
  parsePlacementKey,
} from './studentSeatingEngine';
import { readLiveProctoringState, writeLiveProctoringState } from './backupScheduleEngine';

export const SEATING_STORAGE_KEY = 'zend_student_seating_v2';
export const SOLVER_HISTORY_STORAGE_KEY = 'zend_conflict_solver_history_v1';

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function readLiveSeatingState(lang: AppLanguage = 'ckb'): {
  state: StudentSeatingState;
  rawPlacements: SeatingPlacements;
  hasSavedData: boolean;
} {
  try {
    const raw = localStorage.getItem(SEATING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudentSeatingState>;
      const rawPlacements =
        parsed?.placements && typeof parsed.placements === 'object' ? parsed.placements : {};
      const state = normalizeStudentSeatingState(parsed, lang);
      return {
        state,
        rawPlacements,
        hasSavedData: state.students.length > 0 && state.halls.length > 0,
      };
    }
  } catch {
    // fallback below
  }
  const empty = normalizeStudentSeatingState({ students: [], halls: [], placements: {} }, lang);
  return {
    state: { ...empty, students: [] },
    rawPlacements: {},
    hasSavedData: false,
  };
}

export function writeLiveSeatingState(next: StudentSeatingState): void {
  try {
    localStorage.setItem(SEATING_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('zend-schedule-updated', { detail: { target: 'seating' } }));
  } catch {
    // ignore storage errors
  }
}

export function loadSolverHistory(): SolverRollbackEntry[] {
  try {
    const raw = localStorage.getItem(SOLVER_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSolverHistory(entries: SolverRollbackEntry[]): void {
  try {
    localStorage.setItem(SOLVER_HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // ignore
  }
}

// ============================================================================
// PART 1: SUPERVISOR ALLOCATION CONFLICT SOLVER
// ============================================================================

export function solveProctoringConflicts(
  beforeState: ProctoringState,
  options: ProctoringSolverOptions,
  lang: AppLanguage = 'ckb'
): ProctoringSolverResult {
  const noRepeatInSameHall = beforeState.noRepeatInSameHall ?? true;
  const beforeAnalysis = analyzeSchedule(
    beforeState.assignments,
    beforeState.teachers,
    beforeState.days,
    beforeState.halls,
    beforeState.proctorsPerHall,
    lang,
    noRepeatInSameHall
  );

  const afterState = deepClone(beforeState);
  const teachers = afterState.teachers;
  const activeDays = afterState.days.filter((d) => !d.isOff);
  const halls = afterState.halls;
  const perHall = Math.max(1, afterState.proctorsPerHall);
  const teacherMap = new Map<string, Teacher>(teachers.map((t) => [t.id, t]));
  const hallMap = new Map(halls.map((h) => [h.id, h]));
  const dayMap = new Map(activeDays.map((d) => [d.id, d]));

  if (!afterState.assignments) afterState.assignments = {};
  const assignments: ProctoringAssignments = afterState.assignments;

  // Normalize assignment arrays cleanly
  activeDays.forEach((day) => {
    assignments[day.id] = assignments[day.id] ?? {};
    halls.forEach((hall) => {
      const existing = assignments[day.id][hall.id] ?? [];
      const normalized = Array.from({ length: perHall }, (_, idx) => existing[idx] ?? '');
      assignments[day.id][hall.id] = normalized;
    });
  });

  // Track strategy per slot key (`dayId::hallId::slotIdx`)
  const slotStrategyMap = new Map<string, { strategy: ProctoringResolutionStrategy; reason: string }>();
  const recordStrategy = (
    dayId: string,
    hallId: string,
    slotIndex: number,
    strategy: ProctoringResolutionStrategy,
    reason: string
  ) => {
    slotStrategyMap.set(`${dayId}::${hallId}::${slotIndex}`, { strategy, reason });
  };

  // Live indices
  const counts: Record<string, number> = {};
  const hallCounts: Record<string, Record<string, number>> = {};
  const assignedByDay: Record<string, Set<string>> = {};

  const rebuildIndices = () => {
    teachers.forEach((t) => {
      counts[t.id] = 0;
      hallCounts[t.id] = {};
    });
    activeDays.forEach((day) => {
      assignedByDay[day.id] = new Set<string>();
      halls.forEach((hall) => {
        const slots = assignments[day.id][hall.id];
        for (let s = 0; s < perHall; s++) {
          const tid = slots[s];
          if (tid && teacherMap.has(tid)) {
            counts[tid] = (counts[tid] ?? 0) + 1;
            hallCounts[tid][hall.id] = (hallCounts[tid][hall.id] ?? 0) + 1;
            assignedByDay[day.id].add(tid);
          }
        }
      });
    });
  };

  const clearSlot = (dayId: string, hallId: string, slotIndex: number) => {
    assignments[dayId][hallId][slotIndex] = '';
  };

  const setSlot = (dayId: string, hallId: string, slotIndex: number, teacherId: string) => {
    assignments[dayId][hallId][slotIndex] = teacherId;
  };

  // Stage 1: Clear broken/invalid, absent-day, double-booked, and over-limit slots
  activeDays.forEach((day) => {
    const seenToday = new Map<string, Array<{ hallId: string; slotIndex: number }>>();

    halls.forEach((hall) => {
      const slots = assignments[day.id][hall.id];
      for (let s = 0; s < perHall; s++) {
        const tid = slots[s];
        if (!tid) continue;
        const teacher = teacherMap.get(tid);

        if (!teacher) {
          clearSlot(day.id, hall.id, s);
          recordStrategy(day.id, hall.id, s, 'cleared-invalid', 'Removed missing teacher ID');
          continue;
        }

        if (options.resolveAbsent && teacher.absentDayIds.includes(day.id)) {
          clearSlot(day.id, hall.id, s);
          recordStrategy(day.id, hall.id, s, 'direct-fill', 'Replaced absent-day supervisor');
          continue;
        }

        const list = seenToday.get(tid) ?? [];
        list.push({ hallId: hall.id, slotIndex: s });
        seenToday.set(tid, list);
      }
    });

    if (options.resolveDoubleBooked) {
      seenToday.forEach((occs) => {
        if (occs.length <= 1) return;
        // Keep the first occurrence and free duplicates
        for (let i = 1; i < occs.length; i++) {
          const occ = occs[i];
          clearSlot(day.id, occ.hallId, occ.slotIndex);
          recordStrategy(day.id, occ.hallId, occ.slotIndex, 'direct-fill', 'Resolved same-day double booking');
        }
      });
    }
  });

  rebuildIndices();

  // Stage 1b: Trim over-limit teachers down to their maxShifts
  if (options.resolveOverLimit) {
    teachers.forEach((t) => {
      if (typeof t.maxShifts !== 'number' || t.maxShifts < 0) return;
      while ((counts[t.id] ?? 0) > t.maxShifts) {
        let removed = false;
        // Prefer removing an occurrence in a hall where the teacher repeats
        for (const day of activeDays) {
          if (removed) break;
          for (const hall of halls) {
            if (removed) break;
            const slots = assignments[day.id][hall.id];
            for (let s = 0; s < perHall; s++) {
              if (slots[s] === t.id && (hallCounts[t.id]?.[hall.id] ?? 0) > 1) {
                clearSlot(day.id, hall.id, s);
                recordStrategy(day.id, hall.id, s, 'direct-fill', 'Enforced max shift limit');
                removed = true;
                break;
              }
            }
          }
        }
        if (!removed) {
          for (const day of activeDays) {
            if (removed) break;
            for (const hall of halls) {
              if (removed) break;
              const slots = assignments[day.id][hall.id];
              for (let s = 0; s < perHall; s++) {
                if (slots[s] === t.id) {
                  clearSlot(day.id, hall.id, s);
                  recordStrategy(day.id, hall.id, s, 'direct-fill', 'Enforced max shift limit');
                  removed = true;
                  break;
                }
              }
            }
          }
        }
        if (!removed) break;
        rebuildIndices();
      }
    });
  }

  // Compute average workload cap for reducedDuty
  const totalNeeded = activeDays.length * halls.length * perHall;
  const avgShifts = teachers.length > 0 ? totalNeeded / teachers.length : 0;
  const reducedSoftCap = Math.max(1, Math.floor(avgShifts * 0.55));

  const getEligibleForSlot = (dayId: string, hallId: string, allowSameHallRepeat: boolean) => {
    const busyToday = assignedByDay[dayId] ?? new Set<string>();
    return teachers
      .filter((t) => {
        if (t.absentDayIds.includes(dayId)) return false;
        if (busyToday.has(t.id)) return false;
        if (typeof t.maxShifts === 'number' && (counts[t.id] ?? 0) >= t.maxShifts) return false;
        if (!allowSameHallRepeat && noRepeatInSameHall && (hallCounts[t.id]?.[hallId] ?? 0) > 0) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aOverRed = a.reducedDuty && (counts[a.id] ?? 0) >= reducedSoftCap ? 1 : 0;
        const bOverRed = b.reducedDuty && (counts[b.id] ?? 0) >= reducedSoftCap ? 1 : 0;
        if (aOverRed !== bOverRed) return aOverRed - bOverRed;
        const aRep = hallCounts[a.id]?.[hallId] ?? 0;
        const bRep = hallCounts[b.id]?.[hallId] ?? 0;
        if (aRep !== bRep) return aRep - bRep;
        const aLoad = (counts[a.id] ?? 0) * (a.reducedDuty ? 2 : 1);
        const bLoad = (counts[b.id] ?? 0) * (b.reducedDuty ? 2 : 1);
        if (aLoad !== bLoad) return aLoad - bLoad;
        return a.name.localeCompare(b.name);
      });
  };

  // Stage 2: Fill vacant slots (either freed from Stage 1 or originally empty when fillEmptySlots is enabled)
  const hadOriginallyEmpty = (dayId: string, hallId: string, slotIdx: number) =>
    !(beforeState.assignments?.[dayId]?.[hallId]?.[slotIdx]);

  const collectVacantTargets = () => {
    const targets: Array<{ dayId: string; hallId: string; slotIndex: number; freshCandCount: number }> = [];
    activeDays.forEach((day) => {
      halls.forEach((hall) => {
        const slots = assignments[day.id][hall.id];
        for (let s = 0; s < perHall; s++) {
          if (!slots[s]) {
            if (!options.fillEmptySlots && hadOriginallyEmpty(day.id, hall.id, s)) {
              continue;
            }
            const freshCands = getEligibleForSlot(day.id, hall.id, false).length;
            targets.push({ dayId: day.id, hallId: hall.id, slotIndex: s, freshCandCount: freshCands });
          }
        }
      });
    });
    // MRV: fewest eligible fresh candidates first
    targets.sort((a, b) => a.freshCandCount - b.freshCandCount);
    return targets;
  };

  // Pass 2A: Fill all targets where a strict non-repeating candidate exists
  for (let guard = 0; guard < 200; guard++) {
    const targets = collectVacantTargets();
    const strictTarget = targets.find((t) => t.freshCandCount > 0);
    if (!strictTarget) break;
    const cands = getEligibleForSlot(strictTarget.dayId, strictTarget.hallId, false);
    if (cands.length === 0) break;
    setSlot(strictTarget.dayId, strictTarget.hallId, strictTarget.slotIndex, cands[0].id);
    if (!slotStrategyMap.has(`${strictTarget.dayId}::${strictTarget.hallId}::${strictTarget.slotIndex}`)) {
      recordStrategy(
        strictTarget.dayId,
        strictTarget.hallId,
        strictTarget.slotIndex,
        'direct-fill',
        'Filled empty slot'
      );
    }
    rebuildIndices();
  }

  // Pass 2B: For any still-vacant target with 0 fresh candidates, attempt 2-hop relocation
  // (Swap into H2 on same day using a fresh teacher currently in H2 who is fresh to H1, freeing H2 for an idle teacher)
  const remainingVacants = collectVacantTargets();
  for (const vac of remainingVacants) {
    const busyToday = assignedByDay[vac.dayId] ?? new Set<string>();
    const idleTeachers = teachers.filter(
      (t) =>
        !t.absentDayIds.includes(vac.dayId) &&
        !busyToday.has(t.id) &&
        !(typeof t.maxShifts === 'number' && (counts[t.id] ?? 0) >= t.maxShifts)
    );
    if (idleTeachers.length === 0) continue;

    let solvedByHop = false;
    for (const h2 of halls) {
      if (h2.id === vac.hallId || solvedByHop) continue;
      const h2Slots = assignments[vac.dayId][h2.id];
      for (let s2 = 0; s2 < perHall && !solvedByHop; s2++) {
        const bId = h2Slots[s2];
        if (!bId) continue;
        // Can B move to vac.hallId cleanly?
        if (noRepeatInSameHall && (hallCounts[bId]?.[vac.hallId] ?? 0) > 0) continue;
        // Is there an idle teacher C who can take h2 cleanly?
        const cCand = idleTeachers.find(
          (c) => !noRepeatInSameHall || (hallCounts[c.id]?.[h2.id] ?? 0) === 0
        );
        if (cCand) {
          setSlot(vac.dayId, vac.hallId, vac.slotIndex, bId);
          setSlot(vac.dayId, h2.id, s2, cCand.id);
          recordStrategy(vac.dayId, vac.hallId, vac.slotIndex, 'two-hop-relocation', '2-hop conflict-free placement');
          recordStrategy(vac.dayId, h2.id, s2, 'two-hop-relocation', '2-hop idle replacement');
          rebuildIndices();
          solvedByHop = true;
        }
      }
    }

    // Fallback: if still vacant, fill with best available non-absent free teacher (even if repeat)
    if (!solvedByHop) {
      const fallbackCands = getEligibleForSlot(vac.dayId, vac.hallId, true);
      if (fallbackCands.length > 0) {
        setSlot(vac.dayId, vac.hallId, vac.slotIndex, fallbackCands[0].id);
        recordStrategy(vac.dayId, vac.hallId, vac.slotIndex, 'direct-fill', 'Filled with best available supervisor');
        rebuildIndices();
      }
    }
  }

  // Stage 3: Resolve same-hall repeats across active days via idle replacement, 1-swap, and 2-hop chains
  if (options.resolveRepeatHall && noRepeatInSameHall && activeDays.length > 1) {
    for (let pass = 0; pass < 10; pass++) {
      let improved = false;

      // 3A: Direct swap with an idle fresh teacher on the same day
      for (const day of activeDays) {
        for (const hall of halls) {
          const slots = assignments[day.id][hall.id];
          for (let s = 0; s < perHall; s++) {
            const tid = slots[s];
            if (!tid || (hallCounts[tid]?.[hall.id] ?? 0) <= 1) continue;
            const freshIdle = getEligibleForSlot(day.id, hall.id, false);
            if (freshIdle.length > 0) {
              setSlot(day.id, hall.id, s, freshIdle[0].id);
              recordStrategy(day.id, hall.id, s, 'direct-fill', 'Replaced same-hall repeat with idle supervisor');
              rebuildIndices();
              improved = true;
            }
          }
        }
      }

      // 3B: Cross-hall same-day swap between two assigned teachers
      for (const day of activeDays) {
        for (let h1Idx = 0; h1Idx < halls.length; h1Idx++) {
          const h1 = halls[h1Idx];
          const slots1 = assignments[day.id][h1.id];
          for (let s1 = 0; s1 < perHall; s1++) {
            const tidA = slots1[s1];
            if (!tidA || (hallCounts[tidA]?.[h1.id] ?? 0) <= 1) continue;

            let swapped = false;
            for (let h2Idx = 0; h2Idx < halls.length && !swapped; h2Idx++) {
              if (h2Idx === h1Idx) continue;
              const h2 = halls[h2Idx];
              const slots2 = assignments[day.id][h2.id];
              for (let s2 = 0; s2 < perHall && !swapped; s2++) {
                const tidB = slots2[s2];
                if (!tidB || tidB === tidA) continue;

                const cA1 = hallCounts[tidA]?.[h1.id] ?? 0;
                const cA2 = hallCounts[tidA]?.[h2.id] ?? 0;
                const cB2 = hallCounts[tidB]?.[h2.id] ?? 0;
                const cB1 = hallCounts[tidB]?.[h1.id] ?? 0;

                const delta =
                  (cA1 >= 2 ? -1 : 0) +
                  (cA2 >= 1 ? 1 : 0) +
                  (cB2 >= 2 ? -1 : 0) +
                  (cB1 >= 1 ? 1 : 0);

                if (delta < 0) {
                  setSlot(day.id, h1.id, s1, tidB);
                  setSlot(day.id, h2.id, s2, tidA);
                  recordStrategy(day.id, h1.id, s1, 'cross-hall-swap', 'Eliminated same-hall repeat');
                  recordStrategy(day.id, h2.id, s2, 'cross-hall-swap', 'Eliminated same-hall repeat');
                  rebuildIndices();
                  improved = true;
                  swapped = true;
                }
              }
            }
          }
        }
      }

      // 3C: 2-Hop cross-day/same-day chain with idle supervisor when simple swap was blocked
      for (const day of activeDays) {
        for (const h1 of halls) {
          const slots1 = assignments[day.id][h1.id];
          for (let s1 = 0; s1 < perHall; s1++) {
            const tidA = slots1[s1];
            if (!tidA || (hallCounts[tidA]?.[h1.id] ?? 0) <= 1) continue;

            const busyToday = assignedByDay[day.id] ?? new Set<string>();
            const idleCandidates = teachers.filter(
              (c) =>
                !c.absentDayIds.includes(day.id) &&
                !busyToday.has(c.id) &&
                !(typeof c.maxShifts === 'number' && (counts[c.id] ?? 0) >= c.maxShifts)
            );
            if (idleCandidates.length === 0) continue;

            let fixed = false;
            for (const h2 of halls) {
              if (h2.id === h1.id || fixed) continue;
              const slots2 = assignments[day.id][h2.id];
              for (let s2 = 0; s2 < perHall && !fixed; s2++) {
                const tidB = slots2[s2];
                if (!tidB) continue;
                if ((hallCounts[tidB]?.[h1.id] ?? 0) > 0) continue;
                const cFresh = idleCandidates.find((c) => (hallCounts[c.id]?.[h2.id] ?? 0) === 0);
                if (cFresh) {
                  setSlot(day.id, h1.id, s1, tidB);
                  setSlot(day.id, h2.id, s2, cFresh.id);
                  recordStrategy(day.id, h1.id, s1, 'two-hop-relocation', 'Resolved repeat via 2-hop chain');
                  recordStrategy(day.id, h2.id, s2, 'two-hop-relocation', 'Resolved repeat via 2-hop chain');
                  rebuildIndices();
                  improved = true;
                  fixed = true;
                }
              }
            }
          }
        }
      }

      if (!improved) break;
    }
  }

  // Stage 4: Workload Spread Rebalance (among regular non-reduced teachers without explicit maxShifts)
  if (options.rebalanceWorkload) {
    const regularTeachers = teachers.filter(
      (t) => !t.reducedDuty && typeof t.maxShifts !== 'number'
    );
    if (regularTeachers.length > 1) {
      for (let step = 0; step < 30; step++) {
        regularTeachers.sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0));
        const heaviest = regularTeachers[0];
        const lightest = regularTeachers[regularTeachers.length - 1];
        if ((counts[heaviest.id] ?? 0) - (counts[lightest.id] ?? 0) <= 1) break;

        let rebalanced = false;
        for (const day of activeDays) {
          if (rebalanced) break;
          if (lightest.absentDayIds.includes(day.id)) continue;
          if (assignedByDay[day.id]?.has(lightest.id)) continue;

          for (const hall of halls) {
            if (rebalanced) break;
            if (noRepeatInSameHall && (hallCounts[lightest.id]?.[hall.id] ?? 0) > 0) continue;
            const slots = assignments[day.id][hall.id];
            for (let s = 0; s < perHall; s++) {
              if (slots[s] === heaviest.id) {
                setSlot(day.id, hall.id, s, lightest.id);
                recordStrategy(day.id, hall.id, s, 'workload-rebalance', 'Balanced teacher shift count');
                rebuildIndices();
                rebalanced = true;
                break;
              }
            }
          }
        }
        if (!rebalanced) break;
      }
    }
  }

  const afterAnalysis = analyzeSchedule(
    afterState.assignments,
    afterState.teachers,
    afterState.days,
    afterState.halls,
    afterState.proctorsPerHall,
    lang,
    noRepeatInSameHall
  );

  // Build exact diff list
  const changes: ProctoringSolverChange[] = [];
  activeDays.forEach((day) => {
    const dayLabel = day.date
      ? getWeekday(day.date, lang) || localizeBuiltInText(day.title, lang)
      : localizeBuiltInText(day.title, lang);

    halls.forEach((hall) => {
      const hallLabel = localizeBuiltInText(hall.name, lang);
      const beforeSlots = beforeState.assignments?.[day.id]?.[hall.id] ?? [];
      const afterSlots = afterState.assignments?.[day.id]?.[hall.id] ?? [];

      for (let s = 0; s < perHall; s++) {
        const prevId = beforeSlots[s] ?? '';
        const nextId = afterSlots[s] ?? '';
        if (prevId === nextId) continue;

        const meta = slotStrategyMap.get(`${day.id}::${hall.id}::${s}`);
        changes.push({
          id: uid('pchg'),
          dayId: day.id,
          dayLabel,
          dayDate: day.date,
          hallId: hall.id,
          hallLabel,
          slotIndex: s,
          previousTeacherId: prevId,
          previousTeacherName: prevId ? teacherMap.get(prevId)?.name ?? prevId : '',
          nextTeacherId: nextId,
          nextTeacherName: nextId ? teacherMap.get(nextId)?.name ?? nextId : '',
          strategy: meta?.strategy ?? 'direct-fill',
          reason: meta?.reason ?? '',
        });
      }
    });
  });

  return {
    beforeState,
    afterState,
    beforeAnalysis,
    afterAnalysis,
    changes,
    conflictsResolvedCount: Math.max(
      0,
      beforeAnalysis.conflicts.length - afterAnalysis.conflicts.length
    ),
    slotsFilledCount: Math.max(
      0,
      beforeAnalysis.unfilledSlots - afterAnalysis.unfilledSlots
    ),
    remainingConflictsCount: afterAnalysis.conflicts.length,
  };
}

// ============================================================================
// PART 2: EXAM SEATING CONFLICT SOLVER
// ============================================================================

export function analyzeSeatingConflicts(
  state: StudentSeatingState,
  rawPlacements?: SeatingPlacements,
  opts?: { checkDiagonal?: boolean; checkSameBranch?: boolean }
): SeatingDiagnostics {
  const checkDiagonal = opts?.checkDiagonal ?? false;
  const checkSameBranch = opts?.checkSameBranch ?? false;
  const studentMap = new Map<string, SeatingStudent>(state.students.map((s) => [s.id, s]));
  const hallMap = new Map<string, SeatingHall>(state.halls.map((h) => [h.id, h]));
  const sourcePlacements = rawPlacements ?? state.placements;

  const items: SeatingConflictItem[] = [];
  let duplicateStudentCount = 0;
  let invalidSeatCount = 0;

  const seenStudentKeys = new Map<string, string>();
  const cleanGridPlacements: Record<string, string> = {};

  Object.entries(sourcePlacements).forEach(([key, stuId]) => {
    const parsed = parsePlacementKey(key);
    const stu = stuId ? studentMap.get(stuId) : undefined;
    if (!parsed || !stu) {
      if (stuId) {
        invalidSeatCount += 1;
        items.push({
          id: uid('sc_inv'),
          kind: 'disabled-or-invalid-seat',
          hallId: parsed?.hallId ?? '',
          hallName: parsed?.hallId ? hallMap.get(parsed.hallId)?.name ?? parsed.hallId : '—',
          slotIndex: parsed?.slotIndex,
          studentId: stuId,
          studentName: stu?.fullName ?? stuId,
          studentGrade: stu?.grade ?? '',
        });
      }
      return;
    }

    const hall = hallMap.get(parsed.hallId);
    const maxSlots = hall ? Math.max(1, hall.rows) * Math.max(1, hall.columns) : 0;
    const disabledSet = hall ? getHallDisabledSet(hall) : new Set<number>();

    if (!hall || parsed.slotIndex < 0 || parsed.slotIndex >= maxSlots || disabledSet.has(parsed.slotIndex)) {
      invalidSeatCount += 1;
      items.push({
        id: uid('sc_dis'),
        kind: 'disabled-or-invalid-seat',
        hallId: parsed.hallId,
        hallName: hall?.name ?? parsed.hallId,
        slotIndex: parsed.slotIndex,
        studentId: stu.id,
        studentName: stu.fullName,
        studentGrade: stu.grade,
      });
      return;
    }

    if (seenStudentKeys.has(stu.id)) {
      duplicateStudentCount += 1;
      items.push({
        id: uid('sc_dup'),
        kind: 'duplicate-student',
        hallId: hall.id,
        hallName: hall.name,
        slotIndex: parsed.slotIndex,
        studentId: stu.id,
        studentName: stu.fullName,
        studentGrade: stu.grade,
      });
      return;
    }

    seenStudentKeys.set(stu.id, key);
    cleanGridPlacements[key] = stu.id;
  });

  let totalSeated = 0;
  let totalCapacity = 0;
  let sameGradeAdjacentCount = 0;
  let sameBranchAdjacentCount = 0;
  let diagonalSameGradeCount = 0;
  const byHall: SeatingDiagnostics['byHall'] = [];

  for (const hall of state.halls) {
    const rows = Math.max(1, hall.rows);
    const cols = Math.max(1, hall.columns);
    const disabledSet = getHallDisabledSet(hall);
    const cap = Math.max(0, rows * cols - disabledSet.size);
    totalCapacity += cap;

    let hallSeated = 0;
    let hallAdj = 0;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const idx = r * cols + c;
        if (disabledSet.has(idx)) continue;
        const stuId = cleanGridPlacements[makePlacementKey(hall.id, idx)];
        const stu = stuId ? studentMap.get(stuId) : undefined;
        if (!stu) continue;

        hallSeated += 1;
        totalSeated += 1;
        const gKey = normalizeTextKey(stu.grade);
        const bKey = normalizeTextKey(stu.branch);

        const checkOrthoNeighbor = (nr: number, nc: number) => {
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return;
          const nIdx = nr * cols + nc;
          if (disabledSet.has(nIdx)) return;
          const nId = cleanGridPlacements[makePlacementKey(hall.id, nIdx)];
          const nStu = nId ? studentMap.get(nId) : undefined;
          if (!nStu) return;

          if (gKey && normalizeTextKey(nStu.grade) === gKey) {
            sameGradeAdjacentCount += 1;
            hallAdj += 1;
            items.push({
              id: uid('sc_adj'),
              kind:
                checkSameBranch && bKey && normalizeTextKey(nStu.branch) === bKey
                  ? 'same-branch-adjacent'
                  : 'same-grade-adjacent',
              hallId: hall.id,
              hallName: hall.name,
              slotIndex: idx,
              neighborSlotIndex: nIdx,
              studentId: stu.id,
              studentName: stu.fullName,
              studentGrade: stu.grade,
              neighborName: nStu.fullName,
            });
            if (checkSameBranch && bKey && normalizeTextKey(nStu.branch) === bKey) {
              sameBranchAdjacentCount += 1;
            }
          }
        };

        // Check right and down only to count unique orthogonal edges once
        checkOrthoNeighbor(r, c + 1);
        checkOrthoNeighbor(r + 1, c);

        if (checkDiagonal && gKey) {
          const checkDiag = (nr: number, nc: number) => {
            if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return;
            const nIdx = nr * cols + nc;
            if (disabledSet.has(nIdx)) return;
            const nId = cleanGridPlacements[makePlacementKey(hall.id, nIdx)];
            const nStu = nId ? studentMap.get(nId) : undefined;
            if (!nStu) return;
            if (normalizeTextKey(nStu.grade) === gKey) {
              diagonalSameGradeCount += 1;
              items.push({
                id: uid('sc_diag'),
                kind: 'diagonal-same-grade',
                hallId: hall.id,
                hallName: hall.name,
                slotIndex: idx,
                neighborSlotIndex: nIdx,
                studentId: stu.id,
                studentName: stu.fullName,
                studentGrade: stu.grade,
                neighborName: nStu.fullName,
              });
            }
          };
          checkDiag(r + 1, c + 1);
          checkDiag(r + 1, c - 1);
        }
      }
    }

    byHall.push({
      hallId: hall.id,
      hallName: hall.name,
      seated: hallSeated,
      capacity: cap,
      adjacentConflicts: hallAdj,
    });
  }

  let unplacedCount = 0;
  state.students.forEach((stu) => {
    if (!seenStudentKeys.has(stu.id)) {
      unplacedCount += 1;
      items.push({
        id: uid('sc_unp'),
        kind: 'unplaced-student',
        hallId: '',
        hallName: '—',
        studentId: stu.id,
        studentName: stu.fullName,
        studentGrade: stu.grade,
      });
    }
  });

  const totalHardConflicts =
    sameGradeAdjacentCount + duplicateStudentCount + invalidSeatCount;

  return {
    totalSeated,
    totalCapacity,
    sameGradeAdjacentCount,
    sameBranchAdjacentCount,
    diagonalSameGradeCount,
    duplicateStudentCount,
    invalidSeatCount,
    unplacedCount,
    totalHardConflicts,
    byHall,
    items,
  };
}

export function solveSeatingConflicts(
  beforeState: StudentSeatingState,
  rawPlacements: SeatingPlacements,
  options: SeatingSolverOptions
): SeatingSolverResult {
  const beforeDiagnostics = analyzeSeatingConflicts(beforeState, rawPlacements, {
    checkDiagonal: options.minimizeDiagonalSameGrade,
    checkSameBranch: options.preferDifferentBranch,
  });

  const afterState = deepClone(beforeState);
  const studentMap = new Map<string, SeatingStudent>(afterState.students.map((s) => [s.id, s]));
  const hallMap = new Map<string, SeatingHall>(afterState.halls.map((h) => [h.id, h]));

  // Precompute active slots per hall
  const activeSlotsByHall = new Map<string, number[]>();
  const allActiveSeats: Array<{ hallId: string; slotIndex: number; key: string }> = [];

  afterState.halls.forEach((hall) => {
    const rows = Math.max(1, hall.rows);
    const cols = Math.max(1, hall.columns);
    const disabled = getHallDisabledSet(hall);
    const list: number[] = [];
    for (let i = 0; i < rows * cols; i++) {
      if (!disabled.has(i)) {
        list.push(i);
        allActiveSeats.push({ hallId: hall.id, slotIndex: i, key: makePlacementKey(hall.id, i) });
      }
    }
    activeSlotsByHall.set(hall.id, list);
  });

  // Stage 1: Clean duplicate / invalid placements into workingPlacements
  const working: SeatingPlacements = {};
  const seenStudents = new Set<string>();
  const evacuatedStudentIds = new Set<string>();

  Object.entries(rawPlacements).forEach(([key, stuId]) => {
    const parsed = parsePlacementKey(key);
    if (!parsed || !studentMap.has(stuId)) return;
    const hall = hallMap.get(parsed.hallId);
    if (!hall) return;
    const active = activeSlotsByHall.get(hall.id);
    if (!active || !active.includes(parsed.slotIndex)) {
      evacuatedStudentIds.add(stuId);
      return;
    }
    if (seenStudents.has(stuId)) return;
    seenStudents.add(stuId);
    working[key] = stuId;
  });

  // Helper: Neighbor penalty for placing `stu` at `(hallId, slotIndex)` (ignoring optional excludedKey)
  const seatPenalty = (
    placementsObj: SeatingPlacements,
    hallId: string,
    slotIndex: number,
    stu: SeatingStudent,
    ignoreKey?: string
  ): number => {
    const hall = hallMap.get(hallId);
    if (!hall) return 0;
    const rows = Math.max(1, hall.rows);
    const cols = Math.max(1, hall.columns);
    const r = Math.floor(slotIndex / cols);
    const c = slotIndex % cols;
    const gKey = normalizeTextKey(stu.grade);
    const bKey = normalizeTextKey(stu.branch);

    let penalty = 0;

    const inspectNeighbor = (nr: number, nc: number, isDiagonal: boolean) => {
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) return;
      const nKey = makePlacementKey(hallId, nr * cols + nc);
      if (ignoreKey && nKey === ignoreKey) return;
      const nId = placementsObj[nKey];
      if (!nId) return;
      const nStu = studentMap.get(nId);
      if (!nStu) return;

      const ngKey = normalizeTextKey(nStu.grade);
      const nbKey = normalizeTextKey(nStu.branch);

      if (!isDiagonal) {
        if (options.avoidSameGradeAdjacent && gKey && ngKey === gKey) {
          penalty += 100;
          if (options.preferDifferentBranch && bKey && nbKey === bKey) {
            penalty += 35;
          }
        } else if (options.preferDifferentBranch && bKey && nbKey === bKey) {
          penalty += 12;
        }
      } else if (options.minimizeDiagonalSameGrade && gKey && ngKey === gKey) {
        penalty += 15;
      }
    };

    // Orthogonal neighbors
    inspectNeighbor(r - 1, c, false);
    inspectNeighbor(r + 1, c, false);
    inspectNeighbor(r, c - 1, false);
    inspectNeighbor(r, c + 1, false);

    // Diagonal neighbors
    if (options.minimizeDiagonalSameGrade) {
      inspectNeighbor(r - 1, c - 1, true);
      inspectNeighbor(r - 1, c + 1, true);
      inspectNeighbor(r + 1, c - 1, true);
      inspectNeighbor(r + 1, c + 1, true);
    }

    return penalty;
  };

  const totalCost = (placementsObj: SeatingPlacements): number => {
    let sum = 0;
    for (const seat of allActiveSeats) {
      const stuId = placementsObj[seat.key];
      if (!stuId) continue;
      const stu = studentMap.get(stuId);
      if (!stu) continue;
      sum += seatPenalty(placementsObj, seat.hallId, seat.slotIndex, stu);
    }
    return sum / 2; // every pair counted twice
  };

  // Stage 2: Place unplaced students (including evacuated ones) into best available empty seats
  if (options.placeUnplacedStudents) {
    const unplaced = afterState.students.filter((s) => !seenStudents.has(s.id));
    // Interleave unplaced by grade for better initial spread
    unplaced.sort((a, b) => a.grade.localeCompare(b.grade));

    for (const stu of unplaced) {
      const emptySeats = allActiveSeats.filter((seat) => !working[seat.key]);
      if (emptySeats.length === 0) break;

      let bestSeat = emptySeats[0];
      let bestPen = Number.MAX_SAFE_INTEGER;
      for (const seat of emptySeats) {
        const p = seatPenalty(working, seat.hallId, seat.slotIndex, stu);
        if (p < bestPen) {
          bestPen = p;
          bestSeat = seat;
          if (p === 0) break;
        }
      }
      working[bestSeat.key] = stu.id;
      seenStudents.add(stu.id);
    }
  }

  // Stage 3: Iterative Local Search (Move to Empty + Best Pairwise Swap + Multi-Restart Kick Escape)
  const optimizePlacements = (startPlacements: SeatingPlacements): SeatingPlacements => {
    const cur = { ...startPlacements };

    for (let pass = 0; pass < 30; pass++) {
      let improved = false;

      // Identify all currently conflicting occupied seats first for speed
      const occupiedSeats = allActiveSeats.filter((s) => Boolean(cur[s.key]));
      const emptySeats = allActiveSeats.filter((s) => !cur[s.key]);

      // 3A: Relocate conflicting student into a cleaner empty seat
      for (const seat of occupiedSeats) {
        const stuId = cur[seat.key];
        if (!stuId) continue;
        const stu = studentMap.get(stuId);
        if (!stu) continue;
        const curPen = seatPenalty(cur, seat.hallId, seat.slotIndex, stu);
        if (curPen === 0) continue;

        let bestEmpty: { hallId: string; slotIndex: number; key: string } | null = null;
        let bestEmptyPen = curPen;

        for (const emp of emptySeats) {
          if (!options.allowCrossHallMoves && emp.hallId !== seat.hallId) continue;
          const nextPen = seatPenalty(cur, emp.hallId, emp.slotIndex, stu, seat.key);
          if (nextPen < bestEmptyPen) {
            bestEmptyPen = nextPen;
            bestEmpty = emp;
            if (nextPen === 0) break;
          }
        }

        if (bestEmpty) {
          delete cur[seat.key];
          cur[bestEmpty.key] = stuId;
          improved = true;
          // Refresh empty seats array pointer in next pass
          break;
        }
      }

      if (improved) continue;

      // 3B: Pairwise swap reducing total penalty strictly
      const conflictingSeats = occupiedSeats.filter((seat) => {
        const stu = studentMap.get(cur[seat.key]);
        return stu ? seatPenalty(cur, seat.hallId, seat.slotIndex, stu) > 0 : false;
      });

      for (const sA of conflictingSeats) {
        const idA = cur[sA.key];
        const stuA = studentMap.get(idA);
        if (!stuA) continue;
        const penA = seatPenalty(cur, sA.hallId, sA.slotIndex, stuA);

        let bestPartner: typeof sA | null = null;
        let bestDelta = 0;

        for (const sB of occupiedSeats) {
          if (sA.key === sB.key) continue;
          if (!options.allowCrossHallMoves && sA.hallId !== sB.hallId) continue;
          const idB = cur[sB.key];
          const stuB = studentMap.get(idB);
          if (!stuB) continue;
          if (normalizeTextKey(stuA.grade) === normalizeTextKey(stuB.grade)) continue;

          const penB = seatPenalty(cur, sB.hallId, sB.slotIndex, stuB);
          // Temporarily swap
          cur[sA.key] = idB;
          cur[sB.key] = idA;
          const newPenA = seatPenalty(cur, sA.hallId, sA.slotIndex, stuB);
          const newPenB = seatPenalty(cur, sB.hallId, sB.slotIndex, stuA);
          // Restore
          cur[sA.key] = idA;
          cur[sB.key] = idB;

          const delta = newPenA + newPenB - (penA + penB);
          if (delta < bestDelta) {
            bestDelta = delta;
            bestPartner = sB;
          }
        }

        if (bestPartner) {
          const idB = cur[bestPartner.key];
          cur[bestPartner.key] = idA;
          cur[sA.key] = idB;
          improved = true;
        }
      }

      if (!improved) break;
    }

    return cur;
  };

  let bestPlacements = optimizePlacements(working);
  let bestScore = totalCost(bestPlacements);

  // Stage 3C: Escaping local minima via randomized 2-swap kicks if hard conflicts remain
  if (bestScore >= 100 && allActiveSeats.length > 3) {
    const maxRestarts = Math.min(8, Math.max(3, Math.floor(allActiveSeats.length / 8)));
    for (let trial = 0; trial < maxRestarts && bestScore >= 100; trial++) {
      const perturbed = { ...bestPlacements };
      const occKeys = allActiveSeats.filter((s) => Boolean(perturbed[s.key]));
      // Apply 2-3 random valid swaps within allowed hall scope
      for (let k = 0; k < 3 && occKeys.length >= 2; k++) {
        const s1 = occKeys[Math.floor(Math.random() * occKeys.length)];
        const pool2 = options.allowCrossHallMoves
          ? occKeys
          : occKeys.filter((x) => x.hallId === s1.hallId);
        if (pool2.length < 2) continue;
        const s2 = pool2[Math.floor(Math.random() * pool2.length)];
        if (s1.key === s2.key) continue;
        const tmp = perturbed[s1.key];
        perturbed[s1.key] = perturbed[s2.key];
        perturbed[s2.key] = tmp;
      }
      const candidate = optimizePlacements(perturbed);
      const candScore = totalCost(candidate);
      if (candScore < bestScore) {
        bestPlacements = candidate;
        bestScore = candScore;
      }
    }
  }

  afterState.placements = bestPlacements;

  const afterDiagnostics = analyzeSeatingConflicts(afterState, bestPlacements, {
    checkDiagonal: options.minimizeDiagonalSameGrade,
    checkSameBranch: options.preferDifferentBranch,
  });

  // Stage 4: Compute detailed Student Move Log comparing rawPlacements -> bestPlacements
  const beforeSeatByStudent = new Map<string, { hallId: string; slotIndex: number }>();
  Object.entries(rawPlacements).forEach(([key, stuId]) => {
    const parsed = parsePlacementKey(key);
    if (!parsed || !studentMap.has(stuId)) return;
    if (!beforeSeatByStudent.has(stuId)) {
      beforeSeatByStudent.set(stuId, parsed);
    }
  });

  const afterSeatByStudent = new Map<string, { hallId: string; slotIndex: number }>();
  Object.entries(bestPlacements).forEach(([key, stuId]) => {
    const parsed = parsePlacementKey(key);
    if (parsed) {
      afterSeatByStudent.set(stuId, parsed);
    }
  });

  const moves: SeatingSolverMove[] = [];
  afterSeatByStudent.forEach((toSeat, stuId) => {
    const fromSeat = beforeSeatByStudent.get(stuId);
    if (
      fromSeat &&
      fromSeat.hallId === toSeat.hallId &&
      fromSeat.slotIndex === toSeat.slotIndex
    ) {
      return;
    }

    const stu = studentMap.get(stuId);
    if (!stu) return;

    const toKey = makePlacementKey(toSeat.hallId, toSeat.slotIndex);
    const prevOccupantAtTo = rawPlacements[toKey];

    let moveType: SeatingSolverMove['moveType'] = 'moved-to-empty';
    if (!fromSeat) {
      moveType = 'placed-unplaced';
    } else if (evacuatedStudentIds.has(stuId)) {
      moveType = 'evacuated-invalid';
    } else if (prevOccupantAtTo && prevOccupantAtTo !== stuId) {
      moveType = 'swapped';
    }

    moves.push({
      id: uid('smov'),
      studentId: stu.id,
      studentName: stu.fullName,
      studentGrade: stu.grade,
      fromHallName: fromSeat ? hallMap.get(fromSeat.hallId)?.name ?? fromSeat.hallId : '',
      fromSlotIndex: fromSeat ? fromSeat.slotIndex : null,
      toHallName: hallMap.get(toSeat.hallId)?.name ?? toSeat.hallId,
      toSlotIndex: toSeat.slotIndex,
      moveType,
    });
  });

  return {
    beforeState,
    afterState,
    beforeDiagnostics,
    afterDiagnostics,
    moves,
    conflictsResolvedCount: Math.max(
      0,
      beforeDiagnostics.totalHardConflicts - afterDiagnostics.totalHardConflicts
    ),
    studentsPlacedCount: Math.max(
      0,
      beforeDiagnostics.unplacedCount - afterDiagnostics.unplacedCount
    ),
  };
}

// ============================================================================
// PART 3: APPLY & ROLLBACK PERSISTENCE
// ============================================================================

export function applyProctoringSolution(
  result: ProctoringSolverResult,
  summaryLabel: string
): SolverRollbackEntry[] {
  const history = loadSolverHistory();
  const entry: SolverRollbackEntry = {
    id: uid('rb_proc'),
    domain: 'proctoring',
    createdAt: new Date().toISOString(),
    summary: summaryLabel,
    proctoringState: deepClone(result.beforeState),
  };
  const nextHistory = [entry, ...history].slice(0, 20);
  saveSolverHistory(nextHistory);
  writeLiveProctoringState(result.afterState);
  return nextHistory;
}

export function applySeatingSolution(
  result: SeatingSolverResult,
  summaryLabel: string
): SolverRollbackEntry[] {
  const history = loadSolverHistory();
  const entry: SolverRollbackEntry = {
    id: uid('rb_seat'),
    domain: 'seating',
    createdAt: new Date().toISOString(),
    summary: summaryLabel,
    seatingState: deepClone(result.beforeState),
  };
  const nextHistory = [entry, ...history].slice(0, 20);
  saveSolverHistory(nextHistory);
  writeLiveSeatingState(result.afterState);
  return nextHistory;
}

export function rollbackSolverCheckpoint(
  entry: SolverRollbackEntry
): SolverRollbackEntry[] {
  if (entry.domain === 'proctoring' && entry.proctoringState) {
    writeLiveProctoringState(entry.proctoringState);
  } else if (entry.domain === 'seating' && entry.seatingState) {
    writeLiveSeatingState(entry.seatingState);
  }
  const next = loadSolverHistory().filter((item) => item.id !== entry.id);
  saveSolverHistory(next);
  return next;
}

export function readBothLiveDomains(lang: AppLanguage = 'ckb') {
  return {
    proctoring: readLiveProctoringState(lang),
    seatingInfo: readLiveSeatingState(lang),
  };
}
