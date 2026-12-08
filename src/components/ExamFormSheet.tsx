import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  getExamFormMeta,
  getGradesForHall,
  getPresetFormPalette,
  resolveProctorsForDayAndSector,
  resolveProctorsForSectorAndDate,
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

export const ExamFormSheet: React.FC<ExamFormSheetProps> = ({ state, proctoring, sheetRef }) => {
  const { lang, dir, isRtl, t, defaults, localizeText, formatNum } = useLanguage();
  const extra = SHEET_EXTRA_COPY[lang];
  const formMeta = getExamFormMeta(lang);

  const fontStack =
    lang === 'en'
      ? "'Vazirmatn', 'Inter', system-ui, sans-serif"
      : "'Vazirmatn', 'Noto Sans Arabic', 'Noto Naskh Arabic', sans-serif";
  const headingFont =
    lang === 'en' ? "'Vazirmatn', system-ui, sans-serif" : "'Noto Naskh Arabic', 'Vazirmatn', serif";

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

  const sheetWidth = state.orientation === 'landscape' ? 1080 : 780;
  const sheetMinHeight = state.orientation === 'landscape' ? 745 : 1085;
  const activeMeta = formMeta.find((m) => m.id === state.activeForm) ?? formMeta[0];
  const resolvedFormTitle =
    state.customTitles?.[state.activeForm]?.trim() || activeMeta.fullTitle;

  const cellStyle: React.CSSProperties = {
    border: `1px solid ${palette.border}`,
    padding: `${state.rowPadding}px 6px`,
    textAlign: 'center',
    verticalAlign: 'middle',
    height: `${state.minBlankWriteHeight}px`,
    color: palette.rowText,
  };

  const thStyle: React.CSSProperties = {
    backgroundColor: palette.thBg,
    color: palette.thText,
    border: `1px solid ${palette.border}`,
    borderBottom: `2px solid ${palette.accent}`,
    padding: `${Math.max(7, state.rowPadding)}px 6px`,
    textAlign: 'center',
    fontWeight: 700,
    lineHeight: 1.45,
  };

  const renderLogo = () => {
    if (!state.logo?.show || !state.logo?.dataUrl) return null;
    const sz = state.logo.size || 58;
    const isLightHeader =
      palette.headerBg.toLowerCase() === '#ffffff' ||
      palette.headerBg.toLowerCase() === '#fff';
    return (
      <img
        src={state.logo.dataUrl}
        alt={t.examForms.headerEditor.logoTitle}
        style={{
          width: `${sz}px`,
          height: `${sz}px`,
          objectFit: 'contain',
          borderRadius: '6px',
          backgroundColor: isLightHeader ? 'transparent' : 'rgba(255,255,255,0.92)',
          padding: isLightHeader ? '0px' : '2px',
          flexShrink: 0,
        }}
      />
    );
  };

  const hasLogo = Boolean(state.logo?.show && state.logo?.dataUrl);
  const logoPos = state.logo?.position ?? 'right';

  const renderOfficialHeader = (customTitle?: string, dayBadge?: string) => (
    <div
      style={{
        backgroundColor: palette.headerBg,
        color: palette.headerText,
        borderBottom: `3px solid ${palette.accent}`,
        borderRadius: state.printTheme === 'formal-bw' && !cs?.useCustomColors ? '0px' : '8px',
        padding:
          state.printTheme === 'formal-bw' && !cs?.useCustomColors
            ? '6px 4px 12px 4px'
            : '12px 18px',
        marginBottom: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '14px',
      }}
    >
      {/* Start: Logo (if start/both) + Directorate & School */}
      <div
        style={{
          flex: '0 0 30%',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: `${Math.max(10.5, state.fontSize - 0.5)}px`,
          lineHeight: 1.75,
        }}
      >
        {hasLogo && (logoPos === 'right' || logoPos === 'both') && renderLogo()}
        <div>
          <div style={{ fontWeight: 700 }}>
            {t.examForms.headerEditor.directorate}:{' '}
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
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        {hasLogo && logoPos === 'center' && renderLogo()}
        <div
          style={{
            fontSize: `${state.fontSize + 4.5}px`,
            fontWeight: 800,
            color: palette.subTitleColor,
            fontFamily: headingFont,
            lineHeight: 1.4,
          }}
        >
          {customTitle || resolvedFormTitle}
        </div>
        <div
          style={{
            fontSize: `${Math.max(10, state.fontSize - 1)}px`,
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
          flex: '0 0 27%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '10px',
          textAlign: isRtl ? 'left' : 'right',
          fontSize: `${Math.max(10.5, state.fontSize - 0.5)}px`,
          lineHeight: 1.75,
        }}
      >
        <div>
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

  const renderStandardFooter = (leftLabel?: string) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: leftLabel ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)',
        gap: '18px',
        paddingTop: '14px',
        borderTop: `1.5px solid ${palette.border}`,
        fontSize: `${state.fontSize}px`,
      }}
    >
      {leftLabel && (
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontWeight: 700, color: palette.primary }}>{leftLabel}</div>
          <div style={{ marginTop: '28px', color: '#64748b', fontSize: '11px' }}>
            {extra.nameAndSign}: ....................................
          </div>
        </div>
      )}
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700, color: palette.primary }}>
          {localizeText(state.header.committeeChairName)}
        </div>
        <div style={{ marginTop: '28px', color: '#64748b', fontSize: '11px' }}>
          {t.examForms.sheet.signatureLine} ....................................
        </div>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 700, color: palette.primary }}>
          {t.examForms.sheet.principalTitle}
        </div>
        <div style={{ marginTop: '4px', fontWeight: 700 }}>
          {localizeText(state.header.principalName)}
        </div>
        <div style={{ marginTop: '14px', color: '#64748b', fontSize: '11px' }}>
          {extra.signAndStamp}: ....................................
        </div>
      </div>
    </div>
  );

  const renderNoteBox = (note: string) =>
    note ? (
      <div
        style={{
          backgroundColor: palette.boxBg,
          border: `1px solid ${palette.border}`,
          borderRadius: '6px',
          padding: '8px 12px',
          fontSize: `${Math.max(10, state.fontSize - 0.5)}px`,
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

    const isDenseDay = page.rows.length > 10;
    const isVeryDenseDay = page.rows.length >= 16;
    const dayFontSize = isVeryDenseDay
      ? Math.max(10, state.fontSize - 1.5)
      : isDenseDay
      ? Math.max(10.5, state.fontSize - 0.5)
      : state.fontSize;
    const dayCellStyle: React.CSSProperties = {
      ...cellStyle,
      padding: `${isDenseDay ? Math.min(state.rowPadding, 4) : state.rowPadding}px 6px`,
      height: `${
        isVeryDenseDay
          ? Math.max(26, Math.min(state.minBlankWriteHeight, 28))
          : isDenseDay
          ? Math.max(30, Math.min(state.minBlankWriteHeight, 32))
          : Math.max(34, state.minBlankWriteHeight)
      }px`,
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
      <div
        key={page.id}
        ref={idx === 0 ? sheetRef : undefined}
        dir={dir}
        className="print-only-sheet mx-auto"
        style={{
          width: `${sheetWidth}px`,
          minHeight: `${sheetMinHeight}px`,
          backgroundColor: '#ffffff',
          color: '#0f172a',
          padding: isDenseDay ? '16px 22px' : '22px 26px',
          fontFamily: fontStack,
          boxSizing: 'border-box',
          border: `2px solid ${palette.strongBorder}`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          pageBreakBefore: idx > 0 ? 'always' : 'auto',
          breakBefore: idx > 0 ? 'page' : 'auto',
          breakInside: page.rows.length > 20 ? 'auto' : 'avoid',
          pageBreakInside: page.rows.length > 20 ? 'auto' : 'avoid',
        }}
      >
        <div>
          {renderOfficialHeader(resolvedFormTitle, dayHeaderBadge)}

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              backgroundColor: palette.softBg,
              border: `1px solid ${palette.border}`,
              borderRadius: '6px',
              padding: isDenseDay ? '5px 12px' : '7px 14px',
              marginBottom: isDenseDay ? '8px' : '12px',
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
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
              fontSize: `${dayFontSize}px`,
            }}
          >
            <thead style={{ display: 'table-header-group' }}>
              <tr>
                <th style={{ ...thStyle, width: '7%' }}>{dhFields.sector}</th>
                <th style={{ ...thStyle, width: '11%' }}>{dhFields.subject}</th>
                <th style={{ ...thStyle, width: '10%' }}>{dhFields.grade}</th>
                <th style={{ ...thStyle, width: '8%' }}>{dhFields.givenQuestionsAndBooklets}</th>
                <th style={{ ...thStyle, width: '16%' }}>{dhFields.proctorNameAndSignGive}</th>
                <th style={{ ...thStyle, width: '27%' }}>{dhFields.absentStudents}</th>
                <th style={{ ...thStyle, width: '8%' }}>{dhFields.returnedBooklets}</th>
                <th style={{ ...thStyle, width: '13%' }}>{dhFields.proctorSignReturn}</th>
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
                        row.sector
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
                          lineHeight: 1.55,
                          padding: '6px 8px',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {proctorLines.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px',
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
                          lineHeight: 1.55,
                          padding: '6px 8px',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {absentLines.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '3px',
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
                          lineHeight: 1.55,
                          padding: '6px 8px',
                          borderBottom: `2px solid ${palette.strongBorder}`,
                        }}
                      >
                        {returnSignLines.length > 0 ? (
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '3px',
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

          {page.note && <div style={{ marginTop: '10px' }}>{renderNoteBox(page.note)}</div>}
        </div>

        <div style={{ marginTop: isDenseDay ? '10px' : '16px' }}>
          {renderStandardFooter(extra.dailyIssuerMember)}
          <div
            style={{
              marginTop: '8px',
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
      </div>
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

    const isDense = page.rows.length > 10;
    const isVeryDense = page.rows.length >= 16;
    const pageFontSize = isVeryDense
      ? Math.max(9.5, state.fontSize - 1.5)
      : isDense
      ? Math.max(10.5, state.fontSize - 0.5)
      : state.fontSize;
    const pageCellStyle: React.CSSProperties = {
      ...cellStyle,
      padding: `${isDense ? Math.min(state.rowPadding, 4) : state.rowPadding}px 6px`,
      height: `${
        isVeryDense
          ? Math.max(24, Math.min(state.minBlankWriteHeight, 26))
          : isDense
          ? Math.max(28, Math.min(state.minBlankWriteHeight, 30))
          : Math.max(32, state.minBlankWriteHeight)
      }px`,
    };

    const absFields = t.examForms.forms.absences.fields;

    return (
      <div
        key={page.id}
        ref={idx === 0 ? sheetRef : undefined}
        dir={dir}
        className="print-only-sheet mx-auto"
        style={{
          width: `${sheetWidth}px`,
          minHeight: `${sheetMinHeight}px`,
          backgroundColor: '#ffffff',
          color: '#0f172a',
          padding: isDense ? '16px 22px' : '22px 26px',
          fontFamily: fontStack,
          boxSizing: 'border-box',
          border: `2px solid ${palette.strongBorder}`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          pageBreakBefore: idx > 0 ? 'always' : 'auto',
          breakBefore: idx > 0 ? 'page' : 'auto',
          breakInside: page.rows.length > 22 ? 'auto' : 'avoid',
          pageBreakInside: page.rows.length > 22 ? 'auto' : 'avoid',
        }}
      >
        <div>
          {renderOfficialHeader(resolvedFormTitle, hallHeaderBadge)}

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
              padding: isDense ? '5px 12px' : '7px 14px',
              marginBottom: isDense ? '8px' : '12px',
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

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: `${pageFontSize}px`,
            }}
          >
            <thead style={{ display: 'table-header-group' }}>
              <tr>
                <th style={{ ...thStyle, minWidth: '85px' }}>{absFields.sectorOrHall}</th>
                <th style={{ ...thStyle, minWidth: '165px' }}>{absFields.studentFullName}</th>
                <th style={{ ...thStyle, minWidth: '90px' }}>{absFields.gradeSection}</th>
                <th style={{ ...thStyle, minWidth: '90px' }}>{absFields.subject}</th>
                <th style={{ ...thStyle, minWidth: '110px' }}>{absFields.examDate}</th>
                <th style={{ ...thStyle, minWidth: '105px' }}>{absFields.absenceReason}</th>
                <th style={{ ...thStyle, minWidth: '120px' }}>{absFields.sectorProctor}</th>
                <th style={{ ...thStyle, minWidth: '80px' }}>{absFields.signature}</th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((row, rIdx) => {
                const rawRowHall = row.sectorOrHall.trim();
                const rowHall = rawRowHall ? formatNum(localizeText(rawRowHall)) : hallName;
                const resolvedProctor =
                  row.sectorProctor.trim() ||
                  (proctoring && (rawRowHall || rawHall || hallName) && row.examDate.trim()
                    ? resolveProctorsForSectorAndDate(
                        proctoring,
                        row.examDate,
                        rawRowHall || rawHall || hallName
                      )
                    : '');
                const weekday = row.examDate ? getWeekday(row.examDate, lang) : '';
                const dateText = row.examDate
                  ? weekday
                    ? `${weekday} · ${formatKurdishDate(row.examDate, lang)}`
                    : formatKurdishDate(row.examDate, lang)
                  : '';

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
                        fontWeight: 700,
                        color: palette.primary,
                      }}
                    >
                      {rowHall}
                    </td>
                    <td
                      style={{
                        ...pageCellStyle,
                        ...getColBgStyle('absences', 1),
                        fontWeight: 600,
                      }}
                    >
                      {row.studentFullName}
                    </td>
                    <td style={{ ...pageCellStyle, ...getColBgStyle('absences', 2) }}>
                      {formatNum(localizeText(row.gradeSection))}
                    </td>
                    <td style={{ ...pageCellStyle, ...getColBgStyle('absences', 3) }}>
                      {row.subject}
                    </td>
                    <td
                      style={{
                        ...pageCellStyle,
                        ...getColBgStyle('absences', 4),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {dateText}
                    </td>
                    <td style={{ ...pageCellStyle, ...getColBgStyle('absences', 5) }}>
                      {row.absenceReason}
                    </td>
                    <td
                      style={{
                        ...pageCellStyle,
                        ...getColBgStyle('absences', 6),
                        whiteSpace: 'pre-line',
                      }}
                    >
                      {resolvedProctor}
                    </td>
                    <td style={{ ...pageCellStyle, ...getColBgStyle('absences', 7) }}>
                      {row.signature}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {(page.note || state.absences.note) && (
            <div style={{ marginTop: '10px' }}>
              {renderNoteBox(page.note || state.absences.note)}
            </div>
          )}
        </div>

        <div style={{ marginTop: isDense ? '10px' : '16px' }}>
          {renderStandardFooter(localizeText(state.absences.committeeRepName))}
          <div
            style={{
              marginTop: '8px',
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
      </div>
    );
  };

  /* Form د renders one dedicated A4 page per hall/sector */
  if (state.activeForm === 'absences') {
    const pages = state.absences.pages ?? [];
    const pagesToRender = state.absences.printAllPages
      ? pages
      : [
          pages.find((p) => p.id === state.absences.activePageId) ?? pages[0],
        ].filter(Boolean);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {pagesToRender.map((page, idx) =>
          renderAbsencePage(page, idx, pagesToRender.length)
        )}
      </div>
    );
  }

  /* Form هـ can render either active day page or all day pages */
  if (state.activeForm === 'daily-handover') {
    const pagesToRender = state.dailyHandover.printAllPages
      ? state.dailyHandover.pages
      : [
          state.dailyHandover.pages.find((p) => p.id === state.dailyHandover.activePageId) ??
            state.dailyHandover.pages[0],
        ].filter(Boolean);

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {pagesToRender.map((page, idx) =>
          renderDailyHandoverPage(page, idx, pagesToRender.length)
        )}
      </div>
    );
  }

  const renderSingleFormBody = () => {
    switch (state.activeForm) {
      case 'audit': {
        const auditFields = t.examForms.forms.audit.fields;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: `${state.fontSize}px`,
              }}
            >
              <thead>
                <tr>
                  <th style={{ ...thStyle, minWidth: '115px' }}>{auditFields.subject}</th>
                  <th style={{ ...thStyle, minWidth: '105px' }}>{auditFields.gradeLevel}</th>
                  <th style={{ ...thStyle, minWidth: '130px' }}>{auditFields.auditorTeacher}</th>
                  <th style={{ ...thStyle, minWidth: '100px' }}>{auditFields.wrongQuestion}</th>
                  <th style={{ ...thStyle, minWidth: '80px' }}>{auditFields.wrongScore}</th>
                  <th style={{ ...thStyle, minWidth: '85px' }}>{auditFields.correctedScore}</th>
                  <th style={{ ...thStyle, minWidth: '120px' }}>{auditFields.errorType}</th>
                  <th style={{ ...thStyle, minWidth: '125px' }}>{auditFields.auditorSign}</th>
                </tr>
              </thead>
              <tbody>
                {state.audit.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    style={{ backgroundColor: getRowBg('audit', row.id, idx) }}
                  >
                    <td style={{ ...cellStyle, ...getColBgStyle('audit', 0), fontWeight: 600 }}>
                      {row.subject}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('audit', 1) }}>
                      {row.gradeLevel}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('audit', 2) }}>
                      {row.auditorTeacher}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('audit', 3),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.wrongQuestion}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('audit', 4),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.wrongScore}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('audit', 5),
                        fontVariantNumeric: 'tabular-nums',
                        fontWeight: 700,
                        color: palette.primary,
                      }}
                    >
                      {row.correctedScore}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('audit', 6) }}>
                      {row.errorType}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('audit', 7) }}>
                      {row.auditorSign}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {renderNoteBox(state.audit.note)}

            <div style={{ borderTop: `1.5px solid ${palette.border}`, paddingTop: '12px' }}>
              <div
                style={{
                  fontWeight: 700,
                  color: palette.primary,
                  marginBottom: '10px',
                  fontSize: `${state.fontSize}px`,
                }}
              >
                {t.examForms.sheet.committeeMembersTitle}
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${Math.min(
                    4,
                    Math.max(2, state.audit.members.length + 1)
                  )}, 1fr)`,
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    border: `1.5px solid ${palette.accent}`,
                    backgroundColor: palette.softBg,
                    borderRadius: '6px',
                    padding: '10px',
                    minHeight: '76px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: 700, color: palette.primary, fontSize: '12px' }}>
                    {localizeText(state.audit.chairName)}
                  </div>
                  <div style={{ marginTop: '28px', fontSize: '11px', color: '#475569' }}>
                    {extra.nameAndSign}: ...........................
                  </div>
                </div>
                {state.audit.members.map((member, i) => (
                  <div
                    key={i}
                    style={{
                      border: `1px solid ${palette.border}`,
                      borderRadius: '6px',
                      padding: '10px',
                      minHeight: '76px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: palette.primary, fontSize: '12px' }}>
                      {localizeText(member)}
                    </div>
                    <div style={{ marginTop: '28px', fontSize: '11px', color: '#64748b' }}>
                      {extra.nameAndSign}: ...........................
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'booklet-proctor': {
        const bpFields = t.examForms.forms.bookletProctor.fields;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: `${Math.max(10, state.fontSize - 0.5)}px`,
              }}
            >
              <thead>
                <tr>
                  <th style={{ ...thStyle, minWidth: '105px' }}>{bpFields.subjectTeacherName}</th>
                  <th style={{ ...thStyle, minWidth: '78px' }}>{bpFields.subject}</th>
                  <th style={{ ...thStyle, minWidth: '72px' }}>{bpFields.grade}</th>
                  <th style={{ ...thStyle, minWidth: '62px' }}>{bpFields.givenBookletCount}</th>
                  <th style={{ ...thStyle, minWidth: '82px' }}>{bpFields.receiveDate}</th>
                  <th style={{ ...thStyle, minWidth: '82px' }}>{bpFields.receiverSign}</th>
                  <th style={{ ...thStyle, minWidth: '110px' }}>{bpFields.giverCommitteeName}</th>
                  <th style={{ ...thStyle, minWidth: '105px' }}>{bpFields.giverCommitteeSign}</th>
                  <th style={{ ...thStyle, minWidth: '58px' }}>{bpFields.returnedBookletCount}</th>
                  <th style={{ ...thStyle, minWidth: '82px' }}>{bpFields.returnDate}</th>
                  <th style={{ ...thStyle, minWidth: '82px' }}>{bpFields.returnReceiverSign}</th>
                </tr>
              </thead>
              <tbody>
                {state.bookletProctor.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    style={{ backgroundColor: getRowBg('booklet-proctor', row.id, idx) }}
                  >
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-proctor', 0),
                        fontWeight: 600,
                      }}
                    >
                      {row.subjectTeacherName}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-proctor', 1) }}>
                      {row.subject}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-proctor', 2) }}>
                      {row.grade}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-proctor', 3),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.givenBookletCount}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-proctor', 4),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.receiveDate}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-proctor', 5) }}>
                      {row.receiverSign}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-proctor', 6) }}>
                      {row.giverCommitteeName}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-proctor', 7) }}>
                      {row.giverCommitteeSign}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-proctor', 8),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.returnedBookletCount}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-proctor', 9),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.returnDate}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-proctor', 10) }}>
                      {row.returnReceiverSign}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {renderNoteBox(state.bookletProctor.note)}
            {renderStandardFooter()}
          </div>
        );
      }

      case 'booklet-teacher': {
        const btFields = t.examForms.forms.bookletTeacher.fields;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: `${Math.max(10, state.fontSize - 0.5)}px`,
              }}
            >
              <thead>
                <tr>
                  <th style={{ ...thStyle, width: '36px' }}>{t.common.numberSign}</th>
                  <th style={{ ...thStyle, minWidth: '105px' }}>{btFields.teacherName}</th>
                  <th style={{ ...thStyle, minWidth: '78px' }}>{btFields.subject}</th>
                  <th style={{ ...thStyle, minWidth: '78px' }}>{btFields.gradeStage}</th>
                  <th style={{ ...thStyle, minWidth: '64px' }}>{btFields.bookletCount}</th>
                  <th style={{ ...thStyle, minWidth: '95px' }}>{btFields.givenDateTime}</th>
                  <th style={{ ...thStyle, minWidth: '95px' }}>{btFields.teacherSign}</th>
                  <th style={{ ...thStyle, minWidth: '95px' }}>{btFields.returnDateTime}</th>
                  <th style={{ ...thStyle, minWidth: '68px' }}>{btFields.returnedCount}</th>
                  <th style={{ ...thStyle, minWidth: '68px' }}>{btFields.absentStudentCount}</th>
                  <th style={{ ...thStyle, minWidth: '95px' }}>{btFields.committeeSign}</th>
                </tr>
              </thead>
              <tbody>
                {state.bookletTeacher.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    style={{ backgroundColor: getRowBg('booklet-teacher', row.id, idx) }}
                  >
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 0),
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatNum(idx + 1)}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 1),
                        fontWeight: 600,
                      }}
                    >
                      {row.teacherName}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-teacher', 2) }}>
                      {row.subject}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-teacher', 3) }}>
                      {row.gradeStage}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 4),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.bookletCount}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 5),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.givenDateTime}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-teacher', 6) }}>
                      {row.teacherSign}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 7),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.returnDateTime}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 8),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.returnedCount}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('booklet-teacher', 9),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.absentStudentCount}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('booklet-teacher', 10) }}>
                      {row.committeeSign}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {renderNoteBox(state.bookletTeacher.note)}
            {renderStandardFooter()}
          </div>
        );
      }

      case 'questions': {
        const qFields = t.examForms.forms.questions.fields;
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: `${state.fontSize}px`,
              }}
            >
              <thead>
                <tr>
                  <th style={{ ...thStyle, minWidth: '130px' }}>{qFields.subject}</th>
                  <th style={{ ...thStyle, minWidth: '95px' }}>{qFields.stage}</th>
                  <th style={{ ...thStyle, minWidth: '105px' }}>{qFields.grade}</th>
                  <th style={{ ...thStyle, minWidth: '150px' }}>{qFields.questionAuthor}</th>
                  <th style={{ ...thStyle, minWidth: '130px' }}>{qFields.firstRoundSubmitDate}</th>
                  <th style={{ ...thStyle, minWidth: '130px' }}>{qFields.secondRoundSubmitDate}</th>
                  <th style={{ ...thStyle, minWidth: '125px' }}>{qFields.teacherSign}</th>
                </tr>
              </thead>
              <tbody>
                {state.questions.rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    style={{ backgroundColor: getRowBg('questions', row.id, idx) }}
                  >
                    <td
                      style={{
                        ...cellStyle,
                        ...getColBgStyle('questions', 0),
                        fontWeight: 600,
                      }}
                    >
                      {row.subject}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('questions', 1) }}>
                      {row.stage}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('questions', 2) }}>
                      {row.grade}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('questions', 3) }}>
                      {row.questionAuthor}
                    </td>
                    <td
                      style={{
                        ...cellStyle,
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
                        ...cellStyle,
                        ...getColBgStyle('questions', 5),
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {row.secondRoundSubmitDate
                        ? formatKurdishDate(row.secondRoundSubmitDate, lang)
                        : ''}
                    </td>
                    <td style={{ ...cellStyle, ...getColBgStyle('questions', 6) }}>
                      {row.teacherSign}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {renderNoteBox(state.questions.note)}
            {renderStandardFooter(localizeText(state.questions.receiverCommitteeName))}
          </div>
        );
      }

      default:
        return null;
    }
  };

  return (
    <div
      ref={sheetRef}
      dir={dir}
      className="print-only-sheet mx-auto"
      style={{
        width: `${sheetWidth}px`,
        minHeight: `${sheetMinHeight}px`,
        backgroundColor: '#ffffff',
        color: '#0f172a',
        padding: '22px 26px',
        fontFamily: fontStack,
        boxSizing: 'border-box',
        border: `2px solid ${palette.strongBorder}`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div>
        {renderOfficialHeader()}
        {renderSingleFormBody()}
      </div>

      <div
        style={{
          marginTop: '14px',
          paddingTop: '8px',
          borderTop: `1px solid ${palette.border}`,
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
  );
};

