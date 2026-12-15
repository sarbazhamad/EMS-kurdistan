import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  AlertTriangle,
  ArchiveRestore,
  CalendarClock,
  CheckCircle2,
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  applyContingencyToLiveExamSchedule,
  applySubstitutionsToLiveProctoring,
  autoAssignSubstitutes,
  autoPopulateReservePools,
  buildProctoringDutyIndex,
  createSnapshotRecord,
  detectAbsenceImpacts,
  exportBackupManagerJson,
  exportBackupRosterCSV,
  exportBackupRosterExcel,
  getFreeTeachersForDay,
  getSubstituteCandidates,
  loadBackupManagerState,
  readLiveExamScheduleState,
  readLiveProctoringState,
  saveBackupManagerState,
  uid,
  writeLiveExamScheduleState,
  writeLiveProctoringState,
} from '../data/backupScheduleEngine';
import { BACKUP_MANAGER_COPY } from '../i18n/backupManagerCopy';
import {
  BackupManagerState,
  ExamContingencyOverride,
  ScheduleBackupSnapshot,
  SubstitutionEntry,
} from '../types/backupSchedule';
import { ExamScheduleState } from '../types/examSchedule';
import { ProctoringState } from '../types/proctoring';
import {
  exportElementAsPdf,
  exportElementAsPng,
  formatKurdishDate,
  getWeekday,
  triggerPrintWithPdfFallback,
} from '../utils/exportHelpers';
import { BackupScheduleSheet } from './BackupScheduleSheet';
import { FontPickerControl } from './FontPickerControl';
import { FontSizeControl } from './FontSizeControl';

type BackupTab = 'coverage' | 'reserves' | 'exam-contingency' | 'snapshots' | 'print-sheet';
type CoverageFilter = 'all' | 'pending' | 'applied';

export const BackupScheduleManager: React.FC = () => {
  const { lang, dir, t, localizeText, formatNum } = useLanguage();
  const copy = BACKUP_MANAGER_COPY[lang];

  const [backupState, setBackupState] = useState<BackupManagerState>(() => loadBackupManagerState());
  const [proctoring, setProctoring] = useState<ProctoringState>(() => readLiveProctoringState(lang));
  const [examSchedule, setExamSchedule] = useState<ExamScheduleState | null>(() =>
    readLiveExamScheduleState()
  );

  const [activeTab, setActiveTab] = useState<BackupTab>('coverage');
  const [coverageFilter, setCoverageFilter] = useState<CoverageFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Quick absence report inputs
  const activeDays = useMemo(
    () => proctoring.days.filter((d) => !d.isOff),
    [proctoring.days]
  );
  const [quickDayId, setQuickDayId] = useState<string>(() => activeDays[0]?.id ?? '');
  const [quickTeacherId, setQuickTeacherId] = useState<string>('');
  const [quickReason, setQuickReason] = useState<string>('');

  // Exam contingency form inputs
  const [contingencyRowId, setContingencyRowId] = useState<string>('');
  const [contingencyGradeId, setContingencyGradeId] = useState<string>('all');
  const [contingencyDate, setContingencyDate] = useState<string>('');
  const [contingencySupervisorId, setContingencySupervisorId] = useState<string>('');
  const [contingencyReason, setContingencyReason] = useState<string>('');

  // Snapshot inputs
  const [snapshotLabel, setSnapshotLabel] = useState<string>('');
  const [snapshotNote, setSnapshotNote] = useState<string>('');
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const timer = window.setTimeout(() => setToastMsg(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMsg]);

  useEffect(() => {
    saveBackupManagerState(backupState);
  }, [backupState]);

  const syncFromLiveStorage = useCallback(
    (notify = false) => {
      setProctoring(readLiveProctoringState(lang));
      setExamSchedule(readLiveExamScheduleState());
      if (notify) {
        showToast(copy.toasts.refreshed);
      }
    },
    [copy.toasts.refreshed, lang, showToast]
  );

  useEffect(() => {
    const onFocusOrUpdate = () => syncFromLiveStorage(false);
    window.addEventListener('focus', onFocusOrUpdate);
    window.addEventListener('storage', onFocusOrUpdate);
    window.addEventListener('zend-schedule-updated', onFocusOrUpdate);
    return () => {
      window.removeEventListener('focus', onFocusOrUpdate);
      window.removeEventListener('storage', onFocusOrUpdate);
      window.removeEventListener('zend-schedule-updated', onFocusOrUpdate);
    };
  }, [syncFromLiveStorage]);

  useEffect(() => {
    if (!quickDayId && activeDays.length > 0) {
      setQuickDayId(activeDays[0].id);
    } else if (quickDayId && !activeDays.some((d) => d.id === quickDayId)) {
      setQuickDayId(activeDays[0]?.id ?? '');
    }
  }, [activeDays, quickDayId]);

  const dutyIndex = useMemo(() => buildProctoringDutyIndex(proctoring), [proctoring]);
  const absenceImpacts = useMemo(
    () => detectAbsenceImpacts(proctoring, lang),
    [proctoring, lang]
  );

  const teacherMap = useMemo(
    () => new Map(proctoring.teachers.map((item) => [item.id, item])),
    [proctoring.teachers]
  );
  const hallMap = useMemo(
    () => new Map(proctoring.halls.map((h) => [h.id, localizeText(h.name)])),
    [proctoring.halls, localizeText]
  );
  const dayMap = useMemo(
    () => new Map(proctoring.days.map((d) => [d.id, d])),
    [proctoring.days]
  );

  // Build merged rows for Tab 1 (live impact slots + recorded historical substitutions)
  const coverageRows = useMemo(() => {
    const subByKey = new Map<string, SubstitutionEntry>();
    backupState.substitutions.forEach((sub) => {
      const key = `${sub.dayId}::${sub.hallId}::${sub.slotIndex}`;
      subByKey.set(key, sub);
    });

    const impactKeys = new Set<string>();
    const rows: Array<{
      key: string;
      dayId: string;
      dayTitle: string;
      dayDate: string;
      hallId: string;
      hallName: string;
      slotIndex: number;
      absentTeacherId: string;
      absentTeacherName: string;
      impactType: 'absent-teacher' | 'empty-slot' | 'resolved';
      substitution?: SubstitutionEntry;
    }> = [];

    absenceImpacts.forEach((imp) => {
      impactKeys.add(imp.key);
      rows.push({
        key: imp.key,
        dayId: imp.dayId,
        dayTitle: imp.dayTitle,
        dayDate: imp.dayDate,
        hallId: imp.hallId,
        hallName: imp.hallName,
        slotIndex: imp.slotIndex,
        absentTeacherId: imp.absentTeacherId,
        absentTeacherName: imp.absentTeacherName,
        impactType: imp.impactType,
        substitution: subByKey.get(imp.key),
      });
    });

    backupState.substitutions.forEach((sub) => {
      const key = `${sub.dayId}::${sub.hallId}::${sub.slotIndex}`;
      if (impactKeys.has(key)) return;
      const day = dayMap.get(sub.dayId);
      const dayTitle = day
        ? day.date
          ? getWeekday(day.date, lang) || localizeText(day.title)
          : localizeText(day.title)
        : sub.dayId;
      rows.push({
        key,
        dayId: sub.dayId,
        dayTitle,
        dayDate: day?.date ?? '',
        hallId: sub.hallId,
        hallName: hallMap.get(sub.hallId) ?? sub.hallId,
        slotIndex: sub.slotIndex,
        absentTeacherId: sub.absentTeacherId,
        absentTeacherName: sub.absentTeacherName,
        impactType: 'resolved',
        substitution: sub,
      });
    });

    return rows;
  }, [absenceImpacts, backupState.substitutions, dayMap, hallMap, lang, localizeText]);

  const filteredCoverageRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return coverageRows.filter((row) => {
      const status =
        row.impactType === 'resolved' || row.substitution?.status === 'applied'
          ? 'applied'
          : 'pending';
      if (coverageFilter === 'pending' && status !== 'pending') return false;
      if (coverageFilter === 'applied' && status !== 'applied') return false;
      if (!q) return true;
      const haystack = [
        row.dayTitle,
        row.dayDate,
        row.hallName,
        row.absentTeacherName,
        row.substitution?.substituteTeacherName ?? '',
        row.substitution?.reason ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [coverageFilter, coverageRows, searchQuery]);

  // Teachers currently marked absent on any active day
  const absentTeacherEntries = useMemo(() => {
    const list: Array<{
      teacherId: string;
      teacherName: string;
      dayId: string;
      dayTitle: string;
      dayDate: string;
      affectedHallsCount: number;
    }> = [];

    proctoring.teachers.forEach((teacher) => {
      teacher.absentDayIds.forEach((dayId) => {
        const day = dayMap.get(dayId);
        if (!day || day.isOff) return;
        const dayTitle = day.date
          ? getWeekday(day.date, lang) || localizeText(day.title)
          : localizeText(day.title);
        let affectedHallsCount = 0;
        proctoring.halls.forEach((h) => {
          const slots = proctoring.assignments?.[dayId]?.[h.id] ?? [];
          if (slots.includes(teacher.id)) affectedHallsCount++;
        });
        list.push({
          teacherId: teacher.id,
          teacherName: teacher.name,
          dayId,
          dayTitle,
          dayDate: day.date,
          affectedHallsCount,
        });
      });
    });

    return list;
  }, [dayMap, lang, localizeText, proctoring.assignments, proctoring.halls, proctoring.teachers]);

  // Extra busy set per day from planned substitutions (to avoid recommending same teacher twice on same day)
  const plannedBusyByDay = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    backupState.substitutions.forEach((sub) => {
      if (sub.status === 'planned' && sub.substituteTeacherId) {
        map[sub.dayId] = map[sub.dayId] ?? new Set<string>();
        map[sub.dayId].add(sub.substituteTeacherId);
      }
    });
    return map;
  }, [backupState.substitutions]);

  const totalConfiguredReserves = useMemo(() => {
    let total = 0;
    activeDays.forEach((day) => {
      const list = backupState.reservesByDay[day.id] ?? [];
      total += list.filter((id) => teacherMap.has(id)).length;
    });
    return total;
  }, [activeDays, backupState.reservesByDay, teacherMap]);

  const plannedReadyCount = useMemo(
    () =>
      backupState.substitutions.filter(
        (s) => s.status === 'planned' && Boolean(s.substituteTeacherId)
      ).length,
    [backupState.substitutions]
  );

  // Actions
  const ensureSafetySnapshot = useCallback(
    (labelPrefix: string, currentSnapshots: ScheduleBackupSnapshot[]) => {
      const autoSnap = createSnapshotRecord(
        labelPrefix,
        'Auto-saved safety backup',
        proctoring,
        examSchedule
      );
      return [autoSnap, ...currentSnapshots].slice(0, 25);
    },
    [examSchedule, proctoring]
  );

  const handleMarkQuickAbsent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickDayId || !quickTeacherId) return;

    const targetTeacher = teacherMap.get(quickTeacherId);
    if (!targetTeacher) return;

    const nextProctoring: ProctoringState = {
      ...proctoring,
      teachers: proctoring.teachers.map((item) => {
        if (item.id !== quickTeacherId) return item;
        if (item.absentDayIds.includes(quickDayId)) return item;
        return {
          ...item,
          absentDayIds: [...item.absentDayIds, quickDayId],
        };
      }),
    };

    writeLiveProctoringState(nextProctoring);
    setProctoring(nextProctoring);

    // Pre-seed planned substitution rows (with reason) for any impacted halls on that day
    const impactsOnDay = detectAbsenceImpacts(nextProctoring, lang).filter(
      (imp) => imp.dayId === quickDayId && imp.absentTeacherId === quickTeacherId
    );
    if (impactsOnDay.length > 0 && quickReason.trim()) {
      setBackupState((prev) => {
        const byKey = new Map(
          prev.substitutions.map((s) => [`${s.dayId}::${s.hallId}::${s.slotIndex}`, s])
        );
        impactsOnDay.forEach((imp) => {
          const existing = byKey.get(imp.key);
          byKey.set(imp.key, {
            id: existing?.id ?? uid('sub'),
            dayId: imp.dayId,
            hallId: imp.hallId,
            slotIndex: imp.slotIndex,
            absentTeacherId: imp.absentTeacherId,
            absentTeacherName: imp.absentTeacherName,
            substituteTeacherId: existing?.substituteTeacherId ?? '',
            substituteTeacherName: existing?.substituteTeacherName ?? '',
            reason: quickReason.trim(),
            status: 'planned',
            updatedAt: new Date().toISOString(),
          });
        });
        return { ...prev, substitutions: Array.from(byKey.values()) };
      });
    }

    setQuickTeacherId('');
    setQuickReason('');
    showToast(copy.toasts.markedAbsent);
  };

  const handleClearTeacherAbsence = (teacherId: string, dayId: string) => {
    const nextProctoring: ProctoringState = {
      ...proctoring,
      teachers: proctoring.teachers.map((item) =>
        item.id === teacherId
          ? { ...item, absentDayIds: item.absentDayIds.filter((id) => id !== dayId) }
          : item
      ),
    };
    writeLiveProctoringState(nextProctoring);
    setProctoring(nextProctoring);
    showToast(copy.toasts.clearedAbsent);
  };

  const handleSelectSubstitute = (
    rowKey: string,
    dayId: string,
    hallId: string,
    slotIndex: number,
    absentTeacherId: string,
    absentTeacherName: string,
    substituteTeacherId: string
  ) => {
    const subTeacher = teacherMap.get(substituteTeacherId);
    setBackupState((prev) => {
      const next = [...prev.substitutions];
      const existingIdx = next.findIndex(
        (s) => `${s.dayId}::${s.hallId}::${s.slotIndex}` === rowKey
      );
      if (!substituteTeacherId) {
        if (existingIdx >= 0) {
          next.splice(existingIdx, 1);
        }
        return { ...prev, substitutions: next };
      }

      const entry: SubstitutionEntry = {
        id: existingIdx >= 0 ? next[existingIdx].id : uid('sub'),
        dayId,
        hallId,
        slotIndex,
        absentTeacherId,
        absentTeacherName,
        substituteTeacherId,
        substituteTeacherName: subTeacher?.name ?? '',
        reason:
          existingIdx >= 0
            ? next[existingIdx].reason
            : copy.coverage.absentOnLeaveLabel,
        status: 'planned',
        updatedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        next[existingIdx] = entry;
      } else {
        next.unshift(entry);
      }
      return { ...prev, substitutions: next };
    });
  };

  const handleUpdateSubReason = (
    rowKey: string,
    dayId: string,
    hallId: string,
    slotIndex: number,
    absentTeacherId: string,
    absentTeacherName: string,
    reason: string
  ) => {
    setBackupState((prev) => {
      const next = [...prev.substitutions];
      const existingIdx = next.findIndex(
        (s) => `${s.dayId}::${s.hallId}::${s.slotIndex}` === rowKey
      );
      if (existingIdx >= 0) {
        next[existingIdx] = {
          ...next[existingIdx],
          reason,
          updatedAt: new Date().toISOString(),
        };
      } else {
        next.unshift({
          id: uid('sub'),
          dayId,
          hallId,
          slotIndex,
          absentTeacherId,
          absentTeacherName,
          substituteTeacherId: '',
          substituteTeacherName: '',
          reason,
          status: 'planned',
          updatedAt: new Date().toISOString(),
        });
      }
      return { ...prev, substitutions: next };
    });
  };

  const handleAutoBuildReserves = () => {
    const nextPools = autoPopulateReservePools(proctoring, backupState.reserveCountPerDay);
    setBackupState((prev) => ({
      ...prev,
      reservesByDay: nextPools,
    }));
    showToast(copy.toasts.reservesBuilt);
  };

  const handleReserveSlotChange = (dayId: string, slotIdx: number, teacherId: string) => {
    setBackupState((prev) => {
      const current = [...(prev.reservesByDay[dayId] ?? [])];
      while (current.length <= slotIdx) current.push('');
      current[slotIdx] = teacherId;
      return {
        ...prev,
        reservesByDay: {
          ...prev.reservesByDay,
          [dayId]: current,
        },
      };
    });
  };

  const handleAutoAssignSubstitutes = () => {
    const result = autoAssignSubstitutes(
      proctoring,
      backupState.reservesByDay,
      backupState.substitutions,
      lang
    );
    setBackupState((prev) => ({
      ...prev,
      substitutions: result.substitutions,
    }));
    showToast(copy.toasts.autoAssigned);
  };

  const handleApplySingleSubstitution = (sub: SubstitutionEntry) => {
    if (!sub.substituteTeacherId) return;
    const snapshots = ensureSafetySnapshot(
      `${copy.actions.saveSnapshotNow} · ${formatKurdishDate(
        new Date().toISOString().slice(0, 10),
        lang
      )}`,
      backupState.snapshots
    );
    const updatedProctoring = applySubstitutionsToLiveProctoring(proctoring, [sub]);
    setProctoring(updatedProctoring);
    setBackupState((prev) => ({
      ...prev,
      snapshots,
      substitutions: prev.substitutions.map((s) =>
        s.id === sub.id ? { ...s, status: 'applied', updatedAt: new Date().toISOString() } : s
      ),
    }));
    showToast(copy.toasts.appliedSingle);
  };

  const handleApplyAllPlannedSubstitutions = () => {
    const toApply = backupState.substitutions.filter(
      (s) => s.status === 'planned' && Boolean(s.substituteTeacherId)
    );
    if (toApply.length === 0) return;

    const snapshots = ensureSafetySnapshot(
      `${copy.actions.saveSnapshotNow} · ${formatKurdishDate(
        new Date().toISOString().slice(0, 10),
        lang
      )}`,
      backupState.snapshots
    );
    const updatedProctoring = applySubstitutionsToLiveProctoring(proctoring, toApply);
    setProctoring(updatedProctoring);

    const appliedIds = new Set(toApply.map((s) => s.id));
    setBackupState((prev) => ({
      ...prev,
      snapshots,
      substitutions: prev.substitutions.map((s) =>
        appliedIds.has(s.id) ? { ...s, status: 'applied', updatedAt: new Date().toISOString() } : s
      ),
    }));
    showToast(copy.toasts.appliedAll);
  };

  const handleRemoveSubstitution = (id: string) => {
    setBackupState((prev) => ({
      ...prev,
      substitutions: prev.substitutions.filter((s) => s.id !== id),
    }));
  };

  // Exam Contingency Actions
  const handleAddContingency = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examSchedule || !contingencyRowId) return;
    const row = examSchedule.rows.find((r) => r.id === contingencyRowId);
    if (!row) return;

    const gradeObj =
      contingencyGradeId === 'all'
        ? null
        : examSchedule.gradeColumns.find((g) => g.id === contingencyGradeId);
    const gradeLabel = gradeObj ? gradeObj.label : copy.contingency.allSubjects;
    const subject = gradeObj
      ? row.subjects[gradeObj.id] ?? ''
      : Object.values(row.subjects).filter(Boolean).join(' · ');

    const backupSup = teacherMap.get(contingencySupervisorId);
    const backupDayName = contingencyDate
      ? getWeekday(contingencyDate, lang) || row.dayName
      : row.dayName;

    const entry: ExamContingencyOverride = {
      id: uid('cont'),
      examRowId: row.id,
      originalDayName: row.dayName,
      originalDate: row.date,
      backupDate: contingencyDate || row.date,
      backupDayName,
      gradeId: contingencyGradeId,
      gradeLabel,
      subject,
      backupSupervisorId: contingencySupervisorId,
      backupSupervisorName: backupSup?.name ?? '',
      reason: contingencyReason.trim(),
      status: 'standby',
      updatedAt: new Date().toISOString(),
    };

    setBackupState((prev) => ({
      ...prev,
      examContingencies: [entry, ...prev.examContingencies],
    }));

    setContingencyDate('');
    setContingencySupervisorId('');
    setContingencyReason('');
    showToast(copy.toasts.contingencyAdded);
  };

  const handleApplyContingency = (item: ExamContingencyOverride) => {
    if (!examSchedule) return;
    const snapshots = ensureSafetySnapshot(
      `${copy.tabs.examContingency} · ${formatKurdishDate(
        new Date().toISOString().slice(0, 10),
        lang
      )}`,
      backupState.snapshots
    );
    const updatedExamSchedule = applyContingencyToLiveExamSchedule(examSchedule, item, lang);
    setExamSchedule(updatedExamSchedule);
    setBackupState((prev) => ({
      ...prev,
      snapshots,
      examContingencies: prev.examContingencies.map((c) =>
        c.id === item.id ? { ...c, status: 'applied', updatedAt: new Date().toISOString() } : c
      ),
    }));
    showToast(copy.toasts.contingencyApplied);
  };

  const handleRemoveContingency = (id: string) => {
    setBackupState((prev) => ({
      ...prev,
      examContingencies: prev.examContingencies.filter((c) => c.id !== id),
    }));
  };

  // Snapshots Actions
  const handleSaveSnapshot = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const defaultLabel = `${copy.actions.saveSnapshotNow} (${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })})`;
    const record = createSnapshotRecord(
      snapshotLabel.trim() || defaultLabel,
      snapshotNote.trim(),
      proctoring,
      examSchedule
    );
    setBackupState((prev) => ({
      ...prev,
      snapshots: [record, ...prev.snapshots].slice(0, 25),
    }));
    setSnapshotLabel('');
    setSnapshotNote('');
    showToast(copy.toasts.snapshotSaved);
  };

  const handleRestoreSnapshot = (snap: ScheduleBackupSnapshot) => {
    if (snap.proctoringState) {
      writeLiveProctoringState(snap.proctoringState);
      setProctoring(snap.proctoringState);
    }
    if (snap.examScheduleState) {
      writeLiveExamScheduleState(snap.examScheduleState);
      setExamSchedule(snap.examScheduleState);
    }
    setConfirmRestoreId(null);
    showToast(copy.toasts.snapshotRestored);
  };

  const handleDeleteSnapshot = (id: string) => {
    setBackupState((prev) => ({
      ...prev,
      snapshots: prev.snapshots.filter((s) => s.id !== id),
    }));
    if (confirmRestoreId === id) setConfirmRestoreId(null);
    showToast(copy.toasts.snapshotDeleted);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        backupManager?: Partial<BackupManagerState>;
        liveProctoring?: ProctoringState;
        liveExamSchedule?: ExamScheduleState | null;
      };
      if (parsed.backupManager) {
        setBackupState((prev) => ({
          ...prev,
          ...parsed.backupManager,
        }));
      }
      if (parsed.liveProctoring && Array.isArray(parsed.liveProctoring.teachers)) {
        writeLiveProctoringState(parsed.liveProctoring);
        setProctoring(parsed.liveProctoring);
      }
      if (parsed.liveExamSchedule && Array.isArray(parsed.liveExamSchedule.rows)) {
        writeLiveExamScheduleState(parsed.liveExamSchedule);
        setExamSchedule(parsed.liveExamSchedule);
      }
      showToast(copy.toasts.jsonImported);
    } catch {
      showToast(copy.toasts.jsonImportError);
    }
  };

  // Print & Export Actions
  const handleExportPdf = async () => {
    if (!sheetRef.current) return;
    flushSync(() => setIsExportingPdf(true));
    try {
      await exportElementAsPdf(sheetRef.current, 'reserve-supervisors-roster.pdf', {
        format: backupState.paperSize === 'A3' ? 'a3' : 'a4',
        orientation: backupState.orientation,
        marginMm: 7,
      });
    } catch {
      showToast(copy.toasts.exportError);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportPng = async () => {
    if (!sheetRef.current) return;
    flushSync(() => setIsExportingPng(true));
    try {
      await exportElementAsPng(sheetRef.current, 'reserve-supervisors-roster.png');
    } catch {
      showToast(copy.toasts.exportError);
    } finally {
      setIsExportingPng(false);
    }
  };

  const handlePrint = () => {
    if (activeTab !== 'print-sheet') {
      flushSync(() => setActiveTab('print-sheet'));
    }
    triggerPrintWithPdfFallback(() => handleExportPdf());
  };

  const tierLabel = (tier: 1 | 2 | 3 | 4) => {
    if (tier === 1) return copy.coverage.tierReserve;
    if (tier === 2) return copy.coverage.tierFree;
    if (tier === 3) return copy.coverage.tierRepeat;
    return copy.coverage.tierDouble;
  };

  return (
    <div dir={dir} className="mx-auto max-w-[1440px] px-3 py-5 sm:px-6 lg:px-8 space-y-5 print:p-0 print:max-w-none">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="no-print fixed bottom-5 end-5 z-50 flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg">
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

      {/* Workspace Header & Global Actions */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-naskh text-xl sm:text-2xl font-bold text-[#0f1e38]">
            {copy.pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">{copy.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => syncFromLiveStorage(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-slate-600" />
            <span>{copy.actions.refreshLive}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSaveSnapshot()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{copy.actions.saveSnapshotNow}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162b4d] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-amber-300" />
            <span>{copy.actions.printSheet}</span>
          </button>
        </div>
      </div>

      {/* Single-Elevation KPI Metric Strip */}
      <div className="no-print grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x lg:rtl:divide-x-reverse divide-slate-200 rounded-xl border border-slate-200 bg-white">
        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.totalTeachers}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatNum(proctoring.teachers.length)}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              · {formatNum(activeDays.length)} {copy.snapshots.daysUnit}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.uncoveredAbsences}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold tabular-nums ${
                absenceImpacts.length > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {formatNum(absenceImpacts.length)}
            </span>
            <span className="text-xs text-slate-500">
              {absenceImpacts.length === 0
                ? copy.kpis.allCoveredLabel
                : `${formatNum(plannedReadyCount)} ${copy.coverage.statusPlanned}`}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">
            {copy.kpis.dailyReservesConfigured}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatNum(totalConfiguredReserves)}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              · {formatNum(backupState.reserveCountPerDay)} / {t.common.day}
            </span>
          </div>
        </div>

        <div className="px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">{copy.kpis.savedSnapshots}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatNum(backupState.snapshots.length)}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              · {formatNum(backupState.examContingencies.length)} {copy.tabs.examContingency}
            </span>
          </div>
        </div>
      </div>

      {/* Segmented Sub-Navigation */}
      <div className="no-print flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
        {(
          [
            { id: 'coverage', label: copy.tabs.coverage, count: absenceImpacts.length },
            { id: 'reserves', label: copy.tabs.reserves },
            {
              id: 'exam-contingency',
              label: copy.tabs.examContingency,
              count: backupState.examContingencies.length,
            },
            {
              id: 'snapshots',
              label: copy.tabs.snapshots,
              count: backupState.snapshots.length,
            },
            { id: 'print-sheet', label: copy.tabs.printSheet },
          ] as Array<{ id: BackupTab; label: string; count?: number }>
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
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`tabular-nums text-[11px] font-bold ${
                    tab.id === 'coverage' && tab.count > 0 ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  ({formatNum(tab.count)})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: ABSENCE COVERAGE & SUBSTITUTIONS */}
      {activeTab === 'coverage' && (
        <div className="no-print space-y-5">
          {proctoring.teachers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-2">
              <Users className="h-9 w-9 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-900">
                {copy.coverage.noProctoringTitle}
              </h2>
              <p className="text-sm text-slate-600 max-w-xl mx-auto">
                {copy.coverage.noProctoringBody}
              </p>
            </div>
          ) : (
            <>
              {/* Quick Report Absence Form */}
              <form
                onSubmit={handleMarkQuickAbsent}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <UserMinus className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>{copy.quickAbsence.heading}</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {copy.quickAbsence.dayLabel}
                    </label>
                    <select
                      value={quickDayId}
                      onChange={(e) => setQuickDayId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                    >
                      {activeDays.length === 0 ? (
                        <option value="">{copy.quickAbsence.noDaysAvailable}</option>
                      ) : (
                        activeDays.map((day) => {
                          const dayTitle = day.date
                            ? getWeekday(day.date, lang) || localizeText(day.title)
                            : localizeText(day.title);
                          return (
                            <option key={day.id} value={day.id}>
                              {dayTitle} {day.date ? `(${formatKurdishDate(day.date, lang)})` : ''}
                            </option>
                          );
                        })
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {copy.quickAbsence.teacherLabel}
                    </label>
                    <select
                      value={quickTeacherId}
                      onChange={(e) => setQuickTeacherId(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                    >
                      <option value="">{copy.quickAbsence.selectTeacherPlaceholder}</option>
                      {proctoring.teachers.map((teacher) => {
                        const alreadyAbsent =
                          quickDayId && teacher.absentDayIds.includes(quickDayId);
                        const assignedOnDay =
                          quickDayId && dutyIndex.assignedByDay[quickDayId]?.has(teacher.id);
                        return (
                          <option key={teacher.id} value={teacher.id} disabled={Boolean(alreadyAbsent)}>
                            {teacher.name}
                            {assignedOnDay ? ` · (${copy.sheet.activeSupervisorsCol})` : ''}
                            {alreadyAbsent ? ` · (${copy.coverage.absentOnLeaveLabel})` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {copy.quickAbsence.reasonLabel}
                    </label>
                    <input
                      type="text"
                      value={quickReason}
                      onChange={(e) => setQuickReason(e.target.value)}
                      placeholder={copy.quickAbsence.reasonPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={!quickDayId || !quickTeacherId}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-rose-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <UserMinus className="h-4 w-4" />
                      <span>{copy.actions.markAbsentBtn}</span>
                    </button>
                  </div>
                </div>

                {/* Marked Absent Teachers Summary List */}
                {absentTeacherEntries.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-600">
                      {copy.coverage.absentTeachersListTitle}:
                    </span>
                    {absentTeacherEntries.map((item) => (
                      <div
                        key={`${item.teacherId}_${item.dayId}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50/70 px-2.5 py-1 text-rose-900"
                      >
                        <span className="font-semibold">{item.teacherName}</span>
                        <span className="text-rose-700 tabular-nums">
                          · {item.dayTitle}
                          {item.dayDate ? ` (${formatKurdishDate(item.dayDate, lang)})` : ''}
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          ·{' '}
                          {item.affectedHallsCount > 0
                            ? `${copy.coverage.assignedInHallsCount} ${formatNum(item.affectedHallsCount)}`
                            : copy.coverage.unassignedOnDay}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleClearTeacherAbsence(item.teacherId, item.dayId)}
                          title={copy.actions.clearAbsentBtn}
                          aria-label={copy.actions.clearAbsentBtn}
                          className="ms-1 text-rose-600 hover:text-rose-900 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              {/* Coverage Toolbar & Data Table */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-200 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900 me-2">
                      {copy.coverage.heading}
                    </h2>
                    <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-xs">
                      {(
                        [
                          { id: 'all', label: copy.coverage.filterAll },
                          { id: 'pending', label: copy.coverage.filterPending },
                          { id: 'applied', label: copy.coverage.filterApplied },
                        ] as Array<{ id: CoverageFilter; label: string }>
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setCoverageFilter(f.id)}
                          className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap cursor-pointer ${
                            coverageFilter === f.id
                              ? 'bg-white text-[#0f1e38] shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute start-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={copy.coverage.searchPlaceholder}
                        className="rounded-lg border border-slate-300 bg-white ps-8 pe-3 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none w-52"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleAutoAssignSubstitutes}
                      disabled={absenceImpacts.length === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                      <span>{copy.actions.autoAssignSubstitutes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleApplyAllPlannedSubstitutions}
                      disabled={plannedReadyCount === 0}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {copy.actions.applyAllToLive}
                        {plannedReadyCount > 0 ? ` (${formatNum(plannedReadyCount)})` : ''}
                      </span>
                    </button>
                  </div>
                </div>

                {filteredCoverageRows.length === 0 ? (
                  <div className="px-6 py-12 text-center space-y-2">
                    <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" />
                    <h3 className="text-sm font-bold text-slate-900">{copy.coverage.emptyTitle}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                      {copy.coverage.emptyBody}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs sm:text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-3.5 py-2.5 text-start">{copy.coverage.columns.dayDate}</th>
                          <th className="px-3.5 py-2.5 text-start">{copy.coverage.columns.hallSlot}</th>
                          <th className="px-3.5 py-2.5 text-start">{copy.coverage.columns.absentSupervisor}</th>
                          <th className="px-3.5 py-2.5 text-start min-w-[230px]">
                            {copy.coverage.columns.substituteSupervisor}
                          </th>
                          <th className="px-3.5 py-2.5 text-start min-w-[160px]">
                            {copy.coverage.columns.reason}
                          </th>
                          <th className="px-3.5 py-2.5 text-start">{copy.coverage.columns.status}</th>
                          <th className="px-3.5 py-2.5 text-end">{copy.coverage.columns.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredCoverageRows.map((row) => {
                          const sub = row.substitution;
                          const isApplied =
                            row.impactType === 'resolved' || sub?.status === 'applied';
                          const selectedSubId = sub?.substituteTeacherId ?? '';
                          const extraBusy = new Set(plannedBusyByDay[row.dayId] ?? []);
                          if (selectedSubId) extraBusy.delete(selectedSubId);

                          const candidates = getSubstituteCandidates(
                            proctoring,
                            backupState.reservesByDay,
                            row.dayId,
                            row.hallId,
                            row.absentTeacherId || undefined,
                            extraBusy,
                            dutyIndex
                          );

                          return (
                            <tr key={row.key} className="hover:bg-slate-50/70">
                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                <div className="font-semibold text-slate-900">{row.dayTitle}</div>
                                {row.dayDate && (
                                  <div className="text-xs text-slate-500 tabular-nums">
                                    {formatKurdishDate(row.dayDate, lang)}
                                  </div>
                                )}
                              </td>

                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                <div className="font-medium text-slate-900">{row.hallName}</div>
                                <div className="text-xs text-slate-500 tabular-nums">
                                  {copy.coverage.slotLabel} {formatNum(row.slotIndex + 1)}
                                </div>
                              </td>

                              <td className="px-3.5 py-2.5">
                                {row.absentTeacherName ? (
                                  <div className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
                                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                    <span>{row.absentTeacherName}</span>
                                  </div>
                                ) : (
                                  <span className="text-amber-700 font-medium">
                                    {copy.coverage.emptySlotLabel}
                                  </span>
                                )}
                              </td>

                              <td className="px-3.5 py-2.5">
                                {isApplied && sub?.substituteTeacherName ? (
                                  <span className="font-bold text-emerald-800">
                                    {sub.substituteTeacherName}
                                  </span>
                                ) : (
                                  <select
                                    value={selectedSubId}
                                    onChange={(e) =>
                                      handleSelectSubstitute(
                                        row.key,
                                        row.dayId,
                                        row.hallId,
                                        row.slotIndex,
                                        row.absentTeacherId,
                                        row.absentTeacherName,
                                        e.target.value
                                      )
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                                  >
                                    <option value="">{copy.coverage.selectSubstitute}</option>
                                    {candidates.map((cand) => (
                                      <option key={cand.teacherId} value={cand.teacherId}>
                                        {cand.teacherName} · {tierLabel(cand.tier)} (
                                        {formatNum(cand.currentShifts)} {copy.coverage.shiftsUnit})
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </td>

                              <td className="px-3.5 py-2.5">
                                <input
                                  type="text"
                                  value={sub?.reason ?? ''}
                                  disabled={isApplied}
                                  onChange={(e) =>
                                    handleUpdateSubReason(
                                      row.key,
                                      row.dayId,
                                      row.hallId,
                                      row.slotIndex,
                                      row.absentTeacherId,
                                      row.absentTeacherName,
                                      e.target.value
                                    )
                                  }
                                  placeholder={copy.quickAbsence.reasonPlaceholder}
                                  className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 disabled:bg-slate-50 focus:border-[#0f1e38] focus:outline-none"
                                />
                              </td>

                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                {isApplied ? (
                                  <span className="font-semibold text-emerald-700 text-xs">
                                    {copy.coverage.statusApplied}
                                  </span>
                                ) : selectedSubId ? (
                                  <span className="font-semibold text-amber-700 text-xs">
                                    {copy.coverage.statusPlanned}
                                  </span>
                                ) : (
                                  <span className="font-semibold text-rose-700 text-xs">
                                    {copy.coverage.statusUncovered}
                                  </span>
                                )}
                              </td>

                              <td className="px-3.5 py-2.5 text-end whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {!isApplied && sub && sub.substituteTeacherId && (
                                    <button
                                      type="button"
                                      onClick={() => handleApplySingleSubstitution(sub)}
                                      className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
                                    >
                                      <ShieldCheck className="h-3.5 w-3.5" />
                                      <span>{copy.actions.applySingleToLive}</span>
                                    </button>
                                  )}
                                  {sub && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveSubstitution(sub.id)}
                                      title={copy.actions.removeRow}
                                      aria-label={copy.actions.removeRow}
                                      className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: DAILY RESERVE SUPERVISORS */}
      {activeTab === 'reserves' && (
        <div className="no-print space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">{copy.reserves.heading}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{copy.reserves.subtitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label className="text-xs font-semibold text-slate-700">
                {copy.reserves.countPerDayLabel}
              </label>
              <select
                value={backupState.reserveCountPerDay}
                onChange={(e) =>
                  setBackupState((prev) => ({
                    ...prev,
                    reserveCountPerDay: Math.max(1, Math.min(8, Number(e.target.value))),
                  }))
                }
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold tabular-nums focus:border-[#0f1e38] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {formatNum(n)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleAutoBuildReserves}
                disabled={proctoring.teachers.length === 0 || activeDays.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#162b4d] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>{copy.actions.autoBuildReserves}</span>
              </button>
            </div>
          </div>

          {proctoring.teachers.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-2">
              <Users className="h-9 w-9 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-900">{copy.coverage.noProctoringTitle}</h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                {copy.coverage.noProctoringBody}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 text-start">{copy.reserves.dayColumn}</th>
                      <th className="px-3 py-2.5 text-center">{copy.reserves.assignedCountColumn}</th>
                      <th className="px-3 py-2.5 text-center">{copy.reserves.freeCountColumn}</th>
                      <th className="px-4 py-2.5 text-start">{copy.reserves.reservesColumn}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeDays.map((day) => {
                      const dayTitle = day.date
                        ? getWeekday(day.date, lang) || localizeText(day.title)
                        : localizeText(day.title);
                      const assignedCount = dutyIndex.assignedByDay[day.id]?.size ?? 0;
                      const freeTeachers = getFreeTeachersForDay(proctoring, day.id, dutyIndex);
                      const dayReserves = backupState.reservesByDay[day.id] ?? [];

                      return (
                        <tr key={day.id} className="hover:bg-slate-50/70 align-top">
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="font-bold text-slate-900">{dayTitle}</div>
                            {day.date && (
                              <div className="text-xs text-slate-500 tabular-nums">
                                {formatKurdishDate(day.date, lang)}
                              </div>
                            )}
                          </td>

                          <td className="px-3 py-3 text-center font-semibold text-slate-800 tabular-nums">
                            {formatNum(assignedCount)}
                          </td>

                          <td className="px-3 py-3 text-center font-semibold tabular-nums">
                            <span
                              className={
                                freeTeachers.length === 0 ? 'text-amber-700' : 'text-emerald-700'
                              }
                            >
                              {formatNum(freeTeachers.length)}
                            </span>
                          </td>

                          <td className="px-4 py-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {Array.from({ length: backupState.reserveCountPerDay }).map(
                                (_, slotIdx) => {
                                  const selectedId = dayReserves[slotIdx] ?? '';
                                  return (
                                    <div key={slotIdx} className="space-y-1">
                                      <label className="block text-[11px] font-semibold text-slate-500">
                                        {copy.reserves.reserveSlotPrefix} {formatNum(slotIdx + 1)}
                                      </label>
                                      <select
                                        value={selectedId}
                                        onChange={(e) =>
                                          handleReserveSlotChange(day.id, slotIdx, e.target.value)
                                        }
                                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                                      >
                                        <option value="">{copy.reserves.selectReserve}</option>
                                        {freeTeachers.map((ft) => (
                                          <option key={ft.id} value={ft.id}>
                                            {ft.name} (
                                            {formatNum(dutyIndex.shiftsByTeacherId[ft.id] ?? 0)}{' '}
                                            {copy.coverage.shiftsUnit})
                                          </option>
                                        ))}
                                      </select>
                                    </div>
                                  );
                                }
                              )}
                            </div>

                            {freeTeachers.length > 0 && (
                              <p className="mt-2 text-[11px] text-slate-500">
                                {copy.reserves.freePoolLabel}{' '}
                                <span className="text-slate-700">
                                  {freeTeachers.map((tItem) => tItem.name).join(' · ')}
                                </span>
                              </p>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: EXAM SCHEDULE CONTINGENCY */}
      {activeTab === 'exam-contingency' && (
        <div className="no-print space-y-5">
          <form
            onSubmit={handleAddContingency}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">{copy.contingency.heading}</h2>
              <p className="text-xs text-slate-600 mt-0.5">{copy.contingency.subtitle}</p>
            </div>

            {!examSchedule || examSchedule.rows.length === 0 ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                {copy.contingency.noExamScheduleNote}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {copy.contingency.examRowLabel}
                  </label>
                  <select
                    value={contingencyRowId}
                    onChange={(e) => setContingencyRowId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                  >
                    <option value="">{copy.contingency.selectExamRow}</option>
                    {examSchedule.rows
                      .filter((r) => !r.isOff)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.dayName} {r.date ? `(${formatKurdishDate(r.date, lang)})` : ''}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {copy.contingency.gradeLabel}
                  </label>
                  <select
                    value={contingencyGradeId}
                    onChange={(e) => setContingencyGradeId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                  >
                    <option value="all">{copy.contingency.allSubjects}</option>
                    {examSchedule.gradeColumns.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {copy.contingency.backupDateLabel}
                  </label>
                  <input
                    type="date"
                    value={contingencyDate}
                    onChange={(e) => setContingencyDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 tabular-nums focus:border-[#0f1e38] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {copy.contingency.backupSupervisorLabel}
                  </label>
                  <select
                    value={contingencySupervisorId}
                    onChange={(e) => setContingencySupervisorId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                  >
                    <option value="">{copy.contingency.selectSupervisor}</option>
                    {proctoring.teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={contingencyReason}
                    onChange={(e) => setContingencyReason(e.target.value)}
                    placeholder={copy.contingency.reasonPlaceholder}
                    className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-[#0f1e38] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!contingencyRowId}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0f1e38] px-3 py-2 text-xs font-semibold text-white hover:bg-[#162b4d] disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-300" />
                    <span>{t.common.add}</span>
                  </button>
                </div>
              </div>
            )}
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {backupState.examContingencies.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <CalendarClock className="h-9 w-9 text-slate-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-900">{copy.contingency.emptyTitle}</h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  {copy.contingency.emptyBody}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 text-start">{copy.contingency.originalCol}</th>
                      <th className="px-3.5 py-2.5 text-start">{copy.contingency.backupDateCol}</th>
                      <th className="px-3.5 py-2.5 text-start">{copy.contingency.subjectGradeCol}</th>
                      <th className="px-3.5 py-2.5 text-start">{copy.contingency.supervisorCol}</th>
                      <th className="px-3.5 py-2.5 text-start">{copy.contingency.reasonCol}</th>
                      <th className="px-3.5 py-2.5 text-start">{copy.contingency.statusCol}</th>
                      <th className="px-3.5 py-2.5 text-end">{copy.contingency.actionsCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {backupState.examContingencies.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-3.5 py-2.5 whitespace-nowrap tabular-nums">
                          {item.originalDayName}{' '}
                          {item.originalDate ? `· ${formatKurdishDate(item.originalDate, lang)}` : ''}
                        </td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap font-bold text-[#0f1e38] tabular-nums">
                          {item.backupDayName}{' '}
                          {item.backupDate ? `· ${formatKurdishDate(item.backupDate, lang)}` : ''}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-slate-900">{item.gradeLabel}</div>
                          {item.subject && <div className="text-xs text-slate-600">{item.subject}</div>}
                        </td>
                        <td className="px-3.5 py-2.5 font-medium text-slate-900">
                          {item.backupSupervisorName || '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-slate-700">{item.reason || '—'}</td>
                        <td className="px-3.5 py-2.5 whitespace-nowrap">
                          <span
                            className={`text-xs font-semibold ${
                              item.status === 'applied' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {item.status === 'applied'
                              ? copy.contingency.statusApplied
                              : copy.contingency.statusStandby}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-end whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {item.status !== 'applied' && examSchedule && (
                              <button
                                type="button"
                                onClick={() => handleApplyContingency(item)}
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>{copy.actions.applyContingencyToLive}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleRemoveContingency(item.id)}
                              className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              title={copy.actions.removeRow}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: BACKUP SNAPSHOTS & RESTORE */}
      {activeTab === 'snapshots' && (
        <div className="no-print space-y-5">
          <form
            onSubmit={handleSaveSnapshot}
            className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">{copy.snapshots.heading}</h2>
                <p className="text-xs text-slate-600 mt-0.5">{copy.snapshots.subtitle}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => exportBackupManagerJson(backupState, proctoring, examSchedule)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{copy.actions.exportJson}</span>
                </button>
                <button
                  type="button"
                  onClick={() => jsonInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{copy.actions.importJson}</span>
                </button>
                <input
                  ref={jsonInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {copy.snapshots.labelInputLabel}
                </label>
                <input
                  type="text"
                  value={snapshotLabel}
                  onChange={(e) => setSnapshotLabel(e.target.value)}
                  placeholder={copy.snapshots.labelPlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {copy.snapshots.noteInputLabel}
                </label>
                <input
                  type="text"
                  value={snapshotNote}
                  onChange={(e) => setSnapshotNote(e.target.value)}
                  placeholder={copy.snapshots.notePlaceholder}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0f1e38] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#162b4d] whitespace-nowrap cursor-pointer"
                >
                  <Save className="h-4 w-4 text-amber-300" />
                  <span>{copy.actions.saveSnapshotNow}</span>
                </button>
              </div>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {backupState.snapshots.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-2">
                <ArchiveRestore className="h-9 w-9 text-slate-400 mx-auto" />
                <h3 className="text-sm font-bold text-slate-900">{copy.snapshots.emptyTitle}</h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  {copy.snapshots.emptyBody}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5 text-start">{copy.snapshots.createdCol}</th>
                      <th className="px-4 py-2.5 text-start">{copy.snapshots.labelCol}</th>
                      <th className="px-4 py-2.5 text-start">{copy.snapshots.summaryCol}</th>
                      <th className="px-4 py-2.5 text-end">{copy.snapshots.actionsCol}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {backupState.snapshots.map((snap) => (
                      <tr key={snap.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 whitespace-nowrap text-xs text-slate-600 tabular-nums">
                          {new Date(snap.createdAt).toLocaleString()}
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{snap.label}</div>
                          {snap.reason && (
                            <div className="text-xs text-slate-500 mt-0.5">{snap.reason}</div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-700 tabular-nums">
                          {formatNum(snap.teacherCount)} {copy.snapshots.teachersUnit} ·{' '}
                          {formatNum(snap.dayCount)} {copy.snapshots.daysUnit} ·{' '}
                          {formatNum(snap.hallCount)} {copy.snapshots.hallsUnit} ·{' '}
                          {formatNum(snap.examRowCount)} {copy.snapshots.examsUnit}
                        </td>

                        <td className="px-4 py-3 text-end whitespace-nowrap">
                          {confirmRestoreId === snap.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-amber-800">
                                {copy.snapshots.confirmRestorePrefix}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRestoreSnapshot(snap)}
                                className="rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                              >
                                {copy.snapshots.confirmRestoreAction}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreId(null)}
                                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                {copy.snapshots.cancelAction}
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmRestoreId(snap.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>{copy.actions.restoreSnapshot}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSnapshot(snap.id)}
                                className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                                title={copy.actions.deleteSnapshot}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: OFFICIAL PRINTABLE RESERVE SHEET */}
      {activeTab === 'print-sheet' && (
        <div className="space-y-4">
          <div className="no-print rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-600">{copy.sheet.paperSizeLabel}:</span>
                  {(['A4', 'A3'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setBackupState((prev) => ({ ...prev, paperSize: sz }))}
                      className={`rounded-md border px-2 py-1 font-bold cursor-pointer ${
                        backupState.paperSize === sz
                          ? 'border-[#0f1e38] bg-[#0f1e38] text-white'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate-600">
                    {copy.sheet.orientationLabel}:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBackupState((prev) => ({ ...prev, orientation: 'landscape' }))
                    }
                    className={`rounded-md border px-2.5 py-1 font-semibold cursor-pointer ${
                      backupState.orientation === 'landscape'
                        ? 'border-[#0f1e38] bg-[#0f1e38] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {copy.sheet.landscape}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBackupState((prev) => ({ ...prev, orientation: 'portrait' }))
                    }
                    className={`rounded-md border px-2.5 py-1 font-semibold cursor-pointer ${
                      backupState.orientation === 'portrait'
                        ? 'border-[#0f1e38] bg-[#0f1e38] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {copy.sheet.portrait}
                  </button>
                </div>

                <FontPickerControl
                  variant="compact"
                  value={backupState.fontFamily ?? proctoring.fontFamily ?? 'vazirmatn'}
                  onChange={(fontId) =>
                    setBackupState((prev) => ({ ...prev, fontFamily: fontId }))
                  }
                />

                <FontSizeControl
                  value={backupState.fontSize ?? 12}
                  min={8}
                  max={20}
                  step={0.5}
                  isAuto={backupState.fontSize === undefined}
                  onChange={(nextSize) =>
                    setBackupState((prev) => ({ ...prev, fontSize: nextSize }))
                  }
                  onResetAuto={() =>
                    setBackupState((prev) => ({ ...prev, fontSize: undefined }))
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162b4d] whitespace-nowrap cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-amber-300" />
                  <span>{copy.actions.printSheet}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={isExportingPdf}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FileDown className="h-3.5 w-3.5 text-rose-600" />
                  <span>{copy.actions.exportPdf}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPng}
                  disabled={isExportingPng}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{copy.actions.exportPng}</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportBackupRosterExcel(proctoring, backupState, lang)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
                  <span>{copy.actions.exportExcel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => exportBackupRosterCSV(proctoring, backupState, lang)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-600" />
                  <span>{copy.actions.exportCsv}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {copy.sheet.sheetTitleLabel}
                </label>
                <input
                  type="text"
                  value={backupState.sheetTitle ?? ''}
                  onChange={(e) =>
                    setBackupState((prev) => ({ ...prev, sheetTitle: e.target.value }))
                  }
                  placeholder={copy.sheet.defaultTitle}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {copy.sheet.footerNoteLabel}
                </label>
                <input
                  type="text"
                  value={backupState.footerNote ?? ''}
                  onChange={(e) =>
                    setBackupState((prev) => ({ ...prev, footerNote: e.target.value }))
                  }
                  placeholder={copy.sheet.defaultFooterNote}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-[#0f1e38] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <BackupScheduleSheet
            sheetRef={sheetRef}
            proctoring={proctoring}
            examSchedule={examSchedule}
            backupState={backupState}
            isExporting={isExportingPng || isExportingPdf}
          />
        </div>
      )}
    </div>
  );
};
