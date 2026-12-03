import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarRange,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import {
  ExamDay,
  ExamHall,
  OfficialHeader,
  PrintSettings,
  ScheduleMap,
  Teacher,
} from '../types/schedule';
import { getCellKey, ScheduleAudit } from '../utils/conflicts';
import { getLoadTypeLabel, toKurdishDigits } from '../utils/kurdishNumbers';
import { OfficialHeaderBlock, OfficialSignatureFooter } from './OfficialHeaderBlock';
import { PWAInstallButton } from './PWAInstallButton';

interface ScheduleViewProps {
  header: OfficialHeader;
  teachers: Teacher[];
  halls: ExamHall[];
  days: ExamDay[];
  proctorsPerHall: number;
  schedule: ScheduleMap;
  audit: ScheduleAudit;
  printSettings: PrintSettings;
  onChangeHeader: (header: OfficialHeader) => void;
  onGenerate: () => void;
  onReshuffle: () => void;
  onUpdateSlot: (dayId: string, hallId: string, slotIndex: number, teacherId: string | null) => void;
  onSwapSlotWithDayOccurrence: (
    dayId: string,
    targetHallId: string,
    targetSlotIndex: number,
    incomingTeacherId: string
  ) => void;
  onUpdatePrintSettings: (next: PrintSettings) => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
  onPrint: () => void;
  onOpenReset: () => void;
  onGoToTeachers: () => void;
  onGoToExamBuilder: () => void;
}

interface ActivePicker {
  dayId: string;
  hallId: string;
  slotIndex: number;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  header,
  teachers,
  halls,
  days,
  proctorsPerHall,
  schedule,
  audit,
  printSettings,
  onChangeHeader,
  onGenerate,
  onReshuffle,
  onUpdateSlot,
  onSwapSlotWithDayOccurrence,
  onUpdatePrintSettings,
  onExportCsv,
  onExportExcel,
  onPrint,
  onOpenReset,
  onGoToTeachers,
  onGoToExamBuilder,
}) => {
  const [activePicker, setActivePicker] = useState<ActivePicker | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [showConflictsPanel, setShowConflictsPanel] = useState(true);
  const pickerRef = useRef<HTMLDivElement | null>(null);

  const teacherMap = useMemo(
    () => new Map<string, Teacher>(teachers.map((t) => [t.id, t])),
    [teachers]
  );

  const teacherDutyCountMap = useMemo(
    () => new Map<string, number>(audit.teacherStats.map((s) => [s.teacher.id, s.totalDuties])),
    [audit.teacherStats]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePicker(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Build map of who is assigned in which hall on the active picker's day
  const activeDayAssignments = useMemo(() => {
    const map = new Map<string, string>(); // teacherId -> hallName
    if (!activePicker) return map;
    const daySchedule = schedule[activePicker.dayId] ?? {};
    for (const hall of halls) {
      const slots = daySchedule[hall.id] ?? [];
      for (let i = 0; i < proctorsPerHall; i++) {
        if (hall.id === activePicker.hallId && i === activePicker.slotIndex) continue;
        const tid = slots[i];
        if (tid) map.set(tid, hall.name);
      }
    }
    return map;
  }, [activePicker, schedule, halls, proctorsPerHall]);

  const pickerDayObj = useMemo(
    () => (activePicker ? days.find((d) => d.id === activePicker.dayId) ?? null : null),
    [activePicker, days]
  );
  const pickerHallObj = useMemo(
    () => (activePicker ? halls.find((h) => h.id === activePicker.hallId) ?? null : null),
    [activePicker, halls]
  );

  const filteredPickerTeachers = useMemo(() => {
    if (!activePicker) return [];
    const q = pickerSearch.trim().toLowerCase();
    const list = q
      ? teachers.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            (t.note && t.note.toLowerCase().includes(q))
        )
      : [...teachers];

    // Sort: available & free today first (by fewest duties), then busy today, then on leave / exempt
    return list.sort((a, b) => {
      const aBusy = activeDayAssignments.has(a.id) ? 1 : 0;
      const bBusy = activeDayAssignments.has(b.id) ? 1 : 0;
      const aLeave = a.unavailableDayIds.includes(activePicker.dayId) ? 2 : 0;
      const bLeave = b.unavailableDayIds.includes(activePicker.dayId) ? 2 : 0;
      const aExempt = a.loadType === 'exempt' ? 3 : 0;
      const bExempt = b.loadType === 'exempt' ? 3 : 0;

      const rankA = aExempt || aLeave || aBusy;
      const rankB = bExempt || bLeave || bBusy;
      if (rankA !== rankB) return rankA - rankB;

      const countA = teacherDutyCountMap.get(a.id) ?? 0;
      const countB = teacherDutyCountMap.get(b.id) ?? 0;
      if (countA !== countB) return countA - countB;
      return a.name.localeCompare(b.name, 'ckb');
    });
  }, [activePicker, pickerSearch, teachers, activeDayAssignments, teacherDutyCountMap]);

  const currentPickerTeacherId = activePicker
    ? schedule[activePicker.dayId]?.[activePicker.hallId]?.[activePicker.slotIndex] ?? null
    : null;

  const openPicker = (dayId: string, hallId: string, slotIndex: number) => {
    setPickerSearch('');
    setActivePicker({ dayId, hallId, slotIndex });
  };

  const hardConflicts = useMemo(
    () => audit.conflicts.filter((c) => c.type !== 'empty_slot'),
    [audit.conflicts]
  );

  if (teachers.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-2xl mx-auto mt-6">
        <h2 className="font-formal text-xl font-bold text-[#0F2447] mb-2">
          هیچ مامۆستایەک تۆمار نەکراوە
        </h2>
        <p className="text-sm text-slate-600 mb-6 leading-relaxed">
          بۆ دروستکردنی خشتەی چاودێری هۆڵەکانی تاقیکردنەوە، سەرەتا ناوی مامۆستایان زیاد بکە یان داتای نموونەیی بگەڕێنەرەوە.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToTeachers}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#0F2447] hover:bg-[#16325C] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            چوون بۆ لیستی مامۆستایان
          </button>
          <button
            type="button"
            onClick={onOpenReset}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            گەڕاندنەوەی داتای نموونەیی
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Contextual Workspace Toolbar (hidden in print) */}
      <div className="no-print bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReshuffle}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#0F2447] bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-4 h-4 text-[#B48A3E]" />
            <span>دابەشکردنەوەی هەڕەمەکی</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F2447] hover:bg-[#16325C] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>چاپکردنی خشتە (A4)</span>
          </button>

          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>Excel</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={onGoToExamBuilder}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0F2447] bg-[#E5C16C]/25 hover:bg-[#E5C16C]/45 border border-[#C9A24B]/50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarRange className="w-4 h-4 text-[#9A742B]" />
            <span>خشتەساز (تاقیکردنەوەکان)</span>
          </button>

          <PWAInstallButton />
        </div>

        {/* Print Options & Reset */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {/* Paper orientation segmented control */}
          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
            role="group"
            aria-label="ئاراستەی کاغەزی چاپ"
          >
            <button
              type="button"
              onClick={() => onUpdatePrintSettings({ ...printSettings, orientation: 'landscape' })}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                printSettings.orientation === 'landscape'
                  ? 'bg-white text-[#0F2447] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ئاسۆیی A4
            </button>
            <button
              type="button"
              onClick={() => onUpdatePrintSettings({ ...printSettings, orientation: 'portrait' })}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                printSettings.orientation === 'portrait'
                  ? 'bg-white text-[#0F2447] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              ستوونی A4
            </button>
          </div>

          <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={printSettings.includeStats}
              onChange={(e) =>
                onUpdatePrintSettings({ ...printSettings, includeStats: e.target.checked })
              }
              className="rounded border-slate-300 text-[#0F2447] focus:ring-[#0F2447]"
            />
            <span>چاپکردنی ئاماریش</span>
          </label>

          <button
            type="button"
            onClick={onOpenReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            title="ڕێکخستنەوەی سەرەتایی"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ڕێکخستنەوە</span>
          </button>
        </div>
      </div>

      {/* Clean unboxed inline status metadata line (no pills!) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600 tabular-nums">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            کۆی ئەرکی چاودێری: <strong className="text-slate-900">{toKurdishDigits(audit.filledSlots)}</strong> لە{' '}
            <strong className="text-slate-900">{toKurdishDigits(audit.totalSlots)}</strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>
            مامۆستایان: <strong className="text-slate-900">{toKurdishDigits(teachers.length)}</strong>
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          <span>
            تێکڕای ئاسایی: <strong className="text-slate-900">{toKurdishDigits(audit.normalAverage.toFixed(1))}</strong> جار
            {' '}({toKurdishDigits(audit.normalMin)} تا {toKurdishDigits(audit.normalMax)})
          </span>
          <span className="text-slate-300" aria-hidden="true">·</span>
          {audit.hardConflictCount === 0 && audit.emptySlots === 0 ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              خشتەکە بێ بەرکەوتن و هاوسەنگە
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setShowConflictsPanel((v) => !v)}
              className="inline-flex items-center gap-1 text-red-700 font-medium hover:underline"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {audit.hardConflictCount > 0 && (
                <span>{toKurdishDigits(audit.hardConflictCount)} بەرکەوتن</span>
              )}
              {audit.hardConflictCount > 0 && audit.emptySlots > 0 && <span> / </span>}
              {audit.emptySlots > 0 && (
                <span>{toKurdishDigits(audit.emptySlots)} خانەی بەتاڵ</span>
              )}
            </button>
          )}
        </div>
        <div className="text-slate-500">
          بۆ گۆڕینی دەستیی هەر چاودێرێک، کلیک لەسەر ناوەکەی لەناو خشتەکەدا بکە
        </div>
      </div>

      {/* Live Conflict & Warning Panel (screen only) */}
      {showConflictsPanel && (hardConflicts.length > 0 || audit.emptySlots > 0) && (
        <div className="no-print bg-red-50/70 border border-red-200 rounded-lg p-4">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 text-sm font-bold text-red-800">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>ئاگادارکردنەوەی پشکنینی خشتە</span>
            </div>
            <button
              type="button"
              onClick={() => setShowConflictsPanel(false)}
              className="text-red-700/70 hover:text-red-900 p-1"
              aria-label="شاردنەوەی ئاگادارکردنەوە"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <ul className="space-y-1 text-xs text-red-900/90 leading-relaxed max-h-36 overflow-y-auto pr-1">
            {hardConflicts.slice(0, 10).map((c, idx) => (
              <li key={`${c.dayId}-${c.hallId}-${c.slotIndex}-${idx}`}>• {c.message}</li>
            ))}
            {hardConflicts.length > 10 && (
              <li className="font-medium text-red-800">
                ... و {toKurdishDigits(hardConflicts.length - 10)} ئاگادارکردنەوەی تر.
              </li>
            )}
            {audit.emptySlots > 0 && (
              <li className="text-amber-900 font-medium">
                • ژمارەی {toKurdishDigits(audit.emptySlots)} شوێنی چاودێر بەتاڵن (ئەگەر ژمارەی مامۆستای بەردەست لە هەر ڕۆژێکدا کەمتر بێت لە کۆی پێویستیی هۆڵەکان، مامۆستای زیاتر زیاد بکە یان دابەشکردنەوە بکە).
              </li>
            )}
          </ul>
        </div>
      )}

      {/* OFFICIAL PRINTABLE SCHEDULE DOCUMENT */}
      <div className="print-document bg-white border border-slate-200 rounded-lg p-5 sm:p-7 shadow-[0_1px_2px_rgba(15,36,71,0.04)]">
        <OfficialHeaderBlock
          header={header}
          hallsCount={halls.length}
          daysCount={days.length}
          onChangeHeader={onChangeHeader}
        />

        {/* Responsive horizontal scroll container on screen, full width in print */}
        <div className="overflow-x-auto print:overflow-visible">
          <table className="print-table w-full border-collapse text-right">
            <thead>
              <tr className="bg-[#0F2447] text-white">
                <th className="border border-[#0F2447] px-3 py-2.5 text-xs font-semibold whitespace-nowrap w-28">
                  ڕۆژ و بەروار
                </th>
                <th className="border border-[#0F2447] px-3 py-2.5 text-xs font-semibold whitespace-nowrap w-36">
                  وانە / دانیشتن
                </th>
                {halls.map((hall) => (
                  <th
                    key={hall.id}
                    className="border border-[#0F2447] px-2.5 py-2.5 text-center text-xs font-semibold min-w-[130px] print:min-w-0"
                  >
                    <div>{hall.name}</div>
                    {hall.location && (
                      <div className="text-[10px] font-normal text-slate-200/90 mt-0.5 print:text-slate-100">
                        {hall.location}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {days.map((day, dayIdx) => (
                <tr
                  key={day.id}
                  className={dayIdx % 2 === 1 ? 'bg-slate-50/60 print:bg-slate-50/40' : 'bg-white'}
                >
                  <td className="border border-slate-300 px-3 py-2.5 align-middle">
                    <div className="text-xs font-bold text-[#0F2447] whitespace-nowrap">
                      {day.dayName}
                    </div>
                    <div className="text-[11px] text-slate-600 tabular-nums mt-0.5 whitespace-nowrap">
                      {day.date}
                    </div>
                  </td>
                  <td className="border border-slate-300 px-3 py-2.5 align-middle">
                    <div className="text-xs font-semibold text-slate-900">{day.subject}</div>
                    {day.session && (
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {day.session}
                      </div>
                    )}
                  </td>

                  {halls.map((hall) => {
                    const slots = schedule[day.id]?.[hall.id] ?? [];
                    return (
                      <td
                        key={hall.id}
                        className="border border-slate-300 p-1.5 align-middle print:p-1.5"
                      >
                        <div className="flex flex-col divide-y divide-slate-200/80 print:divide-slate-300">
                          {Array.from({ length: proctorsPerHall }).map((_, slotIdx) => {
                            const tid = slots[slotIdx] ?? null;
                            const teacher = tid ? teacherMap.get(tid) : null;
                            const cellKey = getCellKey(day.id, hall.id, slotIdx);
                            const cellConflicts = audit.cellConflictMap.get(cellKey) ?? [];
                            const hasDuplicate = cellConflicts.some(
                              (c) => c.type === 'duplicate_day'
                            );
                            const hasLeaveOrLimit = cellConflicts.some(
                              (c) =>
                                c.type === 'unavailable_day' ||
                                c.type === 'exceeds_limit' ||
                                c.type === 'exempt_assigned'
                            );
                            const isSelected =
                              activePicker?.dayId === day.id &&
                              activePicker?.hallId === hall.id &&
                              activePicker?.slotIndex === slotIdx;

                            return (
                              <button
                                key={slotIdx}
                                type="button"
                                onClick={() => openPicker(day.id, hall.id, slotIdx)}
                                className={`group w-full text-center px-2 py-1.5 transition-colors rounded-xs focus-visible:outline-2 focus-visible:outline-[#16325C] print:py-1 print:px-1 ${
                                  isSelected
                                    ? 'bg-[#16325C]/10 ring-1 ring-[#16325C]'
                                    : hasDuplicate
                                    ? 'bg-red-50 hover:bg-red-100/80 print:bg-transparent'
                                    : hasLeaveOrLimit
                                    ? 'bg-amber-50 hover:bg-amber-100/80 print:bg-transparent'
                                    : 'hover:bg-slate-100/90 print:bg-transparent'
                                }`}
                                title={
                                  cellConflicts.length > 0
                                    ? cellConflicts.map((c) => c.message).join(' | ')
                                    : 'کلیک بکە بۆ گۆڕینی چاودێر'
                                }
                              >
                                <div className="flex items-center justify-center gap-1">
                                  <span
                                    className={`text-xs leading-snug ${
                                      teacher
                                        ? hasDuplicate
                                          ? 'font-bold text-red-800 print:text-black'
                                          : hasLeaveOrLimit
                                          ? 'font-semibold text-amber-900 print:text-black'
                                          : 'font-medium text-slate-900'
                                        : 'text-slate-400 italic print:not-italic'
                                    }`}
                                  >
                                    {teacher ? teacher.name : '— بەتاڵ —'}
                                  </span>
                                </div>
                                {/* Explicit accessible text cue for conflicts (screen only) */}
                                {(hasDuplicate || hasLeaveOrLimit) && (
                                  <div
                                    className={`no-print text-[10px] font-semibold mt-0.5 flex items-center justify-center gap-1 ${
                                      hasDuplicate ? 'text-red-700' : 'text-amber-700'
                                    }`}
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                    <span>
                                      {hasDuplicate
                                        ? 'بەرکەوتنی ڕۆژ'
                                        : cellConflicts.some((c) => c.type === 'unavailable_day')
                                        ? 'ڕۆژی مۆڵەت'
                                        : 'سەرووی سنوور'}
                                    </span>
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {printSettings.includeSignatures && <OfficialSignatureFooter header={header} />}

        {/* Optional Print-Only Summary Statistics Page */}
        {printSettings.includeStats && (
          <div className="hidden print:block print-page-break pt-2">
            <h2 className="font-formal text-base font-bold text-[#0F2447] mb-3 border-b border-[#0F2447] pb-2">
              پوختەی ئاماری چاودێری مامۆستایان — {header.schoolName} ({header.academicYear})
            </h2>
            <table className="print-table w-full border-collapse text-right text-xs">
              <thead>
                <tr className="bg-[#0F2447] text-white">
                  <th className="px-2 py-1.5 w-10 text-center">ژ</th>
                  <th className="px-2 py-1.5">ناوی مامۆستا</th>
                  <th className="px-2 py-1.5 text-center">بارودۆخی ئەرک</th>
                  <th className="px-2 py-1.5 text-center">کۆی چاودێری</th>
                  <th className="px-2 py-1.5">تێبینی</th>
                </tr>
              </thead>
              <tbody>
                {audit.teacherStats.map((item, idx) => (
                  <tr key={item.teacher.id}>
                    <td className="px-2 py-1 text-center tabular-nums">
                      {toKurdishDigits(idx + 1)}
                    </td>
                    <td className="px-2 py-1 font-medium">{item.teacher.name}</td>
                    <td className="px-2 py-1 text-center">
                      {getLoadTypeLabel(item.teacher.loadType)}
                    </td>
                    <td className="px-2 py-1 text-center font-bold tabular-nums">
                      {toKurdishDigits(item.totalDuties)}
                    </td>
                    <td className="px-2 py-1 text-slate-700">{item.teacher.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inline Manual Proctor Assignment Modal / Popover */}
      {activePicker && pickerDayObj && pickerHallObj && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4"
          onClick={() => setActivePicker(null)}
        >
          <div
            ref={pickerRef}
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[82vh]"
          >
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
              <div>
                <h3 className="text-sm font-bold text-[#0F2447]">
                  هەڵبژاردنی چاودێری {pickerHallObj.name}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {pickerDayObj.dayName} ({pickerDayObj.date}) · {pickerDayObj.subject} · چاودێری{' '}
                  {toKurdishDigits(activePicker.slotIndex + 1)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePicker(null)}
                className="p-1.5 text-slate-500 hover:text-slate-800 rounded-md hover:bg-slate-200/60"
                aria-label="داخستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-200 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="گەڕان بەدوای ناوی مامۆستا..."
                  className="w-full pr-9 pl-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
                />
              </div>
              {currentPickerTeacherId && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSlot(
                      activePicker.dayId,
                      activePicker.hallId,
                      activePicker.slotIndex,
                      null
                    );
                    setActivePicker(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>بەتاڵکردن</span>
                </button>
              )}
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100">
              {filteredPickerTeachers.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  هیچ مامۆستایەک بەم ناوە نەدۆزرایەوە.
                </div>
              ) : (
                filteredPickerTeachers.map((teacher) => {
                  const isCurrent = teacher.id === currentPickerTeacherId;
                  const busyHallName = activeDayAssignments.get(teacher.id);
                  const isOnLeave = teacher.unavailableDayIds.includes(activePicker.dayId);
                  const isExempt = teacher.loadType === 'exempt';
                  const duties = teacherDutyCountMap.get(teacher.id) ?? 0;

                  return (
                    <div
                      key={teacher.id}
                      className={`px-4 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                        isCurrent ? 'bg-[#0F2447]/5' : 'hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSlot(
                            activePicker.dayId,
                            activePicker.hallId,
                            activePicker.slotIndex,
                            teacher.id
                          );
                          setActivePicker(null);
                        }}
                        className="flex-1 text-right min-w-0"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-900 truncate">
                            {teacher.name}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-semibold text-[#0F2447]">
                              (هەڵبژێردراو)
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5 tabular-nums">
                          <span>کۆی چاودێری: {toKurdishDigits(duties)}</span>
                          {teacher.loadType !== 'normal' && (
                            <>
                              <span>·</span>
                              <span className="text-slate-600">
                                {getLoadTypeLabel(teacher.loadType)}
                              </span>
                            </>
                          )}
                          {busyHallName && (
                            <>
                              <span>·</span>
                              <span className="text-red-700 font-medium">
                                لەم ڕۆژەدا لە {busyHallName} دانراوە
                              </span>
                            </>
                          )}
                          {isOnLeave && (
                            <>
                              <span>·</span>
                              <span className="text-amber-700 font-medium">
                                مۆڵەت لەم ڕۆژەدا
                              </span>
                            </>
                          )}
                          {isExempt && (
                            <>
                              <span>·</span>
                              <span className="text-amber-700 font-medium">بەخشراوە</span>
                            </>
                          )}
                        </div>
                      </button>

                      {/* Smart Swap option when teacher is already in another hall today */}
                      {busyHallName && !isCurrent && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwapSlotWithDayOccurrence(
                              activePicker.dayId,
                              activePicker.hallId,
                              activePicker.slotIndex,
                              teacher.id
                            );
                            setActivePicker(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium text-[#0F2447] bg-slate-100 hover:bg-slate-200 rounded transition-colors whitespace-nowrap shrink-0"
                          title={`جێگۆڕکێ لەگەڵ ${busyHallName}`}
                        >
                          <ArrowLeftRight className="w-3 h-3" />
                          <span>جێگۆڕکێ</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
