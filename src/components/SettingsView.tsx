import React from 'react';
import { AlertCircle, Building2, CalendarDays, CheckCircle2, FileText, Plus, Trash2 } from 'lucide-react';
import { ExamDay, ExamHall, OfficialHeader, PrintSettings, Teacher } from '../types/schedule';
import { KURDISH_WEEKDAYS, toKurdishDigits } from '../utils/kurdishNumbers';

interface SettingsViewProps {
  halls: ExamHall[];
  days: ExamDay[];
  proctorsPerHall: number;
  header: OfficialHeader;
  printSettings: PrintSettings;
  teachers: Teacher[];
  onSetHallsCount: (count: number) => void;
  onUpdateHall: (id: string, updates: Partial<ExamHall>) => void;
  onSetProctorsPerHall: (count: number) => void;
  onAddDay: () => void;
  onUpdateDay: (id: string, updates: Partial<ExamDay>) => void;
  onDeleteDay: (id: string) => void;
  onChangeHeader: (header: OfficialHeader) => void;
  onUpdatePrintSettings: (next: PrintSettings) => void;
  onGenerateSchedule: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  halls,
  days,
  proctorsPerHall,
  header,
  printSettings,
  teachers,
  onSetHallsCount,
  onUpdateHall,
  onSetProctorsPerHall,
  onAddDay,
  onUpdateDay,
  onDeleteDay,
  onChangeHeader,
  onUpdatePrintSettings,
  onGenerateSchedule,
}) => {
  const requiredPerDay = halls.length * proctorsPerHall;
  const activeTeachersCount = teachers.filter((t) => t.loadType !== 'exempt').length;
  const hasCapacityShortage = activeTeachersCount < requiredPerDay;

  const updateHeaderField = <K extends keyof OfficialHeader>(field: K, value: OfficialHeader[K]) => {
    onChangeHeader({ ...header, [field]: value });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-formal text-xl sm:text-2xl font-bold text-[#0F2447]">
            ڕێکخستنی هۆڵەکان، ڕۆژەکان و سەردێڕی فەرمی
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            ژمارەی هۆڵەکان، چاودێرانی هەر هۆڵێک، خشتەی ڕۆژانی تاقیکردنەوە و زانیارییە فەرمییەکانی سەرەوەی چاپەکە لێرە دیاری بکە.
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerateSchedule}
          className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F2447] hover:bg-[#16325C] rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          نوێکردنەوە و دروستکردنی خشتە
        </button>
      </div>

      {/* Capacity readiness strip */}
      <div
        className={`border rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
          hasCapacityShortage
            ? 'bg-amber-50/80 border-amber-300 text-amber-950'
            : 'bg-white border-slate-200 text-slate-700'
        }`}
      >
        <div className="flex items-center gap-2">
          {hasCapacityShortage ? (
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          )}
          <span className="tabular-nums">
            پێویستیی ڕۆژانە:{' '}
            <strong>
              {toKurdishDigits(halls.length)} هۆڵ × {toKurdishDigits(proctorsPerHall)} چاودێر ={' '}
              {toKurdishDigits(requiredPerDay)} مامۆستا
            </strong>{' '}
            لە هەر ڕۆژێکدا
            <span className="mx-2 text-slate-300">·</span>
            مامۆستایانی چالاک: <strong>{toKurdishDigits(activeTeachersCount)}</strong>
          </span>
        </div>
        {hasCapacityShortage ? (
          <span className="font-semibold text-amber-800">
            پێویستە لانیکەم {toKurdishDigits(requiredPerDay - activeTeachersCount)} مامۆستای تر زیاد بکەیت
          </span>
        ) : (
          <span className="text-emerald-700 font-medium">ژمارەی مامۆستایان گونجاوە بۆ دابەشکردن</span>
        )}
      </div>

      {/* Top 2-column grid: Halls & Proctors | Exam Days */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Halls & Proctors per hall */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <Building2 className="w-4 h-4 text-[#B48A3E]" />
            <h2 className="font-formal text-base font-bold text-[#0F2447]">
              هۆڵەکانی تاقیکردنەوە و ژمارەی چاودێر
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ژمارەی هۆڵەکان
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetHallsCount(Math.max(1, halls.length - 1))}
                  className="w-9 h-9 flex items-center justify-center border border-slate-300 rounded-md hover:bg-slate-50 text-slate-700 font-bold"
                  aria-label="کەمکردنەوەی هۆڵ"
                >
                  −
                </button>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={halls.length}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(30, Number(e.target.value) || 1));
                    onSetHallsCount(val);
                  }}
                  className="w-16 h-9 text-center border border-slate-300 rounded-md text-sm font-bold text-[#0F2447] tabular-nums focus:outline-none focus:border-[#0F2447]"
                />
                <button
                  type="button"
                  onClick={() => onSetHallsCount(Math.min(30, halls.length + 1))}
                  className="w-9 h-9 flex items-center justify-center border border-slate-300 rounded-md hover:bg-slate-50 text-slate-700 font-bold"
                  aria-label="زیادکردنی هۆڵ"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                چاودێر لە هەر هۆڵێک
              </label>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 border border-slate-200 rounded-md">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => onSetProctorsPerHall(num)}
                    className={`py-1.5 text-xs font-bold rounded transition-colors tabular-nums ${
                      proctorsPerHall === num
                        ? 'bg-[#0F2447] text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {toKurdishDigits(num)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2 max-h-80 overflow-y-auto pl-1">
            <div className="text-xs font-medium text-slate-500">
              ناو و شوێنی هۆڵەکان (دەستکاریکراوە)
            </div>
            {halls.map((hall, idx) => (
              <div key={hall.id} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-1 text-xs text-slate-400 text-center tabular-nums">
                  {toKurdishDigits(idx + 1)}
                </span>
                <input
                  type="text"
                  value={hall.name}
                  onChange={(e) => onUpdateHall(hall.id, { name: e.target.value })}
                  placeholder={`هۆڵی ${toKurdishDigits(idx + 1)}`}
                  className="col-span-6 px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded focus:outline-none focus:border-[#0F2447]"
                />
                <input
                  type="text"
                  value={hall.location ?? ''}
                  onChange={(e) => onUpdateHall(hall.id, { location: e.target.value })}
                  placeholder="شوێن / قات (ئارەزوومەندانە)"
                  className="col-span-5 px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200 rounded focus:outline-none focus:border-[#0F2447]"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Exam Days Configuration */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#B48A3E]" />
              <h2 className="font-formal text-base font-bold text-[#0F2447]">
                ڕۆژەکانی تاقیکردنەوە و دانیشتنەکان ({toKurdishDigits(days.length)} ڕۆژ)
              </h2>
            </div>
            <button
              type="button"
              onClick={onAddDay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F2447] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>زیادکردنی ڕۆژ</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="px-2 py-2 w-8 text-center">ژ</th>
                  <th className="px-2 py-2 min-w-[105px]">ڕۆژ</th>
                  <th className="px-2 py-2 min-w-[110px]">بەروار</th>
                  <th className="px-2 py-2 min-w-[130px]">وانە</th>
                  <th className="px-2 py-2 min-w-[115px]">دانیشتن / کات</th>
                  <th className="px-2 py-2 w-10 text-center">سڕین</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {days.map((day, idx) => (
                  <tr key={day.id}>
                    <td className="px-2 py-2 text-center text-slate-400 tabular-nums">
                      {toKurdishDigits(idx + 1)}
                    </td>
                    <td className="px-2 py-2">
                      <select
                        value={
                          KURDISH_WEEKDAYS.includes(day.dayName) ? day.dayName : KURDISH_WEEKDAYS[0]
                        }
                        onChange={(e) => onUpdateDay(day.id, { dayName: e.target.value })}
                        className="w-full px-2 py-1.5 border border-slate-200 rounded bg-white text-slate-800 focus:outline-none focus:border-[#0F2447]"
                      >
                        {KURDISH_WEEKDAYS.map((wd) => (
                          <option key={wd} value={wd}>
                            {wd}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        value={day.date}
                        onChange={(e) => onUpdateDay(day.id, { date: e.target.value })}
                        placeholder="٢٠٢٦/٠٥/١٠"
                        className="w-full px-2 py-1.5 border border-slate-200 rounded tabular-nums focus:outline-none focus:border-[#0F2447]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        value={day.subject}
                        onChange={(e) => onUpdateDay(day.id, { subject: e.target.value })}
                        placeholder="ناوی وانە"
                        className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none focus:border-[#0F2447]"
                      />
                    </td>
                    <td className="px-2 py-2">
                      <input
                        type="text"
                        value={day.session}
                        onChange={(e) => onUpdateDay(day.id, { session: e.target.value })}
                        placeholder="٠٨:٣٠ بەیانی"
                        className="w-full px-2 py-1.5 border border-slate-200 rounded focus:outline-none focus:border-[#0F2447]"
                      />
                    </td>
                    <td className="px-2 py-2 text-center">
                      <button
                        type="button"
                        disabled={days.length <= 1}
                        onClick={() => onDeleteDay(day.id)}
                        className="p-1.5 text-slate-400 hover:text-red-700 disabled:opacity-30 rounded transition-colors"
                        title="سڕینەوەی ڕۆژ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Official Header & Print Metadata */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <FileText className="w-4 h-4 text-[#B48A3E]" />
          <h2 className="font-formal text-base font-bold text-[#0F2447]">
            سەردێڕی فەرمی، واژۆکان و ڕێکخستنی چاپ
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناونیشانی حکومەت / هەرێم</label>
            <input
              type="text"
              value={header.regionTitle}
              onChange={(e) => updateHeaderField('regionTitle', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">وەزارەت</label>
            <input
              type="text"
              value={header.ministryTitle}
              onChange={(e) => updateHeaderField('ministryTitle', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">بەڕێوەبەرێتی پەروەردە</label>
            <input
              type="text"
              value={header.directorateName}
              onChange={(e) => updateHeaderField('directorateName', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناوی خوێندنگا</label>
            <input
              type="text"
              value={header.schoolName}
              onChange={(e) => updateHeaderField('schoolName', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">جۆری تاقیکردنەوە</label>
            <input
              type="text"
              value={header.examType}
              onChange={(e) => updateHeaderField('examType', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ساڵی خوێندن</label>
            <input
              type="text"
              value={header.academicYear}
              onChange={(e) => updateHeaderField('academicYear', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناوی بەڕێوەبەری خوێندنگا</label>
            <input
              type="text"
              value={header.principalName}
              onChange={(e) => updateHeaderField('principalName', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناونیشانی لیژنەی تاقیکردنەوە</label>
            <input
              type="text"
              value={header.committeeName}
              onChange={(e) => updateHeaderField('committeeName', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ژمارە</label>
              <input
                type="text"
                value={header.docNumber}
                onChange={(e) => updateHeaderField('docNumber', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:border-[#0F2447]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">ڕێکەوت</label>
              <input
                type="text"
                value={header.issueDate}
                onChange={(e) => updateHeaderField('issueDate', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-md tabular-nums focus:outline-none focus:border-[#0F2447]"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              تێبینی خوارەوەی خشتەی چاپکراو
            </label>
            <textarea
              rows={2}
              value={header.footerNote}
              onChange={(e) => updateHeaderField('footerNote', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-6 text-xs text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={printSettings.includeSignatures}
              onChange={(e) =>
                onUpdatePrintSettings({ ...printSettings, includeSignatures: e.target.checked })
              }
              className="rounded border-slate-300 text-[#0F2447] focus:ring-[#0F2447]"
            />
            <span>پیشاندانی شوێنی واژۆی بەڕێوەبەر و لیژنە لە چاپدا</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={printSettings.includeStats}
              onChange={(e) =>
                onUpdatePrintSettings({ ...printSettings, includeStats: e.target.checked })
              }
              className="rounded border-slate-300 text-[#0F2447] focus:ring-[#0F2447]"
            />
            <span>چاپکردنی خشتەی ئاماری مامۆستایان لە پەڕەی دووەمدا</span>
          </label>
        </div>
      </section>
    </div>
  );
};
