import React, { useMemo, useState } from 'react';
import {
  CalendarOff,
  Check,
  ClipboardPaste,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { ExamDay, LoadType, Teacher } from '../types/schedule';
import { getLoadTypeLabel, toKurdishDigits } from '../utils/kurdishNumbers';

interface TeachersViewProps {
  teachers: Teacher[];
  days: ExamDay[];
  dutyCountByTeacher: Map<string, number>;
  onAddTeacher: (teacher: Omit<Teacher, 'id'>) => void;
  onAddTeachersBulk: (names: string[]) => number;
  onUpdateTeacher: (id: string, updates: Partial<Teacher>) => void;
  onDeleteTeacher: (id: string) => void;
  onGenerateSchedule: () => void;
}

type FilterMode = 'all' | 'normal' | 'restricted' | 'leave';

export const TeachersView: React.FC<TeachersViewProps> = ({
  teachers,
  days,
  dutyCountByTeacher,
  onAddTeacher,
  onAddTeachersBulk,
  onUpdateTeacher,
  onDeleteTeacher,
  onGenerateSchedule,
}) => {
  const [newName, setNewName] = useState('');
  const [newLoadType, setNewLoadType] = useState<LoadType>('normal');
  const [newMaxDuties, setNewMaxDuties] = useState<number>(2);
  const [newNote, setNewNote] = useState('');

  const [showBulkPanel, setShowBulkPanel] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [leaveEditorId, setLeaveEditorId] = useState<string | null>(null);

  const parsedBulkNames = useMemo(() => {
    const existingSet = new Set(teachers.map((t) => t.name.trim()));
    const lines = bulkText
      .split(/[\n\r,،;؛]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    const uniqueNew: string[] = [];
    const seen = new Set<string>();
    for (const name of lines) {
      if (!existingSet.has(name) && !seen.has(name)) {
        seen.add(name);
        uniqueNew.push(name);
      }
    }
    return uniqueNew;
  }, [bulkText, teachers]);

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddTeacher({
      name: trimmed,
      loadType: newLoadType,
      maxDuties: newLoadType === 'custom' ? Math.max(0, newMaxDuties) : undefined,
      unavailableDayIds: [],
      note: newNote.trim(),
    });
    setNewName('');
    setNewLoadType('normal');
    setNewNote('');
  };

  const handleBulkSubmit = () => {
    if (parsedBulkNames.length === 0) return;
    onAddTeachersBulk(parsedBulkNames);
    setBulkText('');
    setShowBulkPanel(false);
  };

  const toggleUnavailableDay = (teacher: Teacher, dayId: string) => {
    const exists = teacher.unavailableDayIds.includes(dayId);
    const nextDays = exists
      ? teacher.unavailableDayIds.filter((id) => id !== dayId)
      : [...teacher.unavailableDayIds, dayId];
    onUpdateTeacher(teacher.id, { unavailableDayIds: nextDays });
  };

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers.filter((t) => {
      if (q && !t.name.toLowerCase().includes(q) && !t.note.toLowerCase().includes(q)) {
        return false;
      }
      if (filterMode === 'normal') return t.loadType === 'normal';
      if (filterMode === 'restricted') return t.loadType !== 'normal';
      if (filterMode === 'leave') return t.unavailableDayIds.length > 0;
      return true;
    });
  }, [teachers, searchQuery, filterMode]);

  const countsSummary = useMemo(() => {
    const normal = teachers.filter((t) => t.loadType === 'normal').length;
    const reducedOrCustom = teachers.filter(
      (t) => t.loadType === 'reduced' || t.loadType === 'custom'
    ).length;
    const exempt = teachers.filter((t) => t.loadType === 'exempt').length;
    const withLeave = teachers.filter((t) => t.unavailableDayIds.length > 0).length;
    return { normal, reducedOrCustom, exempt, withLeave };
  }, [teachers]);

  const editingLeaveTeacher = useMemo(
    () => (leaveEditorId ? teachers.find((t) => t.id === leaveEditorId) ?? null : null),
    [leaveEditorId, teachers]
  );

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-formal text-xl sm:text-2xl font-bold text-[#0F2447]">
            بەڕێوەبردنی لیستی مامۆستایان و مەرجەکان
          </h1>
          <div className="mt-1.5 text-xs text-slate-600 flex flex-wrap items-center gap-2 tabular-nums">
            <span>
              کۆی گشتی: <strong className="text-slate-900">{toKurdishDigits(teachers.length)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              ئاسایی: <strong className="text-slate-900">{toKurdishDigits(countsSummary.normal)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              کەمکراوە/سنووردار:{' '}
              <strong className="text-slate-900">{toKurdishDigits(countsSummary.reducedOrCustom)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              بەخشراو: <strong className="text-slate-900">{toKurdishDigits(countsSummary.exempt)}</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              خاوەن مۆڵەت:{' '}
              <strong className="text-slate-900">{toKurdishDigits(countsSummary.withLeave)}</strong>
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowBulkPanel((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#0F2447] bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <ClipboardPaste className="w-4 h-4 text-[#B48A3E]" />
          <span>{showBulkPanel ? 'داخستنی زیادکردنی بەکۆمەڵ' : 'زیادکردنی بەکۆمەڵ (کۆپی / پەیست)'}</span>
        </button>
      </div>

      {/* Add Single Teacher Form */}
      <form
        onSubmit={handleSingleSubmit}
        className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5"
      >
        <div className="text-sm font-bold text-[#0F2447] mb-3 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#B48A3E]" />
          <span>زیادکردنی مامۆستای نوێ</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              ناوی سیانی یان تەواوی مامۆستا
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="نموونە: م. هەڵۆ محەمەد ئەمین"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">بارودۆخی ئەرک</label>
            <select
              value={newLoadType}
              onChange={(e) => setNewLoadType(e.target.value as LoadType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#0F2447]"
            >
              <option value="normal">ئاسایی</option>
              <option value="reduced">کەمکراوە (نیوە)</option>
              <option value="custom">سنووردار (ژمارەی دیاریکراو)</option>
              <option value="exempt">بەخشراو (٠ چاودێری)</option>
            </select>
          </div>

          {newLoadType === 'custom' && (
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                زۆرترین چاودێری
              </label>
              <input
                type="number"
                min={0}
                max={days.length || 20}
                value={newMaxDuties}
                onChange={(e) => setNewMaxDuties(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums focus:outline-none focus:border-[#0F2447]"
              />
            </div>
          )}

          <div className={newLoadType === 'custom' ? 'md:col-span-2' : 'md:col-span-4'}>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              تێبینی یان ئەرکی کارگێڕی (ئارەزوومەندانە)
            </label>
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="نموونە: ئەندامی لیژنەی پشکنین"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={!newName.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F2447] hover:bg-[#16325C] disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>زیادکردن</span>
            </button>
          </div>
        </div>
      </form>

      {/* Bulk Paste Panel */}
      {showBulkPanel && (
        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-formal text-base font-bold text-[#0F2447]">
                زیادکردنی چەند مامۆستایەک پێکەوە
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                ناوەکان لە فایلێکی Word یان Excel کۆپی بکە و لێرە پەیستیان بکە (هەر ناوێک لە دێڕێکدا یان بە کۆما جیاکراوەتەوە). ناوە دووبارەکان خۆکارانە لادەبرێن.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBulkPanel(false)}
              className="p-1 text-slate-500 hover:text-slate-800"
              aria-label="داخستن"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={'م. هێمن ئەحمەد\nم. سازگار عەلی\nم. بڕوا مستەفا\n...'}
            className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447] leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-600 tabular-nums">
              ژمارەی ناوی نوێی ئامادە بۆ زیادکردن:{' '}
              <strong className="text-[#0F2447]">{toKurdishDigits(parsedBulkNames.length)}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkText('')}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded"
              >
                بەتاڵکردنەوە
              </button>
              <button
                type="button"
                disabled={parsedBulkNames.length === 0}
                onClick={handleBulkSubmit}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F2447] hover:bg-[#16325C] disabled:opacity-45 rounded-md transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>زیادکردنی {toKurdishDigits(parsedBulkNames.length)} مامۆستا</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar + Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="گەڕان بەدوای ناو یان تێبینی..."
              className="w-full pr-9 pl-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md border border-slate-200 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'هەموو' },
                { id: 'normal', label: 'ئاسایی' },
                { id: 'restricted', label: 'کەمکراوە / بەخشراو' },
                { id: 'leave', label: 'خاوەن مۆڵەت' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  filterMode === tab.id
                    ? 'bg-white text-[#0F2447] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {teachers.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 mb-3">
              هێشتا هیچ مامۆستایەک زیاد نەکراوە. لە فۆڕمەکەی سەرەوە یان بە کۆپی/پەیست مامۆستاکان زیاد بکە.
            </p>
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            هیچ مامۆستایەک لەگەڵ گەڕان یان فلتەرەکەت ناگونجێت.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="px-3 py-2.5 text-center w-10">ژ</th>
                  <th className="px-3 py-2.5 min-w-[200px]">ناوی مامۆستا</th>
                  <th className="px-3 py-2.5 min-w-[190px]">بارودۆخی ئەرک</th>
                  <th className="px-3 py-2.5 min-w-[180px]">ڕۆژانی مۆڵەت / نەبوون</th>
                  <th className="px-3 py-2.5 min-w-[180px]">تێبینی</th>
                  <th className="px-3 py-2.5 text-center w-24">چاودێری ئێستا</th>
                  <th className="px-3 py-2.5 text-center w-14">سڕینەوە</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTeachers.map((teacher, idx) => {
                  const dutyCount = dutyCountByTeacher.get(teacher.id) ?? 0;
                  const unavailableNames = days
                    .filter((d) => teacher.unavailableDayIds.includes(d.id))
                    .map((d) => d.dayName);

                  return (
                    <tr key={teacher.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-3 py-2 text-center text-xs text-slate-500 tabular-nums">
                        {toKurdishDigits(idx + 1)}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={teacher.name}
                          onChange={(e) => onUpdateTeacher(teacher.id, { name: e.target.value })}
                          aria-label="ناوی مامۆستا"
                          className="w-full px-2 py-1 text-sm font-medium text-slate-900 bg-transparent border border-transparent hover:border-slate-300 focus:border-[#0F2447] focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={teacher.loadType}
                            onChange={(e) => {
                              const nextType = e.target.value as LoadType;
                              onUpdateTeacher(teacher.id, {
                                loadType: nextType,
                                maxDuties:
                                  nextType === 'custom' ? teacher.maxDuties ?? 2 : undefined,
                              });
                            }}
                            aria-label="بارودۆخی ئەرک"
                            className="px-2 py-1 text-xs border border-slate-200 rounded bg-white text-slate-800 focus:outline-none focus:border-[#0F2447]"
                          >
                            <option value="normal">{getLoadTypeLabel('normal')}</option>
                            <option value="reduced">{getLoadTypeLabel('reduced')}</option>
                            <option value="custom">{getLoadTypeLabel('custom')}</option>
                            <option value="exempt">{getLoadTypeLabel('exempt')}</option>
                          </select>
                          {teacher.loadType === 'custom' && (
                            <input
                              type="number"
                              min={0}
                              max={days.length || 20}
                              value={teacher.maxDuties ?? 2}
                              onChange={(e) =>
                                onUpdateTeacher(teacher.id, {
                                  maxDuties: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              title="زۆرترین ژمارەی چاودێری"
                              className="w-14 px-2 py-1 text-xs text-center border border-slate-300 rounded tabular-nums focus:outline-none focus:border-[#0F2447]"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() => setLeaveEditorId(teacher.id)}
                          className="inline-flex items-center gap-1.5 text-xs text-right hover:text-[#0F2447] transition-colors"
                        >
                          <CalendarOff
                            className={`w-3.5 h-3.5 shrink-0 ${
                              unavailableNames.length > 0 ? 'text-amber-600' : 'text-slate-400'
                            }`}
                          />
                          {unavailableNames.length > 0 ? (
                            <span className="text-amber-800 font-medium">
                              {unavailableNames.join('، ')}
                            </span>
                          ) : (
                            <span className="text-slate-500 hover:underline">دیاریکردنی مۆڵەت</span>
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="text"
                          value={teacher.note}
                          onChange={(e) => onUpdateTeacher(teacher.id, { note: e.target.value })}
                          placeholder="تێبینی بنووسە..."
                          className="w-full px-2 py-1 text-xs text-slate-700 bg-transparent border border-transparent hover:border-slate-300 focus:border-[#0F2447] focus:bg-white rounded focus:outline-none"
                        />
                      </td>
                      <td className="px-3 py-2 text-center font-semibold text-slate-800 tabular-nums">
                        {toKurdishDigits(dutyCount)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => onDeleteTeacher(teacher.id)}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                          title="سڕینەوەی مامۆستا"
                          aria-label={`سڕینەوەی ${teacher.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {teachers.length > 0 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <span>
              دوای هەر گۆڕانکارییەک لە مۆڵەت یان بارودۆخی مامۆستایان، کلیک لە دروستکردنەوەی خشتە بکە تا مەرجە نوێیەکان جێبەجێ بن.
            </span>
            <button
              type="button"
              onClick={onGenerateSchedule}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0F2447] hover:bg-[#16325C] rounded transition-colors whitespace-nowrap shrink-0"
            >
              دروستکردنی خشتە بەپێی مەرجەکان
            </button>
          </div>
        )}
      </div>

      {/* Unavailable Days Modal for a Teacher */}
      {editingLeaveTeacher && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 flex items-center justify-center p-4"
          onClick={() => setLeaveEditorId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="text-sm font-bold text-[#0F2447]">
                  ڕۆژانی مۆڵەت / نەبوون — {editingLeaveTeacher.name}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  ئەو ڕۆژانە دیاری بکە کە مامۆستا ناتوانێت چاودێری بکات
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeaveEditorId(null)}
                className="p-1 text-slate-500 hover:text-slate-800 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
              {days.map((day) => {
                const checked = editingLeaveTeacher.unavailableDayIds.includes(day.id);
                return (
                  <label
                    key={day.id}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 border rounded-md cursor-pointer transition-colors ${
                      checked
                        ? 'bg-amber-50/80 border-amber-300 text-amber-950'
                        : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleUnavailableDay(editingLeaveTeacher, day.id)}
                        className="rounded border-slate-300 text-[#0F2447] focus:ring-[#0F2447]"
                      />
                      <div>
                        <div className="text-sm font-semibold">{day.dayName}</div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {day.date} · {day.subject}
                        </div>
                      </div>
                    </div>
                    {checked && (
                      <span className="text-xs font-semibold text-amber-800">مۆڵەت</span>
                    )}
                  </label>
                );
              })}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onUpdateTeacher(editingLeaveTeacher.id, { unavailableDayIds: [] })}
                className="text-xs text-slate-600 hover:text-red-700"
              >
                سڕینەوەی هەموو مۆڵەتەکان
              </button>
              <button
                type="button"
                onClick={() => setLeaveEditorId(null)}
                className="px-4 py-1.5 text-xs font-medium text-white bg-[#0F2447] hover:bg-[#16325C] rounded"
              >
                تەواو
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
