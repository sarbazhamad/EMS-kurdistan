import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  History,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  analyzeSeatingConflicts,
  applyProctoringSolution,
  applySeatingSolution,
  loadSolverHistory,
  readBothLiveDomains,
  rollbackSolverCheckpoint,
  saveSolverHistory,
  solveProctoringConflicts,
  solveSeatingConflicts,
} from '../data/conflictSolverEngine';
import { getDoorRelativeRowCol } from '../data/studentSeatingEngine';
import { CONFLICT_SOLVER_COPY } from '../i18n/conflictSolverCopy';
import {
  ProctoringSolverOptions,
  ProctoringSolverResult,
  SeatingSolverOptions,
  SeatingSolverResult,
  SolverRollbackEntry,
} from '../types/conflictSolver';
import { ProctoringState } from '../types/proctoring';
import { SeatingPlacements, StudentSeatingState } from '../types/studentSeating';
import { analyzeSchedule } from '../utils/proctoringAlgorithm';
import { formatKurdishDate } from '../utils/exportHelpers';

type SolverTab = 'proctoring' | 'seating' | 'history';

export const ConflictSolverWorkspace: React.FC<{ initialTab?: 'proctoring' | 'seating' }> = ({
  initialTab = 'proctoring',
}) => {
  const { lang, dir, localizeText, formatNum } = useLanguage();
  const copy = CONFLICT_SOLVER_COPY[lang];
  const isRtl = dir === 'rtl';

  const [{ proctoring, seatingInfo }, setDomains] = useState<{
    proctoring: ProctoringState;
    seatingInfo: { state: StudentSeatingState; rawPlacements: SeatingPlacements; hasSavedData: boolean };
  }>(() => readBothLiveDomains(lang));

  const [history, setHistory] = useState<SolverRollbackEntry[]>(() => loadSolverHistory());
  const [activeTab, setActiveTab] = useState<SolverTab>(initialTab);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [procOptions, setProcOptions] = useState<ProctoringSolverOptions>({
    resolveAbsent: true,
    resolveDoubleBooked: true,
    resolveOverLimit: true,
    resolveRepeatHall: true,
    fillEmptySlots: true,
    rebalanceWorkload: true,
  });

  const [seatingOptions, setSeatingOptions] = useState<SeatingSolverOptions>({
    avoidSameGradeAdjacent: true,
    preferDifferentBranch: true,
    minimizeDiagonalSameGrade: true,
    allowCrossHallMoves: true,
    placeUnplacedStudents: true,
  });

  const [procResult, setProcResult] = useState<ProctoringSolverResult | null>(null);
  const [seatingResult, setSeatingResult] = useState<SeatingSolverResult | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  const syncLive = useCallback(
    (notify = false) => {
      setDomains(readBothLiveDomains(lang));
      setHistory(loadSolverHistory());
      setProcResult(null);
      setSeatingResult(null);
      if (notify) showToast(copy.toasts.synced);
    },
    [copy.toasts.synced, lang, showToast]
  );

  useEffect(() => {
    const onFocusOrUpdate = () => {
      setDomains(readBothLiveDomains(lang));
      setHistory(loadSolverHistory());
    };
    window.addEventListener('focus', onFocusOrUpdate);
    window.addEventListener('storage', onFocusOrUpdate);
    return () => {
      window.removeEventListener('focus', onFocusOrUpdate);
      window.removeEventListener('storage', onFocusOrUpdate);
    };
  }, [lang]);

  // Live baseline diagnostics
  const liveProcAnalysis = useMemo(
    () =>
      analyzeSchedule(
        proctoring.assignments,
        proctoring.teachers,
        proctoring.days,
        proctoring.halls,
        proctoring.proctorsPerHall,
        lang,
        proctoring.noRepeatInSameHall ?? true
      ),
    [lang, proctoring]
  );

  const liveSeatingDiagnostics = useMemo(
    () =>
      analyzeSeatingConflicts(seatingInfo.state, seatingInfo.rawPlacements, {
        checkDiagonal: seatingOptions.minimizeDiagonalSameGrade,
        checkSameBranch: seatingOptions.preferDifferentBranch,
      }),
    [seatingInfo, seatingOptions.minimizeDiagonalSameGrade, seatingOptions.preferDifferentBranch]
  );

  const hallCoordLabel = useCallback(
    (hallName: string, slotIndex: number | null) => {
      if (slotIndex === null) return copy.seating.unplacedSource;
      const hall = seatingInfo.state.halls.find((h) => h.name === hallName);
      if (!hall) return `${hallName} #${formatNum(slotIndex + 1)}`;
      const { row, column } = getDoorRelativeRowCol(
        slotIndex,
        hall.rows,
        hall.columns,
        hall.doorPosition ?? 'right',
        isRtl
      );
      return copy.seating.seatCoord
        .replace('{hall}', hallName)
        .replace('{row}', formatNum(row))
        .replace('{col}', formatNum(column));
    },
    [copy.seating.seatCoord, copy.seating.unplacedSource, formatNum, isRtl, seatingInfo.state.halls]
  );

  const handleRunProctoringSolver = () => {
    const res = solveProctoringConflicts(proctoring, procOptions, lang);
    setProcResult(res);
    showToast(copy.toasts.proctoringSolvedPreview);
  };

  const handleRunSeatingSolver = () => {
    const res = solveSeatingConflicts(seatingInfo.state, seatingInfo.rawPlacements, seatingOptions);
    setSeatingResult(res);
    showToast(copy.toasts.seatingSolvedPreview);
  };

  const handleSolveBoth = () => {
    const pRes =
      proctoring.teachers.length > 0
        ? solveProctoringConflicts(proctoring, procOptions, lang)
        : null;
    const sRes =
      seatingInfo.hasSavedData
        ? solveSeatingConflicts(seatingInfo.state, seatingInfo.rawPlacements, seatingOptions)
        : null;
    setProcResult(pRes);
    setSeatingResult(sRes);
    showToast(copy.toasts.solvedBothAndPreviewed);
  };

  const handleApplyProctoring = () => {
    if (!procResult || procResult.changes.length === 0) return;
    const summary = `${formatNum(procResult.beforeAnalysis.conflicts.length)} → ${formatNum(
      procResult.afterAnalysis.conflicts.length
    )} ${copy.proctoring.conflictsMetric} · ${formatNum(procResult.changes.length)}`;
    const nextHistory = applyProctoringSolution(procResult, summary);
    setHistory(nextHistory);
    setDomains(readBothLiveDomains(lang));
    setProcResult(null);
    showToast(copy.toasts.proctoringApplied);
  };

  const handleApplySeating = () => {
    if (!seatingResult || seatingResult.moves.length === 0) return;
    const summary = `${formatNum(seatingResult.beforeDiagnostics.totalHardConflicts)} → ${formatNum(
      seatingResult.afterDiagnostics.totalHardConflicts
    )} ${copy.seating.adjacentSameGradeMetric} · ${formatNum(seatingResult.moves.length)}`;
    const nextHistory = applySeatingSolution(seatingResult, summary);
    setHistory(nextHistory);
    setDomains(readBothLiveDomains(lang));
    setSeatingResult(null);
    showToast(copy.toasts.seatingApplied);
  };

  const handleRollback = (entry: SolverRollbackEntry) => {
    const nextHistory = rollbackSolverCheckpoint(entry);
    setHistory(nextHistory);
    setDomains(readBothLiveDomains(lang));
    setProcResult(null);
    setSeatingResult(null);
    showToast(copy.toasts.rolledBack);
  };

  const handleClearHistory = () => {
    saveSolverHistory([]);
    setHistory([]);
  };

  const activeProcCount = procResult
    ? procResult.afterAnalysis.conflicts.length
    : liveProcAnalysis.conflicts.length;
  const activeSeatCount = seatingResult
    ? seatingResult.afterDiagnostics.totalHardConflicts
    : liveSeatingDiagnostics.totalHardConflicts;
  const activeGapsCount =
    (procResult ? procResult.afterAnalysis.unfilledSlots : liveProcAnalysis.unfilledSlots) +
    (seatingResult
      ? seatingResult.afterDiagnostics.unplacedCount
      : liveSeatingDiagnostics.unplacedCount);

  return (
    <div dir={dir} className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6 lg:px-8 space-y-5">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 end-5 z-50 flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="ms-2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-naskh text-xl sm:text-2xl font-bold text-[#0f1e38]">
            {copy.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">{copy.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => syncLive(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-600" />
            <span>{copy.actions.syncLive}</span>
          </button>

          <button
            type="button"
            onClick={handleSolveBoth}
            disabled={proctoring.teachers.length === 0 && !seatingInfo.hasSavedData}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162b4d] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wand2 className="h-3.5 w-3.5 text-amber-300" />
            <span>{copy.actions.solveAllOneClick}</span>
          </button>
        </div>
      </div>

      {/* Single-Elevation 4-KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:rtl:divide-x-reverse divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.proctoringConflicts}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                liveProcAnalysis.conflicts.length > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {formatNum(liveProcAnalysis.conflicts.length)}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {procResult
                ? `→ ${formatNum(activeProcCount)}`
                : liveProcAnalysis.conflicts.length === 0
                ? copy.kpis.cleanLabel
                : ''}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.seatingConflicts}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                liveSeatingDiagnostics.totalHardConflicts > 0
                  ? 'text-rose-700'
                  : 'text-emerald-700'
              }`}
            >
              {formatNum(liveSeatingDiagnostics.totalHardConflicts)}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {seatingResult
                ? `→ ${formatNum(activeSeatCount)}`
                : liveSeatingDiagnostics.totalHardConflicts === 0
                ? copy.kpis.cleanLabel
                : ''}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.unfilledAndUnplaced}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                liveProcAnalysis.unfilledSlots + liveSeatingDiagnostics.unplacedCount > 0
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {formatNum(liveProcAnalysis.unfilledSlots + liveSeatingDiagnostics.unplacedCount)}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {(procResult || seatingResult) ? `→ ${formatNum(activeGapsCount)}` : ''}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.undoCheckpoints}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatNum(history.length)}
            </span>
          </div>
        </div>
      </div>

      {/* Segmented Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
        {(
          [
            {
              id: 'proctoring',
              label: copy.tabs.proctoring,
              count: liveProcAnalysis.conflicts.length + liveProcAnalysis.unfilledSlots,
            },
            {
              id: 'seating',
              label: copy.tabs.seating,
              count:
                liveSeatingDiagnostics.totalHardConflicts + liveSeatingDiagnostics.unplacedCount,
            },
            {
              id: 'history',
              label: copy.tabs.history,
              count: history.length,
            },
          ] as Array<{ id: SolverTab; label: string; count: number }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[#0f1e38] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`tabular-nums text-[11px] font-bold ${
                    tab.id !== 'history' ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  ({formatNum(tab.count)})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SUPERVISOR ALLOCATION SOLVER */}
      {activeTab === 'proctoring' && (
        <div className="space-y-5">
          {proctoring.teachers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-2">
              <Users className="h-9 w-9 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">
                {copy.proctoring.noProctoringTitle}
              </h2>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                {copy.proctoring.noProctoringBody}
              </p>
            </div>
          ) : (
            <>
              {/* Constraints & Actions Panel */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    {copy.proctoring.optionsHeading}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleRunProctoringSolver}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                      <span>{copy.actions.runProctoringSolver}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleApplyProctoring}
                      disabled={!procResult || procResult.changes.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-45 whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {copy.actions.applyProctoringSolution}
                        {procResult && procResult.changes.length > 0
                          ? ` (${formatNum(procResult.changes.length)})`
                          : ''}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      { key: 'resolveAbsent', label: copy.proctoring.optAbsent },
                      { key: 'resolveDoubleBooked', label: copy.proctoring.optDoubleBooked },
                      { key: 'resolveOverLimit', label: copy.proctoring.optOverLimit },
                      { key: 'resolveRepeatHall', label: copy.proctoring.optRepeatHall },
                      { key: 'fillEmptySlots', label: copy.proctoring.optFillEmpty },
                      { key: 'rebalanceWorkload', label: copy.proctoring.optRebalance },
                    ] as Array<{ key: keyof ProctoringSolverOptions; label: string }>
                  ).map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 font-medium text-slate-800 cursor-pointer hover:border-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={procOptions[opt.key]}
                        onChange={(e) =>
                          setProcOptions((prev) => ({
                            ...prev,
                            [opt.key]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Before vs After Summary */}
              {procResult ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x sm:rtl:divide-x-reverse divide-slate-200 rounded-xl border border-slate-200 bg-white">
                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">{copy.proctoring.conflictsMetric}</div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums">
                        <span className="text-rose-700">
                          {formatNum(procResult.beforeAnalysis.conflicts.length)}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span
                          className={
                            procResult.afterAnalysis.conflicts.length === 0
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }
                        >
                          {formatNum(procResult.afterAnalysis.conflicts.length)}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">{copy.proctoring.unfilledMetric}</div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums">
                        <span className="text-amber-700">
                          {formatNum(procResult.beforeAnalysis.unfilledSlots)}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span
                          className={
                            procResult.afterAnalysis.unfilledSlots === 0
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }
                        >
                          {formatNum(procResult.afterAnalysis.unfilledSlots)}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">
                        {copy.proctoring.workloadSpreadMetric}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums text-slate-900">
                        <span>
                          {formatNum(procResult.beforeAnalysis.minCount)}–
                          {formatNum(procResult.beforeAnalysis.maxCount)}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span className="text-indigo-800">
                          {formatNum(procResult.afterAnalysis.minCount)}–
                          {formatNum(procResult.afterAnalysis.maxCount)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Proposed Changes Table */}
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="border-b border-slate-200 px-4 py-3 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">
                        {copy.proctoring.changesHeading} ({formatNum(procResult.changes.length)})
                      </h3>
                    </div>

                    {procResult.changes.length === 0 ? (
                      <div className="px-6 py-10 text-center space-y-1.5">
                        <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                        <h4 className="text-sm font-bold text-slate-900">
                          {copy.proctoring.noChangesNeededTitle}
                        </h4>
                        <p className="text-xs text-slate-600">
                          {copy.proctoring.noChangesNeededBody}
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-start text-xs sm:text-sm">
                          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-3.5 py-2.5 text-start">{copy.proctoring.cols.day}</th>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.proctoring.cols.hallSlot}
                              </th>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.proctoring.cols.previous}
                              </th>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.proctoring.cols.replacement}
                              </th>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.proctoring.cols.strategy}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {procResult.changes.map((chg) => (
                              <tr key={chg.id} className="hover:bg-slate-50/70">
                                <td className="px-3.5 py-2.5 whitespace-nowrap">
                                  <div className="font-semibold text-slate-900">{chg.dayLabel}</div>
                                  {chg.dayDate && (
                                    <div className="text-xs text-slate-500 tabular-nums">
                                      {formatKurdishDate(chg.dayDate, lang)}
                                    </div>
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5 whitespace-nowrap">
                                  <span className="font-medium text-slate-900">{chg.hallLabel}</span>{' '}
                                  <span className="text-xs text-slate-500 tabular-nums">
                                    · {copy.proctoring.slotWord} {formatNum(chg.slotIndex + 1)}
                                  </span>
                                </td>
                                <td className="px-3.5 py-2.5 text-rose-700">
                                  {chg.previousTeacherName || copy.proctoring.unassigned}
                                </td>
                                <td className="px-3.5 py-2.5 font-bold text-emerald-800">
                                  {chg.nextTeacherName || copy.proctoring.unassigned}
                                </td>
                                <td className="px-3.5 py-2.5 text-xs text-slate-700">
                                  {copy.proctoring.strategies[chg.strategy]}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Remaining Unresolvable Conflicts */}
                  {procResult.afterAnalysis.conflicts.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-rose-900">
                        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                        <span>{copy.proctoring.remainingHeading}</span>
                      </div>
                      <ul className="list-disc list-inside space-y-1 text-xs text-rose-800">
                        {Array.from(
                          new Set(procResult.afterAnalysis.conflicts.map((c) => c.message))
                        ).map((msg, i) => (
                          <li key={i}>{msg}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-2">
                  <Wand2 className="h-8 w-8 text-indigo-600 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {copy.proctoring.noPreviewTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                    {copy.proctoring.noPreviewBody}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 2: EXAM SEATING SOLVER */}
      {activeTab === 'seating' && (
        <div className="space-y-5">
          {!seatingInfo.hasSavedData ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-2">
              <Users className="h-9 w-9 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">{copy.seating.noSeatingTitle}</h2>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                {copy.seating.noSeatingBody}
              </p>
            </div>
          ) : (
            <>
              {/* Seating Constraints & Actions */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    {copy.seating.optionsHeading}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleRunSeatingSolver}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                      <span>{copy.actions.runSeatingSolver}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleApplySeating}
                      disabled={!seatingResult || seatingResult.moves.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-45 whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {copy.actions.applySeatingSolution}
                        {seatingResult && seatingResult.moves.length > 0
                          ? ` (${formatNum(seatingResult.moves.length)})`
                          : ''}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      { key: 'avoidSameGradeAdjacent', label: copy.seating.optAvoidSameGrade },
                      { key: 'preferDifferentBranch', label: copy.seating.optPreferDifferentBranch },
                      { key: 'minimizeDiagonalSameGrade', label: copy.seating.optMinimizeDiagonal },
                      { key: 'allowCrossHallMoves', label: copy.seating.optAllowCrossHall },
                      { key: 'placeUnplacedStudents', label: copy.seating.optPlaceUnplaced },
                    ] as Array<{ key: keyof SeatingSolverOptions; label: string }>
                  ).map((opt) => (
                    <label
                      key={opt.key}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 font-medium text-slate-800 cursor-pointer hover:border-slate-300"
                    >
                      <input
                        type="checkbox"
                        checked={seatingOptions[opt.key]}
                        onChange={(e) =>
                          setSeatingOptions((prev) => ({
                            ...prev,
                            [opt.key]: e.target.checked,
                          }))
                        }
                        className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {seatingResult ? (
                <div className="space-y-4">
                  {/* Before vs After Seating Metrics */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:rtl:divide-x-reverse divide-slate-200 rounded-xl border border-slate-200 bg-white">
                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">
                        {copy.seating.adjacentSameGradeMetric}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums">
                        <span className="text-rose-700">
                          {formatNum(seatingResult.beforeDiagnostics.sameGradeAdjacentCount)}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span
                          className={
                            seatingResult.afterDiagnostics.sameGradeAdjacentCount === 0
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }
                        >
                          {formatNum(seatingResult.afterDiagnostics.sameGradeAdjacentCount)}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">{copy.seating.diagonalMetric}</div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums">
                        <span className="text-slate-700">
                          {formatNum(seatingResult.beforeDiagnostics.diagonalSameGradeCount)}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span className="text-indigo-800">
                          {formatNum(seatingResult.afterDiagnostics.diagonalSameGradeCount)}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">{copy.seating.unplacedMetric}</div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums">
                        <span className="text-amber-700">
                          {formatNum(seatingResult.beforeDiagnostics.unplacedCount)}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span
                          className={
                            seatingResult.afterDiagnostics.unplacedCount === 0
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }
                        >
                          {formatNum(seatingResult.afterDiagnostics.unplacedCount)}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3">
                      <div className="text-xs text-slate-500">
                        {copy.seating.duplicatesInvalidMetric}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-lg font-bold tabular-nums">
                        <span className="text-rose-700">
                          {formatNum(
                            seatingResult.beforeDiagnostics.duplicateStudentCount +
                              seatingResult.beforeDiagnostics.invalidSeatCount
                          )}
                        </span>
                        <ArrowRight className={`h-4 w-4 text-slate-400 ${isRtl ? 'rotate-180' : ''}`} />
                        <span className="text-emerald-700">
                          {formatNum(
                            seatingResult.afterDiagnostics.duplicateStudentCount +
                              seatingResult.afterDiagnostics.invalidSeatCount
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Hall-by-Hall Summary */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                    <h3 className="text-xs font-bold text-slate-700">
                      {copy.seating.hallBreakdownHeading}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs">
                      {seatingResult.afterDiagnostics.byHall.map((h) => {
                        const prevHall = seatingResult.beforeDiagnostics.byHall.find(
                          (b) => b.hallId === h.hallId
                        );
                        return (
                          <div
                            key={h.hallId}
                            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                          >
                            <div className="font-bold text-slate-900 truncate">
                              {localizeText(h.hallName)}
                            </div>
                            <div className="mt-1 flex items-center justify-between tabular-nums text-slate-600">
                              <span>
                                {formatNum(h.seated)}/{formatNum(h.capacity)}
                              </span>
                              <span
                                className={`font-bold ${
                                  h.adjacentConflicts === 0 ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {prevHall && prevHall.adjacentConflicts !== h.adjacentConflicts
                                  ? `${formatNum(prevHall.adjacentConflicts)} → ${formatNum(
                                      h.adjacentConflicts
                                    )}`
                                  : formatNum(h.adjacentConflicts)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Proposed Seat Moves Table */}
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="border-b border-slate-200 px-4 py-3">
                      <h3 className="text-sm font-bold text-slate-900">
                        {copy.seating.movesHeading} ({formatNum(seatingResult.moves.length)})
                      </h3>
                    </div>

                    {seatingResult.moves.length === 0 ? (
                      <div className="px-6 py-10 text-center space-y-1.5">
                        <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
                        <h4 className="text-sm font-bold text-slate-900">
                          {copy.seating.noMovesNeededTitle}
                        </h4>
                        <p className="text-xs text-slate-600">{copy.seating.noMovesNeededBody}</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-start text-xs sm:text-sm">
                          <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                            <tr>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.seating.cols.student}
                              </th>
                              <th className="px-3.5 py-2.5 text-start">{copy.seating.cols.grade}</th>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.seating.cols.fromSeat}
                              </th>
                              <th className="px-3.5 py-2.5 text-start">
                                {copy.seating.cols.toSeat}
                              </th>
                              <th className="px-3.5 py-2.5 text-start">{copy.seating.cols.type}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {seatingResult.moves.slice(0, 120).map((mv) => (
                              <tr key={mv.id} className="hover:bg-slate-50/70">
                                <td className="px-3.5 py-2.5 font-semibold text-slate-900">
                                  {mv.studentName}
                                </td>
                                <td className="px-3.5 py-2.5 text-slate-700">
                                  {mv.studentGrade || '—'}
                                </td>
                                <td className="px-3.5 py-2.5 text-rose-700 tabular-nums">
                                  {hallCoordLabel(
                                    localizeText(mv.fromHallName),
                                    mv.fromSlotIndex
                                  )}
                                </td>
                                <td className="px-3.5 py-2.5 font-bold text-emerald-800 tabular-nums">
                                  {hallCoordLabel(localizeText(mv.toHallName), mv.toSlotIndex)}
                                </td>
                                <td className="px-3.5 py-2.5 text-xs text-slate-700">
                                  {copy.seating.moveTypes[mv.moveType]}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Remaining Seating Conflicts */}
                  {seatingResult.afterDiagnostics.totalHardConflicts > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                        <span>
                          {copy.seating.remainingHeading} (
                          {formatNum(seatingResult.afterDiagnostics.totalHardConflicts)})
                        </span>
                      </div>
                      <ul className="list-disc list-inside space-y-1 text-xs text-amber-900">
                        {seatingResult.afterDiagnostics.items
                          .filter(
                            (it) =>
                              it.kind === 'same-grade-adjacent' ||
                              it.kind === 'same-branch-adjacent'
                          )
                          .slice(0, 12)
                          .map((it) => (
                            <li key={it.id}>
                              {copy.seating.conflictKinds[it.kind]} · {localizeText(it.hallName)} ·{' '}
                              {it.studentName} ({it.studentGrade})
                              {it.neighborName ? ` ↔ ${it.neighborName}` : ''}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-2">
                  <Wand2 className="h-8 w-8 text-indigo-600 mx-auto" />
                  <h3 className="text-sm font-bold text-slate-900">{copy.seating.noPreviewTitle}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                    {copy.seating.noPreviewBody}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: SOLVER HISTORY & ROLLBACK */}
      {activeTab === 'history' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{copy.history.heading}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{copy.history.subtitle}</p>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{copy.actions.clearHistory}</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2">
              <History className="h-9 w-9 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">{copy.history.emptyTitle}</h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                {copy.history.emptyBody}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5 text-start">{copy.history.createdCol}</th>
                    <th className="px-4 py-2.5 text-start">{copy.history.domainCol}</th>
                    <th className="px-4 py-2.5 text-start">{copy.history.summaryCol}</th>
                    <th className="px-4 py-2.5 text-end">{copy.history.actionCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {entry.domain === 'proctoring'
                          ? copy.history.domainProctoring
                          : copy.history.domainSeating}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 tabular-nums">
                        {entry.summary}
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleRollback(entry)}
                          className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{copy.actions.rollbackEntry}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
