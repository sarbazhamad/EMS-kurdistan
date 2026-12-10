import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, MapPin, Search, X } from 'lucide-react';
import { localizeBuiltInText } from '../i18n/translations';
import {
  formatKurdishDateDisplay,
  formatKurdishNumber,
  loadPublishedExamSchedule,
  loadPublishedSeatingData,
  PublishedScheduleData,
  PublishedSeatingData,
  searchStudentLookupRecords,
} from '../data/studentLookupEngine';

const MAX_VISIBLE_RESULTS = 15;

export const StudentHallLookup: React.FC = () => {
  const [seating, setSeating] = useState<PublishedSeatingData>(() =>
    loadPublishedSeatingData()
  );
  const [scheduleData, setScheduleData] = useState<PublishedScheduleData>(() =>
    loadPublishedExamSchedule()
  );
  const [query, setQuery] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [selectedGradeColId, setSelectedGradeColId] = useState<string>('__all__');

  useEffect(() => {
    const refresh = () => {
      setSeating(loadPublishedSeatingData());
      setScheduleData(loadPublishedExamSchedule());
    };
    window.addEventListener('storage', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  useEffect(() => {
    if (
      selectedGradeColId !== '__all__' &&
      !scheduleData.gradeColumns.some((col) => col.id === selectedGradeColId)
    ) {
      setSelectedGradeColId('__all__');
    }
  }, [scheduleData.gradeColumns, selectedGradeColId]);

  const trimmedQuery = query.trim();

  const matches = useMemo(() => {
    if (!trimmedQuery || !seating.hasPlacements) return [];
    return searchStudentLookupRecords(seating.records, trimmedQuery);
  }, [trimmedQuery, seating.hasPlacements, seating.records]);

  const visibleMatches = matches.slice(0, MAX_VISIBLE_RESULTS);
  const hasMoreMatches = matches.length > MAX_VISIBLE_RESULTS;

  const schoolTitle = localizeBuiltInText(seating.schoolName, 'ckb');
  const examCycleText = localizeBuiltInText(seating.examCycle, 'ckb');
  const academicYearText = formatKurdishNumber(
    localizeBuiltInText(seating.academicYear, 'ckb')
  );

  const visibleScheduleCols = useMemo(() => {
    if (selectedGradeColId === '__all__') return scheduleData.gradeColumns;
    return scheduleData.gradeColumns.filter((c) => c.id === selectedGradeColId);
  }, [scheduleData.gradeColumns, selectedGradeColId]);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10 space-y-6">
        {/* Simple School & Exams Header */}
        <header className="text-center space-y-2.5">
          {seating.showLogo && seating.logoDataUrl && !logoError && (
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
              <img
                src={seating.logoDataUrl}
                alt={schoolTitle}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain rounded-xl"
              />
            </div>
          )}

          <div className="space-y-1">
            <h1 className="font-naskh text-2xl sm:text-3xl font-bold text-[#0f1e38] text-balance">
              {schoolTitle}
            </h1>
            <p className="text-sm text-slate-600 tabular-nums">
              <span>تاقیکردنەوەکانی {examCycleText}</span>
              <span aria-hidden="true" className="mx-2 text-slate-400">
                ·
              </span>
              <span>ساڵی خوێندنی {academicYearText}</span>
            </p>
          </div>

          <p className="text-base sm:text-lg font-bold text-slate-800 pt-1">
            دۆزینەوەی هۆڵ و شوێنی تاقیکردنەوە
          </p>
        </header>

        {/* Main Student Search Area */}
        <section aria-label="گەڕانی خوێندکار" className="space-y-5">
          {!seating.hasPlacements ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-xs space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-600">
                <MapPin className="h-6 w-6" />
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                هێشتا خشتەی هۆڵەکان ئامادە نەکراوە یان بڵاو نەکراوەتەوە
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                لە ئێستادا دابەشکردنی خوێندکاران بەسەر هۆڵەکانی تاقیکردنەوەدا تەواو نەبووە. تکایە دواتر سەردان بکەرەوە.
              </p>
            </div>
          ) : (
            <>
              {/* Search Box */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-2">
                <label
                  htmlFor="student-hall-search-input"
                  className="block text-sm font-bold text-slate-800"
                >
                  ناوی خوێندکار
                </label>

                <div className="relative flex items-center">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3.5 h-5 w-5 text-slate-400"
                  />
                  <input
                    id="student-hall-search-input"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="ناوی سیانی یان بەشێک لە ناوەکەت بنووسە..."
                    autoComplete="off"
                    className="min-h-[52px] w-full rounded-xl border border-slate-300 bg-slate-50 pr-11 pl-12 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0f1e38] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1e38]/15"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="سڕینەوەی گەڕان"
                      className="absolute left-1.5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-500">
                  بە نووسینی بەشێک لە ناو یان ناوی دووەمیش ئەنجامەکان دەردەکەون.
                </p>
              </div>

              {/* Search Results */}
              {trimmedQuery ? (
                visibleMatches.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs space-y-1.5">
                    <p className="text-base font-bold text-slate-800">
                      هیچ خوێندکارێک بە ناوی «{trimmedQuery}» نەدۆزرایەوە
                    </p>
                    <p className="text-sm text-slate-500">
                      دڵنیابە لە ڕێنووسی ناوەکە یان تەنها ناوی یەکەم و باوک بنووسە.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {visibleMatches.map((student) => (
                        <article
                          key={student.id}
                          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4"
                        >
                          {/* 1. Student Full Name & 2. Grade / Branch */}
                          <div className="space-y-1.5">
                            <h2 className="text-xl sm:text-2xl font-bold text-slate-950 leading-snug">
                              {student.fullName}
                            </h2>
                            {(student.grade || student.branch) && (
                              <p className="text-sm sm:text-base font-semibold text-slate-600">
                                {student.grade && <span>{student.grade}</span>}
                                {student.grade && student.branch && (
                                  <span aria-hidden="true" className="mx-2 text-slate-400">
                                    /
                                  </span>
                                )}
                                {student.branch && <span>{student.branch}</span>}
                              </p>
                            )}
                          </div>

                          <div className="h-px bg-slate-100" />

                          {/* 3. Hall Name/Number & 4. Seat Location (Row, Col, Desk #) */}
                          {student.isPlaced && student.hallName ? (
                            <div className="space-y-3">
                              <div className="rounded-xl bg-[#0f1e38] px-4 py-3 text-white flex items-center justify-between gap-3">
                                <span className="text-sm font-medium text-slate-200">
                                  هۆڵی تاقیکردنەوە
                                </span>
                                <span className="text-xl sm:text-2xl font-extrabold tabular-nums">
                                  {formatKurdishNumber(student.hallName)}
                                </span>
                              </div>

                              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                                <div className="rounded-xl bg-slate-50 px-2 py-2.5">
                                  <div className="text-xs text-slate-500">ڕیز</div>
                                  <div className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                                    {formatKurdishNumber(student.row ?? '')}
                                  </div>
                                </div>
                                <div className="rounded-xl bg-slate-50 px-2 py-2.5">
                                  <div className="text-xs text-slate-500">ستوون</div>
                                  <div className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                                    {formatKurdishNumber(student.column ?? '')}
                                  </div>
                                </div>
                                <div className="rounded-xl bg-slate-50 px-2 py-2.5">
                                  <div className="text-xs text-slate-500">ژمارەی مێز</div>
                                  <div className="text-lg sm:text-xl font-bold text-[#0f1e38] mt-0.5">
                                    {formatKurdishNumber(student.deskNumber ?? '')}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
                              ئەم خوێندکارە تۆمار کراوە، بەڵام هێشتا جێگای لە هۆڵەکاندا بۆ دیاری نەکراوە.
                            </p>
                          )}
                        </article>
                      ))}
                    </div>

                    {hasMoreMatches && (
                      <p className="text-center text-xs font-medium text-slate-500">
                        تەنها یەکەم {formatKurdishNumber(MAX_VISIBLE_RESULTS)} ئەنجام نیشان دراون — ناوێکی زیاتر بنووسە بۆ وردکردنەوە.
                      </p>
                    )}
                  </div>
                )
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-sm text-slate-600">
                  بۆ زانینی ناوی هۆڵ و شوێنی دانیشتنت، ناوەکەت لە خانەی سەرەوەدا بنووسە.
                </div>
              )}
            </>
          )}
        </section>

        {/* Optional Exam Schedule View (Only when an exam schedule has been saved) */}
        {scheduleData.hasSchedule && (
          <section
            aria-label="خشتەی تاقیکردنەوەکان"
            className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
          >
            <button
              type="button"
              onClick={() => setShowSchedule((prev) => !prev)}
              aria-expanded={showSchedule}
              className="w-full min-h-[52px] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CalendarDays className="h-5 w-5 text-[#0f1e38] shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {localizeBuiltInText(scheduleData.title, 'ckb')}
                  </div>
                  {scheduleData.examTimeBadge && (
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatKurdishNumber(
                        localizeBuiltInText(scheduleData.examTimeBadge, 'ckb')
                      )}
                    </div>
                  )}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0f1e38] shrink-0 whitespace-nowrap">
                <span>{showSchedule ? 'شاردنەوە' : 'پیشاندانی خشتە'}</span>
                {showSchedule ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
              </span>
            </button>

            {showSchedule && (
              <div className="border-t border-slate-200 p-4 sm:p-5 space-y-4">
                {scheduleData.gradeColumns.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setSelectedGradeColId('__all__')}
                      className={`min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        selectedGradeColId === '__all__'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      هەموو پۆلەکان
                    </button>
                    {scheduleData.gradeColumns.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => setSelectedGradeColId(col.id)}
                        className={`min-h-[40px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          selectedGradeColId === col.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {localizeBuiltInText(col.label, 'ckb')}
                      </button>
                    ))}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm tabular-nums">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                        <th className="py-2.5 px-3 text-right font-bold whitespace-nowrap">
                          ڕۆژ و بەروار
                        </th>
                        {visibleScheduleCols.map((col) => (
                          <th
                            key={col.id}
                            className="py-2.5 px-3 text-right font-bold whitespace-nowrap"
                          >
                            {localizeBuiltInText(col.label, 'ckb')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scheduleData.rows.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <div className="font-bold text-slate-900">
                              {localizeBuiltInText(row.dayName, 'ckb') || '—'}
                            </div>
                            {row.date && (
                              <div className="text-xs text-slate-500">
                                {formatKurdishDateDisplay(row.date)}
                              </div>
                            )}
                          </td>
                          {visibleScheduleCols.map((col) => {
                            const subject = row.subjects[col.id]?.trim();
                            return (
                              <td
                                key={`${row.id}_${col.id}`}
                                className="py-2.5 px-3 font-medium text-slate-800"
                              >
                                {subject ? localizeBuiltInText(subject, 'ckb') : '—'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
