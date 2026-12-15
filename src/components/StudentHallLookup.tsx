import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Link2,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  buildCloudShareUrl,
  extractCloudShareIdFromLocation,
  getCachedShareIdForUser,
  getExistingSchoolShareId,
  loadCloudLookupByShareId,
  publishSchoolLookupToCloud,
} from '../data/firebaseLookupService';
import { localizeBuiltInText } from '../i18n/translations';
import {
  buildShareableStudentLookupUrl,
  copyTextToClipboard,
  decodeCompactShareToken,
  extractShareTokenFromLocation,
  formatKurdishDateDisplay,
  formatKurdishNumber,
  loadPublishedExamSchedule,
  loadPublishedSeatingData,
  PublishedScheduleData,
  PublishedSeatingData,
  searchStudentLookupRecords,
} from '../data/studentLookupEngine';
import { FontSizeControl } from './FontSizeControl';

const MAX_VISIBLE_RESULTS = 15;
const LOOKUP_FONT_SIZE_KEY = 'zend_student_lookup_font_size_v1';

export const StudentHallLookup: React.FC = () => {
  const { user, signInWithGoogle } = useAuth();

  const [openedWithHashToken] = useState<boolean>(() =>
    Boolean(extractShareTokenFromLocation())
  );
  const [seating, setSeating] = useState<PublishedSeatingData>(() =>
    loadPublishedSeatingData()
  );
  const [scheduleData, setScheduleData] = useState<PublishedScheduleData>(() =>
    loadPublishedExamSchedule()
  );
  const [urlCloudShareId, setUrlCloudShareId] = useState<string | null>(() =>
    extractCloudShareIdFromLocation()
  );
  const [ownerCloudShareId, setOwnerCloudShareId] = useState<string | null>(null);
  const [isLoadingRemote, setIsLoadingRemote] = useState<boolean>(() =>
    Boolean(extractCloudShareIdFromLocation() || extractShareTokenFromLocation())
  );
  const [isPreparingCopy, setIsPreparingCopy] = useState(false);
  const [remoteLoadError, setRemoteLoadError] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [usedFallbackLongLink, setUsedFallbackLongLink] = useState(false);
  const manualInputRef = useRef<HTMLInputElement | null>(null);
  const lastSyncedSnapshotRef = useRef<string>('');

  const [query, setQuery] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [selectedGradeColId, setSelectedGradeColId] = useState<string>('__all__');
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(LOOKUP_FONT_SIZE_KEY);
      const parsed = saved ? Number(saved) : NaN;
      if (Number.isFinite(parsed)) {
        return Math.max(12, Math.min(24, parsed));
      }
    } catch {
      // ignore localStorage read errors
    }
    return 16;
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOOKUP_FONT_SIZE_KEY, String(fontSize));
    } catch {
      // ignore localStorage write errors
    }
  }, [fontSize]);

  const textScale = fontSize / 16;
  const fs = (basePx: number) => `${Math.round(basePx * textScale * 10) / 10}px`;

  useEffect(() => {
    setLogoError(false);
  }, [seating.logoDataUrl]);

  useEffect(() => {
    let active = true;

    const loadActiveData = async () => {
      const cloudId = extractCloudShareIdFromLocation();
      if (active) setUrlCloudShareId(cloudId);

      if (cloudId) {
        if (active) {
          setIsLoadingRemote(true);
          setRemoteLoadError(false);
        }
        try {
          const cloudData = await loadCloudLookupByShareId(cloudId);
          if (!active) return;
          if (cloudData) {
            setSeating(cloudData.seating);
            setScheduleData(cloudData.schedule);
          } else {
            setSeating({
              ...loadPublishedSeatingData(),
              hasStudents: false,
              hasPlacements: false,
              records: [],
            });
            setScheduleData({
              hasSchedule: false,
              title: '',
              examTimeBadge: '',
              gradeColumns: [],
              rows: [],
            });
          }
        } catch {
          if (!active) return;
          setRemoteLoadError(true);
        } finally {
          if (active) setIsLoadingRemote(false);
        }
        return;
      }

      const token = extractShareTokenFromLocation();
      if (token) {
        if (active) setIsLoadingRemote(true);
        const decoded = await decodeCompactShareToken(token);
        if (!active) return;
        if (decoded) {
          setSeating(decoded.seating);
          setScheduleData(decoded.schedule);
          setIsLoadingRemote(false);
          return;
        }
      }

      if (!active) return;
      setSeating(loadPublishedSeatingData());
      setScheduleData(loadPublishedExamSchedule());
      setIsLoadingRemote(false);
    };

    void loadActiveData();

    const onRefresh = () => {
      void loadActiveData();
    };
    window.addEventListener('hashchange', onRefresh);
    window.addEventListener('popstate', onRefresh);
    window.addEventListener('storage', onRefresh);
    window.addEventListener('focus', onRefresh);
    return () => {
      active = false;
      window.removeEventListener('hashchange', onRefresh);
      window.removeEventListener('popstate', onRefresh);
      window.removeEventListener('storage', onRefresh);
      window.removeEventListener('focus', onRefresh);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setOwnerCloudShareId(null);
      lastSyncedSnapshotRef.current = '';
      return;
    }
    const cached = getCachedShareIdForUser(user.uid);
    if (cached) setOwnerCloudShareId(cached);

    let cancelled = false;
    void getExistingSchoolShareId(user)
      .then((id) => {
        if (!cancelled && id) setOwnerCloudShareId(id);
      })
      .catch(() => {
        // ignore read error if account doesn't exist yet
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (
      !user ||
      !ownerCloudShareId ||
      urlCloudShareId ||
      openedWithHashToken ||
      (!seating.hasPlacements && !seating.hasStudents)
    ) {
      return;
    }
    const snapshotKey = JSON.stringify([seating, scheduleData]);
    if (snapshotKey === lastSyncedSnapshotRef.current) return;

    let cancelled = false;
    void publishSchoolLookupToCloud(user, seating, scheduleData)
      .then(({ shareId, shareUrl: nextCloudUrl }) => {
        if (cancelled) return;
        lastSyncedSnapshotRef.current = snapshotKey;
        setOwnerCloudShareId(shareId);
        setShareUrl(nextCloudUrl);
      })
      .catch(() => {
        // will retry on copy click
      });

    return () => {
      cancelled = true;
    };
  }, [user, ownerCloudShareId, urlCloudShareId, openedWithHashToken, seating, scheduleData]);

  useEffect(() => {
    let cancelled = false;

    const prepareShareLink = async () => {
      if (urlCloudShareId) {
        if (!cancelled) setShareUrl(buildCloudShareUrl(urlCloudShareId));
        return;
      }
      if (user && ownerCloudShareId) {
        if (!cancelled) setShareUrl(buildCloudShareUrl(ownerCloudShareId));
        return;
      }
      if (!seating.hasPlacements && !seating.hasStudents) {
        if (!cancelled) setShareUrl('');
        return;
      }
      const nextUrl = await buildShareableStudentLookupUrl(seating, scheduleData);
      if (cancelled) return;
      setShareUrl(nextUrl);
    };

    void prepareShareLink();
    return () => {
      cancelled = true;
    };
  }, [urlCloudShareId, user, ownerCloudShareId, seating, scheduleData]);

  useEffect(() => {
    if (copyStatus !== 'copied') return;
    const timer = window.setTimeout(() => setCopyStatus('idle'), 3200);
    return () => window.clearTimeout(timer);
  }, [copyStatus]);

  const handleCopyLink = async () => {
    setUsedFallbackLongLink(false);
    if (urlCloudShareId || openedWithHashToken) {
      const directUrl = urlCloudShareId
        ? buildCloudShareUrl(urlCloudShareId)
        : shareUrl || (await buildShareableStudentLookupUrl(seating, scheduleData));
      if (!shareUrl) setShareUrl(directUrl);
      const ok = await copyTextToClipboard(directUrl);
      if (ok) {
        setCopyStatus('copied');
      } else {
        setCopyStatus('manual');
        window.setTimeout(() => {
          manualInputRef.current?.focus();
          manualInputRef.current?.select();
        }, 30);
      }
      return;
    }

    const snapshotKey = JSON.stringify([seating, scheduleData]);

    // Creator's own device: use short isolated Firebase link if signed in (or 1-click sign-in),
    // falling back seamlessly to self-contained compressed URL if popup is cancelled/blocked.
    if (user && ownerCloudShareId && snapshotKey === lastSyncedSnapshotRef.current) {
      const immediateCloudUrl = buildCloudShareUrl(ownerCloudShareId);
      setShareUrl(immediateCloudUrl);
      const ok = await copyTextToClipboard(immediateCloudUrl);
      if (ok) {
        setCopyStatus('copied');
      } else {
        setCopyStatus('manual');
        window.setTimeout(() => {
          manualInputRef.current?.focus();
          manualInputRef.current?.select();
        }, 30);
      }
      return;
    }

    setIsPreparingCopy(true);
    try {
      const signedUser = user ?? (await signInWithGoogle());
      let finalUrl = '';
      if (signedUser) {
        try {
          const { shareId, shareUrl: cloudUrl } = await publishSchoolLookupToCloud(
            signedUser,
            seating,
            scheduleData
          );
          lastSyncedSnapshotRef.current = snapshotKey;
          setOwnerCloudShareId(shareId);
          finalUrl = cloudUrl;
          if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.has('student') || params.get('mode') === 'student') {
              try {
                window.history.replaceState(null, '', cloudUrl);
              } catch {
                // ignore
              }
            }
          }
        } catch {
          finalUrl = shareUrl || (await buildShareableStudentLookupUrl(seating, scheduleData));
          setUsedFallbackLongLink(finalUrl.includes('#d='));
        }
      } else {
        finalUrl = shareUrl || (await buildShareableStudentLookupUrl(seating, scheduleData));
        setUsedFallbackLongLink(finalUrl.includes('#d='));
      }

      setShareUrl(finalUrl);
      const ok = await copyTextToClipboard(finalUrl);
      if (ok) {
        setCopyStatus('copied');
      } else {
        setCopyStatus('manual');
        window.setTimeout(() => {
          manualInputRef.current?.focus();
          manualInputRef.current?.select();
        }, 30);
      }
    } finally {
      setIsPreparingCopy(false);
    }
  };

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
          {(!seating.logoDataUrl || seating.showLogo) && !logoError && (
            <div className="mx-auto flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
              <img
                src={seating.logoDataUrl || '/app-icon.png'}
                alt={schoolTitle}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain rounded-xl"
              />
            </div>
          )}

          <div className="space-y-1">
            <h1
              style={{ fontSize: fs(28) }}
              className="font-naskh font-bold text-[#0f1e38] text-balance leading-tight"
            >
              {schoolTitle}
            </h1>
            <p style={{ fontSize: fs(14) }} className="text-slate-600 tabular-nums">
              <span>تاقیکردنەوەکانی {examCycleText}</span>
              <span aria-hidden="true" className="mx-2 text-slate-400">
                ·
              </span>
              <span>ساڵی خوێندنی {academicYearText}</span>
            </p>
          </div>

          <p style={{ fontSize: fs(17) }} className="font-bold text-slate-800 pt-1">
            دۆزینەوەی هۆڵ و شوێنی تاقیکردنەوە
          </p>

          <div className="pt-2 flex flex-col items-center gap-2">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {(seating.hasPlacements || seating.hasStudents) && (
                <button
                  type="button"
                  disabled={isPreparingCopy}
                  onClick={handleCopyLink}
                  className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                    copyStatus === 'copied'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-teal-300 bg-white text-[#0f1e38] hover:bg-teal-50 shadow-xs'
                  }`}
                >
                  {copyStatus === 'copied' ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>لینکەکە کۆپی کرا — ئامادەیە بۆ ناردن</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-4 w-4 text-teal-700 shrink-0" />
                      <span>
                        {isPreparingCopy ? 'ئامادەکردنی لینک...' : 'کۆپی لینکی خوێندکاران'}
                      </span>
                    </>
                  )}
                </button>
              )}

              <div className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-xs">
                <FontSizeControl
                  variant="compact"
                  min={12}
                  max={24}
                  step={1}
                  value={fontSize}
                  isAuto={fontSize === 16}
                  onChange={setFontSize}
                  onResetAuto={() => setFontSize(16)}
                />
              </div>
            </div>

            {seating.hasPlacements || seating.hasStudents ? (
              <>

              {usedFallbackLongLink && (
                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 max-w-md">
                  بۆ لینکێکی کورتی یەک دێڕی، لە پەنجەرەی Google بچۆ ژوورەوە و دووبارە کلیک بکە.
                </p>
              )}

              {copyStatus === 'manual' && shareUrl && (
                <div className="w-full max-w-md rounded-xl border border-slate-300 bg-white p-2.5 shadow-xs space-y-1.5 text-right">
                  <p className="text-xs font-semibold text-slate-600">
                    ئەم لینکە هەڵبژێرە و کۆپی بکە:
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      ref={manualInputRef}
                      type="text"
                      readOnly
                      dir="ltr"
                      value={shareUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      onClick={(e) => e.currentTarget.select()}
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 select-all focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await copyTextToClipboard(shareUrl);
                        if (ok) setCopyStatus('copied');
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0f1e38] px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>کۆپی</span>
                    </button>
                  </div>
                </div>
              )}
              </>
            ) : null}
          </div>
        </header>

        {/* Main Student Search Area */}
        <section aria-label="گەڕانی خوێندکار" className="space-y-5">
          {isLoadingRemote ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
              <p className="text-sm font-bold text-slate-700">
                بارکردنی خشتەی هۆڵەکان...
              </p>
            </div>
          ) : remoteLoadError ? (
            <div className="rounded-2xl border border-rose-200 bg-white p-6 sm:p-8 text-center shadow-xs space-y-3">
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                نەتوانرا زانیاری هۆڵەکان باربکرێت
              </h2>
              <p className="text-sm text-slate-600">
                تکایە دڵنیابە لە بوونی ئینتەرنێت و دووبارە هەوڵبدەرەوە.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0f1e38] px-5 py-2 text-sm font-bold text-white cursor-pointer"
              >
                دووبارە هەوڵدانەوە
              </button>
            </div>
          ) : !seating.hasPlacements ? (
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
                  style={{ fontSize: fs(14) }}
                  className="block font-bold text-slate-800"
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
                    style={{ fontSize: fs(16) }}
                    className="min-h-[52px] w-full rounded-xl border border-slate-300 bg-slate-50 pr-11 pl-12 font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0f1e38] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0f1e38]/15"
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

                <p style={{ fontSize: fs(12) }} className="text-slate-500">
                  بە نووسینی بەشێک لە ناو یان ناوی دووەمیش ئەنجامەکان دەردەکەون.
                </p>
              </div>

              {/* Search Results */}
              {trimmedQuery ? (
                visibleMatches.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs space-y-1.5">
                    <p style={{ fontSize: fs(16) }} className="font-bold text-slate-800">
                      هیچ خوێندکارێک بە ناوی «{trimmedQuery}» نەدۆزرایەوە
                    </p>
                    <p style={{ fontSize: fs(14) }} className="text-slate-500">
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
                            <h2
                              style={{ fontSize: fs(22) }}
                              className="font-bold text-slate-950 leading-snug"
                            >
                              {student.fullName}
                            </h2>
                            {(student.grade || student.branch) && (
                              <p style={{ fontSize: fs(15) }} className="font-semibold text-slate-600">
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
                                <span style={{ fontSize: fs(14) }} className="font-medium text-slate-200">
                                  هۆڵی تاقیکردنەوە
                                </span>
                                <span style={{ fontSize: fs(22) }} className="font-extrabold tabular-nums">
                                  {formatKurdishNumber(student.hallName)}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-2.5 text-center tabular-nums">
                                <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                                  <div style={{ fontSize: fs(12) }} className="text-slate-500">ڕیز</div>
                                  <div style={{ fontSize: fs(20) }} className="font-bold text-slate-900 mt-0.5">
                                    {formatKurdishNumber(student.row ?? '')}
                                  </div>
                                </div>
                                <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                                  <div style={{ fontSize: fs(12) }} className="text-slate-500">ستوون</div>
                                  <div style={{ fontSize: fs(20) }} className="font-bold text-slate-900 mt-0.5">
                                    {formatKurdishNumber(student.column ?? '')}
                                  </div>
                                </div>
                              </div>
                              <p style={{ fontSize: fs(11) }} className="text-center text-slate-400">
                                دەستپێکی ڕیز و ستوون (١) لە لای دەرگای هۆڵەوەیە
                              </p>
                            </div>
                          ) : (
                            <p
                              style={{ fontSize: fs(14) }}
                              className="rounded-xl bg-amber-50 px-4 py-3 font-semibold text-amber-900"
                            >
                              ئەم خوێندکارە تۆمار کراوە، بەڵام هێشتا جێگای لە هۆڵەکاندا بۆ دیاری نەکراوە.
                            </p>
                          )}
                        </article>
                      ))}
                    </div>

                    {hasMoreMatches && (
                      <p style={{ fontSize: fs(12) }} className="text-center font-medium text-slate-500">
                        تەنها یەکەم {formatKurdishNumber(MAX_VISIBLE_RESULTS)} ئەنجام نیشان دراون — ناوێکی زیاتر بنووسە بۆ وردکردنەوە.
                      </p>
                    )}
                  </div>
                )
              ) : (
                <div
                  style={{ fontSize: fs(14) }}
                  className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-slate-600"
                >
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
                  <div style={{ fontSize: fs(15) }} className="font-bold text-slate-900 truncate">
                    {localizeBuiltInText(scheduleData.title, 'ckb')}
                  </div>
                  {scheduleData.examTimeBadge && (
                    <div style={{ fontSize: fs(12) }} className="text-slate-500 tabular-nums">
                      {formatKurdishNumber(
                        localizeBuiltInText(scheduleData.examTimeBadge, 'ckb')
                      )}
                    </div>
                  )}
                </div>
              </div>
              <span style={{ fontSize: fs(12) }} className="inline-flex items-center gap-1 font-bold text-[#0f1e38] shrink-0 whitespace-nowrap">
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
                      style={{ fontSize: fs(12) }}
                      className={`min-h-[40px] px-3 py-1.5 font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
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
                        style={{ fontSize: fs(12) }}
                        className={`min-h-[40px] px-3 py-1.5 font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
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
                  <table style={{ fontSize: fs(14) }} className="w-full border-collapse tabular-nums">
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
                              <div style={{ fontSize: fs(12) }} className="text-slate-500">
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
