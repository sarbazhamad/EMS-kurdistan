import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarDays,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Printer,
  RefreshCw,
  RotateCcw,
  Rows3,
  Search,
  Shuffle,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wand2,
  X,
  ZoomIn,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { createInitialProctoringState } from '../data/sampleData';
import { LogoPosition } from '../types/examSchedule';
import { ExamDay, ExamHall, ProctoringState, Teacher } from '../types/proctoring';
import { analyzeSchedule, generateFairSchedule } from '../utils/proctoringAlgorithm';
import {
  exportElementAsPdf,
  exportElementAsPng,
  exportProctoringCSV,
  exportProctoringExcel,
  formatKurdishDate,
  generateSequentialDates,
  getWeekday,
  triggerPrintWithPdfFallback,
} from '../utils/exportHelpers';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo, LogoSizeControl } from './AnchoredLogo';
import { FontPickerControl } from './FontPickerControl';
import { FontSizeControl } from './FontSizeControl';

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
          return {
            ...parsed,
            paperSize: parsed.paperSize === 'A3' ? 'A3' : 'A4',
            fontSize:
              typeof parsed.fontSize === 'number' && Number.isFinite(parsed.fontSize)
                ? Math.max(6, Math.min(28, parsed.fontSize))
                : undefined,
            rowPadding:
              typeof parsed.rowPadding === 'number' && Number.isFinite(parsed.rowPadding)
                ? Math.max(1, Math.min(28, parsed.rowPadding))
                : undefined,
            sheetScale:
              typeof parsed.sheetScale === 'number' && Number.isFinite(parsed.sheetScale)
                ? Math.max(50, Math.min(140, parsed.sheetScale))
                : undefined,
          };
        }
      }
    } catch {
      // Fallback to initial sample data
    }
    return createInitialProctoringState(lang);
  });

  const [activeSubTab, setActiveSubTab] = useState<SubTab>('schedule');
  const [selectedDayId, setSelectedDayId] = useState<string>('all');
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);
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

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setState((prev) => ({
        ...prev,
        logo: {
          dataUrl,
          show: true,
          position: prev.logo?.position ?? 'right',
          size: prev.logo?.size ?? 58,
        },
      }));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleImportLogo = () => {
    try {
      const schedRaw = localStorage.getItem('zend_exam_schedule_builder_v1');
      const formsRaw = localStorage.getItem('zend_exam_forms_v2');
      const schedParsed = schedRaw ? (JSON.parse(schedRaw) as { logo?: { dataUrl?: string | null; position?: LogoPosition; size?: number } }) : null;
      const formsParsed = formsRaw ? (JSON.parse(formsRaw) as { logo?: { dataUrl?: string | null; position?: LogoPosition; size?: number } }) : null;
      const source = schedParsed?.logo?.dataUrl ? schedParsed.logo : formsParsed?.logo?.dataUrl ? formsParsed.logo : null;
      if (!source?.dataUrl) {
        showToast(t.examForms.headerEditor.logoTitle);
        return;
      }
      setState((prev) => ({
        ...prev,
        logo: {
          dataUrl: source.dataUrl ?? null,
          show: true,
          position: source.position ?? prev.logo?.position ?? 'right',
          size: source.size ?? prev.logo?.size ?? 58,
        },
      }));
    } catch {
      // Ignore parse errors
    }
  };

  const noRepeatInSameHall = state.noRepeatInSameHall ?? true;

  const analysis = useMemo(
    () =>
      analyzeSchedule(
        state.assignments,
        state.teachers,
        state.days,
        state.halls,
        state.proctorsPerHall,
        lang,
        noRepeatInSameHall
      ),
    [
      state.assignments,
      state.teachers,
      state.days,
      state.halls,
      state.proctorsPerHall,
      lang,
      noRepeatInSameHall,
    ]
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

  const hallTeacherDays = useMemo(() => {
    const map = new Map<string, Map<string, Set<string>>>();
    state.halls.forEach((h) => map.set(h.id, new Map()));
    state.days
      .filter((d) => !d.isOff)
      .forEach((day) => {
        state.halls.forEach((hall) => {
          const slots = state.assignments[day.id]?.[hall.id] ?? [];
          const hMap = map.get(hall.id)!;
          slots.forEach((tid) => {
            if (!tid) return;
            const set = hMap.get(tid) ?? new Set<string>();
            set.add(day.id);
            hMap.set(tid, set);
          });
        });
      });
    return map;
  }, [state.assignments, state.days, state.halls]);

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
      lang,
      { noRepeatInSameHall }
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

  const paperSize: 'A4' | 'A3' = state.paperSize === 'A3' ? 'A3' : 'A4';
  const { bodyFont, headingFont } = useMemo(
    () => resolveFontStacks(state.fontFamily, lang),
    [state.fontFamily, lang]
  );
  const activeDays = useMemo(() => state.days.filter((d) => !d.isOff), [state.days]);
  const selectedDayObj = useMemo(
    () => (selectedDayId === 'all' ? null : activeDays.find((d) => d.id === selectedDayId) ?? null),
    [selectedDayId, activeDays]
  );
  const daysToRender = useMemo(
    () => (selectedDayObj ? [selectedDayObj] : activeDays),
    [selectedDayObj, activeDays]
  );

  const isExporting = isExportingPng || isExportingPdf;
  const hallCount = Math.max(1, state.halls.length);
  const rowSlots = Math.max(1, daysToRender.length * state.proctorsPerHall);
  const isA3 = paperSize === 'A3';
  const targetWidthPx = isA3
    ? state.orientation === 'landscape'
      ? 1540
      : 1100
    : state.orientation === 'landscape'
    ? 1080
    : 780;
  const targetHeightPx = isA3
    ? state.orientation === 'landscape'
      ? 1065
      : 1555
    : state.orientation === 'landscape'
    ? 740
    : 1110;

  const isVerySparse = daysToRender.length <= 4 && hallCount <= 4;
  const isSparse = daysToRender.length <= 7 && hallCount <= 5;

  const autoFontSizePx =
    daysToRender.length > 12 || hallCount > 11 || rowSlots > 28
      ? isA3
        ? 9
        : 7.5
      : daysToRender.length > 8 || hallCount > 7 || rowSlots > 18
      ? isA3
        ? 10.5
        : 9
      : isVerySparse
      ? isA3
        ? 16
        : 13.5
      : isSparse
      ? isA3
        ? 14
        : 12.2
      : isA3
      ? 12.5
      : 11;

  const hasCustomFontSize =
    typeof state.fontSize === 'number' && Number.isFinite(state.fontSize);
  const effectiveFontSizePx = hasCustomFontSize
    ? Math.max(6, Math.min(28, state.fontSize as number))
    : autoFontSizePx;
  // Keep header & footer compact so increasing table text size gives maximum room to the table
  const headerFooterScale = hasCustomFontSize
    ? Math.max(0.85, Math.min(1.08, effectiveFontSizePx / Math.max(10, autoFontSizePx)))
    : 1;

  const autoRowPaddingPx =
    daysToRender.length > 9 || hallCount > 8 ? 3 : isSparse ? 9 : 6;
  const hasCustomRowPadding =
    typeof state.rowPadding === 'number' && Number.isFinite(state.rowPadding);
  const effectiveRowPaddingPx = hasCustomRowPadding
    ? Math.max(1, Math.min(28, state.rowPadding as number))
    : autoRowPaddingPx;
  const effectiveCellPadXPx = Math.max(3, Math.round(effectiveRowPaddingPx * 1.15));

  const dayColWidthPct =
    hallCount <= 2
      ? 24
      : hallCount <= 4
      ? 20
      : hallCount <= 6
      ? 16
      : hallCount <= 9
      ? 13
      : 10;
  const hallColWidthPct = (100 - dayColWidthPct) / hallCount;

  const baseExportWidthPx =
    hallCount > 8
      ? Math.max(targetWidthPx, Math.min(isA3 ? 1960 : 1680, 120 + hallCount * (isA3 ? 115 : 98)))
      : targetWidthPx;
  const estHallColWidthPx = Math.max(36, (baseExportWidthPx - 95) / hallCount);
  const avgTeacherChars =
    state.teachers.length > 0
      ? Math.min(
          32,
          Math.max(
            10,
            state.teachers.reduce((sum, tc) => sum + tc.name.trim().length, 0) /
              state.teachers.length
          )
        )
      : 16;
  const charsPerLine = Math.max(6, Math.floor((estHallColWidthPx - 8) / (effectiveFontSizePx * 0.56)));
  const estLinesPerProctor = Math.max(1, Math.ceil(avgTeacherChars / charsPerLine));
  const estRowHeight =
    state.proctorsPerHall * (estLinesPerProctor * effectiveFontSizePx * 1.32 + 4) +
    effectiveRowPaddingPx * 2 +
    4;
  const estTotalHeight = 155 + daysToRender.length * estRowHeight;
  const heightZoom = targetHeightPx / estTotalHeight;
  const widthZoom = targetWidthPx / baseExportWidthPx;
  const autoPrintZoom = Math.max(
    0.25,
    Math.min(1, Number(Math.min(heightZoom, widthZoom).toFixed(3)))
  );
  const hasCustomScale =
    typeof state.sheetScale === 'number' && Number.isFinite(state.sheetScale);
  const effectiveScalePct = hasCustomScale
    ? Math.max(50, Math.min(140, Math.round(state.sheetScale as number)))
    : 100;
  const screenZoom = hasCustomScale ? effectiveScalePct / 100 : 1;
  const printZoom = hasCustomScale
    ? Math.max(0.25, Math.min(autoPrintZoom, Number((effectiveScalePct / 100).toFixed(3))))
    : autoPrintZoom;
  const exportWidthPx = hasCustomScale
    ? Math.round(baseExportWidthPx / Math.max(0.65, Math.min(1.4, effectiveScalePct / 100)))
    : baseExportWidthPx;

  const fitProctoringSheet = useCallback(
    (enable: boolean, forPrint = false) => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const table = sheet.querySelector<HTMLTableElement>('.proctoring-print-table');
      const rows = table
        ? Array.from(table.tBodies).flatMap((tb) => Array.from(tb.rows))
        : [];
      const allCells = table
        ? Array.from(table.querySelectorAll<HTMLTableCellElement>('th, td'))
        : [];

      rows.forEach((tr) => {
        tr.style.height = '';
      });
      allCells.forEach((cell) => {
        cell.style.padding = `${effectiveRowPaddingPx}px ${effectiveCellPadXPx}px`;
      });
      if (table) {
        table.style.lineHeight = '';
        table.style.fontSize = `${effectiveFontSizePx}px`;
      }
      sheet.style.zoom = '';
      sheet.style.width = !forPrint && enable ? `${exportWidthPx}px` : '';

      if (!enable || rows.length === 0) {
        if (forPrint) sheet.classList.remove('export-capture-mode');
        sheet.style.minHeight = '';
        sheet.style.display = '';
        sheet.style.flexDirection = '';
        sheet.style.justifyContent = '';
        return;
      }

      if (forPrint) {
        sheet.classList.add('export-capture-mode');
      }
      sheet.style.display = 'flex';
      sheet.style.flexDirection = 'column';
      sheet.style.justifyContent = 'space-between';
      sheet.style.minHeight = `${targetHeightPx}px`;

      let curH = sheet.scrollHeight;

      // Step 1: If large table text pushes past 1 page height, compact cell padding & line-height first
      if (curH > targetHeightPx && table) {
        table.style.lineHeight = '1.12';
        allCells.forEach((cell) => {
          cell.style.padding = '2px 3px';
        });
        curH = sheet.scrollHeight;
      }

      // Step 2: If still taller/wider than 1 page, fit cleanly onto 1 single page without page 2 overflow
      const curW = sheet.scrollWidth;
      if (curH > targetHeightPx || curW > targetWidthPx) {
        if (forPrint) {
          const exactZoom = Math.max(
            0.22,
            Math.min(
              1,
              (targetHeightPx / Math.max(curH, 1)) * 0.985,
              (targetWidthPx / Math.max(curW, 1)) * 0.985
            )
          );
          sheet.style.zoom = String(Number(exactZoom.toFixed(3)));
          sheet.style.minHeight = `${Math.round(targetHeightPx / exactZoom)}px`;
        } else {
          // For PNG/PDF: adjust font down step-by-step only if needed so 1 page fits tightly with zero page 2
          let trialFont = effectiveFontSizePx;
          while (sheet.scrollHeight > targetHeightPx && trialFont > 6.5) {
            trialFont = Math.max(6.5, Number((trialFont - 0.5).toFixed(1)));
            table!.style.fontSize = `${trialFont}px`;
            table!.querySelectorAll<HTMLElement>('.export-show-block').forEach((el) => {
              el.style.fontSize = `${trialFont}px`;
            });
          }
          curH = sheet.scrollHeight;
        }
      }

      // Step 3: Fill remaining vertical slack evenly so 1 page looks balanced edge-to-edge
      curH = sheet.scrollHeight;
      const slack = Math.floor(targetHeightPx - curH);
      if (slack > 4) {
        const baseHeights = rows.map((tr) => tr.offsetHeight);
        const extraEach = Math.floor(slack / rows.length);
        const remainder = slack - extraEach * rows.length;
        rows.forEach((tr, i) => {
          const nextH = Math.floor(baseHeights[i] + extraEach + (i < remainder ? 1 : 0));
          if (nextH > 0) tr.style.height = `${nextH}px`;
        });
        const afterH = sheet.scrollHeight;
        if (afterH > targetHeightPx) {
          const over = Math.ceil(afterH - targetHeightPx);
          const trimEach = Math.floor(over / rows.length);
          const trimRem = over - trimEach * rows.length;
          rows.forEach((tr, i) => {
            const cur = parseFloat(tr.style.height) || baseHeights[i];
            const adj = Math.max(baseHeights[i], cur - trimEach - (i < trimRem ? 1 : 0));
            tr.style.height = `${adj}px`;
          });
        }
      }
    },
    [
      effectiveCellPadXPx,
      effectiveFontSizePx,
      effectiveRowPaddingPx,
      exportWidthPx,
      targetHeightPx,
      targetWidthPx,
    ]
  );

  useEffect(() => {
    const onBeforePrint = () => fitProctoringSheet(true, true);
    const onAfterPrint = () => fitProctoringSheet(false, true);
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('afterprint', onAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('afterprint', onAfterPrint);
    };
  }, [fitProctoringSheet]);

  const getExportSuffix = () => {
    const sizeTag = paperSize;
    if (!selectedDayObj) return `-${sizeTag}`;
    const dayTitle = selectedDayObj.date
      ? getWeekday(selectedDayObj.date, lang) || localizeText(selectedDayObj.title)
      : localizeText(selectedDayObj.title);
    return `-${dayTitle}-${sizeTag}`;
  };

  const handlePrint = () => {
    if (activeSubTab !== 'schedule') {
      flushSync(() => {
        setActiveSubTab('schedule');
      });
    }
    triggerPrintWithPdfFallback(() => {
      void handleDownloadPdf();
    });
  };

  const handleDownloadPng = async () => {
    if (activeSubTab !== 'schedule') {
      setActiveSubTab('schedule');
      await new Promise((r) => setTimeout(r, 90));
    }
    if (!sheetRef.current) return;
    setIsExportingPng(true);
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      fitProctoringSheet(true, false);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      const base = t.proctoring.exports.pngFileName.replace(/\.png$/i, '');
      await exportElementAsPng(
        sheetRef.current,
        `${base}${getExportSuffix()}.png`,
        isA3 ? 2.3 : 3
      );
      showToast(t.proctoring.toasts.pngOk);
    } catch {
      showToast(t.proctoring.toasts.pngErr);
    } finally {
      fitProctoringSheet(false, false);
      setIsExportingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (activeSubTab !== 'schedule') {
      setActiveSubTab('schedule');
      await new Promise((r) => setTimeout(r, 90));
    }
    if (!sheetRef.current) return;
    setIsExportingPdf(true);
    try {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      fitProctoringSheet(true, false);
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
      );
      const base = t.proctoring.exports.pdfFileName.replace(/\.pdf$/i, '');
      await exportElementAsPdf(sheetRef.current, `${base}${getExportSuffix()}.pdf`, {
        format: isA3 ? 'a3' : 'a4',
        orientation: state.orientation,
        marginMm: 7,
      });
      showToast(t.proctoring.toasts.pdfOk);
    } catch {
      showToast(t.proctoring.toasts.pdfErr);
    } finally {
      fitProctoringSheet(false, false);
      setIsExportingPdf(false);
    }
  };

  const handleResetAll = () => {
    const fresh = createInitialProctoringState(lang);
    setState(fresh);
    setSelectedDayId('all');
    setGenerationWarnings([]);
    setShowResetConfirm(false);
    showToast(t.proctoring.toasts.resetOk);
  };

  const filteredTeachers = state.teachers.filter((t) =>
    t.name.toLowerCase().includes(teacherSearch.trim().toLowerCase())
  );

  // Build dynamic A4 / A3 strict single-page print orientation CSS
  const printPageStyle = `
    @media print {
      @page { size: ${paperSize} ${state.orientation}; margin: 7mm; }
      .proctoring-sheet-root {
        width: ${printZoom < 0.99 ? `${Math.round(targetWidthPx / printZoom)}px` : '100%'} !important;
        max-width: none !important;
        min-height: 98vh !important;
        display: flex !important;
        flex-direction: column !important;
        justify-content: space-between !important;
        border: none !important;
        padding: 8px 10px !important;
        overflow: visible !important;
        zoom: ${printZoom};
        break-inside: avoid !important;
        page-break-inside: avoid !important;
      }
      .proctoring-table-wrap {
        flex: 1 0 auto !important;
        display: flex !important;
        flex-direction: column !important;
      }
      .proctoring-print-table {
        table-layout: fixed !important;
        font-size: ${effectiveFontSizePx}px !important;
        height: 100% !important;
      }
      .proctoring-print-table tr {
        break-inside: avoid;
        page-break-inside: avoid;
      }
      .proctoring-print-table th,
      .proctoring-print-table td {
        min-width: 0 !important;
        padding: ${effectiveRowPaddingPx}px ${effectiveCellPadXPx}px !important;
        word-break: break-word;
      }
    }
  `;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0 print:m-0">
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
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4 text-amber-300" />
            <span>{t.proctoring.actions.generateSchedule}</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerate(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-purple-300 bg-purple-50 px-3 py-2 text-xs sm:text-sm font-medium text-purple-900 hover:bg-purple-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="h-4 w-4 text-purple-700" />
            <span>{t.proctoring.actions.regenerateSchedule}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs sm:text-sm font-semibold text-indigo-800 hover:bg-indigo-600 hover:text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImageIcon className="h-4 w-4" />
            <span>{isExportingPng ? t.proctoring.actions.exportingPng : t.proctoring.actions.exportPng}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs sm:text-sm font-semibold text-rose-800 hover:bg-rose-600 hover:text-white transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>
              {isExportingPdf
                ? t.proctoring.actions.exportingPdf
                : `${t.proctoring.actions.exportPdf} (${paperSize})`}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-4 w-4 text-indigo-600" />
            <span>
              {t.proctoring.actions.printSchedule} ({paperSize})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              exportProctoringExcel(state, lang);
              showToast(t.proctoring.toasts.excelOk);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={t.proctoring.actions.exportCsv}
          >
            <FileText className="h-4 w-4 text-indigo-600" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-2 text-xs sm:text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          {/* Quick Info, Paper Size (A4/A3), Orientation & Per-Day Filter Strip */}
          <div className="no-print rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm text-slate-600 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                <span>
                  {t.proctoring.quickStats.examDaysCount}:{' '}
                  <strong className="text-slate-900">{formatNum(activeDays.length)}</strong>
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
                <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                  {t.proctoring.printSection.fitOnePageBadge} ({paperSize})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* No Repeat in Same Hall Toggle */}
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 cursor-pointer hover:border-indigo-300">
                  <input
                    type="checkbox"
                    checked={noRepeatInSameHall}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, noRepeatInSameHall: e.target.checked }))
                    }
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                  />
                  <span>{t.proctoring.printSection.noRepeatInHallLabel}</span>
                </label>

                {/* Paper Size A4 / A3 */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500">
                    {t.proctoring.printSection.paperSizeLabel}
                  </span>
                  <div className="flex items-center rounded-lg bg-slate-100 p-0.5">
                    {(['A4', 'A3'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setState((prev) => ({ ...prev, paperSize: sz }))}
                        className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                          paperSize === sz
                            ? 'bg-sky-700 text-white shadow-xs'
                            : 'text-slate-600 hover:text-sky-900'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Orientation */}
                <div className="flex items-center gap-1.5">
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
            </div>

            {/* Print & Export Font + Size Controls (Text Size, Row/Cell Size, Sheet Zoom) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
              <FontPickerControl
                variant="compact"
                value={state.fontFamily ?? 'vazirmatn'}
                onChange={(fontFamily) => setState((prev) => ({ ...prev, fontFamily }))}
              />
              <div className="flex flex-wrap items-center gap-3">
                <FontSizeControl
                  variant="compact"
                  label={
                    lang === 'ckb'
                      ? 'قەبارەی نووسینی خشتە:'
                      : lang === 'badini'
                      ? 'قەبارێ نڤیسینا خشتەیی:'
                      : lang === 'ar'
                      ? 'حجم نص الجدول:'
                      : 'Table Text Size:'
                  }
                  min={6}
                  max={28}
                  step={0.5}
                  value={effectiveFontSizePx}
                  isAuto={!hasCustomFontSize}
                  onChange={(fontSize) => setState((prev) => ({ ...prev, fontSize }))}
                  onResetAuto={() => setState((prev) => ({ ...prev, fontSize: undefined }))}
                />
                <FontSizeControl
                  variant="compact"
                  icon={<Rows3 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
                  label={
                    lang === 'ckb'
                      ? 'قەبارەی خانەکان:'
                      : lang === 'badini'
                      ? 'قەبارێ خانان:'
                      : lang === 'ar'
                      ? 'حجم الخلايا:'
                      : 'Row Size:'
                  }
                  min={1}
                  max={28}
                  step={1}
                  unit="px"
                  value={effectiveRowPaddingPx}
                  isAuto={!hasCustomRowPadding}
                  onChange={(rowPadding) => setState((prev) => ({ ...prev, rowPadding }))}
                  onResetAuto={() => setState((prev) => ({ ...prev, rowPadding: undefined }))}
                />
                <FontSizeControl
                  variant="compact"
                  icon={<ZoomIn className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
                  label={
                    lang === 'ckb'
                      ? 'قەبارەی خشتە:'
                      : lang === 'badini'
                      ? 'قەبارێ خشتەیی:'
                      : lang === 'ar'
                      ? 'حجم الجدول:'
                      : 'Table Scale:'
                  }
                  min={50}
                  max={140}
                  step={5}
                  unit="%"
                  value={effectiveScalePct}
                  isAuto={!hasCustomScale}
                  onChange={(sheetScale) => setState((prev) => ({ ...prev, sheetScale }))}
                  onResetAuto={() => setState((prev) => ({ ...prev, sheetScale: undefined }))}
                />
              </div>
            </div>

            {/* Per-Day Print & Export Selector */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
              <span className="text-xs font-semibold text-slate-600 me-1">
                {t.proctoring.printSection.scopeLabel}
              </span>
              <button
                type="button"
                onClick={() => setSelectedDayId('all')}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  !selectedDayObj
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                }`}
              >
                {t.proctoring.printSection.allDaysOption} ({formatNum(activeDays.length)})
              </button>
              {activeDays.map((day) => {
                const dTitle = day.date
                  ? getWeekday(day.date, lang) || localizeText(day.title)
                  : localizeText(day.title);
                const isSelected = selectedDayObj?.id === day.id;
                return (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => setSelectedDayId(isSelected ? 'all' : day.id)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400 hover:bg-amber-50'
                    }`}
                  >
                    <span>{dTitle}</span>
                    {day.date && (
                      <span className={`ms-1 tabular-nums text-[10px] ${isSelected ? 'text-amber-100' : 'text-slate-400'}`}>
                        ({formatKurdishDate(day.date, lang)})
                      </span>
                    )}
                  </button>
                );
              })}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
                  <span>{t.proctoring.conflictsTitle}:</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('zend-open-module', {
                        detail: { module: 'conflict-solver', solverTab: 'proctoring' },
                      })
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Wand2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.shell.nav.conflictSolver}</span>
                </button>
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

          {/* Printable Formal A4 / A3 Sheet */}
          <div
            style={!isExporting && hasCustomScale ? { zoom: screenZoom } : undefined}
            className="print-reset-scale"
          >
            <div
              ref={sheetRef}
              dir={dir}
              style={{
                ...(isExporting
                  ? {
                      width: `${exportWidthPx}px`,
                      padding: '14px 18px',
                    }
                  : {}),
                fontFamily: bodyFont,
              }}
              className={`print-only-sheet proctoring-sheet-root overflow-hidden print:overflow-visible export-overflow-visible rounded-xl border border-slate-200 bg-white shadow-sm ${
                isExporting ? 'export-capture-mode' : 'p-5 sm:p-8'
              }`}
            >
            {/* Official Header */}
            <div className={`relative overflow-visible border-b-2 border-[#0f1e38] ${isExporting ? 'pb-3 mb-3' : 'pb-4 mb-5 print:pb-2.5 print:mb-3'}`}>
              {(() => {
                const hasLogo = Boolean(state.logo?.show && state.logo?.dataUrl);
                const logoPos = state.logo?.position ?? 'right';
                const logoSize = Math.max(16, Math.min(220, state.logo?.size ?? 58));
                const renderProctorLogo = () =>
                  hasLogo && state.logo?.dataUrl ? (
                    <AnchoredLogo
                      src={state.logo.dataUrl}
                      alt={t.examForms.headerEditor.logoTitle}
                      size={logoSize}
                      slotSize={54}
                      borderRadius="6px"
                    />
                  ) : null;

                return (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-start">
                    <div className="flex items-center gap-3">
                      {hasLogo && (logoPos === 'right' || logoPos === 'both') && renderProctorLogo()}
                      <div className="relative z-[2] space-y-0.5">
                        <p
                          style={
                            hasCustomFontSize
                              ? { fontSize: `${Math.round(13 * headerFooterScale * 10) / 10}px` }
                              : undefined
                          }
                          className="text-sm font-semibold text-slate-700 print:text-xs"
                        >
                          {localizeText(state.header.directorate) || t.proctoring.printSection.directorateFallback}
                        </p>
                        <h2
                          style={{
                            fontFamily: headingFont,
                            ...(hasCustomFontSize
                              ? { fontSize: `${Math.round(21 * headerFooterScale * 10) / 10}px` }
                              : {}),
                          }}
                          className="text-xl sm:text-2xl font-bold text-[#0f1e38] print:text-lg"
                        >
                          {localizeText(state.header.schoolName) || t.proctoring.printSection.schoolFallback}
                        </h2>
                      </div>
                    </div>

                    <div className="text-center flex flex-col items-center">
                      {hasLogo && logoPos === 'center' && (
                        <div className="mb-1.5">{renderProctorLogo()}</div>
                      )}
                      <div className="relative z-[2]">
                        <h1
                          style={{
                            fontFamily: headingFont,
                            ...(hasCustomFontSize
                              ? { fontSize: `${Math.round(19 * headerFooterScale * 10) / 10}px` }
                              : {}),
                          }}
                          className="text-lg sm:text-xl font-bold text-[#0f1e38] print:text-base"
                        >
                          {localizeText(state.header.examType)}
                        </h1>
                        <p
                          style={
                            hasCustomFontSize
                              ? { fontSize: `${Math.round(13 * headerFooterScale * 10) / 10}px` }
                              : undefined
                          }
                          className="text-xs sm:text-sm font-semibold text-amber-700 mt-0.5 print:text-xs"
                        >
                          {selectedDayObj ? (
                            <>
                              {t.proctoring.printSection.singleDayBadgePrefix}{' '}
                              {selectedDayObj.date
                                ? getWeekday(selectedDayObj.date, lang) || localizeText(selectedDayObj.title)
                                : localizeText(selectedDayObj.title)}{' '}
                              {selectedDayObj.date ? `(${formatKurdishDate(selectedDayObj.date, lang)})` : ''}
                            </>
                          ) : (
                            t.shell.nav.proctoring
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div
                        style={
                          hasCustomFontSize
                            ? { fontSize: `${Math.round(13 * headerFooterScale * 10) / 10}px` }
                            : undefined
                        }
                        className="relative z-[2] text-center sm:text-end space-y-0.5 text-xs sm:text-sm text-slate-700 print:text-xs"
                      >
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
                          <span className="ms-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                            {paperSize}
                          </span>
                        </p>
                      </div>
                      {hasLogo && logoPos === 'both' && renderProctorLogo()}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Proctoring Matrix Table */}
            <div className="proctoring-table-wrap export-overflow-visible overflow-x-auto print:overflow-visible">
              <table
                className="proctoring-print-table w-full border-collapse"
                style={
                  isExporting
                    ? {
                        tableLayout: 'fixed',
                        fontSize: `${effectiveFontSizePx}px`,
                        height: '100%',
                      }
                    : {
                        tableLayout: 'fixed',
                        fontSize: `${effectiveFontSizePx}px`,
                      }
                }
              >
                <colgroup>
                  <col style={{ width: `${dayColWidthPct}%` }} />
                  {state.halls.map((h) => (
                    <col key={`col_${h.id}`} style={{ width: `${hallColWidthPct.toFixed(3)}%` }} />
                  ))}
                </colgroup>
                <thead>
                  <tr className="bg-[#0f1e38] text-white">
                    <th
                      style={{ padding: `${effectiveRowPaddingPx}px ${effectiveCellPadXPx}px` }}
                      className="border border-slate-300 text-center font-semibold whitespace-nowrap"
                    >
                      {t.proctoring.printSection.dayCol} &amp; {t.proctoring.printSection.dateCol}
                    </th>
                    {state.halls.map((hall) => (
                      <th
                        key={hall.id}
                        style={{ padding: `${effectiveRowPaddingPx}px ${effectiveCellPadXPx}px` }}
                        className={`border border-slate-300 text-center font-semibold ${
                          isExporting ? 'min-w-0 break-words' : 'min-w-[110px] print:min-w-0'
                        }`}
                      >
                        <div>{localizeText(hall.name)}</div>
                        {hall.grades && hall.grades.length > 0 && (
                          <div
                            style={{ fontSize: `${Math.max(7, Math.round((effectiveFontSizePx - 2) * 10) / 10)}px` }}
                            className="mt-0.5 font-normal text-amber-200 leading-tight"
                          >
                            {hall.grades.join(' · ')}
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {daysToRender.map((day, dayIdx) => {
                    const assignedTodayCounts = new Map<string, number>();
                    state.halls.forEach((h) => {
                      (state.assignments[day.id]?.[h.id] ?? []).forEach((tid) => {
                        if (tid) assignedTodayCounts.set(tid, (assignedTodayCounts.get(tid) ?? 0) + 1);
                      });
                    });
                    const displayDayTitle = day.date
                      ? getWeekday(day.date, lang) || localizeText(day.title)
                      : localizeText(day.title);
                    const isFocused = selectedDayObj?.id === day.id;

                    return (
                      <tr
                        key={day.id}
                        className={dayIdx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                      >
                        <td
                          style={{ padding: `${effectiveRowPaddingPx}px ${effectiveCellPadXPx}px` }}
                          className="border border-slate-300 text-center align-middle whitespace-nowrap"
                        >
                          <div className="font-bold text-slate-900">{displayDayTitle}</div>
                          {day.date && (
                            <div
                              style={{ fontSize: `${Math.max(7.5, Math.round((effectiveFontSizePx - 1.5) * 10) / 10)}px` }}
                              className="text-slate-500 tabular-nums mt-0.5"
                            >
                              {formatKurdishDate(day.date, lang)}
                            </div>
                          )}
                          {day.subjectNote && (
                            <div
                              style={{ fontSize: `${Math.max(7.5, Math.round((effectiveFontSizePx - 1.5) * 10) / 10)}px` }}
                              className="text-amber-800 mt-0.5"
                            >
                              {localizeText(day.subjectNote)}
                            </div>
                          )}
                          <div className="no-print mt-1.5 flex flex-wrap items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedDayId(isFocused ? 'all' : day.id)}
                              title={t.proctoring.actions.printSelectedDay}
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-semibold cursor-pointer ${
                                isFocused
                                  ? 'border-amber-500 bg-amber-500 text-white'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                              }`}
                            >
                              <Printer className="h-2.5 w-2.5" />
                              <span>{isFocused ? t.proctoring.printSection.allDaysOption : t.common.print}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleDayOff(day.id)}
                              className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              <PowerOff className="h-2.5 w-2.5" />
                              <span>{t.common.offDay}</span>
                            </button>
                          </div>
                        </td>

                        {state.halls.map((hall) => {
                          const slots = state.assignments[day.id]?.[hall.id] ?? [];
                          return (
                            <td
                              key={hall.id}
                              style={{ padding: `${effectiveRowPaddingPx}px ${effectiveCellPadXPx}px` }}
                              className="border border-slate-300 align-middle"
                            >
                              <div className="flex flex-col gap-1 print:gap-0.5">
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
                                            style={{ fontSize: `${effectiveFontSizePx}px`, lineHeight: 1.25 }}
                                            className="w-full bg-transparent font-medium focus:outline-none cursor-pointer truncate"
                                          >
                                            <option value="">
                                              {t.proctoring.printSection.unassignedSlot}
                                            </option>
                                            {state.teachers.map((item) => {
                                              const isAbsent = item.absentDayIds.includes(day.id);
                                              const todayCount = assignedTodayCounts.get(item.id) ?? 0;
                                              const isElsewhere =
                                                todayCount > 0 && item.id !== selectedId;
                                              const hallDays = hallTeacherDays.get(hall.id)?.get(item.id);
                                              const isAlreadyInHall =
                                                noRepeatInSameHall &&
                                                item.id !== selectedId &&
                                                Boolean(
                                                  hallDays &&
                                                    Array.from(hallDays).some((dId) => dId !== day.id)
                                                );
                                              const suffix = isAbsent
                                                ? ` ${t.proctoring.printSection.absentSuffix}`
                                                : isElsewhere
                                                ? ` (${t.proctoring.printSection.duplicateAlert})`
                                                : isAlreadyInHall
                                                ? ` (${t.proctoring.printSection.repeatInHallSuffix})`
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

                                      {/* Clean Text for Print & PNG/PDF Export */}
                                      <div
                                        style={{ fontSize: `${effectiveFontSizePx}px` }}
                                        className={`export-show-block hidden print:block text-center font-medium leading-snug ${
                                          isExporting ? 'py-0.5' : 'py-0.5 print:text-inherit print:py-0'
                                        } ${slotIdx > 0 ? 'border-t border-slate-200 pt-0.5' : ''}`}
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
            <div
              style={
                hasCustomFontSize
                  ? { fontSize: `${Math.round(13 * headerFooterScale * 10) / 10}px` }
                  : undefined
              }
              className={`flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 border-t border-slate-200 text-xs sm:text-sm print:text-xs ${
                isExporting ? 'mt-3 pt-2.5' : 'mt-5 pt-4 print:mt-3 print:pt-2'
              }`}
            >
              <p className="text-slate-600 max-w-xl leading-relaxed">
                {localizeText(state.header.footerNote)}
              </p>
              <div className="text-center min-w-[180px] self-end">
                <p className="font-semibold text-slate-800">{t.proctoring.printSection.principalSignature}</p>
                <p
                  style={{
                    fontFamily: headingFont,
                    ...(hasCustomFontSize
                      ? { fontSize: `${Math.round(15.5 * headerFooterScale * 10) / 10}px` }
                      : {}),
                  }}
                  className="mt-1 font-bold text-[#0f1e38] text-base print:text-sm"
                >
                  {localizeText(state.header.principalName)}
                </p>
              </div>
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

              {/* Optional School Logo for Proctoring Header */}
              <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 pb-2">
                  <span className="text-xs font-bold text-[#0f1e38]">
                    {t.examForms.headerEditor.logoTitle}
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(state.logo?.show)}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          logo: {
                            dataUrl: prev.logo?.dataUrl ?? null,
                            show: e.target.checked,
                            position: prev.logo?.position ?? 'right',
                            size: prev.logo?.size ?? 58,
                          },
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-[#0f1e38]"
                    />
                    <span>{t.examForms.headerEditor.showLogo}</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoUploadRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {t.common.uploadLogo}
                  </button>
                  <input
                    ref={logoUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={handleImportLogo}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {t.shell.nav.examSchedule}
                  </button>
                  {state.logo?.dataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          logo: {
                            dataUrl: null,
                            show: false,
                            position: prev.logo?.position ?? 'right',
                            size: prev.logo?.size ?? 58,
                          },
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t.common.removeLogo}
                    </button>
                  )}
                </div>

                {state.logo?.dataUrl && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                    <img
                      src={state.logo.dataUrl}
                      alt={t.examForms.headerEditor.logoTitle}
                      className="h-12 w-12 rounded-md border border-slate-200 bg-white object-contain p-0.5 shrink-0"
                    />
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          {t.examForms.headerEditor.logoPosition}:
                        </label>
                        <select
                          value={state.logo.position ?? 'right'}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              logo: {
                                dataUrl: prev.logo?.dataUrl ?? null,
                                show: prev.logo?.show ?? true,
                                position: e.target.value as LogoPosition,
                                size: prev.logo?.size ?? 58,
                              },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                        >
                          <option value="right">{t.examForms.headerEditor.logoRight}</option>
                          <option value="center">{t.examForms.headerEditor.logoCenter}</option>
                          <option value="both">{t.examForms.headerEditor.logoBoth}</option>
                        </select>
                      </div>
                      <div>
                        <LogoSizeControl
                          label={t.examForms.headerEditor.logoSize}
                          value={state.logo.size ?? 58}
                          min={16}
                          max={220}
                          defaultSize={58}
                          formattedValue={formatNum(state.logo.size ?? 58)}
                          accentClass="accent-[#0f1e38]"
                          onChange={(nextSize) =>
                            setState((prev) => ({
                              ...prev,
                              logo: {
                                dataUrl: prev.logo?.dataUrl ?? null,
                                show: prev.logo?.show ?? true,
                                position: prev.logo?.position ?? 'right',
                                size: nextSize,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}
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

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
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
