import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { createInitialProctoringState } from '../data/sampleData';
import { ExamDay, ExamHall, ProctoringState, Teacher } from '../types/proctoring';
import { analyzeSchedule, generateFairSchedule } from '../utils/proctoringAlgorithm';
import {
  exportProctoringCSV,
  exportProctoringExcel,
  formatKurdishDate,
  generateSequentialDates,
  getWeekday,
} from '../utils/exportHelpers';

const STORAGE_KEY = 'zend_proctoring_scheduler_v2';

type SubTab = 'schedule' | 'teachers' | 'setup' | 'stats';

export const ProctoringScheduler: React.FC = () => {
  const { lang, dir, t, localizeText, formatNum } = useLanguage();
  const [state, setState] = useState<ProctoringState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as ProctoringState;
        if (parsed && parsed.header && Array.isArray(parsed.teachers)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to initial sample data
    }
    return createInitialProctoringState(lang);
  });

  const [activeSubTab, setActiveSubTab] = useState<SubTab>('schedule');
  const [generationWarnings, setGenerationWarnings] = useState<string[]>([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [singleTeacherName, setSingleTeacherName] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [editingTeacherName, setEditingTeacherName] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [skipFriday, setSkipFriday] = useState(true);
  const [autoCascadeDates, setAutoCascadeDates] = useState(true);
  const [hallGradeDrafts, setHallGradeDrafts] = useState<Record<string, string>>({});

  const examScheduleGrades = useMemo(() => {
    try {
      const raw = localStorage.getItem('zend_exam_schedule_builder_v1');
      if (!raw) return [] as string[];
      const parsed = JSON.parse(raw) as { gradeColumns?: Array<{ label?: string }> };
      if (!Array.isArray(parsed?.gradeColumns)) return [] as string[];
      return Array.from(
        new Set(parsed.gradeColumns.map((c) => (c.label ?? '').trim()).filter(Boolean))
      );
    } catch {
      return [] as string[];
    }
  }, [activeSubTab]);

  const addGradesToHall = (hallId: string, rawText: string) => {
    const parts = rawText
      .split(/[،,/\n+]+|\s+[-–—]\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const merged = Array.from(new Set([...(h.grades ?? []), ...parts]));
        return { ...h, grades: merged };
      }),
    }));
    setHallGradeDrafts((prev) => ({ ...prev, [hallId]: '' }));
  };

  const toggleAllGradesInHall = (hallId: string) => {
    if (examScheduleGrades.length === 0) return;
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const current = h.grades ?? [];
        const hasAll = examScheduleGrades.every((g) => current.includes(g));
        const customOnly = current.filter((g) => !examScheduleGrades.includes(g));
        return {
          ...h,
          grades: hasAll
            ? customOnly
            : Array.from(new Set([...current, ...examScheduleGrades])),
        };
      }),
    }));
  };

  const toggleGradeInHall = (hallId: string, gradeName: string) => {
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => {
        if (h.id !== hallId) return h;
        const current = h.grades ?? [];
        const exists = current.includes(gradeName);
        return {
          ...h,
          grades: exists ? current.filter((g) => g !== gradeName) : [...current, gradeName],
        };
      }),
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const analysis = useMemo(
    () =>
      analyzeSchedule(
        state.assignments,
        state.teachers,
        state.days,
        state.halls,
        state.proctorsPerHall,
        lang
      ),
    [state.assignments, state.teachers, state.days, state.halls, state.proctorsPerHall, lang]
  );

  const conflictMap = useMemo(() => {
    const map = new Map<string, string[]>();
    analysis.conflicts.forEach((c) => {
      const key = `${c.dayId}__${c.hallId}__${c.slotIndex}`;
      const existing = map.get(key) ?? [];
      existing.push(c.message);
      map.set(key, existing);
    });
    return map;
  }, [analysis.conflicts]);

  const teacherMap = useMemo(
    () => new Map(state.teachers.map((item) => [item.id, item])),
    [state.teachers]
  );

  const handleGenerate = (isRandomize = false) => {
    const result = generateFairSchedule(
      state.teachers,
      state.days,
      state.halls,
      state.proctorsPerHall,
      lang
    );
    setState((prev) => ({
      ...prev,
      assignments: result.assignments,
    }));
    setGenerationWarnings(result.warnings);
    setActiveSubTab('schedule');
    showToast(
      result.warnings.length > 0
        ? t.proctoring.toasts.generatedWithWarnings
        : isRandomize
        ? t.proctoring.toasts.generatedOk
        : t.proctoring.toasts.generatedOk
    );
  };

  const handleManualSlotChange = (
    dayId: string,
    hallId: string,
    slotIndex: number,
    newTeacherId: string
  ) => {
    setState((prev) => {
      const dayAssignments = { ...(prev.assignments[dayId] ?? {}) };
      const hallSlots = [...(dayAssignments[hallId] ?? Array(prev.proctorsPerHall).fill(''))];
      while (hallSlots.length < prev.proctorsPerHall) {
        hallSlots.push('');
      }
      hallSlots[slotIndex] = newTeacherId;
      dayAssignments[hallId] = hallSlots;
      return {
        ...prev,
        assignments: {
          ...prev.assignments,
          [dayId]: dayAssignments,
        },
      };
    });
  };

  // Teacher CRUD
  const handleAddSingleTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = singleTeacherName.trim();
    if (!trimmed) return;
    const newTeacher: Teacher = {
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      absentDayIds: [],
      reducedDuty: false,
      note: '',
    };
    setState((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));
    setSingleTeacherName('');
    showToast(`${t.proctoring.toasts.teacherAdded} (${trimmed})`);
  };

  const handleBulkAddTeachers = () => {
    const lines = bulkText
      .split(/[\n,،]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const added: Teacher[] = lines.map((name, idx) => ({
      id: `t_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
      name,
      absentDayIds: [],
      reducedDuty: false,
      note: '',
    }));

    setState((prev) => ({
      ...prev,
      teachers: [...prev.teachers, ...added],
    }));
    setBulkText('');
    setShowBulkModal(false);
    showToast(`${formatNum(added.length)} — ${t.proctoring.toasts.teachersBulkAdded}`);
  };

  const handleToggleAbsentDay = (teacherId: string, dayId: string) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => {
        if (t.id !== teacherId) return t;
        const exists = t.absentDayIds.includes(dayId);
        return {
          ...t,
          absentDayIds: exists
            ? t.absentDayIds.filter((id) => id !== dayId)
            : [...t.absentDayIds, dayId],
        };
      }),
    }));
  };

  const handleUpdateTeacher = (teacherId: string, patch: Partial<Teacher>) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === teacherId ? { ...t, ...patch } : t)),
    }));
  };

  const handleDeleteTeacher = (teacherId: string) => {
    setState((prev) => {
      const nextAssignments: ProctoringState['assignments'] = {};
      Object.entries(prev.assignments).forEach(([dayId, hallMap]) => {
        nextAssignments[dayId] = {};
        Object.entries(hallMap).forEach(([hallId, slots]) => {
          nextAssignments[dayId][hallId] = slots.map((id) => (id === teacherId ? '' : id));
        });
      });
      return {
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== teacherId),
        assignments: nextAssignments,
      };
    });
  };

  // Halls & Days CRUD
  const handleHallCountChange = (count: number) => {
    const safeCount = Math.max(1, Math.min(30, count));
    setState((prev) => {
      const nextHalls: ExamHall[] = [];
      for (let i = 0; i < safeCount; i++) {
        if (prev.halls[i]) {
          nextHalls.push(prev.halls[i]);
        } else {
          nextHalls.push({
            id: `h_${Date.now()}_${i}`,
            name: `${t.common.hall} ${formatNum(i + 1)}`,
          });
        }
      }
      return { ...prev, halls: nextHalls };
    });
  };

  const handleDayCountChange = (count: number) => {
    const safeCount = Math.max(1, Math.min(30, count));
    setState((prev) => {
      const nextDays: ExamDay[] = [];
      for (let i = 0; i < safeCount; i++) {
        if (prev.days[i]) {
          nextDays.push(prev.days[i]);
        } else {
          nextDays.push({
            id: `d_${Date.now()}_${i}`,
            title: `${t.common.day} ${formatNum(i + 1)}`,
            date: '',
            session: lang === 'en' ? '8:30 AM' : lang === 'ar' ? '٨:٣٠ صباحاً' : lang === 'badini' ? '٨:٣٠ سپێدێ' : '٨:٣٠ بەیانی',
            subjectNote: '',
          });
        }
      }
      return { ...prev, days: nextDays };
    });
  };

  const handleAutoFillDaysFromStart = (startDate: string, shouldSkipFriday = skipFriday) => {
    if (!startDate) return;
    setState((prev) => {
      const activeCount = prev.days.filter((d) => !d.isOff).length;
      const generated = generateSequentialDates(startDate, activeCount, shouldSkipFriday, lang);
      let cursor = 0;
      const nextDays = prev.days.map((d) => {
        if (d.isOff) return d;
        const item = generated[cursor++];
        return item ? { ...d, date: item.date, title: item.dayName || d.title } : d;
      });
      return { ...prev, days: nextDays };
    });
    showToast(t.proctoring.toasts.daysGenerated);
  };

  const handleToggleDayOff = (dayId: string) => {
    setState((prev) => {
      const target = prev.days.find((d) => d.id === dayId);
      const turningOff = !target?.isOff;
      const nextDays = prev.days.map((d) =>
        d.id === dayId ? { ...d, isOff: turningOff } : d
      );
      const nextAssignments = { ...prev.assignments };
      if (turningOff && nextAssignments[dayId]) {
        const cleared: Record<string, string[]> = {};
        Object.keys(nextAssignments[dayId]).forEach((hallId) => {
          cleared[hallId] = Array(prev.proctorsPerHall).fill('');
        });
        nextAssignments[dayId] = cleared;
      }
      return {
        ...prev,
        days: nextDays,
        assignments: nextAssignments,
      };
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResetAll = () => {
    const fresh = createInitialProctoringState(lang);
    setState(fresh);
    setGenerationWarnings([]);
    setShowResetConfirm(false);
    showToast(t.proctoring.toasts.resetOk);
  };

  const filteredTeachers = state.teachers.filter((t) =>
    t.name.toLowerCase().includes(teacherSearch.trim().toLowerCase())
  );

  // Build dynamic print orientation CSS
  const printPageStyle = `@media print { @page { size: A4 ${state.orientation}; margin: 10mm; } }`;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <style>{printPageStyle}</style>

      {/* Top Action & Sub-Navigation Toolbar */}
      <div className="no-print mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 border-t-4 border-t-sky-600 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        {/* Segmented Sub-Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-sky-50/80 border border-sky-100 p-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('schedule')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'schedule'
                ? 'bg-sky-700 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-100/80 hover:text-sky-900'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>{t.proctoring.tabs.schedule}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('teachers')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'teachers'
                ? 'bg-sky-700 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-100/80 hover:text-sky-900'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>
              {t.proctoring.tabs.teachers} ({formatNum(state.teachers.length)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('setup')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'setup'
                ? 'bg-sky-700 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-100/80 hover:text-sky-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>{t.proctoring.tabs.setup}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('stats')}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeSubTab === 'stats'
                ? 'bg-sky-700 text-white shadow-xs'
                : 'text-slate-700 hover:bg-sky-100/80 hover:text-sky-900'
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>{t.proctoring.tabs.stats}</span>
          </button>
        </div>

        {/* Primary Distribution & Export Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleGenerate(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-amber-300" />
            <span>{t.proctoring.actions.generateSchedule}</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerate(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-purple-300 bg-purple-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-purple-900 hover:bg-purple-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="h-4 w-4 text-purple-700" />
            <span>{t.proctoring.actions.regenerateSchedule}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4 text-indigo-600" />
            <span>{t.proctoring.actions.printSchedule}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportProctoringExcel(state, lang);
              showToast(t.proctoring.toasts.excelOk);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={t.proctoring.actions.exportExcel}
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportProctoringCSV(state, lang);
              showToast(t.proctoring.toasts.csvOk);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={t.proctoring.actions.exportCsv}
          >
            <FileText className="h-4 w-4 text-indigo-600" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={t.proctoring.actions.resetAll}
          >
            <RotateCcw className="h-4 w-4" />
            <span>{t.common.reset}</span>
          </button>
        </div>
      </div>

      {/* Toast Feedback */}
      {toastMsg && (
        <div className="no-print mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* TAB 1: SCHEDULE GRID & PRINTABLE SHEET */}
      {activeSubTab === 'schedule' && (
        <div className="space-y-4">
          {/* Quick Info & Orientation Strip (Hidden on Print) */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm text-slate-600">
            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <span>
                {t.proctoring.quickStats.examDaysCount}:{' '}
                <strong className="text-slate-900">
                  {formatNum(state.days.filter((d) => !d.isOff).length)}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.proctoring.quickStats.teachersCount}:{' '}
                <strong className="text-slate-900">{formatNum(state.teachers.length)}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {t.proctoring.quickStats.balanceCount}:{' '}
                <strong className="text-slate-900">
                  {formatNum(analysis.minCount)} - {formatNum(analysis.maxCount)}
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">A4:</span>
              <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, orientation: 'landscape' }))}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    state.orientation === 'landscape'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-indigo-800'
                  }`}
                >
                  {t.common.landscape}
                </button>
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, orientation: 'portrait' }))}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    state.orientation === 'portrait'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-indigo-800'
                  }`}
                >
                  {t.common.portrait}
                </button>
              </div>
            </div>
          </div>

          {/* Empty Teachers Callout */}
          {state.teachers.length === 0 && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950">
              <div className="flex items-center gap-2.5">
                <Users className="h-5 w-5 shrink-0 text-indigo-700" />
                <span>{t.proctoring.emptyHintBody}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('teachers')}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                <UserPlus className="h-4 w-4 text-amber-300" />
                <span>{t.proctoring.teachersTab.addTeacher}</span>
              </button>
            </div>
          )}

          {/* Off Days Restore Strip */}
          {state.days.some((d) => d.isOff) && (
            <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs">
              <span className="font-semibold text-slate-600">{t.common.offDay}:</span>
              {state.days
                .filter((d) => d.isOff)
                .map((d) => {
                  const dayTitle = d.date
                    ? getWeekday(d.date, lang) || localizeText(d.title)
                    : localizeText(d.title);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleToggleDayOff(d.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 cursor-pointer"
                    >
                      <Power className="h-3 w-3 text-emerald-600" />
                      <span>
                        {dayTitle} {d.date ? `(${formatKurdishDate(d.date, lang)})` : ''} · {t.common.show}
                      </span>
                    </button>
                  );
                })}
            </div>
          )}

          {/* Warnings & Conflict Alerts */}
          {state.teachers.length > 0 &&
            (generationWarnings.length > 0 ||
              analysis.conflicts.length > 0 ||
              analysis.unfilledSlots > 0) && (
            <div className="no-print space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
                <span>{t.proctoring.conflictsTitle}:</span>
              </div>
              <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-rose-800">
                {generationWarnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
                {analysis.unfilledSlots > 0 && generationWarnings.length === 0 && (
                  <li>
                    {formatNum(analysis.unfilledSlots)} {t.proctoring.quickStats.conflictsCount}
                  </li>
                )}
                {Array.from(new Set(analysis.conflicts.map((c) => c.message))).map((msg, i) => (
                  <li key={`c_${i}`}>{msg}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Printable Formal A4 Sheet */}
          <div className="print-only-sheet overflow-hidden rounded-xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
            {/* Official Header */}
            <div className="border-b-2 border-[#0f1e38] pb-4 mb-5">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-start">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-700">
                    {localizeText(state.header.directorate) || t.proctoring.printSection.directorateFallback}
                  </p>
                  <h2 className="font-naskh text-xl sm:text-2xl font-bold text-[#0f1e38]">
                    {localizeText(state.header.schoolName) || t.proctoring.printSection.schoolFallback}
                  </h2>
                </div>

                <div className="text-center">
                  <h1 className="font-naskh text-lg sm:text-xl font-bold text-[#0f1e38]">
                    {localizeText(state.header.examType)}
                  </h1>
                  <p className="text-xs sm:text-sm font-medium text-amber-700 mt-1">
                    {t.shell.nav.proctoring}
                  </p>
                </div>

                <div className="text-center sm:text-end space-y-1 text-xs sm:text-sm text-slate-700">
                  <p>
                    {t.proctoring.printSection.academicYearPrefix}{' '}
                    <strong className="text-slate-900 tabular-nums">
                      {localizeText(state.header.academicYear)}
                    </strong>
                  </p>
                  <p>
                    {t.proctoring.quickStats.hallsAndProctors}:{' '}
                    <strong className="text-slate-900 tabular-nums">
                      {formatNum(state.halls.length)}
                    </strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Proctoring Matrix Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#0f1e38] text-white">
                    <th className="border border-slate-300 px-3 py-2.5 text-center font-semibold whitespace-nowrap">
                      {t.proctoring.printSection.dayCol} &amp; {t.proctoring.printSection.dateCol}
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2.5 text-center font-semibold whitespace-nowrap">
                      {t.proctoring.printSection.timeCol}
                    </th>
                    {state.halls.map((hall) => (
                      <th
                        key={hall.id}
                        className="border border-slate-300 px-3 py-2.5 text-center font-semibold min-w-[140px]"
                      >
                        <div>{localizeText(hall.name)}</div>
                        {hall.grades && hall.grades.length > 0 && (
                          <div className="mt-0.5 text-[10px] font-normal text-amber-200">
                            {hall.grades.join(' · ')}
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {state.days
                    .filter((day) => !day.isOff)
                    .map((day, dayIdx) => {
                    const assignedTodayCounts = new Map<string, number>();
                    state.halls.forEach((h) => {
                      (state.assignments[day.id]?.[h.id] ?? []).forEach((tid) => {
                        if (tid) assignedTodayCounts.set(tid, (assignedTodayCounts.get(tid) ?? 0) + 1);
                      });
                    });
                    const displayDayTitle = day.date
                      ? getWeekday(day.date, lang) || localizeText(day.title)
                      : localizeText(day.title);

                    return (
                      <tr
                        key={day.id}
                        className={dayIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                      >
                        <td className="border border-slate-300 px-3 py-2.5 text-center align-middle whitespace-nowrap">
                          <div className="font-bold text-slate-900">{displayDayTitle}</div>
                          {day.date && (
                            <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                              {formatKurdishDate(day.date, lang)}
                            </div>
                          )}
                          {day.subjectNote && (
                            <div className="text-[11px] text-amber-800 mt-0.5">
                              {localizeText(day.subjectNote)}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleDayOff(day.id)}
                            className="no-print mt-1.5 inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            <PowerOff className="h-2.5 w-2.5" />
                            <span>{t.common.offDay}</span>
                          </button>
                        </td>

                        <td className="border border-slate-300 px-2.5 py-2.5 text-center align-middle text-xs text-slate-700 whitespace-nowrap tabular-nums">
                          {localizeText(day.session)}
                        </td>

                        {state.halls.map((hall) => {
                          const slots = state.assignments[day.id]?.[hall.id] ?? [];
                          return (
                            <td
                              key={hall.id}
                              className="border border-slate-300 p-1.5 align-middle"
                            >
                              <div className="flex flex-col gap-1">
                                {Array.from({ length: state.proctorsPerHall }).map((_, slotIdx) => {
                                  const selectedId = slots[slotIdx] ?? '';
                                  const selectedTeacher = teacherMap.get(selectedId);
                                  const slotConflicts = conflictMap.get(
                                    `${day.id}__${hall.id}__${slotIdx}`
                                  );
                                  const hasConflict = Boolean(slotConflicts && slotConflicts.length > 0);

                                  return (
                                    <div key={slotIdx} className="relative">
                                      {/* Interactive Dropdown on Screen */}
                                      <div className="no-print">
                                        <div
                                          className={`flex items-center gap-1 rounded-md border px-1.5 py-1 transition-colors ${
                                            hasConflict
                                              ? 'border-rose-400 bg-rose-50 text-rose-900'
                                              : !selectedId
                                              ? 'border-amber-300 bg-amber-50/60 text-amber-900'
                                              : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                                          }`}
                                        >
                                          {hasConflict && (
                                            <AlertTriangle
                                              className="h-3.5 w-3.5 shrink-0 text-rose-600"
                                              aria-label={t.proctoring.printSection.duplicateAlert}
                                            />
                                          )}
                                          <select
                                            value={selectedId}
                                            onChange={(e) =>
                                              handleManualSlotChange(
                                                day.id,
                                                hall.id,
                                                slotIdx,
                                                e.target.value
                                              )
                                            }
                                            title={slotConflicts?.join(' | ') ?? ''}
                                            className="w-full bg-transparent text-xs font-medium focus:outline-none cursor-pointer truncate"
                                          >
                                            <option value="">
                                              {t.proctoring.printSection.unassignedSlot}
                                            </option>
                                            {state.teachers.map((item) => {
                                              const isAbsent = item.absentDayIds.includes(day.id);
                                              const todayCount = assignedTodayCounts.get(item.id) ?? 0;
                                              const isElsewhere =
                                                todayCount > 0 && item.id !== selectedId;
                                              const suffix = isAbsent
                                                ? ` ${t.proctoring.printSection.absentSuffix}`
                                                : isElsewhere
                                                ? ` (${t.proctoring.printSection.duplicateAlert})`
                                                : '';
                                              return (
                                                <option key={item.id} value={item.id}>
                                                  {item.name}
                                                  {suffix}
                                                </option>
                                              );
                                            })}
                                          </select>
                                        </div>
                                      </div>

                                      {/* Clean Text for Print */}
                                      <div
                                        className={`hidden print:block text-center text-xs py-0.5 font-medium ${
                                          slotIdx > 0 ? 'border-t border-slate-200 pt-1' : ''
                                        }`}
                                      >
                                        {selectedTeacher ? selectedTeacher.name : '—'}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer & Principal Signature */}
            <div className="mt-5 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 border-t border-slate-200 pt-4 text-xs sm:text-sm">
              <p className="text-slate-600 max-w-xl leading-relaxed">
                {localizeText(state.header.footerNote)}
              </p>
              <div className="text-center min-w-[200px] self-end">
                <p className="font-semibold text-slate-800">{t.proctoring.printSection.principalSignature}</p>
                <p className="mt-1 font-bold text-[#0f1e38] font-naskh text-base">
                  {localizeText(state.header.principalName)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEACHERS & LEAVE / DUTY MANAGEMENT */}
      {activeSubTab === 'teachers' && (
        <div className="no-print space-y-5">
          {/* Add Single & Bulk Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <form onSubmit={handleAddSingleTeacher} className="flex flex-1 flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.proctoring.teachersTab.addTeacher}
                  </label>
                  <input
                    type="text"
                    value={singleTeacherName}
                    onChange={(e) => setSingleTeacherName(e.target.value)}
                    placeholder={t.proctoring.teachersTab.namePlaceholder}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  <UserPlus className="h-4 w-4 text-amber-300" />
                  <span>{t.common.add}</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={teacherSearch}
                    onChange={(e) => setTeacherSearch(e.target.value)}
                    placeholder={t.proctoring.teachersTab.searchPlaceholder}
                    className="rounded-lg border border-slate-300 ps-9 pe-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowBulkModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-purple-300 bg-purple-50 px-4 py-2 text-sm font-medium text-purple-900 hover:bg-purple-100 transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4 text-purple-700" />
                  <span>{t.proctoring.teachersTab.bulkTitle}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Teachers List Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3 w-12 text-center">{t.proctoring.teachersTab.colIndex}</th>
                    <th className="px-4 py-3 min-w-[200px]">{t.proctoring.teachersTab.colName}</th>
                    <th className="px-4 py-3 min-w-[260px]">{t.proctoring.teachersTab.colAbsentDays}</th>
                    <th className="px-4 py-3 min-w-[220px]">{t.proctoring.teachersTab.colDutyType}</th>
                    <th className="px-4 py-3 min-w-[160px]">{t.common.notes}</th>
                    <th className="px-4 py-3 w-24 text-center">{t.proctoring.teachersTab.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                        {t.proctoring.teachersTab.noTeachersFound}
                      </td>
                    </tr>
                  ) : (
                    filteredTeachers.map((teacher, idx) => (
                      <tr key={teacher.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-center text-xs text-slate-500 tabular-nums">
                          {formatNum(idx + 1)}
                        </td>

                        <td className="px-4 py-3 font-medium text-slate-900">
                          {editingTeacherId === teacher.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingTeacherName}
                                onChange={(e) => setEditingTeacherName(e.target.value)}
                                className="w-full rounded border border-slate-300 px-2 py-1 text-sm focus:border-[#0f1e38] focus:outline-none"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingTeacherName.trim()) {
                                    handleUpdateTeacher(teacher.id, {
                                      name: editingTeacherName.trim(),
                                    });
                                  }
                                  setEditingTeacherId(null);
                                }}
                                className="rounded bg-indigo-600 px-2.5 py-1 text-xs text-white hover:bg-indigo-700 cursor-pointer"
                              >
                                {t.common.save}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <span>{teacher.name}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTeacherId(teacher.id);
                                  setEditingTeacherName(teacher.name);
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                                title={t.common.edit}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {state.days
                              .filter((d) => !d.isOff)
                              .map((day, dIdx) => {
                              const isAbsent = teacher.absentDayIds.includes(day.id);
                              const dayTitle = day.date
                                ? getWeekday(day.date, lang) || localizeText(day.title)
                                : localizeText(day.title) || `${t.common.day} ${formatNum(dIdx + 1)}`;
                              return (
                                <button
                                  key={day.id}
                                  type="button"
                                  onClick={() => handleToggleAbsentDay(teacher.id, day.id)}
                                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                                    isAbsent
                                      ? 'border-rose-300 bg-rose-50 text-rose-700'
                                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                                  }`}
                                  title={`${dayTitle} (${day.date || ''})`}
                                >
                                  {dayTitle}
                                </button>
                              );
                            })}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={teacher.reducedDuty}
                                onChange={(e) =>
                                  handleUpdateTeacher(teacher.id, {
                                    reducedDuty: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                              />
                              <span>{t.proctoring.teachersTab.reducedDutyLabel}</span>
                            </label>

                            {teacher.reducedDuty && (
                              <input
                                type="number"
                                min={0}
                                max={state.days.length}
                                value={teacher.maxShifts ?? ''}
                                onChange={(e) =>
                                  handleUpdateTeacher(teacher.id, {
                                    maxShifts:
                                      e.target.value === ''
                                        ? undefined
                                        : Math.max(0, Number(e.target.value)),
                                  })
                                }
                                placeholder={t.proctoring.teachersTab.colMaxShifts}
                                className="w-24 rounded border border-slate-300 px-2 py-1 text-xs tabular-nums focus:border-[#0f1e38] focus:outline-none"
                              />
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={teacher.note ?? ''}
                            onChange={(e) =>
                              handleUpdateTeacher(teacher.id, { note: e.target.value })
                            }
                            placeholder={`${t.common.notes}...`}
                            className="w-full rounded border border-slate-200 px-2.5 py-1 text-xs focus:border-[#0f1e38] focus:outline-none"
                          />
                        </td>

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteTeacher(teacher.id)}
                            className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title={t.proctoring.teachersTab.deleteTeacher}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: HALLS, DAYS & OFFICIAL HEADER SETUP */}
      {activeSubTab === 'setup' && (
        <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Official Print Header Form */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#0f1e38] border-b border-slate-100 pb-3">
              {t.proctoring.setupTab.headerCardTitle}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.directorateLabel}
                </label>
                <input
                  type="text"
                  value={state.header.directorate}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      header: { ...prev.header, directorate: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.schoolLabel}
                </label>
                <input
                  type="text"
                  value={state.header.schoolName}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      header: { ...prev.header, schoolName: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.principalLabel}
                </label>
                <input
                  type="text"
                  value={state.header.principalName}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      header: { ...prev.header, principalName: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.academicYearLabel}
                </label>
                <input
                  type="text"
                  value={state.header.academicYear}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      header: { ...prev.header, academicYear: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.examTypeLabel}
                </label>
                <input
                  type="text"
                  value={state.header.examType}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      header: { ...prev.header, examType: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.footerNoteLabel}
                </label>
                <textarea
                  rows={2}
                  value={state.header.footerNote}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      header: { ...prev.header, footerNote: e.target.value },
                    }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Halls & Proctors Per Hall */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h3 className="text-base font-bold text-[#0f1e38] border-b border-slate-100 pb-3">
              {t.proctoring.setupTab.hallsCardTitle}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.quickStats.hallsAndProctors}
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={state.halls.length}
                  onChange={(e) => handleHallCountChange(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t.proctoring.setupTab.proctorsPerHallLabel}
                </label>
                <select
                  value={state.proctorsPerHall}
                  onChange={(e) =>
                    setState((prev) => ({ ...prev, proctorsPerHall: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0f1e38] focus:outline-none"
                >
                  {[1, 2, 3, 4].map((num) => (
                    <option key={num} value={num}>
                      {formatNum(num)} {t.proctoring.quickStats.perHallSuffix}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                {t.proctoring.setupTab.hallNamePlaceholder}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.halls.map((hall, idx) => {
                  const currentGrades = hall.grades ?? [];
                  const extraGrades = currentGrades.filter((g) => !examScheduleGrades.includes(g));
                  return (
                    <div
                      key={hall.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                    >
                      <input
                        type="text"
                        value={hall.name}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            halls: prev.halls.map((h) =>
                              h.id === hall.id ? { ...h, name: e.target.value } : h
                            ),
                          }))
                        }
                        placeholder={`${t.common.hall} ${formatNum(idx + 1)}`}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold focus:border-[#0f1e38] focus:outline-none"
                      />

                      {examScheduleGrades.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          {examScheduleGrades.map((grade) => {
                            const selected = currentGrades.includes(grade);
                            return (
                              <button
                                key={grade}
                                type="button"
                                onClick={() => toggleGradeInHall(hall.id, grade)}
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer transition-colors ${
                                  selected
                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                    : 'border-slate-300 bg-white text-slate-600 hover:border-indigo-300'
                                }`}
                              >
                                {grade}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            onClick={() => toggleAllGradesInHall(hall.id)}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                              examScheduleGrades.every((g) => currentGrades.includes(g))
                                ? 'border-purple-700 bg-purple-700 text-white'
                                : 'border-purple-300 bg-purple-50 text-purple-900 hover:bg-purple-100'
                            }`}
                          >
                            {examScheduleGrades.every((g) => currentGrades.includes(g))
                              ? t.common.delete
                              : t.common.all}
                          </button>
                        </div>
                      )}

                      {extraGrades.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {extraGrades.map((grade) => (
                            <span
                              key={grade}
                              className="inline-flex items-center gap-1 rounded-md border border-purple-300 bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-900"
                            >
                              {grade}
                              <button
                                type="button"
                                onClick={() => toggleGradeInHall(hall.id, grade)}
                                className="text-purple-500 hover:text-rose-600 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={hallGradeDrafts[hall.id] ?? ''}
                          onChange={(e) =>
                            setHallGradeDrafts((prev) => ({ ...prev, [hall.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addGradesToHall(hall.id, hallGradeDrafts[hall.id] ?? '');
                            }
                          }}
                          placeholder={`${t.common.grade}...`}
                          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] focus:border-[#0f1e38] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => addGradesToHall(hall.id, hallGradeDrafts[hall.id] ?? '')}
                          className="rounded-md bg-slate-800 px-2 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 shrink-0 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Exam Days Config */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-[#0f1e38]">
                {t.proctoring.setupTab.daysCardTitle} ({formatNum(state.days.filter((d) => !d.isOff).length)} / {formatNum(state.days.length)})
              </h3>
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600">
                  {t.proctoring.setupTab.daysCountLabel}:
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={state.days.length}
                  onChange={(e) => handleDayCountChange(Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums focus:border-[#0f1e38] focus:outline-none"
                />
              </div>
            </div>

            {/* Auto-fill Sequential Dates Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-slate-800">
                  {t.proctoring.setupTab.startDateLabel}:
                </span>
                <input
                  type="date"
                  value={state.days.find((d) => !d.isOff)?.date ?? ''}
                  onChange={(e) => handleAutoFillDaysFromStart(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-[#0f1e38] focus:outline-none"
                />
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipFriday}
                    onChange={(e) => {
                      const nextSkip = e.target.checked;
                      setSkipFriday(nextSkip);
                      const firstDate = state.days.find((d) => !d.isOff)?.date;
                      if (firstDate) handleAutoFillDaysFromStart(firstDate, nextSkip);
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                  />
                  <span>{t.proctoring.setupTab.skipFridayLabel}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoCascadeDates}
                    onChange={(e) => setAutoCascadeDates(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#0f1e38]"
                  />
                  <span>{t.proctoring.setupTab.generateDaysBtn}</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {state.days.map((day, idx) => (
                <div
                  key={day.id}
                  className={`rounded-lg border p-3 space-y-2 transition-colors ${
                    day.isOff
                      ? 'border-rose-200 bg-rose-50/40 opacity-80'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 pb-1.5">
                    <span className="text-xs font-bold text-[#0f1e38]">
                      {t.common.day} {formatNum(idx + 1)} {day.isOff ? `— ${t.common.offDay}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleDayOff(day.id)}
                      className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                        day.isOff
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'
                      }`}
                    >
                      {day.isOff ? (
                        <>
                          <Power className="h-3 w-3" />
                          <span>{t.common.show}</span>
                        </>
                      ) : (
                        <>
                          <PowerOff className="h-3 w-3" />
                          <span>{t.proctoring.setupTab.offDayToggle}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {t.common.day}
                      </label>
                      <input
                        type="text"
                        value={day.title}
                        disabled={day.isOff}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            days: prev.days.map((d) =>
                              d.id === day.id ? { ...d, title: e.target.value } : d
                            ),
                          }))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {t.common.date}
                      </label>
                      <input
                        type="date"
                        value={day.date}
                        disabled={day.isOff}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (idx === 0 && autoCascadeDates && val) {
                            handleAutoFillDaysFromStart(val);
                            return;
                          }
                          const autoDay = getWeekday(val, lang);
                          setState((prev) => ({
                            ...prev,
                            days: prev.days.map((d) =>
                              d.id === day.id
                                ? { ...d, date: val, title: autoDay || d.title }
                                : d
                            ),
                          }));
                        }}
                        className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs tabular-nums focus:border-[#0f1e38] focus:outline-none disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {t.proctoring.printSection.timeCol}
                      </label>
                      <input
                        type="text"
                        value={day.session}
                        disabled={day.isOff}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            days: prev.days.map((d) =>
                              d.id === day.id ? { ...d, session: e.target.value } : d
                            ),
                          }))
                        }
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none disabled:bg-slate-100"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {t.common.notes}
                      </label>
                      <input
                        type="text"
                        value={day.subjectNote ?? ''}
                        disabled={day.isOff}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            days: prev.days.map((d) =>
                              d.id === day.id ? { ...d, subjectNote: e.target.value } : d
                            ),
                          }))
                        }
                        placeholder={`${t.common.notes}...`}
                        className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none disabled:bg-slate-100"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: FAIRNESS & SUMMARY STATISTICS */}
      {activeSubTab === 'stats' && (
        <div className="no-print space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{t.proctoring.quickStats.examDaysCount}</p>
              <p className="mt-1 text-2xl font-bold text-[#0f1e38] tabular-nums">
                {formatNum(analysis.totalSlots - analysis.unfilledSlots)} / {formatNum(analysis.totalSlots)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{t.proctoring.quickStats.balanceCount}</p>
              <p className="mt-1 text-2xl font-bold text-[#0f1e38] tabular-nums">
                {formatNum(analysis.minCount)} — {formatNum(analysis.maxCount)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{t.proctoring.quickStats.conflictsCount}</p>
              <p
                className={`mt-1 text-xl font-bold ${
                  analysis.conflicts.length === 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {formatNum(analysis.conflicts.length)}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-[#0f1e38]">
                {t.proctoring.statsTab.title}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-start text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3 w-12 text-center">{t.common.numberSign}</th>
                    <th className="px-4 py-3">{t.proctoring.statsTab.colTeacher}</th>
                    <th className="px-4 py-3">{t.proctoring.statsTab.colStatus}</th>
                    <th className="px-4 py-3 text-center">{t.proctoring.statsTab.colAssigned}</th>
                    <th className="px-4 py-3 w-48">{t.proctoring.statsTab.colShare}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {state.teachers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        {t.proctoring.statsTab.noData}
                      </td>
                    </tr>
                  ) : (
                    state.teachers.map((teacherItem, idx) => {
                      const count = analysis.countsByTeacherId[teacherItem.id] ?? 0;
                      const maxVal = Math.max(analysis.maxCount, 1);
                      const pct = Math.round((count / maxVal) * 100);
                      return (
                        <tr key={teacherItem.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 text-center text-xs text-slate-500 tabular-nums">
                            {formatNum(idx + 1)}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">{teacherItem.name}</td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {teacherItem.reducedDuty && (
                              <span className="font-medium text-amber-800">
                                {t.proctoring.statsTab.reducedTag}
                                {typeof teacherItem.maxShifts === 'number'
                                  ? ` (${formatNum(teacherItem.maxShifts)})`
                                  : ''}
                              </span>
                            )}
                            {teacherItem.reducedDuty && teacherItem.absentDayIds.length > 0 && ' · '}
                            {teacherItem.absentDayIds.length > 0 && (
                              <span className="text-rose-700">
                                {t.proctoring.printSection.absentBadge}:{' '}
                                {formatNum(teacherItem.absentDayIds.length)}
                              </span>
                            )}
                            {!teacherItem.reducedDuty &&
                              teacherItem.absentDayIds.length === 0 &&
                              (teacherItem.note || t.proctoring.statsTab.regularTag)}
                          </td>
                          <td className="px-4 py-3 text-center font-bold text-[#0f1e38] tabular-nums">
                            {formatNum(count)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-[#0f1e38]"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Paste Modal */}
      {showBulkModal && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {t.proctoring.teachersTab.bulkTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-xs sm:text-sm text-slate-600">
              {t.proctoring.teachersTab.bulkHint}
            </p>
            <textarea
              rows={7}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={t.proctoring.teachersTab.bulkPlaceholder}
              className="mt-3 w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#0f1e38] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleBulkAddTeachers}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-700 cursor-pointer"
              >
                {t.proctoring.teachersTab.bulkSubmit}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs no-print"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-bold text-slate-900">
              {t.proctoring.actions.resetConfirmTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {t.proctoring.actions.resetConfirmBody}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t.common.no}
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 cursor-pointer"
              >
                {t.common.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
