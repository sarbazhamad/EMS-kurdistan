import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Search } from 'lucide-react';
import { ScheduleAudit } from '../utils/conflicts';
import { getLoadTypeLabel, toKurdishDigits } from '../utils/kurdishNumbers';

interface StatsViewProps {
  audit: ScheduleAudit;
  onExportStatsCsv: () => void;
}

type SortBy = 'duties_desc' | 'duties_asc' | 'name';

export const StatsView: React.FC<StatsViewProps> = ({ audit, onExportStatsCsv }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('duties_desc');

  const maxDuties = useMemo(() => {
    const vals = audit.teacherStats.map((s) => s.totalDuties);
    return Math.max(1, ...vals);
  }, [audit.teacherStats]);

  const sortedStats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? audit.teacherStats.filter(
          (s) =>
            s.teacher.name.toLowerCase().includes(q) ||
            (s.teacher.note && s.teacher.note.toLowerCase().includes(q))
        )
      : [...audit.teacherStats];

    return filtered.sort((a, b) => {
      if (sortBy === 'duties_desc') {
        if (b.totalDuties !== a.totalDuties) return b.totalDuties - a.totalDuties;
        return a.teacher.name.localeCompare(b.teacher.name, 'ckb');
      }
      if (sortBy === 'duties_asc') {
        if (a.totalDuties !== b.totalDuties) return a.totalDuties - b.totalDuties;
        return a.teacher.name.localeCompare(b.teacher.name, 'ckb');
      }
      return a.teacher.name.localeCompare(b.teacher.name, 'ckb');
    });
  }, [audit.teacherStats, searchQuery, sortBy]);

  const activeTeachersCount = audit.teacherStats.filter(
    (s) => s.teacher.loadType !== 'exempt'
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-formal text-xl sm:text-2xl font-bold text-[#0F2447]">
            ئامار و پشکنینی دادپەروەری چاودێرییەکان
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            پوختەی کۆی دانیشتنەکانی چاودێری بۆ هەر مامۆستایەک بە مەبەستی دڵنیابوون لە دابەشکردنی یەکسان و نەبوونی بەرکەوتن.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportStatsCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#0F2447] bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 text-[#B48A3E]" />
          <span>هەناردەی ئامار (CSV)</span>
        </button>
      </div>

      {/* 4-column structured KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500 font-medium">مامۆستایانی چالاک</div>
          <div className="mt-1.5 text-2xl font-bold text-[#0F2447] tabular-nums">
            {toKurdishDigits(activeTeachersCount)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            لە کۆی {toKurdishDigits(audit.teacherStats.length)} مامۆستای تۆمارکراو
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500 font-medium">کۆی دانیشتنەکانی چاودێری</div>
          <div className="mt-1.5 text-2xl font-bold text-[#0F2447] tabular-nums">
            {toKurdishDigits(audit.filledSlots)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            لە کۆی {toKurdishDigits(audit.totalSlots)} شوێنی پێویست
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500 font-medium">تێکڕای مامۆستایانی ئاسایی</div>
          <div className="mt-1.5 text-2xl font-bold text-[#0F2447] tabular-nums">
            {toKurdishDigits(audit.normalAverage.toFixed(1))}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            کەمترین {toKurdishDigits(audit.normalMin)} · زۆرترین {toKurdishDigits(audit.normalMax)} (جیاوازی:{' '}
            {toKurdishDigits(audit.fairnessSpread)})
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs text-slate-500 font-medium">پشکنینی بەرکەوتن و هاوسەنگی</div>
          <div className="mt-1.5 flex items-center gap-2">
            {audit.hardConflictCount === 0 && audit.emptySlots === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-base font-bold text-emerald-700">
                <CheckCircle2 className="w-5 h-5" />
                <span>بێ بەرکەوتن</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-base font-bold text-red-700 tabular-nums">
                <AlertTriangle className="w-5 h-5" />
                <span>
                  {toKurdishDigits(audit.hardConflictCount)} بەرکەوتن /{' '}
                  {toKurdishDigits(audit.emptySlots)} بەتاڵ
                </span>
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {audit.fairnessSpread <= 1
              ? 'دابەشکردن بە تەواوی دادپەروەرانەیە'
              : 'دەتوانیت دووبارە دابەشکردنەوە بکەیت بۆ هاوسەنگی زیاتر'}
          </div>
        </div>
      </div>

      {/* Detailed Teacher Fairness Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="گەڕان بەدوای ناوی مامۆستا..."
              className="w-full pr-9 pl-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#0F2447]"
            />
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">ڕیزکردن بەپێی:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-[#0F2447]"
            >
              <option value="duties_desc">زۆرترین چاودێری</option>
              <option value="duties_asc">کەمترین چاودێری</option>
              <option value="name">ڕیزبەندی ئەلفوبێ</option>
            </select>
          </div>
        </div>

        {sortedStats.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            هیچ داتایەک بۆ پیشاندان نییە.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="px-3 py-2.5 text-center w-10">ژ</th>
                  <th className="px-3 py-2.5 min-w-[180px]">ناوی مامۆستا</th>
                  <th className="px-3 py-2.5 min-w-[120px]">بارودۆخی ئەرک</th>
                  <th className="px-3 py-2.5 min-w-[170px]">کۆی چاودێری</th>
                  <th className="px-3 py-2.5 text-center w-24">هۆڵی جیاواز</th>
                  <th className="px-3 py-2.5 min-w-[260px]">ڕۆژ و هۆڵە تەرخانکراوەکان</th>
                  <th className="px-3 py-2.5 min-w-[120px]">پشکنین</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {sortedStats.map((item, idx) => {
                  const pct = Math.round((item.totalDuties / maxDuties) * 100);

                  return (
                    <tr key={item.teacher.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-3 py-2.5 text-center text-xs text-slate-500 tabular-nums">
                        {toKurdishDigits(idx + 1)}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-slate-900">{item.teacher.name}</div>
                        {item.teacher.note && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.teacher.note}</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-700">
                        <div>{getLoadTypeLabel(item.teacher.loadType)}</div>
                        {item.teacher.loadType === 'custom' && (
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            زۆرترین: {toKurdishDigits(item.teacher.maxDuties ?? 0)}
                          </div>
                        )}
                        {item.teacher.unavailableDayIds.length > 0 && (
                          <div className="text-[11px] text-amber-700 tabular-nums">
                            مۆڵەت: {toKurdishDigits(item.teacher.unavailableDayIds.length)} ڕۆژ
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <span className="w-7 text-center font-bold text-[#0F2447] tabular-nums">
                            {toKurdishDigits(item.totalDuties)}
                          </span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden max-w-[130px]">
                            <div
                              className={`h-full rounded-full transition-all ${
                                item.conflictCount > 0
                                  ? 'bg-red-600'
                                  : item.teacher.loadType === 'reduced' ||
                                    item.teacher.loadType === 'custom'
                                  ? 'bg-[#B48A3E]'
                                  : 'bg-[#0F2447]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-center text-xs text-slate-700 tabular-nums">
                        {toKurdishDigits(item.uniqueHallsCount)}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 leading-relaxed">
                        {item.assignments.length === 0 ? (
                          <span className="text-slate-400">—</span>
                        ) : (
                          item.assignments
                            .map((a) => `${a.dayName} (${a.hallName})`)
                            .join(' · ')
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        {item.conflictCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                            <span>{toKurdishDigits(item.conflictCount)} بەرکەوتن</span>
                          </span>
                        ) : item.status === 'exempt' ? (
                          <span className="text-slate-500">بەخشراو</span>
                        ) : item.status === 'high' ? (
                          <span className="text-amber-700 font-medium">سەرووی تێکڕا</span>
                        ) : item.status === 'low' ? (
                          <span className="text-slate-600">خوار تێکڕا</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">هاوسەنگ</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
