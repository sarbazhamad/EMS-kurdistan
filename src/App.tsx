import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResetModal } from './components/ResetModal';
import { ExamScheduleBuilderView } from './components/examBuilder/ExamScheduleBuilderView';
import { usePWAInstall } from './hooks/usePWAInstall';
import { ScheduleView } from './components/ScheduleView';
import { SettingsView } from './components/SettingsView';
import { StatsView } from './components/StatsView';
import { TeachersView } from './components/TeachersView';
import {
  createEmptyAppState,
  createSampleAppState,
  STORAGE_KEY,
} from './data/defaultData';
import {
  ActiveTab,
  AppState,
  ExamDay,
  ExamHall,
  OfficialHeader,
  PrintSettings,
  ScheduleMap,
  Teacher,
} from './types/schedule';
import { auditSchedule } from './utils/conflicts';
import {
  exportScheduleToCsv,
  exportScheduleToExcel,
  exportStatsToCsv,
} from './utils/exportData';
import { KURDISH_WEEKDAYS, toKurdishDigits } from './utils/kurdishNumbers';
import { generateFairSchedule } from './utils/scheduler';

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleAppState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (
      !parsed ||
      !Array.isArray(parsed.teachers) ||
      !Array.isArray(parsed.halls) ||
      !Array.isArray(parsed.days) ||
      !parsed.header
    ) {
      return createSampleAppState();
    }
    const migratedHeader: OfficialHeader = {
      ...parsed.header,
      directorateName:
        parsed.header.directorateName === 'بەڕێوەبەرایەتی پەروەردەی ناوەندی هەولێر'
          ? 'بەڕێوەبەرایەتی پەروەردەی ڕانیە'
          : parsed.header.directorateName,
      schoolName:
        parsed.header.schoolName === 'ئامادەیی کوردستانی تێکەڵاو'
          ? 'ئامادەیی (زەند)ی وێژەیی'
          : parsed.header.schoolName,
      principalName:
        parsed.header.principalName === 'م. ئازاد کەریم عەبدوڵڵا'
          ? 'محمد پیرۆت عبداللە'
          : parsed.header.principalName,
    };

    return {
      header: migratedHeader,
      teachers: parsed.teachers,
      halls: parsed.halls,
      days: parsed.days,
      proctorsPerHall:
        typeof parsed.proctorsPerHall === 'number' && parsed.proctorsPerHall >= 1
          ? parsed.proctorsPerHall
          : 2,
      schedule: parsed.schedule ?? {},
      printSettings: parsed.printSettings ?? {
        orientation: 'landscape',
        includeStats: false,
        includeSignatures: true,
      },
      lastGeneratedAt: parsed.lastGeneratedAt ?? null,
    };
  } catch {
    return createSampleAppState();
  }
}

function normalizeScheduleShape(
  schedule: ScheduleMap,
  days: ExamDay[],
  halls: ExamHall[],
  proctorsPerHall: number
): ScheduleMap {
  const next: ScheduleMap = {};
  for (const day of days) {
    next[day.id] = {};
    for (const hall of halls) {
      const existing = schedule[day.id]?.[hall.id] ?? [];
      next[day.id][hall.id] = Array.from({ length: proctorsPerHall }, (_, i) =>
        existing[i] ?? null
      );
    }
  }
  return next;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('schedule');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [installBannerDismissed, setInstallBannerDismissed] = useState(false);
  const examBuilderPrintRef = useRef<(() => void) | null>(null);
  const { isInstallable, isInstalled } = usePWAInstall();

  // Persist to LocalStorage automatically
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // Auto-dismiss transient toast feedback
  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  // Live audit of conflicts and teacher statistics
  const audit = useMemo(
    () =>
      auditSchedule(
        state.schedule,
        state.teachers,
        state.halls,
        state.days,
        state.proctorsPerHall
      ),
    [state.schedule, state.teachers, state.halls, state.days, state.proctorsPerHall]
  );

  const dutyCountByTeacher = useMemo(
    () => new Map(audit.teacherStats.map((s) => [s.teacher.id, s.totalDuties])),
    [audit.teacherStats]
  );

  // Generate / Reshuffle handlers
  const runGeneration = (seed: number, message: string) => {
    const result = generateFairSchedule(
      state.teachers,
      state.halls,
      state.days,
      state.proctorsPerHall,
      seed
    );
    setState((prev) => ({
      ...prev,
      schedule: result.schedule,
      lastGeneratedAt: new Date().toISOString(),
    }));
    setActiveTab('schedule');
    if (result.unfilledSlots > 0) {
      showToast(
        `${message} — ئاگاداری: ${toKurdishDigits(result.unfilledSlots)} خانە بەتاڵ ماوەتەوە`
      );
    } else {
      showToast(message);
    }
  };

  const handleGenerate = () => {
    runGeneration(Date.now(), 'خشتەی چاودێری بە شێوەیەکی دادپەروەرانە دروست کرا');
  };

  const handleReshuffle = () => {
    const freshSeed = Math.floor(Math.random() * 2147483647) ^ Date.now();
    runGeneration(freshSeed, 'دابەشکردنەوەی هەڕەمەکی نوێ بە هەمان مەرجەکان ئەنجام درا');
  };

  // Manual slot edit
  const handleUpdateSlot = (
    dayId: string,
    hallId: string,
    slotIndex: number,
    teacherId: string | null
  ) => {
    setState((prev) => {
      const nextSchedule: ScheduleMap = {
        ...prev.schedule,
        [dayId]: {
          ...(prev.schedule[dayId] ?? {}),
          [hallId]: [...(prev.schedule[dayId]?.[hallId] ?? Array(prev.proctorsPerHall).fill(null))],
        },
      };
      nextSchedule[dayId][hallId][slotIndex] = teacherId;
      return { ...prev, schedule: nextSchedule };
    });
  };

  // Smart swap between two halls on the same day to prevent conflicts
  const handleSwapSlotWithDayOccurrence = (
    dayId: string,
    targetHallId: string,
    targetSlotIndex: number,
    incomingTeacherId: string
  ) => {
    setState((prev) => {
      const dayRow = prev.schedule[dayId] ?? {};
      const nextDayRow: Record<string, (string | null)[]> = {};
      for (const h of prev.halls) {
        nextDayRow[h.id] = [
          ...(dayRow[h.id] ?? Array.from({ length: prev.proctorsPerHall }, () => null)),
        ];
      }

      const displacedTeacherId = nextDayRow[targetHallId]?.[targetSlotIndex] ?? null;

      // Find where incomingTeacherId is currently assigned on this day
      for (const h of prev.halls) {
        const idx = nextDayRow[h.id].indexOf(incomingTeacherId);
        if (idx !== -1 && !(h.id === targetHallId && idx === targetSlotIndex)) {
          nextDayRow[h.id][idx] = displacedTeacherId;
          break;
        }
      }

      nextDayRow[targetHallId][targetSlotIndex] = incomingTeacherId;

      return {
        ...prev,
        schedule: {
          ...prev.schedule,
          [dayId]: nextDayRow,
        },
      };
    });
    showToast('جێگۆڕکێی چاودێرەکان بە سەرکەوتوویی ئەنجام درا');
  };

  // Teachers CRUD
  const handleAddTeacher = (data: Omit<Teacher, 'id'>) => {
    const newTeacher: Teacher = {
      ...data,
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setState((prev) => ({
      ...prev,
      teachers: [...prev.teachers, newTeacher],
    }));
    showToast(`${newTeacher.name} زیاد کرا`);
  };

  const handleAddTeachersBulk = (names: string[]): number => {
    const now = Date.now();
    const newEntries: Teacher[] = names.map((name, i) => ({
      id: `t-${now}-${i}`,
      name,
      loadType: 'normal',
      unavailableDayIds: [],
      note: '',
    }));
    setState((prev) => ({
      ...prev,
      teachers: [...prev.teachers, ...newEntries],
    }));
    showToast(`${toKurdishDigits(newEntries.length)} مامۆستای نوێ زیاد کران`);
    return newEntries.length;
  };

  const handleUpdateTeacher = (id: string, updates: Partial<Teacher>) => {
    setState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  };

  const handleDeleteTeacher = (id: string) => {
    setState((prev) => {
      const nextSchedule: ScheduleMap = {};
      for (const dayId of Object.keys(prev.schedule)) {
        nextSchedule[dayId] = {};
        for (const hallId of Object.keys(prev.schedule[dayId])) {
          nextSchedule[dayId][hallId] = prev.schedule[dayId][hallId].map((tid) =>
            tid === id ? null : tid
          );
        }
      }
      return {
        ...prev,
        teachers: prev.teachers.filter((t) => t.id !== id),
        schedule: nextSchedule,
      };
    });
  };

  // Halls & Days settings handlers
  const handleSetHallsCount = (count: number) => {
    setState((prev) => {
      const nextHalls: ExamHall[] = [...prev.halls];
      if (count > nextHalls.length) {
        for (let i = nextHalls.length; i < count; i++) {
          nextHalls.push({
            id: `hall-${Date.now()}-${i + 1}`,
            name: `هۆڵی ${toKurdishDigits(i + 1)}`,
            location: '',
          });
        }
      } else if (count < nextHalls.length) {
        nextHalls.length = count;
      }
      return {
        ...prev,
        halls: nextHalls,
        schedule: normalizeScheduleShape(
          prev.schedule,
          prev.days,
          nextHalls,
          prev.proctorsPerHall
        ),
      };
    });
  };

  const handleUpdateHall = (id: string, updates: Partial<ExamHall>) => {
    setState((prev) => ({
      ...prev,
      halls: prev.halls.map((h) => (h.id === id ? { ...h, ...updates } : h)),
    }));
  };

  const handleSetProctorsPerHall = (count: number) => {
    setState((prev) => ({
      ...prev,
      proctorsPerHall: count,
      schedule: normalizeScheduleShape(prev.schedule, prev.days, prev.halls, count),
    }));
  };

  const handleAddDay = () => {
    setState((prev) => {
      const nextIdx = prev.days.length;
      const newDay: ExamDay = {
        id: `day-${Date.now()}`,
        dayName: KURDISH_WEEKDAYS[nextIdx % KURDISH_WEEKDAYS.length],
        date: `٢٠٢٦/٠٥/${toKurdishDigits(10 + nextIdx)}`,
        subject: `وانەی ${toKurdishDigits(nextIdx + 1)}`,
        session: '٠٨:٣٠ بەیانی',
      };
      const nextDays = [...prev.days, newDay];
      return {
        ...prev,
        days: nextDays,
        schedule: normalizeScheduleShape(
          prev.schedule,
          nextDays,
          prev.halls,
          prev.proctorsPerHall
        ),
      };
    });
  };

  const handleUpdateDay = (id: string, updates: Partial<ExamDay>) => {
    setState((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));
  };

  const handleDeleteDay = (id: string) => {
    setState((prev) => {
      if (prev.days.length <= 1) return prev;
      const nextDays = prev.days.filter((d) => d.id !== id);
      const nextTeachers = prev.teachers.map((t) => ({
        ...t,
        unavailableDayIds: t.unavailableDayIds.filter((did) => did !== id),
      }));
      return {
        ...prev,
        days: nextDays,
        teachers: nextTeachers,
        schedule: normalizeScheduleShape(
          prev.schedule,
          nextDays,
          prev.halls,
          prev.proctorsPerHall
        ),
      };
    });
  };

  const handleChangeHeader = (header: OfficialHeader) => {
    setState((prev) => ({ ...prev, header }));
  };

  const handleUpdatePrintSettings = (printSettings: PrintSettings) => {
    setState((prev) => ({ ...prev, printSettings }));
  };

  const handlePrint = () => {
    if (activeTab !== 'schedule') {
      setActiveTab('schedule');
      window.setTimeout(() => window.print(), 120);
    } else {
      window.print();
    }
  };

  const handleExportCsv = () => {
    exportScheduleToCsv(
      state.header,
      state.schedule,
      state.teachers,
      state.halls,
      state.days,
      state.proctorsPerHall
    );
    showToast('فایلی CSV خشتەی چاودێری دابەزێنرا');
  };

  const handleExportExcel = () => {
    exportScheduleToExcel(
      state.header,
      state.schedule,
      state.teachers,
      state.halls,
      state.days,
      state.proctorsPerHall,
      audit.teacherStats
    );
    showToast('فایلی Excel خشتەی چاودێری و ئامار دابەزێنرا');
  };

  const handleExportStatsCsv = () => {
    exportStatsToCsv(state.header, audit.teacherStats);
    showToast('فایلی CSV ئاماری مامۆستایان دابەزێنرا');
  };

  const handleRestoreSample = () => {
    const fresh = createSampleAppState();
    setState(fresh);
    setActiveTab('schedule');
    showToast('داتای نموونەیی سەرەتایی گەڕێنرایەوە');
  };

  const handleClearAll = () => {
    const empty = createEmptyAppState();
    setState(empty);
    setActiveTab('teachers');
    showToast('تەواوی داتاکان سڕانەوە');
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'schedule', label: 'خشتەی چاودێری' },
    { id: 'teachers', label: 'مامۆستایان' },
    { id: 'settings', label: 'هۆڵ و ڕۆژەکان' },
    { id: 'stats', label: 'ئامار و پشکنین' },
    { id: 'examBuilder', label: 'دروستکردنی خشتەی تاقیکردنەوەکان' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#0F172A] print:bg-white">
      {/* Dynamic @page orientation for A4 printing (examBuilder renders its own @page rule) */}
      {activeTab !== 'examBuilder' && (
        <style>{`
          @media print {
            @page {
              size: A4 ${state.printSettings.orientation};
              margin: 10mm;
            }
          }
        `}</style>
      )}

      {/* Strict 3-Zone Top Bar Contract (hidden when printing) */}
      <header className="no-print bg-[#0F2447] text-white border-b border-[#B48A3E]/40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            className="font-formal text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C9A24B] rounded"
          >
            ڕێکخەری چاودێری تاقیکردنەوە
          </button>

          {/* Zone 2: 5 clean single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-6" aria-label="بەشەکانی بەرنامە">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white border-[#C9A24B]'
                      : 'text-slate-300 border-transparent hover:text-white hover:border-slate-400/50'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Contextual Primary CTA button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'examBuilder') {
                  examBuilderPrintRef.current?.();
                } else {
                  handleGenerate();
                }
              }}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F2447] bg-[#E5C16C] hover:bg-[#DFB654] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {activeTab === 'examBuilder' ? 'چاپکردنی خشتە' : 'دروستکردنی خشتە'}
            </button>
          </div>
        </div>

        {/* Mobile / tablet navigation row (non-sticky, hidden on lg+) */}
        <nav
          className="lg:hidden border-t border-white/10 px-4 flex items-center gap-5 overflow-x-auto"
          aria-label="بەشەکانی مۆبایل"
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white border-[#C9A24B]'
                    : 'text-slate-300 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Workspace */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-6 print:p-0 print:max-w-none ${
          activeTab === 'examBuilder' ? 'max-w-[1440px]' : 'max-w-[1400px]'
        }`}
      >
        {isInstallable && !isInstalled && !installBannerDismissed && (
          <div className="no-print mb-5 bg-white border border-[#B48A3E]/60 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm text-[#0F2447]">
              <strong className="font-bold">ئەم بەرنامەیە ئامادەیە بۆ دابەزاندن لەسەر شاشە:</strong>{' '}
              <span className="text-slate-600">
                دەتوانیت ڕاستەوخۆ وەک ئەپ دایببەزێنیت و بە بێ ئینتەرنێتیش کاری پێ بکەیت.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton
                variant="banner"
                onInstalled={() => showToast('بەرنامەکە بە سەرکەوتوویی وەک ئەپ دابەزێنرا')}
              />
              <button
                type="button"
                onClick={() => setInstallBannerDismissed(true)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded"
                aria-label="داخستنی ئاگادارکردنەوە"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'schedule' && (
          <ScheduleView
            header={state.header}
            teachers={state.teachers}
            halls={state.halls}
            days={state.days}
            proctorsPerHall={state.proctorsPerHall}
            schedule={state.schedule}
            audit={audit}
            printSettings={state.printSettings}
            onChangeHeader={handleChangeHeader}
            onGenerate={handleGenerate}
            onReshuffle={handleReshuffle}
            onUpdateSlot={handleUpdateSlot}
            onSwapSlotWithDayOccurrence={handleSwapSlotWithDayOccurrence}
            onUpdatePrintSettings={handleUpdatePrintSettings}
            onExportCsv={handleExportCsv}
            onExportExcel={handleExportExcel}
            onPrint={handlePrint}
            onOpenReset={() => setResetModalOpen(true)}
            onGoToTeachers={() => setActiveTab('teachers')}
            onGoToExamBuilder={() => setActiveTab('examBuilder')}
          />
        )}

        {activeTab === 'teachers' && (
          <TeachersView
            teachers={state.teachers}
            days={state.days}
            dutyCountByTeacher={dutyCountByTeacher}
            onAddTeacher={handleAddTeacher}
            onAddTeachersBulk={handleAddTeachersBulk}
            onUpdateTeacher={handleUpdateTeacher}
            onDeleteTeacher={handleDeleteTeacher}
            onGenerateSchedule={handleGenerate}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            halls={state.halls}
            days={state.days}
            proctorsPerHall={state.proctorsPerHall}
            header={state.header}
            printSettings={state.printSettings}
            teachers={state.teachers}
            onSetHallsCount={handleSetHallsCount}
            onUpdateHall={handleUpdateHall}
            onSetProctorsPerHall={handleSetProctorsPerHall}
            onAddDay={handleAddDay}
            onUpdateDay={handleUpdateDay}
            onDeleteDay={handleDeleteDay}
            onChangeHeader={handleChangeHeader}
            onUpdatePrintSettings={handleUpdatePrintSettings}
            onGenerateSchedule={handleGenerate}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView audit={audit} onExportStatsCsv={handleExportStatsCsv} />
        )}

        {activeTab === 'examBuilder' && (
          <ExamScheduleBuilderView
            onNotify={showToast}
            printTriggerRef={examBuilderPrintRef}
            invigilationDays={state.days}
          />
        )}
      </main>

      {/* Quiet Footer (hidden in print) */}
      <footer className="no-print border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>{state.header.schoolName} — سیستەمی کارگێڕی ڕێکخستنی چاودێری تاقیکردنەوەکان</span>
          <div className="flex flex-wrap items-center gap-3">
            <span>هەموو زانیارییەکان خۆکارانە پاشەکەوت دەکرێن و بێ ئینتەرنێت کار دەکات</span>
            <PWAInstallButton
              onInstalled={() => showToast('بەرنامەکە بە سەرکەوتوویی وەک ئەپ دابەزێنرا')}
            />
          </div>
        </div>
      </footer>

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Reset / Restore Modal */}
      <ResetModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onRestoreSample={handleRestoreSample}
        onClearAll={handleClearAll}
      />

      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 left-5 z-50 bg-[#0F2447] text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-md shadow-lg border border-[#C9A24B]/50"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
