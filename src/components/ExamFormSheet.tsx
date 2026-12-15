import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getExamFormMeta,
  getGradesForHall,
  getPresetFormPalette,
  loadSavedExamScheduleForForms,
  normalizeDateKey,
  resolveProctorsForDayAndSector,
  resolveProctorsForSectorAndDate,
  resolveSelectedSectionPages,
} from '../data/examFormsData';
import { AppLanguage } from '../i18n/types';
import {
  DailyHandoverPage,
  ExamFormId,
  ExamFormsState,
  SectorAbsencePage,
} from '../types/examForms';
import { ProctoringState } from '../types/proctoring';
import { formatKurdishDate, getWeekday } from '../utils/exportHelpers';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo } from './AnchoredLogo';

interface ExamFormSheetProps {
  state: ExamFormsState;
  proctoring?: ProctoringState;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

const SHEET_EXTRA_COPY: Record<
  AppLanguage,
  {
    nameAndSign: string;
    signAndStamp: string;
    dailySubBadge: string;
    absenceSubBadge: string;
    dailyIssuerMember: string;
  }
> = {
  ckb: {
    nameAndSign: 'ناو و واژۆ',
    signAndStamp: 'واژۆ و مۆر',
    dailySubBadge: 'فۆڕمی ڕۆژانەی تایبەت بە یەک ڕۆژی تاقیکردنەوە',
    absenceSubBadge: 'فۆڕمی سەربەخۆی تۆماری نەهاتووانی یەک کەرت',
    dailyIssuerMember: 'ئەندامی لیژنەی تاقیکردنەوەکان (پێدەر و وەرگر)',
  },
  badini: {
    nameAndSign: 'ناڤ و ئیمزا',
    signAndStamp: 'ئیمزا و مۆر',
    dailySubBadge: 'فۆرما رۆژانە یا تایبەت ب ئێک رۆژا ئەزموونێ',
    absenceSubBadge: 'فۆرما سەربەخۆ یا تۆمارا نەهاتیێن ئێک کەرتی',
    dailyIssuerMember: 'ئەندامێ لیژنا ئەزموونان (پێدەر و وەرگر)',
  },
  ar: {
    nameAndSign: 'الاسم والتوقيع',
    signAndStamp: 'التوقيع والختم',
    dailySubBadge: 'النموذج اليومي الخاص بيوم امتحاني واحد',
    absenceSubBadge: 'السجل المستقل لغيابات قطاع واحد',
    dailyIssuerMember: 'عضو اللجنة الامتحانية (المسلم والمستلم)',
  },
  en: {
    nameAndSign: 'Name & Sign',
    signAndStamp: 'Sign & Stamp',
    dailySubBadge: 'Daily register dedicated to a single examination day',
    absenceSubBadge: 'Dedicated absence log for a single sector / hall',
    dailyIssuerMember: 'Exam Committee Member (Issuer & Receiver)',
  },
};

interface AutoFitSingleA4PageProps {
  sheetRef?: React.RefObject<HTMLDivElement | null>;
  dir: 'rtl' | 'ltr';
  isRtl: boolean;
  sheetWidth: number;
  sheetMinHeight: number;
  padding: string;
  fontFamily: string;
  borderColor: string;
  pageBreakBefore?: boolean;
  children: React.ReactNode;
}

const AutoFitSingleA4Page: React.FC<AutoFitSingleA4PageProps> = ({
  sheetRef,
  dir,
  sheetWidth,
  sheetMinHeight,
  padding,
  fontFamily,
  borderColor,
  pageBreakBefore = false,
  children,
}) => {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const isFittingRef = useRef(false);
  const lastBoxWidthRef = useRef(0);
  const rafFitRef = useRef<number | null>(null);

  const setOuterRef = useCallback(
    (node: HTMLDivElement | null) => {
      outerRef.current = node;
      if (sheetRef) {
        (sheetRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      }
    },
    [sheetRef]
  );

  const fitPage = useCallback(() => {
    if (isFittingRef.current) return;
    const outerEl = outerRef.current;
    const boxEl = boxRef.current;
    const innerEl = innerRef.current;
    if (!outerEl || !boxEl || !innerEl) return;

    const availW = boxEl.clientWidth;
    if (availW <= 0) return;

    isFittingRef.current = true;
    lastBoxWidthRef.current = availW;

    try {
      const cs = window.getComputedStyle(outerEl);
      const padAndBorderY =
        (parseFloat(cs.paddingTop) || 0) +
        (parseFloat(cs.paddingBottom) || 0) +
        (parseFloat(cs.borderTopWidth) || 0) +
        (parseFloat(cs.borderBottomWidth) || 0);
      const availH = Math.max(240, sheetMinHeight - (padAndBorderY > 0 ? padAndBorderY : 24));

      const fillTables = Array.from(
        innerEl.querySelectorAll<HTMLTableElement>('table[data-autofit-fill="true"]')
      );

      for (const tbl of fillTables) {
        for (const tb of Array.from(tbl.tBodies)) {
          for (const tr of Array.from(tb.rows)) {
            tr.style.height = '';
          }
        }
      }

      const distributeSlackToTables = (availTargetH: number) => {
        if (fillTables.length === 0) return;
        const curH = innerEl.scrollHeight;
        const slack = Math.floor(availTargetH - curH);
        if (slack <= 2) return;

        if (fillTables.length === 1) {
          const tbl = fillTables[0];
          const rows = Array.from(tbl.tBodies).flatMap((tb) => Array.from(tb.rows));
          if (rows.length === 0) return;
          const baseHeights = rows.map((tr) => tr.offsetHeight);
          const extraEach = Math.floor(slack / rows.length);
          const remainder = slack - extraEach * rows.length;
          rows.forEach((tr, i) => {
            const targetH = Math.max(
              0,
              Math.floor(baseHeights[i] + extraEach + (i < remainder ? 1 : 0))
            );
            if (targetH > 0) tr.style.height = `${targetH}px`;
          });
          const afterH = innerEl.scrollHeight;
          if (afterH > availTargetH) {
            const over = Math.ceil(afterH - availTargetH);
            const trimEach = Math.floor(over / rows.length);
            const trimRem = over - trimEach * rows.length;
            rows.forEach((tr, i) => {
              const cur = parseFloat(tr.style.height) || baseHeights[i];
              const adj = Math.max(
                Math.floor(baseHeights[i]),
                cur - trimEach - (i < trimRem ? 1 : 0)
              );
              tr.style.height = `${adj}px`;
            });
          }
        } else {
          const tableHeights = fillTables.map((t) => t.offsetHeight);
          const maxTableH = Math.max(...tableHeights);
          fillTables.forEach((tbl, tIdx) => {
            const colSlack = slack + Math.max(0, Math.floor(maxTableH - tableHeights[tIdx]));
            const rows = Array.from(tbl.tBodies).flatMap((tb) => Array.from(tb.rows));
            if (rows.length > 0 && colSlack > 2) {
              const baseHeights = rows.map((tr) => tr.offsetHeight);
              const extraEach = Math.floor(colSlack / rows.length);
              const remainder = colSlack - extraEach * rows.length;
              rows.forEach((tr, i) => {
                const targetH = Math.max(
                  0,
                  Math.floor(baseHeights[i] + extraEach + (i < remainder ? 1 : 0))
                );
                if (targetH > 0) tr.style.height = `${targetH}px`;
              });
            }
          });
        }
      };

      boxEl.style.height = '';
      boxEl.style.overflow = 'visible';
      boxEl.style.flex = '1 0 auto';
      boxEl.style.display = 'flex';
      boxEl.style.flexDirection = 'column';
      innerEl.style.position = 'relative';
      innerEl.style.top = '';
      innerEl.style.left = '';
      innerEl.style.right = '';
      innerEl.style.width = '100%';
      innerEl.style.minHeight = '0px';
      innerEl.style.flex = '0 0 auto';
      innerEl.style.transform = '';
      innerEl.style.transformOrigin = 'top left';
      outerEl.style.breakInside = 'avoid';
      outerEl.style.pageBreakInside = 'avoid';

      const measureAtScale = (scale: number): number => {
        innerEl.style.width = scale >= 0.999 ? '100%' : `${(100 / scale).toFixed(4)}%`;
        return innerEl.scrollHeight;
      };

      const h1 = measureAtScale(1);
      if (h1 <= availH + 1) {
        distributeSlackToTables(availH);
        innerEl.style.flex = '1 0 auto';
        innerEl.style.minHeight = `${availH}px`;
        return;
      }

      const targetH = availH * 0.992;
      let lo = 0.15;
      let hi = 0.985;
      let bestS = lo;

      const s0 = Math.max(lo, Math.min(hi, targetH / h1));
      const h0 = measureAtScale(s0);
      if (h0 * s0 <= targetH) {
        bestS = s0;
        lo = s0;
      } else {
        hi = s0;
      }

      for (let iter = 0; iter < 4; iter++) {
        if (hi - lo < 0.02) break;
        const mid = (lo + hi) / 2;
        const hMid = measureAtScale(mid);
        if (hMid * mid <= targetH) {
          bestS = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }

      innerEl.style.width = `${(100 / bestS).toFixed(4)}%`;
      innerEl.style.flex = '0 0 auto';
      const unscaledMinH = Math.floor(availH / bestS);
      distributeSlackToTables(Math.floor((availH * 0.994) / bestS));
      innerEl.style.minHeight = `${unscaledMinH}px`;
      const finalUnscaledH = Math.max(innerEl.scrollHeight, unscaledMinH);
      const scaledH = Math.ceil(finalUnscaledH * bestS);

      boxEl.style.flex = '0 0 auto';
      boxEl.style.display = 'block';
      boxEl.style.height = `${Math.min(availH, scaledH)}px`;
      boxEl.style.overflow = 'hidden';
      innerEl.style.transform = `scale(${bestS.toFixed(5)})`;

      if (scaledH > availH * 1.06) {
        boxEl.style.height = `${scaledH + 2}px`;
        outerEl.style.breakInside = 'auto';
        outerEl.style.pageBreakInside = 'auto';
      }
    } finally {
      isFittingRef.current = false;
    }
  }, [sheetWidth, sheetMinHeight]);

  const scheduleFit = useCallback(() => {
    if (rafFitRef.current !== null) {
      cancelAnimationFrame(rafFitRef.current);
    }
    rafFitRef.current = requestAnimationFrame(() => {
      rafFitRef.current = null;
      fitPage();
    });
  }, [fitPage]);

  useEffect(() => {
    scheduleFit();
    return () => {
      if (rafFitRef.current !== null) {
        cancelAnimationFrame(rafFitRef.current);
        rafFitRef.current = null;
      }
    };
  }, [scheduleFit, children]);

  useEffect(() => {
    const boxEl = boxRef.current;
    if (!boxEl) return;
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (isFittingRef.current) return;
        const nextW = boxEl.clientWidth;
        if (nextW <= 0 || Math.abs(nextW - lastBoxWidthRef.current) < 1) return;
        lastBoxWidthRef.current = nextW;
        scheduleFit();
      });
      ro.observe(boxEl);
    }
    if (
      typeof document !== 'undefined' &&
      document.fonts?.status !== 'loaded' &&
      document.fonts?.ready
    ) {
      document.fonts.ready.then(() => {
        if (!cancelled) scheduleFit();
      });
    }
    window.addEventListener('beforeprint', fitPage);
    return () => {
      cancelled = true;
      if (ro) ro.disconnect();
      if (rafFitRef.current !== null) {
        cancelAnimationFrame(rafFitRef.current);
        rafFitRef.current = null;
      }
      window.removeEventListener('beforeprint', fitPage);
    };
  }, [fitPage, scheduleFit]);

  return (
    <div
      ref={setOuterRef}
      dir={dir}
      className="print-only-sheet exam-form-sheet exam-form-single-page mx-auto"
      style={{
        position: 'relative',
        overflow: 'visible',
        display: 'flex',
        flexDirection: 'column',
        width: `${sheetWidth}px`,
        minHeight: `${sheetMinHeight}px`,
        height: 'auto',
        backgroundColor: '#ffffff',
        color: '#0f172a',
        padding,
        fontFamily,
        boxSizing: 'border-box',
        border: `2px solid ${borderColor}`,
        pageBreakBefore: pageBreakBefore ? 'always' : 'auto',
        breakBefore: pageBreakBefore ? 'page' : 'auto',
        breakInside: 'avoid',
        pageBreakInside: 'avoid',
      }}
    >
      <div
        ref={boxRef}
        dir="ltr"
        style={{
          position: 'relative',
          flex: '1 0 auto',
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          overflow: 'visible',
        }}
      >
        <div
          ref={innerRef}
          dir={dir}
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: '1 0 auto',
            width: '100%',
            minHeight: `${Math.max(240, sheetMinHeight - 24)}px`,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export const ExamFormSheet: React.FC<ExamFormSheetProps> = React.memo(({ state, proctoring, sheetRef }) => {
  const { lang, dir, isRtl, t, defaults, localizeText, formatNum } = useLanguage();
  const extra = SHEET_EXTRA_COPY[lang];
  const formMeta = getExamFormMeta(lang);
  const examSchedule = useMemo(
    () => loadSavedExamScheduleForForms(lang),
    [lang, proctoring, state.activeForm]
  );

  const sectorDateProctorCache = new Map<string, string>();
  const getCachedSectorDateProctor = (dateStr: string, hallStr: string): string => {
    if (!proctoring || !hallStr || !dateStr) return '';
    const cacheKey = `${dateStr}::${hallStr}`;
    const hit = sectorDateProctorCache.get(cacheKey);
    if (hit !== undefined) return hit;
    const val = resolveProctorsForSectorAndDate(
      proctoring,
      dateStr,
      hallStr,
      ' / ',
      examSchedule
    );
    sectorDateProctorCache.set(cacheKey, val);
    return val;
  };

  const { bodyFont: fontStack, headingFont } = resolveFontStacks(state.fontFamily, lang);

  const basePalette = getPresetFormPalette(state.printTheme);
  const cs = state.colorSettings;
  const palette = cs?.useCustomColors
    ? {
        ...basePalette,
        primary: cs.columnHeaderBg,
        accent: cs.accentColor,
        headerBg: cs.headerBg,
        headerText: cs.headerText,
        subTitleColor: cs.headerText,
        thBg: cs.columnHeaderBg,
        thText: cs.columnHeaderText,
        evenRowBg: cs.evenRowBg,
        oddRowBg: cs.oddRowBg,
        rowText: cs.rowTextColor,
        border: cs.borderColor,
        strongBorder: cs.columnHeaderBg,
      }
    : basePalette;

  const getRowBg = (formId: ExamFormId, rowId: string, idx: number): string => {
    const customRowBg = cs?.rowColors?.[formId]?.[rowId];
    if (customRowBg) return customRowBg;
    return idx % 2 === 0 ? palette.evenRowBg : palette.oddRowBg;
  };

  const getColBgStyle = (formId: ExamFormId, colIdx: number): React.CSSProperties => {
    const customColBg = cs?.columnColors?.[formId]?.[colIdx];
    return customColBg ? { backgroundColor: customColBg } : {};
  };

  const isPortrait = state.orientation === 'portrait';
  const sheetWidth = isPortrait ? 780 : 1080;
  const sheetMinHeight = isPortrait ? 1110 : 740;
  const activeMeta = formMeta.find((m) => m.id === state.activeForm) ?? formMeta[0];
  const resolvedFormTitle =
    state.customTitles?.[state.activeForm]?.trim() || activeMeta.fullTitle;

  const cellStyle: React.CSSProperties = {
    border: `1px solid ${palette.border}`,
    padding: `${state.rowPadding}px ${isPortrait ? 4 : 6}px`,
    textAlign: 'center',
    verticalAlign: 'middle',
    height: `${state.minBlankWriteHeight}px`,
    color: palette.rowText,
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
  };

  const thStyle: React.CSSProperties = {
    backgroundColor: palette.thBg,
    color: palette.thText,
    border: `1px solid ${palette.border}`,
    borderBottom: `2px solid ${palette.accent}`,
    padding: `${Math.max(6, state.rowPadding)}px ${isPortrait ? 4 : 6}px`,
    textAlign: 'center',
    fontWeight: 700,
    lineHeight: 1.38,
    overflowWrap: 'anywhere',
    wordBreak: 'break-word',
  };

  const renderLogo = () => {
    if (!state.logo?.show || !state.logo?.dataUrl) return null;
    const sz = Math.max(16, Math.min(240, state.logo.size || 58));
    const isLightHeader =
      palette.headerBg.toLowerCase() === '#ffffff' ||
      palette.headerBg.toLowerCase() === '#fff';
    const showLightBacking = !isLightHeader && sz <= 72;
    return (
      <AnchoredLogo
        src={state.logo.dataUrl}
        alt={t.examForms.headerEditor.logoTitle}
        size={sz}
        slotSize={54}
        borderRadius="6px"
        backgroundColor={showLightBacking ? 'rgba(255,255,255,0.92)' : 'transparent'}
        padding={showLightBacking ? '2px' : '0px'}
      />
    );
  };

  const hasLogo = Boolean(state.logo?.show && state.logo?.dataUrl);
  const logoPos = state.logo?.position ?? 'right';

  const renderOfficialHeader = (customTitle?: string, dayBadge?: string, compact = false) => (
    <div
      style={{
        position: 'relative',
        overflow: 'visible',
        zIndex: 2,
        backgroundColor: palette.headerBg,
        color: palette.headerText,
        borderBottom: compact ? `2.5px solid ${palette.accent}` : `3px solid ${palette.accent}`,
        borderRadius: state.printTheme === 'formal-bw' && !cs?.useCustomColors ? '0px' : '8px',
        padding:
          state.printTheme === 'formal-bw' && !cs?.useCustomColors
            ? compact
              ? '4px 4px 8px 4px'
              : '6px 4px 12px 4px'
            : compact
            ? '7px 14px'
            : '12px 18px',
        marginBottom: compact ? '8px' : '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: compact ? '10px' : '14px',
      }}
    >
      {/* Start: Logo (if start/both) + Directorate & School */}
      <div
        style={{
          flex: '0 0 32%',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: `${Math.max(7.5, state.fontSize - (compact ? 1 : 0.5))}px`,
          lineHeight: compact ? 1.45 : 1.75,
        }}
      >
        {hasLogo && (logoPos === 'right' || logoPos === 'both') && renderLogo()}
        <div style={{ position: 'relative', zIndex: 2, minWidth: 0 }}>
          <div style={{ fontWeight: 700 }}>
            {localizeText(state.header.directorate) || '................'}
          </div>
          <div>
            {t.examForms.headerEditor.schoolName}:{' '}
            <strong>{localizeText(state.header.schoolName) || '................'}</strong>
          </div>
        </div>
      </div>

      {/* Center: Logo (if center) + Form Title */}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: compact ? '2px' : '4px',
        }}
      >
        {hasLogo && logoPos === 'center' && renderLogo()}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            fontSize: `${state.fontSize + (compact ? 2.5 : 4.5)}px`,
            fontWeight: 800,
            color: palette.subTitleColor,
            fontFamily: headingFont,
            lineHeight: compact ? 1.3 : 1.4,
          }}
        >
          {customTitle || resolvedFormTitle}
        </div>
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            fontSize: `${Math.max(7.5, state.fontSize - (compact ? 1.5 : 1))}px`,
            marginTop: '1px',
            opacity: 0.9,
          }}
        >
          {dayBadge || localizeText(state.header.subHeaderNote)}
        </div>
      </div>

      {/* End: Exam Cycle & Academic Year + Logo (if both) */}
      <div
        style={{
          flex: '0 0 28%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
          textAlign: isRtl ? 'left' : 'right',
          fontSize: `${Math.max(7.5, state.fontSize - (compact ? 1 : 0.5))}px`,
          lineHeight: compact ? 1.45 : 1.75,
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, minWidth: 0 }}>
          <div>
            {t.examForms.headerEditor.examCycle}:{' '}
            <strong>{localizeText(state.header.examCycle)}</strong>
          </div>
          <div style={{ fontVariantNumeric: 'tabular-nums' }}>
            {t.examForms.headerEditor.academicYear}:{' '}
            <strong>{formatNum(localizeText(state.header.academicYear))}</strong>
          </div>
        </div>
        {hasLogo && logoPos === 'both' && renderLogo()}
      </div>
    </div>
  );

  const renderStandardFooter = (leftLabel?: string, compact = false) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: leftLabel ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
        gap: compact ? '12px' : '18px',
        paddingTop: compact ? '8px' : '14px',
        borderTop: `1.5px solid ${palette.border}`,
        fontSize: `${compact ? Math.max(7.5, state.fontSize - 1) : state.fontSize}px`,
      }}
    >
      {leftLabel && (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, color: palette.primary }}>{leftLabel}</div>
          <div
            style={{
              marginTop: compact ? '14px' : '28px',
              color: '#64748b',
              fontSize: `${Math.max(7.5, state.fontSize - (compact ? 2 : 1))}px`,
            }}
          >
            {extra.nameAndSign}: ....................................
          </div>
        </div>
      )}
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700, color: palette.primary }}>
          {localizeText(state.header.committeeChairName)}
        </div>
        <div
          style={{
            marginTop: compact ? '14px' : '28px',
            color: '#64748b',
            fontSize: `${Math.max(7.5, state.fontSize - (compact ? 2 : 1))}px`,
          }}
        >
          {t.examForms.sheet.signatureLine} ....................................
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700, color: palette.primary }}>
          {t.examForms.sheet.principalTitle}
        </div>
        <div style={{ marginTop: compact ? '2px' : '4px', fontWeight: 700 }}>
          {localizeText(state.header.principalName)}
        </div>
        <div
          style={{
            marginTop: compact ? '6px' : '14px',
            color: '#64748b',
            fontSize: `${Math.max(7.5, state.fontSize - (compact ? 2 : 1))}px`,
          }}
        >
          {extra.signAndStamp}: ....................................
        </div>
      </div>
    </div>
  );

  const renderNoteBox = (note: string, compact = false) =>
    note ? (
      <div
        style={{
          backgroundColor: palette.boxBg,
          border: `1px solid ${palette.border}`,
          borderRadius: '6px',
          padding: compact ? '4px 10px' : '8px 12px',
          fontSize: `${Math.max(7.5, state.fontSize - (compact ? 1.5 : 0.5))}px`,
          color: '#334155',
        }}
      >
        <strong>{t.common.notes}:</strong> {formatNum(localizeText(note))}
      </div>
    ) : null;

  const renderDailyHandoverPage = (page: DailyHandoverPage, idx: number, totalPages: number) => {
    const formattedDate = page.date
      ? formatKurdishDate(page.date, lang)
      : t.examForms.forms.dailyHandover.sheet.dateFallback;
    const dayHeaderBadge = `${t.common.pageOf} ${formatNum(idx + 1)} ${t.common.from} ${formatNum(
      totalPages
    )} · ${localizeText(page.dayName) || '............'} — ${formattedDate}`;

    const hasCenterLogo = Boolean(
      state.logo?.show && state.logo?.dataUrl && state.logo.position === 'center'
    );
    const dhAvailBody = Math.max(
      220,
      sheetMinHeight - 24 - (hasCenterLogo ? 120 : 80) - 38 - 44 - (page.note ? 32 : 0) - 104 - 20
    );
    const dhPerRow = Math.floor(dhAvailBody / Math.max(1, page.rows.length));
    const isDenseDay = dhPerRow < 38 || page.rows.length > (isPortrait ? 14 : 9);
    const isVeryDenseDay = dhPerRow < 25 || page.rows.length > (isPortrait ? 20 : 13);
    const dayFontSize = isVeryDenseDay
      ? Math.max(7.5, state.fontSize - 3)
      : isDenseDay
      ? Math.max(9, state.fontSize - 1)
      : state.fontSize;
    const dhCellHeight = isVeryDenseDay
      ? Math.max(14, Math.min(state.minBlankWriteHeight, dhPerRow - 2))
      : isDenseDay
      ? Math.max(20, Math.min(state.minBlankWriteHeight, dhPerRow - 2))
      : Math.max(state.minBlankWriteHeight, dhPerRow - 2);
    const dayCellStyle: React.CSSProperties = {
      ...cellStyle,
      padding: `${isVeryDenseDay ? 1.5 : isDenseDay ? Math.min(state.rowPadding, 3) : state.rowPadding}px ${isPortrait ? 3 : 5}px`,
      height: isVeryDenseDay ? 'auto' : `${dhCellHeight}px`,
      minHeight: isVeryDenseDay ? '16px' : undefined,
      lineHeight: isVeryDenseDay ? 1.18 : isDenseDay ? 1.3 : 1.4,
    };
    const dayThStyle: React.CSSProperties = {
      ...thStyle,
      padding: `${isVeryDenseDay ? 3.5 : isDenseDay ? 5 : Math.max(6, state.rowPadding)}px ${isPortrait ? 3 : 5}px`,
      lineHeight: isVeryDenseDay ? 1.18 : 1.34,
    };

    const sectorSpans = page.rows.map((row, rIdx) => {
      const sector = row.sector.trim();
      if (!sector) return { isFirst: true, span: 1, isGroupEnd: true };
      const prevSector = rIdx > 0 ? page.rows[rIdx - 1].sector.trim() : '';
      const nextSector =
        rIdx < page.rows.length - 1 ? page.rows[rIdx + 1].sector.trim() : '';
      const isGroupEnd = nextSector !== sector;
      if (prevSector === sector) {
        return { isFirst: false, span: 0, isGroupEnd };
      }
      let span = 1;
      for (let k = rIdx + 1; k < page.rows.length; k++) {
        if (page.rows[k].sector.trim() === sector) span++;
        else break;
      }
      return { isFirst: true, span, isGroupEnd };
    });

    const dhFields = t.examForms.forms.dailyHandover.fields;

    return (
      <AutoFitSingleA4Page
        key={page.id}
        sheetRef={idx === 0 ? sheetRef : undefined}
        dir={dir}
        isRtl={isRtl}
        sheetWidth={sheetWidth}
        sheetMinHeight={sheetMinHeight}
        padding={isVeryDenseDay ? '6px 8px' : isDenseDay ? '8px 10px' : '10px 12px'}
        fontFamily={fontStack}
        borderColor={palette.strongBorder}
        pageBreakBefore={idx > 0}
      >
        <div>
          {renderOfficialHeader(resolvedFormTitle, dayHeaderBadge, isDenseDay)}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: palette.softBg,
              border: `1px solid ${palette.border}`,
              borderRadius: '6px',
              padding: isVeryDenseDay ? '3px 10px' : isDenseDay ? '4px 12px' : '7px 14px',
              marginBottom: isVeryDenseDay ? '5px' : isDenseDay ? '7px' : '12px',
              fontSize: `${dayFontSize}px`,
              fontWeight: 700,
              color: palette.primary,
            }}
          >
            <span>
              {t.examForms.forms.dailyHandover.sheet.dayLabel}{' '}
              {localizeText(page.dayName) || '....................'}
            </span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              {t.examForms.forms.dailyHandover.sheet.dateLabel} {formattedDate}
            </span>
            <span>{extra.dailySubBadge}</span>
          </div>

          <table
            data-autofit-fill="true"
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              fontSize: `${dayFontSize}px`,
            }}
          >
            <thead style={{ display: 'table-header-group' }}>
              <tr>
                <th style={{ ...dayThStyle, width: '7%' }}>{dhFields.sector}</th>
                <th style={{ ...dayThStyle, width: '11%' }}>{dhFields.subject}</th>
                <th style={{ ...dayThStyle, width: '10%' }}>{dhFields.grade}</th>
                <th style={{ ...dayThStyle, width: '8%' }}>{dhFields.givenQuestionsAndBooklets}</th>
                <th style={{ ...dayThStyle, width: '16%' }}>{dhFields.proctorNameAndSignGive}</th>
                <th style={{ ...dayThStyle, width: '27%' }}>{dhFields.absentStudents}</th>
                <th style={{ ...dayThStyle, width: '8%' }}>{dhFields.returnedBooklets}</th>
                <th style={{ ...dayThStyle, width: '13%' }}>{dhFields.proctorSignReturn}</th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((row, rIdx) => {
                const spanInfo = sectorSpans[rIdx];
                const rowBottomBorder = spanInfo.isGroupEnd
                  ? `2px solid ${palette.strongBorder}`
                  : `1px solid ${palette.border}`;
                const resolvedProctorRaw =
                  row.proctorNameAndSignGive.trim() ||
                  (proctoring
                    ? resolveProctorsForDayAndSector(
                        proctoring,
                        page.date,
                        page.dayName,
                        idx,
                        row.sector,
                        '\n',
                        examSchedule
                      )
                    : '');
                const proctorLines = resolvedProctorRaw
                  .split(/\n|\s*\/\s*/)
                  .map((s) => s.trim())
                  .filter(Boolean);
                const hallGroupRows = spanInfo.isFirst
                  ? page.rows.slice(rIdx, rIdx + spanInfo.span)
                  : [];
                const absentLines = hallGroupRows
                  .flatMap((r) => r.absentStudents.split('\n'))
                  .map((s) => s.trim())
                  .filter(Boolean);
                const returnSignLines = hallGroupRows
                  .flatMap((r) => r.proctorSignReturn.split('\n'))
                  .map((s) => s.trim())
                  .filter(Boolean);

                return (
                  <tr
                    key={row.id}
                    style={{
                      backgroundColor: getRowBg('daily-handover', row.id, rIdx),
                      breakInside: 'avoid',
                      pageBreakInside: 'avoid',
                    }}
                  >
                    {spanInfo.isFirst && (
                      <td
                        rowSpan={spanInfo.span}
                        style={{
                          ...dayCellStyle,
                          ...getColBgStyle('daily-handover', 0),
                          fontWeight: 700,
                          color: palette.primary,
                          whiteSpace: 'nowrap',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {formatNum(localizeText(row.sector))}
                      </td>
                    )}
                    <td
                      style={{
                        ...dayCellStyle,
                        ...getColBgStyle('daily-handover', 1),
                        fontWeight: 600,
                        borderBottom: rowBottomBorder,
                      }}
                    >
                      {row.subject}
                    </td>
                    <td
                      style={{
                        ...dayCellStyle,
                        ...getColBgStyle('daily-handover', 2),
                        borderBottom: rowBottomBorder,
                      }}
                    >
                      {formatNum(localizeText(row.grade))}
                    </td>
                    <td
                      style={{
                        ...dayCellStyle,
                        ...getColBgStyle('daily-handover', 3),
                        fontVariantNumeric: 'tabular-nums',
                        borderBottom: rowBottomBorder,
                      }}
                    >
                      {row.givenQuestionsAndBooklets}
                    </td>
                    {spanInfo.isFirst && (
                      <td
                        rowSpan={spanInfo.span}
                        style={{
                          ...dayCellStyle,
                          ...getColBgStyle('daily-handover', 4),
                          fontWeight: 600,
                          verticalAlign: 'middle',
                          lineHeight: isVeryDenseDay ? 1.18 : isDenseDay ? 1.32 : 1.5,
                          padding: isVeryDenseDay ? '2px 4px' : isDenseDay ? '3px 5px' : '5px 7px',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {proctorLines.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: isVeryDenseDay ? '1px' : '2px',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {proctorLines.map((name, nIdx) => (
                              <div key={nIdx}>{name}</div>
                            ))}
                          </div>
                        ) : null}
                      </td>
                    )}
                    {spanInfo.isFirst && (
                      <td
                        rowSpan={spanInfo.span}
                        style={{
                          ...dayCellStyle,
                          ...getColBgStyle('daily-handover', 5),
                          textAlign: isRtl ? 'right' : 'left',
                          verticalAlign: 'top',
                          lineHeight: isVeryDenseDay ? 1.18 : isDenseDay ? 1.32 : 1.5,
                          padding: isVeryDenseDay ? '2px 4px' : isDenseDay ? '3px 5px' : '5px 7px',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {absentLines.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: isVeryDenseDay ? '1px' : '2px',
                            }}
                          >
                            {absentLines.map((line, aIdx) => (
                              <div key={aIdx}>{line}</div>
                            ))}
                          </div>
                        ) : null}
                      </td>
                    )}
                    <td
                      style={{
                        ...dayCellStyle,
                        ...getColBgStyle('daily-handover', 6),
                        fontVariantNumeric: 'tabular-nums',
                        borderBottom: rowBottomBorder,
                      }}
                    >
                      {row.returnedBooklets}
                    </td>
                    {spanInfo.isFirst && (
                      <td
                        rowSpan={spanInfo.span}
                        style={{
                          ...dayCellStyle,
                          ...getColBgStyle('daily-handover', 7),
                          verticalAlign: 'middle',
                          lineHeight: isVeryDenseDay ? 1.18 : isDenseDay ? 1.32 : 1.5,
                          padding: isVeryDenseDay ? '2px 4px' : isDenseDay ? '3px 5px' : '5px 7px',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {returnSignLines.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: isVeryDenseDay ? '1px' : '2px',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {returnSignLines.map((line, sIdx) => (
                              <div key={sIdx}>{line}</div>
                            ))}
                          </div>
                        ) : null}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>

        </div>

        <div style={{ marginTop: isVeryDenseDay ? '5px' : isDenseDay ? '8px' : '10px' }}>
          {page.note && (
            <div style={{ marginBottom: isVeryDenseDay ? '5px' : '8px' }}>
              {renderNoteBox(page.note, isDenseDay)}
            </div>
          )}
          {renderStandardFooter(extra.dailyIssuerMember, isDenseDay)}
          <div
            style={{
              marginTop: isVeryDenseDay ? '4px' : '6px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '10px',
              color: '#64748b',
            }}
          >
            <span>{t.examForms.sheet.autoRecordBadge} · A4</span>
            <span>{localizeText(state.header.schoolName)}</span>
          </div>
        </div>
      </AutoFitSingleA4Page>
    );
  };

  const renderAbsencePage = (page: SectorAbsencePage, idx: number, totalPages: number) => {
    const rawHall = page.sectorOrHall.trim();
    const hallName = rawHall
      ? formatNum(localizeText(rawHall))
      : `${defaults.hallWord} ${formatNum(idx + 1)}`;
    const hallGrades = getGradesForHall(
      rawHall || hallName,
      state.absences.hallGrades,
      proctoring
    );
    const hallHeaderBadge = `${t.common.pageOf} ${formatNum(idx + 1)} ${t.common.from} ${formatNum(
      totalPages
    )} · ${hallName}`;

    const hasCenterLogo = Boolean(
      state.logo?.show && state.logo?.dataUrl && state.logo.position === 'center'
    );
    const absAvailBody = Math.max(
      220,
      sheetMinHeight -
        24 -
        (hasCenterLogo ? 124 : 84) -
        40 -
        46 -
        (page.note || state.absences.note ? 32 : 0) -
        110 -
        22
    );
    const absPerRow = Math.floor(absAvailBody / Math.max(1, page.rows.length));
    const isDense = absPerRow < 38 || page.rows.length > (isPortrait ? 14 : 9);
    const isVeryDense = absPerRow < 25 || page.rows.length > (isPortrait ? 20 : 13);
    const pageFontSize = isVeryDense
      ? Math.max(7.5, state.fontSize - 3)
      : isDense
      ? Math.max(9, state.fontSize - 1)
      : state.fontSize;
    const absCellHeight = isVeryDense
      ? Math.max(14, Math.min(state.minBlankWriteHeight, absPerRow - 2))
      : isDense
      ? Math.max(20, Math.min(state.minBlankWriteHeight, absPerRow - 2))
      : Math.max(state.minBlankWriteHeight, absPerRow - 2);
    const pageCellStyle: React.CSSProperties = {
      ...cellStyle,
      padding: `${isVeryDense ? 1.5 : isDense ? Math.min(state.rowPadding, 3) : state.rowPadding}px ${isPortrait ? 3 : 5}px`,
      height: isVeryDense ? 'auto' : `${absCellHeight}px`,
      minHeight: isVeryDense ? '16px' : undefined,
      lineHeight: isVeryDense ? 1.18 : isDense ? 1.3 : 1.4,
    };
    const pageThStyle: React.CSSProperties = {
      ...thStyle,
      padding: `${isVeryDense ? 3.5 : isDense ? 5 : Math.max(6, state.rowPadding)}px ${isPortrait ? 3 : 5}px`,
      lineHeight: isVeryDense ? 1.18 : 1.34,
    };

    const absFields = t.examForms.forms.absences.fields;

    return (
      <AutoFitSingleA4Page
        key={page.id}
        sheetRef={idx === 0 ? sheetRef : undefined}
        dir={dir}
        isRtl={isRtl}
        sheetWidth={sheetWidth}
        sheetMinHeight={sheetMinHeight}
        padding={isVeryDense ? '6px 8px' : isDense ? '8px 10px' : '10px 12px'}
        fontFamily={fontStack}
        borderColor={palette.strongBorder}
        pageBreakBefore={idx > 0}
      >
        <div>
          {renderOfficialHeader(resolvedFormTitle, hallHeaderBadge, isDense)}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              backgroundColor: palette.softBg,
              border: `1px solid ${palette.border}`,
              borderRadius: '6px',
              padding: isVeryDense ? '3px 10px' : isDense ? '4px 12px' : '7px 14px',
              marginBottom: isVeryDense ? '5px' : isDense ? '7px' : '12px',
              fontSize: `${pageFontSize}px`,
              fontWeight: 700,
              color: palette.primary,
            }}
          >
            <span>
              {t.examForms.forms.absences.sheet.hallBadgePrefix} {hallName}
            </span>
            <span>
              {t.examForms.forms.absences.sheet.gradesTagPrefix}{' '}
              {hallGrades.length > 0
                ? hallGrades.map((g) => formatNum(localizeText(g))).join(' · ')
                : t.common.all}
            </span>
            <span>{extra.absenceSubBadge}</span>
          </div>

          {(() => {
            const normRowDate = (raw: string) => normalizeDateKey(raw);

            const dateSpans = page.rows.map((row, rIdx) => {
              const dKey = normRowDate(row.examDate);
              if (!dKey) return { isFirst: true, span: 1, isGroupEnd: true };
              const prevKey = rIdx > 0 ? normRowDate(page.rows[rIdx - 1].examDate) : '';
              const nextKey =
                rIdx < page.rows.length - 1 ? normRowDate(page.rows[rIdx + 1].examDate) : '';
              const isGroupEnd = nextKey !== dKey;
              if (prevKey === dKey) {
                return { isFirst: false, span: 0, isGroupEnd };
              }
              let span = 1;
              for (let k = rIdx + 1; k < page.rows.length; k++) {
                if (normRowDate(page.rows[k].examDate) === dKey) span++;
                else break;
              }
              return { isFirst: true, span, isGroupEnd };
            });

            const hasMultiRowGroups = dateSpans.some((s) => s.span > 1);
            const groupDividerBorder = hasMultiRowGroups
              ? `2px solid ${palette.strongBorder}`
              : `1px solid ${palette.border}`;

            return (
              <table
                data-autofit-fill="true"
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                  fontSize: `${pageFontSize}px`,
                }}
              >
                <thead style={{ display: 'table-header-group' }}>
                  <tr>
                    <th style={{ ...pageThStyle, width: '10%' }}>{absFields.gradeSection}</th>
                    <th style={{ ...pageThStyle, width: '11%' }}>{absFields.subject}</th>
                    <th style={{ ...pageThStyle, width: '14%' }}>{absFields.examDate}</th>
                    <th style={{ ...pageThStyle, width: '23%' }}>{absFields.studentFullName}</th>
                    <th style={{ ...pageThStyle, width: '15%' }}>{absFields.absenceReason}</th>
                    <th style={{ ...pageThStyle, width: '16%' }}>{absFields.sectorProctor}</th>
                    <th style={{ ...pageThStyle, width: '11%' }}>{absFields.signature}</th>
                  </tr>
                </thead>
                <tbody>
                  {page.rows.map((row, rIdx) => {
                    const spanInfo = dateSpans[rIdx];
                    const rowBottomBorder = spanInfo.isGroupEnd
                      ? groupDividerBorder
                      : `1px solid ${palette.border}`;

                    const dayGroupRows = spanInfo.isFirst
                      ? page.rows.slice(rIdx, rIdx + spanInfo.span)
                      : [];

                    const weekday = row.examDate ? getWeekday(row.examDate, lang) : '';
                    const dateText = row.examDate
                      ? weekday
                        ? `${weekday} · ${formatKurdishDate(row.examDate, lang)}`
                        : formatKurdishDate(row.examDate, lang)
                      : '';

                    const groupStudentLines = dayGroupRows
                      .flatMap((gr) => gr.studentFullName.split('\n'))
                      .map((s) => s.trim())
                      .filter(Boolean);

                    const groupReasonLines = dayGroupRows
                      .flatMap((gr) => gr.absenceReason.split('\n'))
                      .map((s) => s.trim())
                      .filter(Boolean);

                    const groupProctorLines = Array.from(
                      new Set(
                        dayGroupRows.flatMap((gr) => {
                          const effectiveHall = rawHall || gr.sectorOrHall.trim() || hallName;
                          const liveProc =
                            proctoring && effectiveHall && gr.examDate.trim()
                              ? getCachedSectorDateProctor(gr.examDate, effectiveHall)
                              : '';
                          const rawProc = liveProc || gr.sectorProctor.trim();
                          return rawProc
                            .split(/\n|\s*\/\s*/)
                            .map((s) => s.trim())
                            .filter(Boolean);
                        })
                      )
                    );

                    const groupSignatureLines = dayGroupRows
                      .flatMap((gr) => gr.signature.split('\n'))
                      .map((s) => s.trim())
                      .filter(Boolean);

                    return (
                      <tr
                        key={row.id}
                        style={{
                          backgroundColor: getRowBg('absences', row.id, rIdx),
                          breakInside: 'avoid',
                          pageBreakInside: 'avoid',
                        }}
                      >
                        <td
                          style={{
                            ...pageCellStyle,
                            ...getColBgStyle('absences', 0),
                            fontWeight: 600,
                            borderBottom: rowBottomBorder,
                          }}
                        >
                          {formatNum(localizeText(row.gradeSection))}
                        </td>
                        <td
                          style={{
                            ...pageCellStyle,
                            ...getColBgStyle('absences', 1),
                            borderBottom: rowBottomBorder,
                          }}
                        >
                          {row.subject}
                        </td>
                        {spanInfo.isFirst && (
                          <td
                            rowSpan={spanInfo.span}
                            style={{
                              ...pageCellStyle,
                              ...getColBgStyle('absences', 2),
                              fontVariantNumeric: 'tabular-nums',
                              verticalAlign: 'middle',
                              borderBottom: groupDividerBorder,
                            }}
                          >
                            {dateText}
                          </td>
                        )}
                        {spanInfo.isFirst && (
                          <td
                            rowSpan={spanInfo.span}
                            style={{
                              ...pageCellStyle,
                              ...getColBgStyle('absences', 3),
                              fontWeight: 600,
                              verticalAlign: 'middle',
                              lineHeight: isVeryDense ? 1.18 : isDense ? 1.32 : 1.5,
                              padding: isVeryDense ? '2px 4px' : isDense ? '3px 5px' : '5px 7px',
                              borderBottom: groupDividerBorder,
                            }}
                          >
                            {groupStudentLines.length > 0 ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: isVeryDense ? '1px' : '2px',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {groupStudentLines.map((name, sIdx) => (
                                  <div key={sIdx}>{name}</div>
                                ))}
                              </div>
                            ) : null}
                          </td>
                        )}
                        {spanInfo.isFirst && (
                          <td
                            rowSpan={spanInfo.span}
                            style={{
                              ...pageCellStyle,
                              ...getColBgStyle('absences', 4),
                              verticalAlign: 'middle',
                              lineHeight: isVeryDense ? 1.18 : isDense ? 1.32 : 1.5,
                              padding: isVeryDense ? '2px 4px' : isDense ? '3px 5px' : '5px 7px',
                              borderBottom: groupDividerBorder,
                            }}
                          >
                            {groupReasonLines.length > 0 ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: isVeryDense ? '1px' : '2px',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {groupReasonLines.map((reason, rLineIdx) => (
                                  <div key={rLineIdx}>{reason}</div>
                                ))}
                              </div>
                            ) : null}
                          </td>
                        )}
                        {spanInfo.isFirst && (
                          <td
                            rowSpan={spanInfo.span}
                            style={{
                              ...pageCellStyle,
                              ...getColBgStyle('absences', 5),
                              verticalAlign: 'middle',
                              lineHeight: isVeryDense ? 1.18 : isDense ? 1.32 : 1.5,
                              padding: isVeryDense ? '2px 4px' : isDense ? '3px 5px' : '5px 7px',
                              borderBottom: groupDividerBorder,
                            }}
                          >
                            {groupProctorLines.length > 0 ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: isVeryDense ? '1px' : '2px',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {groupProctorLines.map((name, nIdx) => (
                                  <div key={nIdx}>{name}</div>
                                ))}
                              </div>
                            ) : null}
                          </td>
                        )}
                        {spanInfo.isFirst && (
                          <td
                            rowSpan={spanInfo.span}
                            style={{
                              ...pageCellStyle,
                              ...getColBgStyle('absences', 6),
                              verticalAlign: 'middle',
                              lineHeight: isVeryDense ? 1.18 : isDense ? 1.32 : 1.5,
                              padding: isVeryDense ? '2px 4px' : isDense ? '3px 5px' : '5px 7px',
                              borderBottom: groupDividerBorder,
                            }}
                          >
                            {groupSignatureLines.length > 0 ? (
                              <div
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: isVeryDense ? '1px' : '2px',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {groupSignatureLines.map((line, sIdx) => (
                                  <div key={sIdx}>{line}</div>
                                ))}
                              </div>
                            ) : null}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            );
          })()}

        </div>

        <div style={{ marginTop: isVeryDense ? '5px' : isDense ? '8px' : '10px' }}>
          {(page.note || state.absences.note) && (
            <div style={{ marginBottom: isVeryDense ? '5px' : '8px' }}>
              {renderNoteBox(page.note || state.absences.note, isDense)}
            </div>
          )}
          {renderStandardFooter(localizeText(state.absences.committeeRepName), isDense)}
          <div
            style={{
              marginTop: isVeryDense ? '4px' : '6px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '10px',
              color: '#64748b',
            }}
          >
            <span>{t.examForms.sheet.autoRecordBadge} · A4</span>
            <span>
              {localizeText(state.header.schoolName)} — {hallName}
            </span>
          </div>
        </div>
      </AutoFitSingleA4Page>
    );
  };

  const renderCombinedAbsencesSinglePage = (pages: SectorAbsencePage[]) => {
    const absFields = t.examForms.forms.absences.fields;
    const totalRows = pages.reduce((sum, p) => sum + Math.max(1, p.rows.length), 0);
    const useTwoColumns =
      pages.length >= 10 || (pages.length >= 6 && totalRows >= 14);
    const hasCenterLogo = Boolean(
      state.logo?.show && state.logo?.dataUrl && state.logo.position === 'center'
    );
    const availBody = Math.max(
      220,
      sheetMinHeight -
        24 -
        (hasCenterLogo ? 120 : 80) -
        38 -
        42 -
        (state.absences.note ? 28 : 0) -
        100 -
        20
    );
    const effectiveRows = useTwoColumns ? Math.ceil(totalRows / 2) : totalRows;
    const perRow = Math.floor(availBody / Math.max(1, effectiveRows));
    const isDense = useTwoColumns || perRow < 38 || effectiveRows > (isPortrait ? 14 : 9);
    const isVeryDense = perRow < 25 || effectiveRows > (isPortrait ? 20 : 13);
    const fontSize = useTwoColumns
      ? isVeryDense
        ? Math.max(7.2, state.fontSize - 3.5)
        : Math.max(8, state.fontSize - 2.5)
      : isVeryDense
      ? Math.max(7.5, state.fontSize - 3)
      : isDense
      ? Math.max(9, state.fontSize - 1)
      : state.fontSize;
    const cellH = isVeryDense
      ? Math.max(14, Math.min(state.minBlankWriteHeight, perRow - 2))
      : isDense
      ? Math.max(20, Math.min(state.minBlankWriteHeight, perRow - 2))
      : Math.max(state.minBlankWriteHeight, perRow - 2);
    const useAutoCellH = useTwoColumns || isVeryDense || totalRows >= 12;
    const combinedCellStyle: React.CSSProperties = {
      ...cellStyle,
      padding: `${useTwoColumns ? 1.5 : isVeryDense ? 1.5 : isDense ? Math.min(state.rowPadding, 3) : state.rowPadding}px ${useTwoColumns ? 2.5 : isPortrait ? 3 : 5}px`,
      height: useAutoCellH ? 'auto' : `${cellH}px`,
      minHeight: useAutoCellH ? '15px' : undefined,
      lineHeight: useTwoColumns || isVeryDense ? 1.15 : isDense ? 1.3 : 1.4,
    };
    const combinedThStyle: React.CSSProperties = {
      ...thStyle,
      padding: `${useTwoColumns || isVeryDense ? 3.5 : isDense ? 5 : Math.max(6, state.rowPadding)}px ${useTwoColumns ? 2.5 : isPortrait ? 3 : 5}px`,
      lineHeight: useTwoColumns || isVeryDense ? 1.15 : 1.34,
    };

    const allHallsBadge = `${localizeText(state.header.subHeaderNote)} · ${formatNum(
      pages.length
    )} ${defaults.hallWord}`;

    let splitIdx = pages.length;
    if (useTwoColumns) {
      let bestDiff = Infinity;
      let leftCount = 0;
      for (let i = 1; i < pages.length; i++) {
        leftCount += Math.max(1, pages[i - 1].rows.length);
        const rightCount = totalRows - leftCount;
        const diff = Math.abs(leftCount - rightCount);
        if (diff < bestDiff) {
          bestDiff = diff;
          splitIdx = i;
        }
      }
    }

    const pageColumns = useTwoColumns
      ? [
          { items: pages.slice(0, splitIdx), startIdx: 0 },
          { items: pages.slice(splitIdx), startIdx: splitIdx },
        ]
      : [{ items: pages, startIdx: 0 }];

    let runningRowIndex = 0;

    const renderCombinedTable = (subset: SectorAbsencePage[], startHallIdx: number) => (
      <table
        data-autofit-fill="true"
        style={{
          width: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed',
          fontSize: `${fontSize}px`,
        }}
      >
        <thead style={{ display: 'table-header-group' }}>
          <tr>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '11%' : '9%' }}>
              {absFields.sectorOrHall}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '10%' : '9%' }}>
              {absFields.gradeSection}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '11%' : '10%' }}>
              {absFields.subject}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '14%' : '13%' }}>
              {absFields.examDate}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '19%' : '21%' }}>
              {absFields.studentFullName}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '12%' : '13%' }}>
              {absFields.absenceReason}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '14%' : '15%' }}>
              {absFields.sectorProctor}
            </th>
            <th style={{ ...combinedThStyle, width: useTwoColumns ? '9%' : '10%' }}>
              {absFields.signature}
            </th>
          </tr>
        </thead>
        <tbody>
          {subset.map((hallPage, localIdx) => {
            const hallIdx = startHallIdx + localIdx;
            const rawHall = hallPage.sectorOrHall.trim();
            const hallName = rawHall
              ? formatNum(localizeText(rawHall))
              : `${defaults.hallWord} ${formatNum(hallIdx + 1)}`;
            const hallGrades = getGradesForHall(
              rawHall || hallName,
              state.absences.hallGrades,
              proctoring
            );
            const rows = hallPage.rows;
            if (rows.length === 0) {
              const rowBgIdx = runningRowIndex++;
              return (
                <tr
                  key={hallPage.id}
                  style={{
                    backgroundColor: getRowBg('absences', `${hallPage.id}_empty`, rowBgIdx),
                  }}
                >
                  <td
                    style={{
                      ...combinedCellStyle,
                      fontWeight: 700,
                      color: palette.primary,
                      borderBottom: `2px solid ${palette.strongBorder}`,
                    }}
                  >
                    {hallName}
                  </td>
                  <td
                    colSpan={7}
                    style={{
                      ...combinedCellStyle,
                      borderBottom: `2px solid ${palette.strongBorder}`,
                    }}
                  >
                    {hallGrades.length > 0
                      ? hallGrades.map((g) => formatNum(localizeText(g))).join(' · ')
                      : ''}
                  </td>
                </tr>
              );
            }

            return rows.map((row, rIdx) => {
              const rowBgIdx = runningRowIndex++;
              const isHallFirst = rIdx === 0;
              const isHallLast = rIdx === rows.length - 1;
              const rowBottom = isHallLast
                ? `2px solid ${palette.strongBorder}`
                : `1px solid ${palette.border}`;
              const weekday = row.examDate ? getWeekday(row.examDate, lang) : '';
              const dateText = row.examDate
                ? weekday
                  ? `${weekday} · ${formatKurdishDate(row.examDate, lang)}`
                  : formatKurdishDate(row.examDate, lang)
                : '';
              const effectiveHall = rawHall || row.sectorOrHall.trim() || hallName;
              const liveProc =
                proctoring && effectiveHall && row.examDate.trim()
                  ? getCachedSectorDateProctor(row.examDate, effectiveHall)
                  : '';
              const rawProc = liveProc || row.sectorProctor.trim();

              return (
                <tr
                  key={`${hallPage.id}_${row.id}`}
                  style={{
                    backgroundColor: getRowBg('absences', row.id, rowBgIdx),
                    breakInside: 'avoid',
                    pageBreakInside: 'avoid',
                  }}
                >
                  {isHallFirst && (
                    <td
                      rowSpan={rows.length}
                      style={{
                        ...combinedCellStyle,
                        fontWeight: 700,
                        color: palette.primary,
                        borderBottom: `2px solid ${palette.strongBorder}`,
                      }}
                    >
                      <div>{hallName}</div>
                      {hallGrades.length > 0 && (
                        <div
                          style={{
                            marginTop: '2px',
                            fontSize: `${Math.max(6.8, fontSize - 1.5)}px`,
                            fontWeight: 600,
                            opacity: 0.8,
                          }}
                        >
                          {hallGrades.map((g) => formatNum(localizeText(g))).join(' · ')}
                        </div>
                      )}
                    </td>
                  )}
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 0),
                      fontWeight: 600,
                      borderBottom: rowBottom,
                    }}
                  >
                    {formatNum(localizeText(row.gradeSection))}
                  </td>
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 1),
                      borderBottom: rowBottom,
                    }}
                  >
                    {row.subject}
                  </td>
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 2),
                      fontVariantNumeric: 'tabular-nums',
                      borderBottom: rowBottom,
                    }}
                  >
                    {dateText}
                  </td>
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 3),
                      fontWeight: 600,
                      borderBottom: rowBottom,
                    }}
                  >
                    {row.studentFullName}
                  </td>
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 4),
                      borderBottom: rowBottom,
                    }}
                  >
                    {row.absenceReason}
                  </td>
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 5),
                      borderBottom: rowBottom,
                    }}
                  >
                    {rawProc}
                  </td>
                  <td
                    style={{
                      ...combinedCellStyle,
                      ...getColBgStyle('absences', 6),
                      borderBottom: rowBottom,
                    }}
                  >
                    {row.signature}
                  </td>
                </tr>
              );
            });
          })}
        </tbody>
      </table>
    );

    return (
      <AutoFitSingleA4Page
        key="absences_combined_single"
        sheetRef={sheetRef}
        dir={dir}
        isRtl={isRtl}
        sheetWidth={sheetWidth}
        sheetMinHeight={sheetMinHeight}
        padding={useTwoColumns || isVeryDense ? '6px 8px' : isDense ? '8px 10px' : '10px 12px'}
        fontFamily={fontStack}
        borderColor={palette.strongBorder}
      >
        <div>
          {renderOfficialHeader(resolvedFormTitle, allHallsBadge, isDense)}

          {useTwoColumns ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '8px',
                alignItems: 'start',
              }}
            >
              {pageColumns.map((col, colIdx) => (
                <div key={colIdx}>{renderCombinedTable(col.items, col.startIdx)}</div>
              ))}
            </div>
          ) : (
            renderCombinedTable(pages, 0)
          )}

        </div>

        <div style={{ marginTop: isVeryDense ? '5px' : isDense ? '8px' : '10px' }}>
          {state.absences.note && (
            <div style={{ marginBottom: isVeryDense ? '5px' : '8px' }}>
              {renderNoteBox(state.absences.note, isDense)}
            </div>
          )}
          {renderStandardFooter(localizeText(state.absences.committeeRepName), isDense)}
          <div
            style={{
              marginTop: isVeryDense ? '4px' : '6px',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '10px',
              color: '#64748b',
            }}
          >
            <span>{t.examForms.sheet.autoRecordBadge} · A4</span>
            <span>{localizeText(state.header.schoolName)}</span>
          </div>
        </div>
      </AutoFitSingleA4Page>
    );
  };

  /* Form د renders dedicated A4 pages for selected hall(s)/sector(s), or combines selected halls on one A4 page */
  if (state.activeForm === 'absences') {
    const selectedPages = resolveSelectedSectionPages(state.absences);
    if (state.absences.combineAllHallsOnOnePage && selectedPages.length > 0) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {renderCombinedAbsencesSinglePage(selectedPages)}
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {selectedPages.map((page, idx) =>
          renderAbsencePage(page, idx, selectedPages.length)
        )}
      </div>
    );
  }

  /* Form هـ can render active day page, custom selected day pages, or all day pages */
  if (state.activeForm === 'daily-handover') {
    const pagesToRender = resolveSelectedSectionPages(state.dailyHandover);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {pagesToRender.map((page, idx) =>
          renderDailyHandoverPage(page, idx, pagesToRender.length)
        )}
      </div>
    );
  }

  /* Form ز. بەرگی فۆڕمەکان — لاپەڕەی سپی فەرمی */
  if (state.activeForm === 'cover') {
    const c = state.cover;
    const inkColor = c.accentColor || '#0f172a';
    const coverLogoUrl = c.logoDataUrl;
    const showCoverLogo = Boolean(c.showLogo && coverLogoUrl);
    const coverLogoSize = Math.max(16, Math.min(280, c.logoSize || 88));
    const academicYearRaw = localizeText(c.academicYear).trim();
    const academicYearLabel = t.examForms.headerEditor.academicYear;
    const academicYearDisplay = academicYearRaw
      ? academicYearRaw.includes(academicYearLabel)
        ? formatNum(academicYearRaw)
        : `${academicYearLabel}: ${formatNum(academicYearRaw)}`
      : '';

    const renderCoverLogo = (slotSize = 84) => {
      if (!showCoverLogo || !coverLogoUrl) return null;
      return (
        <AnchoredLogo
          src={coverLogoUrl}
          alt={t.examForms.headerEditor.logoTitle}
          size={coverLogoSize}
          slotSize={slotSize}
          borderRadius="0px"
        />
      );
    };

    const outerPadding = '10px 12px';
    const innerPadding =
      c.borderStyle === 'double-classic'
        ? state.orientation === 'landscape'
          ? '18px 24px'
          : '24px 22px'
        : state.orientation === 'landscape'
        ? '22px 26px'
        : '28px 24px';

    return (
      <div
        ref={sheetRef}
        dir={dir}
        className="print-only-sheet exam-form-cover mx-auto"
        style={{
          position: 'relative',
          overflow: 'hidden',
          width: `${sheetWidth}px`,
          height: `${sheetMinHeight}px`,
          minHeight: `${sheetMinHeight}px`,
          backgroundColor: '#ffffff',
          color: inkColor,
          padding: outerPadding,
          fontFamily: fontStack,
          boxSizing: 'border-box',
          border:
            c.borderStyle === 'double-classic'
              ? `2.5px solid ${inkColor}`
              : c.borderStyle === 'single'
              ? `2px solid ${inkColor}`
              : 'none',
          display: 'flex',
          flexDirection: 'column',
          breakInside: 'avoid',
          pageBreakInside: 'avoid',
        }}
      >
        <div
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            border: c.borderStyle === 'double-classic' ? `1px solid ${inkColor}` : 'none',
            padding: innerPadding,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            textAlign: 'center',
            boxSizing: 'border-box',
          }}
        >
          {/* Top Header Hierarchy + Optional Top / Corner Logos */}
          <div style={{ width: '100%' }}>
            {showCoverLogo && c.logoPlacement === 'corners' ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '20px',
                  width: '100%',
                }}
              >
                <div style={{ flex: '0 0 auto' }}>
                  {renderCoverLogo(84)}
                </div>
                <div
                  style={{
                    flex: 1,
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px',
                    paddingTop: '4px',
                  }}
                >
                  {c.ministry.trim() && (
                    <div
                      style={{
                        fontSize: `${state.fontSize + 5}px`,
                        fontWeight: 800,
                        fontFamily: headingFont,
                        lineHeight: 1.5,
                      }}
                    >
                      {formatNum(localizeText(c.ministry))}
                    </div>
                  )}
                  {c.generalDirectorate.trim() && (
                    <div
                      style={{
                        fontSize: `${state.fontSize + 2.5}px`,
                        fontWeight: 700,
                        lineHeight: 1.55,
                      }}
                    >
                      {formatNum(localizeText(c.generalDirectorate))}
                    </div>
                  )}
                  {c.directorate.trim() && (
                    <div
                      style={{
                        fontSize: `${state.fontSize + 2}px`,
                        fontWeight: 700,
                        lineHeight: 1.55,
                      }}
                    >
                      {formatNum(localizeText(c.directorate))}
                    </div>
                  )}
                  {c.schoolName.trim() && (
                    <div
                      style={{
                        fontSize: `${state.fontSize + 3.5}px`,
                        fontWeight: 800,
                        marginTop: '2px',
                        lineHeight: 1.5,
                      }}
                    >
                      {formatNum(localizeText(c.schoolName))}
                    </div>
                  )}
                </div>
                <div style={{ flex: '0 0 auto' }}>
                  {renderCoverLogo(84)}
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '7px',
                }}
              >
                {showCoverLogo && c.logoPlacement === 'top' && (
                  <div style={{ marginBottom: '10px' }}>{renderCoverLogo(88)}</div>
                )}
                {c.ministry.trim() && (
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      fontSize: `${state.fontSize + 5.5}px`,
                      fontWeight: 800,
                      fontFamily: headingFont,
                      lineHeight: 1.5,
                    }}
                  >
                    {formatNum(localizeText(c.ministry))}
                  </div>
                )}
                {c.generalDirectorate.trim() && (
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      fontSize: `${state.fontSize + 3}px`,
                      fontWeight: 700,
                      lineHeight: 1.55,
                    }}
                  >
                    {formatNum(localizeText(c.generalDirectorate))}
                  </div>
                )}
                {c.directorate.trim() && (
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      fontSize: `${state.fontSize + 2.5}px`,
                      fontWeight: 700,
                      lineHeight: 1.55,
                    }}
                  >
                    {formatNum(localizeText(c.directorate))}
                  </div>
                )}
                {c.schoolName.trim() && (
                  <div
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      fontSize: `${state.fontSize + 4}px`,
                      fontWeight: 800,
                      marginTop: '2px',
                      lineHeight: 1.5,
                    }}
                  >
                    {formatNum(localizeText(c.schoolName))}
                  </div>
                )}
              </div>
            )}

            {(c.ministry.trim() ||
              c.generalDirectorate.trim() ||
              c.directorate.trim() ||
              c.schoolName.trim()) && (
              <div
                style={{
                  width: '210px',
                  height: '1.5px',
                  backgroundColor: inkColor,
                  opacity: 0.28,
                  margin: '18px auto 0 auto',
                }}
              />
            )}
          </div>

          {/* Center Focal Title */}
          <div
            style={{
              width: '100%',
              maxWidth: '86%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              margin: 'auto 0',
            }}
          >
            {showCoverLogo && c.logoPlacement === 'above-title' && (
              <div style={{ marginBottom: '6px' }}>{renderCoverLogo(88)}</div>
            )}

            {c.formName.trim() && (
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: '100%',
                  padding: state.orientation === 'landscape' ? '20px 32px' : '26px 32px',
                  borderTop: `2px solid ${inkColor}`,
                  borderBottom: `2px solid ${inkColor}`,
                  fontSize: `${state.fontSize + (state.orientation === 'landscape' ? 13 : 15)}px`,
                  fontWeight: 800,
                  fontFamily: headingFont,
                  lineHeight: 1.55,
                  textWrap: 'balance',
                  color: inkColor,
                }}
              >
                {formatNum(localizeText(c.formName))}
              </div>
            )}

            {c.subtitle.trim() && (
              <div
                style={{
                  position: 'relative',
                  zIndex: 2,
                  fontSize: `${state.fontSize + 3.5}px`,
                  fontWeight: 700,
                  color: '#334155',
                  lineHeight: 1.6,
                }}
              >
                {formatNum(localizeText(c.subtitle))}
              </div>
            )}
          </div>

          {/* Bottom Academic Year & Optional Footer Note */}
          <div
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {(academicYearDisplay || c.footerNote.trim()) && (
              <div
                style={{
                  width: '150px',
                  height: '1.5px',
                  backgroundColor: inkColor,
                  opacity: 0.25,
                  marginBottom: '6px',
                }}
              />
            )}
            {academicYearDisplay && (
              <div
                style={{
                  fontSize: `${state.fontSize + 4}px`,
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                  color: inkColor,
                  lineHeight: 1.6,
                }}
              >
                {academicYearDisplay}
              </div>
            )}
            {c.footerNote.trim() && (
              <div
                style={{
                  fontSize: `${state.fontSize + 1}px`,
                  fontWeight: 600,
                  color: '#475569',
                  lineHeight: 1.65,
                  whiteSpace: 'pre-line',
                }}
              >
                {formatNum(localizeText(c.footerNote))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const estimateExtraLines = (cells: string[], colCharBudgets: number[]): number => {
    const widthFactor = state.orientation === 'portrait' ? 0.9 : 1.25;
    let maxLines = 1;
    cells.forEach((raw, i) => {
      const text = (raw ?? '').trim();
      if (!text) return;
      const charBudget = Math.max(8, Math.round((colCharBudgets[i] ?? 18) * widthFactor));
      const lines = text.split('\n').reduce((sum, part) => {
        const len = part.trim().length;
        return sum + Math.max(1, Math.ceil(len / charBudget));
      }, 0);
      if (lines > maxLines) maxLines = lines;
    });
    return maxLines;
  };

  const paginateRowsForA4 = <T,>(
    rows: T[],
    getCells: (row: T) => string[],
    colCharBudgets: number[],
    options: { hasNote: boolean; footerHeight: number; theadHeight: number }
  ): Array<{ rows: T[]; startIndex: number }> => {
    if (rows.length === 0) {
      return [{ rows: [], startIndex: 0 }];
    }

    const explicitLimit =
      typeof state.rowsPerPage === 'number' && state.rowsPerPage >= 10 ? state.rowsPerPage : 0;

    if (explicitLimit > 0) {
      const chunks: Array<{ rows: T[]; startIndex: number }> = [];
      for (let i = 0; i < rows.length; i += explicitLimit) {
        chunks.push({ rows: rows.slice(i, i + explicitLimit), startIndex: i });
      }
      return chunks;
    }

    // Auto mode: adapt cleanly to Portrait (1105px tall) vs Landscape (762px tall)
    const maxAutoRows = isPortrait ? 22 : 14;
    const minAutoRows = isPortrait ? 14 : 9;

    const lineCounts = rows.map((r) => estimateExtraLines(getCells(r), colCharBudgets));
    const hasHeavyMultiline = lineCounts.some((lines) => lines >= 3);

    if (!hasHeavyMultiline) {
      if (rows.length <= maxAutoRows) {
        return [{ rows, startIndex: 0 }];
      }
      const chunkSize = isPortrait ? 20 : 13;
      const chunks: Array<{ rows: T[]; startIndex: number }> = [];
      for (let i = 0; i < rows.length; i += chunkSize) {
        chunks.push({ rows: rows.slice(i, i + chunkSize), startIndex: i });
      }
      return chunks;
    }

    const hasCenterLogo = Boolean(
      state.logo?.show && state.logo?.dataUrl && state.logo.position === 'center'
    );
    const pageUsableHeight = isPortrait ? 1055 : 715;
    const compactHeaderAndChrome = 68 + (hasCenterLogo ? 50 : 0) + Math.max(30, options.theadHeight - 8) + 22;
    const regularBudget = Math.max(320, pageUsableHeight - compactHeaderAndChrome);
    const compactTail = (options.hasNote ? 28 : 0) + Math.round(options.footerHeight * 0.65) + 14;
    const lastPageBudget = Math.max(260, regularBudget - compactTail);

    const rowHeights = lineCounts.map((lines) => 22 + Math.max(0, lines - 1) * 14);

    const chunks: Array<{ rows: T[]; heights: number[]; startIndex: number }> = [];
    let currentRows: T[] = [];
    let currentHeights: number[] = [];
    let currentSum = 0;
    let chunkStart = 0;

    rows.forEach((row, idx) => {
      const h = rowHeights[idx];
      const hitMax = currentRows.length >= maxAutoRows;
      const hitHeight = currentRows.length >= minAutoRows && currentSum + h > regularBudget;
      if (currentRows.length > 0 && (hitMax || hitHeight)) {
        chunks.push({ rows: currentRows, heights: currentHeights, startIndex: chunkStart });
        currentRows = [row];
        currentHeights = [h];
        currentSum = h;
        chunkStart = idx;
      } else {
        currentRows.push(row);
        currentHeights.push(h);
        currentSum += h;
      }
    });

    if (currentRows.length > 0) {
      chunks.push({ rows: currentRows, heights: currentHeights, startIndex: chunkStart });
    }

    while (chunks.length > 0) {
      const last = chunks[chunks.length - 1];
      const lastSum = last.heights.reduce((a, b) => a + b, 0);
      if (lastSum <= lastPageBudget || last.rows.length <= minAutoRows) {
        break;
      }
      const spilledRows: T[] = [];
      const spilledHeights: number[] = [];
      let runningSum = lastSum;
      while (last.rows.length > minAutoRows && runningSum > lastPageBudget) {
        const poppedRow = last.rows.pop()!;
        const poppedHeight = last.heights.pop()!;
        spilledRows.unshift(poppedRow);
        spilledHeights.unshift(poppedHeight);
        runningSum -= poppedHeight;
      }
      if (spilledRows.length === 0) break;
      chunks.push({
        rows: spilledRows,
        heights: spilledHeights,
        startIndex: last.startIndex + last.rows.length,
      });
    }

    return chunks.map(({ rows: chunkRows, startIndex }) => ({ rows: chunkRows, startIndex }));
  };

  const getPaginatedPageLayout = (
    pageRowCount: number,
    isLast: boolean,
    options: { hasNote: boolean; footerHeight: number; theadHeight: number; baseFontSize: number }
  ) => {
    const hasCenterLogo = Boolean(
      state.logo?.show && state.logo?.dataUrl && state.logo.position === 'center'
    );
    const outerAndBorder = 22;
    const headerReserve = (hasCenterLogo ? 114 : 72) + 10;
    const theadReserve = Math.max(32, options.theadHeight);
    const bottomBadgeReserve = 22;
    const tailReserve = isLast
      ? (options.hasNote ? 32 : 0) + Math.round(options.footerHeight * 0.8) + 12
      : 0;

    const availBodyHeight = Math.max(
      220,
      sheetMinHeight - outerAndBorder - headerReserve - theadReserve - bottomBadgeReserve - tailReserve
    );
    const perRowBudget = Math.floor(availBodyHeight / Math.max(1, pageRowCount));
    const isDense = perRowBudget < Math.max(32, state.minBlankWriteHeight);

    if (!isDense) {
      const expandedRowHeight = Math.max(state.minBlankWriteHeight, perRowBudget - 2);
      return {
        compactChrome: false,
        sheetPadding: isPortrait ? '10px 12px' : '10px 14px',
        tableFontSize: options.baseFontSize,
        pageCellStyle: {
          ...cellStyle,
          height: `${expandedRowHeight}px`,
        } as React.CSSProperties,
        pageThStyle: thStyle,
        contentGap: 12,
        bottomMarginTop: 10,
      };
    }

    const compactAvail = Math.max(
      220,
      sheetMinHeight - 18 - (hasCenterLogo ? 102 : 56) - Math.max(28, options.theadHeight - 8) - 20 - (isLast ? (options.hasNote ? 28 : 0) + Math.round(options.footerHeight * 0.68) + 10 : 0)
    );
    const compactBudget = Math.floor(compactAvail / Math.max(1, pageRowCount));

    const padY =
      compactBudget <= 23
        ? 1.5
        : compactBudget <= 28
        ? Math.min(state.rowPadding, 2)
        : compactBudget <= 36
        ? Math.min(state.rowPadding, 4)
        : Math.min(state.rowPadding, 7);

    const rowHeight = Math.max(
      18,
      Math.min(state.minBlankWriteHeight, Math.max(18, compactBudget - 2))
    );

    const fontReduction =
      compactBudget <= 23 ? 2 : compactBudget <= 28 ? 1.5 : compactBudget <= 36 ? 0.5 : 0;
    const tableFontSize = Math.max(7.5, options.baseFontSize - fontReduction);

    return {
      compactChrome: true,
      sheetPadding: isPortrait ? '6px 8px' : '6px 10px',
      tableFontSize,
      pageCellStyle: {
        ...cellStyle,
        padding: `${padY}px ${isPortrait ? 3 : 5}px`,
        height: `${rowHeight}px`,
        lineHeight: 1.25,
      } as React.CSSProperties,
      pageThStyle: {
        ...thStyle,
        padding: `${pageRowCount >= 16 ? 4 : 5}px ${isPortrait ? 3 : 5}px`,
        lineHeight: 1.28,
      } as React.CSSProperties,
      contentGap: 8,
      bottomMarginTop: 6,
    };
  };

  const renderPaginatedStandardSheets = () => {

    switch (state.activeForm) {
      case 'audit': {
        const auditFields = t.examForms.forms.audit.fields;
        const memberCount = state.audit.members.length + 1;
        const colsPerRow = Math.min(4, Math.max(2, memberCount));
        const memberGridRows = Math.ceil(memberCount / colsPerRow);
        const auditFooterHeight = memberGridRows * 88 + 46;
        const auditTheadHeight = isPortrait ? 58 : 50;
        const pages = paginateRowsForA4(
          state.audit.rows,
          (r) => [
            r.subject,
            r.gradeLevel,
            r.auditorTeacher,
            r.wrongQuestion,
            r.wrongScore,
            r.correctedScore,
            r.errorType,
            r.auditorSign,
          ],
          [16, 14, 18, 13, 10, 10, 16, 15],
          {
            hasNote: Boolean(state.audit.note),
            footerHeight: auditFooterHeight,
            theadHeight: auditTheadHeight,
          }
        );

        return pages.map((page, pageIdx) => {
          const isLast = pageIdx === pages.length - 1;
          const layout = getPaginatedPageLayout(page.rows.length, isLast, {
            hasNote: Boolean(state.audit.note),
            footerHeight: auditFooterHeight,
            theadHeight: auditTheadHeight,
            baseFontSize: state.fontSize,
          });
          const pageBadge =
            pages.length > 1
              ? `${localizeText(state.header.subHeaderNote)} · ${t.common.pageOf} ${formatNum(
                  pageIdx + 1
                )} ${t.common.from} ${formatNum(pages.length)}`
              : undefined;
          return (
            <AutoFitSingleA4Page
              key={`audit_page_${pageIdx}`}
              sheetRef={pageIdx === 0 ? sheetRef : undefined}
              dir={dir}
              isRtl={isRtl}
              sheetWidth={sheetWidth}
              sheetMinHeight={sheetMinHeight}
              padding={layout.sheetPadding}
              fontFamily={fontStack}
              borderColor={palette.strongBorder}
              pageBreakBefore={pageIdx > 0}
            >
              <div>
                {renderOfficialHeader(undefined, pageBadge, layout.compactChrome)}
                <table
                  data-autofit-fill="true"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                    fontSize: `${layout.tableFontSize}px`,
                  }}
                >
                    <thead style={{ display: 'table-header-group' }}>
                      <tr>
                        <th style={{ ...layout.pageThStyle, width: '13%' }}>{auditFields.subject}</th>
                        <th style={{ ...layout.pageThStyle, width: '11%' }}>{auditFields.gradeLevel}</th>
                        <th style={{ ...layout.pageThStyle, width: '16%' }}>
                          {auditFields.auditorTeacher}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '10%' }}>
                          {auditFields.wrongQuestion}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '9%' }}>{auditFields.wrongScore}</th>
                        <th style={{ ...layout.pageThStyle, width: '9%' }}>
                          {auditFields.correctedScore}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '17%' }}>{auditFields.errorType}</th>
                        <th style={{ ...layout.pageThStyle, width: '15%' }}>{auditFields.auditorSign}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((row, idx) => (
                        <tr
                          key={row.id}
                          style={{
                            backgroundColor: getRowBg('audit', row.id, page.startIndex + idx),
                          }}
                        >
                          <td
                            style={{ ...layout.pageCellStyle, ...getColBgStyle('audit', 0), fontWeight: 600 }}
                          >
                            {row.subject}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('audit', 1) }}>
                            {row.gradeLevel}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('audit', 2) }}>
                            {row.auditorTeacher}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('audit', 3),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.wrongQuestion}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('audit', 4),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.wrongScore}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('audit', 5),
                              fontVariantNumeric: 'tabular-nums',
                              fontWeight: 700,
                              color: palette.primary,
                            }}
                          >
                            {row.correctedScore}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('audit', 6) }}>
                            {row.errorType}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('audit', 7) }}>
                            {row.auditorSign}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${layout.contentGap}px`,
                  marginTop: `${layout.bottomMarginTop}px`,
                }}
              >
                {isLast && renderNoteBox(state.audit.note, layout.compactChrome)}

                {isLast && (
                  <div
                    style={{
                      borderTop: `1.5px solid ${palette.border}`,
                      paddingTop: layout.compactChrome ? '8px' : '12px',
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 700,
                        color: palette.primary,
                        marginBottom: layout.compactChrome ? '6px' : '10px',
                        fontSize: `${layout.compactChrome ? Math.max(7.5, state.fontSize - 1) : state.fontSize}px`,
                      }}
                    >
                      {t.examForms.sheet.committeeMembersTitle}
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${colsPerRow}, 1fr)`,
                        gap: layout.compactChrome ? '8px' : '12px',
                      }}
                    >
                      <div
                        style={{
                          border: `1.5px solid ${palette.accent}`,
                          backgroundColor: palette.softBg,
                          borderRadius: '6px',
                          padding: layout.compactChrome ? '6px 8px' : '10px',
                          minHeight: layout.compactChrome ? '50px' : '76px',
                          textAlign: 'center',
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 700,
                            color: palette.primary,
                            fontSize: `${Math.max(7.5, state.fontSize - (layout.compactChrome ? 1 : 0))}px`,
                          }}
                        >
                          {localizeText(state.audit.chairName)}
                        </div>
                        <div
                          style={{
                            marginTop: layout.compactChrome ? '14px' : '28px',
                            fontSize: `${Math.max(7, state.fontSize - (layout.compactChrome ? 2 : 1))}px`,
                            color: '#475569',
                          }}
                        >
                          {extra.nameAndSign}: ...........................
                        </div>
                      </div>
                      {state.audit.members.map((member, i) => (
                        <div
                          key={i}
                          style={{
                            border: `1px solid ${palette.border}`,
                            borderRadius: '6px',
                            padding: layout.compactChrome ? '6px 8px' : '10px',
                            minHeight: layout.compactChrome ? '50px' : '76px',
                            textAlign: 'center',
                          }}
                        >
                          <div
                            style={{
                              fontWeight: 700,
                              color: palette.primary,
                              fontSize: `${Math.max(7.5, state.fontSize - (layout.compactChrome ? 1 : 0))}px`,
                            }}
                          >
                            {localizeText(member)}
                          </div>
                          <div
                            style={{
                              marginTop: layout.compactChrome ? '14px' : '28px',
                              fontSize: `${Math.max(7, state.fontSize - (layout.compactChrome ? 2 : 1))}px`,
                              color: '#64748b',
                            }}
                          >
                            {extra.nameAndSign}: ...........................
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    paddingTop: layout.compactChrome ? '5px' : '8px',
                    borderTop: `1px solid ${palette.border}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    color: '#64748b',
                  }}
                >
                  <span>
                    {t.examForms.sheet.autoRecordBadge} · A4
                    {pages.length > 1
                      ? ` (${t.common.pageOf} ${formatNum(pageIdx + 1)} ${t.common.from} ${formatNum(
                          pages.length
                        )})`
                      : ''}
                  </span>
                  <span>{localizeText(state.header.schoolName)}</span>
                </div>
              </div>
            </AutoFitSingleA4Page>
          );
        });
      }

      case 'booklet-proctor': {
        const bpFields = t.examForms.forms.bookletProctor.fields;
        const bpTheadHeight = isPortrait ? 78 : 64;
        const bpFooterHeight = 108;
        const pages = paginateRowsForA4(
          state.bookletProctor.rows,
          (r) => [
            r.subjectTeacherName,
            r.subject,
            r.grade,
            r.givenBookletCount,
            r.receiveDate,
            r.receiverSign,
            r.giverCommitteeName,
            r.giverCommitteeSign,
            r.returnedBookletCount,
            r.returnDate,
            r.returnReceiverSign,
          ],
          [14, 10, 10, 8, 11, 11, 14, 13, 8, 11, 11],
          {
            hasNote: Boolean(state.bookletProctor.note),
            footerHeight: bpFooterHeight,
            theadHeight: bpTheadHeight,
          }
        );

        return pages.map((page, pageIdx) => {
          const isLast = pageIdx === pages.length - 1;
          const layout = getPaginatedPageLayout(page.rows.length, isLast, {
            hasNote: Boolean(state.bookletProctor.note),
            footerHeight: bpFooterHeight,
            theadHeight: bpTheadHeight,
            baseFontSize: Math.max(7.5, state.fontSize - 0.5),
          });
          const pageBadge =
            pages.length > 1
              ? `${localizeText(state.header.subHeaderNote)} · ${t.common.pageOf} ${formatNum(
                  pageIdx + 1
                )} ${t.common.from} ${formatNum(pages.length)}`
              : undefined;
          return (
            <AutoFitSingleA4Page
              key={`bp_page_${pageIdx}`}
              sheetRef={pageIdx === 0 ? sheetRef : undefined}
              dir={dir}
              isRtl={isRtl}
              sheetWidth={sheetWidth}
              sheetMinHeight={sheetMinHeight}
              padding={layout.sheetPadding}
              fontFamily={fontStack}
              borderColor={palette.strongBorder}
              pageBreakBefore={pageIdx > 0}
            >
              <div>
                {renderOfficialHeader(undefined, pageBadge, layout.compactChrome)}
                <table
                  data-autofit-fill="true"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                    fontSize: `${Math.max(7, layout.tableFontSize - (isPortrait ? 1 : 0))}px`,
                  }}
                >
                    <thead style={{ display: 'table-header-group' }}>
                      <tr>
                        <th style={{ ...layout.pageThStyle, width: '12%' }}>
                          {bpFields.subjectTeacherName}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '8%' }}>{bpFields.subject}</th>
                        <th style={{ ...layout.pageThStyle, width: '7%' }}>{bpFields.grade}</th>
                        <th style={{ ...layout.pageThStyle, width: '7%' }}>
                          {bpFields.givenBookletCount}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '9%' }}>{bpFields.receiveDate}</th>
                        <th style={{ ...layout.pageThStyle, width: '9%' }}>{bpFields.receiverSign}</th>
                        <th style={{ ...layout.pageThStyle, width: '12%' }}>
                          {bpFields.giverCommitteeName}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '11%' }}>
                          {bpFields.giverCommitteeSign}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '7%' }}>
                          {bpFields.returnedBookletCount}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '9%' }}>{bpFields.returnDate}</th>
                        <th style={{ ...layout.pageThStyle, width: '9%' }}>
                          {bpFields.returnReceiverSign}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((row, idx) => (
                        <tr
                          key={row.id}
                          style={{
                            backgroundColor: getRowBg(
                              'booklet-proctor',
                              row.id,
                              page.startIndex + idx
                            ),
                          }}
                        >
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-proctor', 0),
                              fontWeight: 600,
                            }}
                          >
                            {row.subjectTeacherName}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-proctor', 1) }}>
                            {row.subject}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-proctor', 2) }}>
                            {row.grade}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-proctor', 3),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.givenBookletCount}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-proctor', 4),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.receiveDate}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-proctor', 5) }}>
                            {row.receiverSign}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-proctor', 6) }}>
                            {row.giverCommitteeName}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-proctor', 7) }}>
                            {row.giverCommitteeSign}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-proctor', 8),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.returnedBookletCount}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-proctor', 9),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.returnDate}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-proctor', 10) }}>
                            {row.returnReceiverSign}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${layout.contentGap}px`,
                  marginTop: `${layout.bottomMarginTop}px`,
                }}
              >
                {isLast && renderNoteBox(state.bookletProctor.note, layout.compactChrome)}
                {isLast && renderStandardFooter(undefined, layout.compactChrome)}
                <div
                  style={{
                    paddingTop: layout.compactChrome ? '5px' : '8px',
                    borderTop: `1px solid ${palette.border}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    color: '#64748b',
                  }}
                >
                  <span>
                    {t.examForms.sheet.autoRecordBadge} · A4
                    {pages.length > 1
                      ? ` (${t.common.pageOf} ${formatNum(pageIdx + 1)} ${t.common.from} ${formatNum(
                          pages.length
                        )})`
                      : ''}
                  </span>
                  <span>{localizeText(state.header.schoolName)}</span>
                </div>
              </div>
            </AutoFitSingleA4Page>
          );
        });
      }

      case 'booklet-teacher': {
        const btFields = t.examForms.forms.bookletTeacher.fields;
        const btTheadHeight = isPortrait ? 78 : 64;
        const btFooterHeight = 108;
        const pages = paginateRowsForA4(
          state.bookletTeacher.rows,
          (r) => [
            '1',
            r.teacherName,
            r.subject,
            r.gradeStage,
            r.bookletCount,
            r.givenDateTime,
            r.teacherSign,
            r.returnDateTime,
            r.returnedCount,
            r.absentStudentCount,
            r.committeeSign,
          ],
          [5, 14, 10, 10, 8, 12, 12, 12, 9, 9, 12],
          {
            hasNote: Boolean(state.bookletTeacher.note),
            footerHeight: btFooterHeight,
            theadHeight: btTheadHeight,
          }
        );

        return pages.map((page, pageIdx) => {
          const isLast = pageIdx === pages.length - 1;
          const layout = getPaginatedPageLayout(page.rows.length, isLast, {
            hasNote: Boolean(state.bookletTeacher.note),
            footerHeight: btFooterHeight,
            theadHeight: btTheadHeight,
            baseFontSize: Math.max(7.5, state.fontSize - 0.5),
          });
          const pageBadge =
            pages.length > 1
              ? `${localizeText(state.header.subHeaderNote)} · ${t.common.pageOf} ${formatNum(
                  pageIdx + 1
                )} ${t.common.from} ${formatNum(pages.length)}`
              : undefined;
          return (
            <AutoFitSingleA4Page
              key={`bt_page_${pageIdx}`}
              sheetRef={pageIdx === 0 ? sheetRef : undefined}
              dir={dir}
              isRtl={isRtl}
              sheetWidth={sheetWidth}
              sheetMinHeight={sheetMinHeight}
              padding={layout.sheetPadding}
              fontFamily={fontStack}
              borderColor={palette.strongBorder}
              pageBreakBefore={pageIdx > 0}
            >
              <div>
                {renderOfficialHeader(undefined, pageBadge, layout.compactChrome)}
                <table
                  data-autofit-fill="true"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                    fontSize: `${Math.max(7, layout.tableFontSize - (isPortrait ? 1 : 0))}px`,
                  }}
                >
                    <thead style={{ display: 'table-header-group' }}>
                      <tr>
                        <th style={{ ...layout.pageThStyle, width: '4%' }}>{t.common.numberSign}</th>
                        <th style={{ ...layout.pageThStyle, width: '13%' }}>{btFields.teacherName}</th>
                        <th style={{ ...layout.pageThStyle, width: '8%' }}>{btFields.subject}</th>
                        <th style={{ ...layout.pageThStyle, width: '8%' }}>{btFields.gradeStage}</th>
                        <th style={{ ...layout.pageThStyle, width: '7%' }}>{btFields.bookletCount}</th>
                        <th style={{ ...layout.pageThStyle, width: '10%' }}>{btFields.givenDateTime}</th>
                        <th style={{ ...layout.pageThStyle, width: '10%' }}>{btFields.teacherSign}</th>
                        <th style={{ ...layout.pageThStyle, width: '10%' }}>{btFields.returnDateTime}</th>
                        <th style={{ ...layout.pageThStyle, width: '8%' }}>{btFields.returnedCount}</th>
                        <th style={{ ...layout.pageThStyle, width: '8%' }}>
                          {btFields.absentStudentCount}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '14%' }}>{btFields.committeeSign}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((row, idx) => (
                        <tr
                          key={row.id}
                          style={{
                            backgroundColor: getRowBg(
                              'booklet-teacher',
                              row.id,
                              page.startIndex + idx
                            ),
                          }}
                        >
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 0),
                              fontWeight: 700,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatNum(page.startIndex + idx + 1)}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 1),
                              fontWeight: 600,
                            }}
                          >
                            {row.teacherName}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-teacher', 2) }}>
                            {row.subject}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-teacher', 3) }}>
                            {row.gradeStage}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 4),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.bookletCount}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 5),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.givenDateTime}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-teacher', 6) }}>
                            {row.teacherSign}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 7),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.returnDateTime}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 8),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.returnedCount}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('booklet-teacher', 9),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.absentStudentCount}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('booklet-teacher', 10) }}>
                            {row.committeeSign}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${layout.contentGap}px`,
                  marginTop: `${layout.bottomMarginTop}px`,
                }}
              >
                {isLast && renderNoteBox(state.bookletTeacher.note, layout.compactChrome)}
                {isLast && renderStandardFooter(undefined, layout.compactChrome)}
                <div
                  style={{
                    paddingTop: layout.compactChrome ? '5px' : '8px',
                    borderTop: `1px solid ${palette.border}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    color: '#64748b',
                  }}
                >
                  <span>
                    {t.examForms.sheet.autoRecordBadge} · A4
                    {pages.length > 1
                      ? ` (${t.common.pageOf} ${formatNum(pageIdx + 1)} ${t.common.from} ${formatNum(
                          pages.length
                        )})`
                      : ''}
                  </span>
                  <span>{localizeText(state.header.schoolName)}</span>
                </div>
              </div>
            </AutoFitSingleA4Page>
          );
        });
      }

      case 'questions': {
        const qFields = t.examForms.forms.questions.fields;
        const qTheadHeight = isPortrait ? 58 : 50;
        const qFooterHeight = 112;
        const pages = paginateRowsForA4(
          state.questions.rows,
          (r) => [
            r.subject,
            r.stage,
            r.grade,
            r.questionAuthor,
            r.firstRoundSubmitDate,
            r.secondRoundSubmitDate,
            r.teacherSign,
          ],
          [18, 13, 14, 20, 16, 16, 15],
          {
            hasNote: Boolean(state.questions.note),
            footerHeight: qFooterHeight,
            theadHeight: qTheadHeight,
          }
        );

        return pages.map((page, pageIdx) => {
          const isLast = pageIdx === pages.length - 1;
          const layout = getPaginatedPageLayout(page.rows.length, isLast, {
            hasNote: Boolean(state.questions.note),
            footerHeight: qFooterHeight,
            theadHeight: qTheadHeight,
            baseFontSize: state.fontSize,
          });
          const pageBadge =
            pages.length > 1
              ? `${localizeText(state.header.subHeaderNote)} · ${t.common.pageOf} ${formatNum(
                  pageIdx + 1
                )} ${t.common.from} ${formatNum(pages.length)}`
              : undefined;
          return (
            <AutoFitSingleA4Page
              key={`q_page_${pageIdx}`}
              sheetRef={pageIdx === 0 ? sheetRef : undefined}
              dir={dir}
              isRtl={isRtl}
              sheetWidth={sheetWidth}
              sheetMinHeight={sheetMinHeight}
              padding={layout.sheetPadding}
              fontFamily={fontStack}
              borderColor={palette.strongBorder}
              pageBreakBefore={pageIdx > 0}
            >
              <div>
                {renderOfficialHeader(undefined, pageBadge, layout.compactChrome)}
                <table
                  data-autofit-fill="true"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                    fontSize: `${layout.tableFontSize}px`,
                  }}
                >
                    <thead style={{ display: 'table-header-group' }}>
                      <tr>
                        <th style={{ ...layout.pageThStyle, width: '14%' }}>{qFields.subject}</th>
                        <th style={{ ...layout.pageThStyle, width: '11%' }}>{qFields.stage}</th>
                        <th style={{ ...layout.pageThStyle, width: '11%' }}>{qFields.grade}</th>
                        <th style={{ ...layout.pageThStyle, width: '19%' }}>{qFields.questionAuthor}</th>
                        <th style={{ ...layout.pageThStyle, width: '15%' }}>
                          {qFields.firstRoundSubmitDate}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '15%' }}>
                          {qFields.secondRoundSubmitDate}
                        </th>
                        <th style={{ ...layout.pageThStyle, width: '15%' }}>{qFields.teacherSign}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {page.rows.map((row, idx) => (
                        <tr
                          key={row.id}
                          style={{
                            backgroundColor: getRowBg('questions', row.id, page.startIndex + idx),
                          }}
                        >
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('questions', 0),
                              fontWeight: 600,
                            }}
                          >
                            {row.subject}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('questions', 1) }}>
                            {row.stage}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('questions', 2) }}>
                            {row.grade}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('questions', 3) }}>
                            {row.questionAuthor}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('questions', 4),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.firstRoundSubmitDate
                              ? formatKurdishDate(row.firstRoundSubmitDate, lang)
                              : ''}
                          </td>
                          <td
                            style={{
                              ...layout.pageCellStyle,
                              ...getColBgStyle('questions', 5),
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.secondRoundSubmitDate
                              ? formatKurdishDate(row.secondRoundSubmitDate, lang)
                              : ''}
                          </td>
                          <td style={{ ...layout.pageCellStyle, ...getColBgStyle('questions', 6) }}>
                            {row.teacherSign}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: `${layout.contentGap}px`,
                  marginTop: `${layout.bottomMarginTop}px`,
                }}
              >
                {isLast && renderNoteBox(state.questions.note, layout.compactChrome)}
                {isLast &&
                  renderStandardFooter(
                    localizeText(state.questions.receiverCommitteeName),
                    layout.compactChrome
                  )}
                <div
                  style={{
                    paddingTop: layout.compactChrome ? '5px' : '8px',
                    borderTop: `1px solid ${palette.border}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    color: '#64748b',
                  }}
                >
                  <span>
                    {t.examForms.sheet.autoRecordBadge} · A4
                    {pages.length > 1
                      ? ` (${t.common.pageOf} ${formatNum(pageIdx + 1)} ${t.common.from} ${formatNum(
                          pages.length
                        )})`
                      : ''}
                  </span>
                  <span>{localizeText(state.header.schoolName)}</span>
                </div>
              </div>
            </AutoFitSingleA4Page>
          );
        });
      }

      default:
        return null;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {renderPaginatedStandardSheets()}
    </div>
  );
});


