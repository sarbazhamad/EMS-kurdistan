import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { getDefaultDesignOptions } from '../data/sampleData';
import { ExamScheduleState } from '../types/examSchedule';
import { formatKurdishDate } from '../utils/exportHelpers';
import { resolveFontStacks } from '../utils/fontRegistry';
import { AnchoredLogo } from './AnchoredLogo';

interface ExamScheduleSheetProps {
  state: ExamScheduleState;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

function adjustHexBrightness(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(15, 30, 56, ${alpha})`;
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 0xff;
  const g = (num >> 8) & 0xff;
  const b = num & 0xff;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const CornerOrnament: React.FC<{ color: string; position: 'tr' | 'tl' | 'br' | 'bl' }> = ({
  color,
  position,
}) => {
  const rotationMap = {
    tr: 'rotate(0deg)',
    tl: 'rotate(-90deg)',
    bl: 'rotate(180deg)',
    br: 'rotate(90deg)',
  };
  const posStyle: React.CSSProperties = {
    position: 'absolute',
    width: '32px',
    height: '32px',
    pointerEvents: 'none',
    transform: rotationMap[position],
    ...(position === 'tr' ? { top: '8px', right: '8px' } : {}),
    ...(position === 'tl' ? { top: '8px', left: '8px' } : {}),
    ...(position === 'br' ? { bottom: '8px', right: '8px' } : {}),
    ...(position === 'bl' ? { bottom: '8px', left: '8px' } : {}),
  };

  return (
    <svg viewBox="0 0 36 36" fill="none" style={posStyle} aria-hidden="true">
      <path d="M2 2H34V6H6V34H2V2Z" fill={color} fillOpacity="0.85" />
      <path d="M10 10H24V13H13V24H10V10Z" fill={color} fillOpacity="0.45" />
      <circle cx="18" cy="18" r="2.2" fill={color} fillOpacity="0.7" />
    </svg>
  );
};

export const ExamScheduleSheet: React.FC<ExamScheduleSheetProps> = ({ state, sheetRef }) => {
  const { lang, dir, t, defaults, localizeText, formatNum } = useLanguage();
  const design =
    state.design ?? getDefaultDesignOptions(state.theme, state.header.institutionName, lang);
  const colors = design.colors;
  const layout = design.layout;

  const isMinimalHeader = layout === 'minimal-executive' || state.theme === 'clean-minimal';
  const isSplitBadge = layout === 'split-badge';
  const isRoyalFrame = layout === 'royal-frame';
  const isModernCard = layout === 'modern-card';
  const isRibbonBanner = layout === 'ribbon-banner';

  const { bodyFont: fontStack, headingFont } = resolveFontStacks(design.fontFamily, lang);

  const sheetWidth = state.orientation === 'landscape' ? 1080 : 780;
  const sheetMinHeight = state.orientation === 'landscape' ? 740 : 1105;

  const headerBackground = isMinimalHeader
    ? 'transparent'
    : design.headerGradient
    ? `linear-gradient(135deg, ${colors.primary} 0%, ${adjustHexBrightness(colors.primary, 24)} 100%)`
    : colors.primary;

  const frameBorderStyle = (() => {
    const effectiveFrame =
      isRoyalFrame && design.frameStyle === 'none' ? 'double' : design.frameStyle;
    if (effectiveFrame === 'none') {
      return { border: '1px solid #e2e8f0', outline: 'none', outlineOffset: '0px' };
    }
    if (effectiveFrame === 'simple') {
      return {
        border: `2px solid ${colors.primary}`,
        outline: 'none',
        outlineOffset: '0px',
      };
    }
    if (effectiveFrame === 'double') {
      return {
        border: `4px double ${colors.accent}`,
        outline: `2px solid ${colors.primary}`,
        outlineOffset: '-8px',
      };
    }
    return {
      border: `2px solid ${colors.primary}`,
      outline: `1.5px solid ${colors.accent}`,
      outlineOffset: '-7px',
    };
  })();

  const showOrnateCorners =
    design.frameStyle === 'ornate' || (isRoyalFrame && design.frameStyle !== 'none');

  const hasLogo = Boolean(state.logo.show && state.logo.dataUrl);
  const logoSlotSize = 56;

  const renderLogo = () => {
    if (!hasLogo || !state.logo.dataUrl) return null;
    const sz = Math.max(16, Math.min(240, state.logo.size || 58));
    const showTint = !isMinimalHeader && !isSplitBadge && sz <= 72;
    return (
      <AnchoredLogo
        src={state.logo.dataUrl}
        alt={t.examSchedule.design.logoConfig}
        size={sz}
        slotSize={logoSlotSize}
        borderRadius={isModernCard ? '10px' : '6px'}
        backgroundColor={showTint ? 'rgba(255,255,255,0.08)' : 'transparent'}
        padding={showTint ? '2px' : '0px'}
      />
    );
  };

  const renderHeaderPattern = () => {
    if (isMinimalHeader || !design.headerPattern) return null;
    return (
      <svg
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          opacity: isRibbonBanner ? 0.14 : 0.08,
        }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`geoPattern-${layout}`}
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M14 0L28 14L14 28L0 14Z"
              fill="none"
              stroke={colors.headerText}
              strokeWidth="0.9"
            />
            <circle cx="14" cy="14" r="2" fill={colors.accent} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#geoPattern-${layout})`} />
      </svg>
    );
  };

  const renderMetadataStrip = (onDark: boolean) => {
    const parts = [
      localizeText(state.header.stageLabel),
      state.header.academicYear
        ? `${t.examSchedule.headerFields.academicYear}: ${formatNum(localizeText(state.header.academicYear))}`
        : '',
      state.header.examTimeBadge ? formatNum(localizeText(state.header.examTimeBadge)) : '',
    ].filter(Boolean);

    if (parts.length === 0) return null;

    return (
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '8px',
          marginTop: '8px',
          fontSize: `${Math.max(7.5, state.fontSize - 1.5)}px`,
          color: onDark ? colors.headerText : colors.textColor,
          opacity: onDark ? 0.94 : 0.85,
        }}
      >
        {parts.map((part, i) => (
          <React.Fragment key={i}>
            {i > 0 && (
              <span style={{ color: onDark ? colors.titleAccent : colors.accent, fontWeight: 700 }}>
                ◆
              </span>
            )}
            <span style={{ fontWeight: 500 }}>{part}</span>
          </React.Fragment>
        ))}
      </div>
    );
  };

  const tableBorder =
    design.tableStyle === 'horizontal-lines'
      ? 'none'
      : `1px solid ${colors.borderColor}`;

  const tableBottomBorder = `1px solid ${colors.borderColor}`;

  const renderHeaderSection = () => {
    if (isSplitBadge) {
      return (
        <div style={{ marginBottom: '18px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              padding: '6px 8px 12px 8px',
              borderBottom: `2px solid ${colors.accent}`,
            }}
          >
            <div
              style={{
                width: hasLogo ? `${logoSlotSize}px` : '0px',
                height: hasLogo ? `${logoSlotSize}px` : '0px',
                flexShrink: 0,
                position: 'relative',
              }}
            >
              {(state.logo.position === 'right' ||
                state.logo.position === 'both' ||
                state.logo.position === 'center') &&
                renderLogo()}
            </div>

            <div style={{ flex: 1, textAlign: 'center', position: 'relative', zIndex: 2 }}>
              {state.header.directorate && (
                <div
                  style={{
                    fontSize: `${Math.max(8, state.fontSize - 1)}px`,
                    color: colors.textColor,
                    opacity: 0.78,
                    fontWeight: 500,
                  }}
                >
                  {localizeText(state.header.directorate)}
                </div>
              )}
              <div
                style={{
                  fontSize: `${state.fontSize + 8}px`,
                  fontWeight: 800,
                  color: colors.primary,
                  marginTop: '2px',
                  fontFamily: headingFont,
                }}
              >
                {localizeText(state.header.institutionName)}
              </div>
            </div>

            <div
              style={{
                width: hasLogo ? `${logoSlotSize}px` : '0px',
                height: hasLogo ? `${logoSlotSize}px` : '0px',
                flexShrink: 0,
                position: 'relative',
              }}
            >
              {state.logo.position === 'both' && renderLogo()}
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              background: headerBackground,
              color: colors.headerText,
              borderRadius: '8px',
              padding: '10px 18px',
              marginTop: '10px',
              textAlign: 'center',
              borderBottom: `3px solid ${colors.accent}`,
            }}
          >
            {renderHeaderPattern()}
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div
                style={{
                  fontSize: `${state.fontSize + 4}px`,
                  fontWeight: 700,
                  color: colors.titleAccent,
                }}
              >
                {localizeText(state.header.examTitle)}
              </div>
              {renderMetadataStrip(true)}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        style={{
          position: 'relative',
          overflow: 'visible',
          zIndex: 2,
          background: headerBackground,
          color: isMinimalHeader ? colors.textColor : colors.headerText,
          borderTop: isRibbonBanner ? `5px solid ${colors.accent}` : undefined,
          borderBottom: isMinimalHeader
            ? `3px double ${colors.primary}`
            : `4px solid ${colors.accent}`,
          borderRadius: isMinimalHeader ? '0px' : isModernCard ? '14px' : '8px',
          padding: isMinimalHeader ? '8px 6px 16px 6px' : '18px 22px',
          marginBottom: '18px',
          boxShadow:
            isModernCard && !isMinimalHeader
              ? `0 6px 18px -6px ${hexToRgba(colors.primary, 0.25)}`
              : 'none',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            borderRadius: 'inherit',
            pointerEvents: 'none',
          }}
        >
          {renderHeaderPattern()}
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          {state.logo.position === 'center' && hasLogo ? (
            <div style={{ textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '8px' }}>
                {renderLogo()}
              </div>
              <div style={{ position: 'relative', zIndex: 2 }}>
                {state.header.directorate && (
                  <div style={{ fontSize: `${Math.max(8, state.fontSize - 1)}px`, opacity: 0.9 }}>
                    {localizeText(state.header.directorate)}
                  </div>
                )}
                <div
                  style={{
                    fontSize: `${state.fontSize + 7}px`,
                    fontWeight: 700,
                    marginTop: '2px',
                    color: isMinimalHeader ? colors.primary : colors.headerText,
                    fontFamily: headingFont,
                  }}
                >
                  {localizeText(state.header.institutionName)}
                </div>
                {isRoyalFrame && (
                  <div
                    style={{
                      width: '120px',
                      height: '2px',
                      backgroundColor: colors.accent,
                      margin: '7px auto 4px auto',
                      borderRadius: '2px',
                    }}
                  />
                )}
                <div
                  style={{
                    fontSize: `${state.fontSize + 4}px`,
                    fontWeight: 700,
                    marginTop: '6px',
                    color: isMinimalHeader ? colors.primary : colors.titleAccent,
                  }}
                >
                  {localizeText(state.header.examTitle)}
                </div>
                {renderMetadataStrip(!isMinimalHeader)}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
              }}
            >
              {/* Start Logo */}
              <div
                style={{
                  width: hasLogo ? `${logoSlotSize}px` : '0px',
                  height: hasLogo ? `${logoSlotSize}px` : '0px',
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                {(state.logo.position === 'right' || state.logo.position === 'both') && renderLogo()}
              </div>

              {/* Center Titles */}
              <div style={{ flex: 1, textAlign: 'center', position: 'relative', zIndex: 2 }}>
                {state.header.directorate && (
                  <div style={{ fontSize: `${Math.max(8, state.fontSize - 1)}px`, opacity: 0.92 }}>
                    {localizeText(state.header.directorate)}
                  </div>
                )}
                <div
                  style={{
                    fontSize: `${state.fontSize + 7}px`,
                    fontWeight: 700,
                    marginTop: '2px',
                    color: isMinimalHeader ? colors.primary : colors.headerText,
                    fontFamily: headingFont,
                  }}
                >
                  {localizeText(state.header.institutionName)}
                </div>
                {isRoyalFrame && (
                  <div
                    style={{
                      width: '120px',
                      height: '2px',
                      backgroundColor: colors.accent,
                      margin: '7px auto 4px auto',
                      borderRadius: '2px',
                    }}
                  />
                )}
                <div
                  style={{
                    fontSize: `${state.fontSize + 3.5}px`,
                    fontWeight: 700,
                    marginTop: '6px',
                    color: isMinimalHeader ? colors.primary : colors.titleAccent,
                  }}
                >
                  {localizeText(state.header.examTitle)}
                </div>
                {renderMetadataStrip(!isMinimalHeader)}
              </div>

              {/* End Logo (for 'both' symmetry) */}
              <div
                style={{
                  width: hasLogo ? `${logoSlotSize}px` : '0px',
                  height: hasLogo ? `${logoSlotSize}px` : '0px',
                  flexShrink: 0,
                  position: 'relative',
                }}
              >
                {state.logo.position === 'both' && renderLogo()}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const activeRows = state.rows.filter((row) => !row.isOff);
  const tableHeaderBg = isMinimalHeader
    ? hexToRgba(colors.primary, 0.08)
    : colors.primary;
  const tableHeaderColor = isMinimalHeader ? colors.primary : colors.headerText;

  return (
    <div
      ref={sheetRef}
      dir={dir}
      className="print-only-sheet exam-form-sheet mx-auto"
      style={{
        position: 'relative',
        overflow: 'hidden',
        width: `${sheetWidth}px`,
        minHeight: `${sheetMinHeight}px`,
        backgroundColor: colors.pageBg,
        color: colors.textColor,
        padding: showOrnateCorners || design.frameStyle === 'double' ? '32px 36px' : '28px 32px',
        fontFamily: fontStack,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        ...frameBorderStyle,
      }}
    >
      {/* Ornate Corner Accents */}
      {showOrnateCorners && (
        <>
          <CornerOrnament color={colors.accent} position="tr" />
          <CornerOrnament color={colors.accent} position="tl" />
          <CornerOrnament color={colors.accent} position="br" />
          <CornerOrnament color={colors.accent} position="bl" />
        </>
      )}

      {/* Subtle Background Watermark */}
      {design.watermarkEnabled && (design.watermarkText || state.logo.dataUrl) && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 0,
            opacity: design.watermarkOpacity,
            transform: 'rotate(-24deg)',
          }}
        >
          {state.logo.dataUrl && (
            <img
              src={state.logo.dataUrl}
              alt=""
              style={{ width: '210px', height: '210px', objectFit: 'contain', marginBottom: '10px' }}
            />
          )}
          {design.watermarkText && (
            <div
              style={{
                fontSize: '40px',
                fontWeight: 800,
                color: colors.primary,
                textAlign: 'center',
                letterSpacing: '0.5px',
                fontFamily: headingFont,
              }}
            >
              {localizeText(design.watermarkText)}
            </div>
          )}
        </div>
      )}

      <div style={{ position: 'relative', zIndex: 1 }}>
        {renderHeaderSection()}

        {/* Multi-Grade / Multi-Stage Schedule Table */}
        <div
          style={{
            borderRadius: design.tableStyle === 'rounded' ? '10px' : '0px',
            overflow: design.tableStyle === 'rounded' ? 'hidden' : 'visible',
            border:
              design.tableStyle === 'rounded'
                ? `1.5px solid ${colors.borderColor}`
                : 'none',
            marginBottom: '18px',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: `${state.fontSize}px`,
            }}
          >
            <thead>
              <tr>
                <th
                  style={{
                    backgroundColor: tableHeaderBg,
                    color: tableHeaderColor,
                    border: tableBorder,
                    borderBottom: `2px solid ${colors.accent}`,
                    padding: `${Math.max(7, state.rowPadding)}px 10px`,
                    textAlign: 'center',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.common.day}
                </th>
                <th
                  style={{
                    backgroundColor: tableHeaderBg,
                    color: tableHeaderColor,
                    border: tableBorder,
                    borderBottom: `2px solid ${colors.accent}`,
                    padding: `${Math.max(7, state.rowPadding)}px 10px`,
                    textAlign: 'center',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.common.date}
                </th>
                {state.gradeColumns.map((col) => (
                  <th
                    key={col.id}
                    style={{
                      backgroundColor: tableHeaderBg,
                      color: tableHeaderColor,
                      border: tableBorder,
                      borderBottom: `2px solid ${colors.accent}`,
                      padding: `${Math.max(7, state.rowPadding)}px 10px`,
                      textAlign: 'center',
                      fontWeight: 700,
                    }}
                  >
                    {formatNum(localizeText(col.label))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {activeRows.map((row, idx) => {
                const rowBg = idx % 2 === 0 ? colors.pageBg : colors.zebraBg;
                const displayDay =
                  localizeText(row.dayName) || t.examSchedule.sheet.noSubjectDash;
                return (
                  <tr key={row.id} style={{ backgroundColor: rowBg }}>
                    <td
                      style={{
                        border: tableBorder,
                        borderBottom: tableBottomBorder,
                        padding: `${state.rowPadding}px 10px`,
                        textAlign: 'center',
                        fontWeight: 700,
                        color: colors.primary,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isRibbonBanner ? (
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: hexToRgba(colors.accent, 0.14),
                            color: colors.primary,
                            padding: '2px 10px',
                            borderRadius: '4px',
                            borderInlineStart: `3px solid ${colors.accent}`,
                          }}
                        >
                          {displayDay}
                        </span>
                      ) : (
                        displayDay
                      )}
                    </td>
                    <td
                      style={{
                        border: tableBorder,
                        borderBottom: tableBottomBorder,
                        padding: `${state.rowPadding}px 10px`,
                        textAlign: 'center',
                        fontVariantNumeric: 'tabular-nums',
                        whiteSpace: 'nowrap',
                        color: colors.textColor,
                      }}
                    >
                      {formatKurdishDate(row.date, lang) || t.examSchedule.sheet.noSubjectDash}
                    </td>
                    {state.gradeColumns.map((col) => (
                      <td
                        key={col.id}
                        style={{
                          border: tableBorder,
                          borderBottom: tableBottomBorder,
                          padding: `${state.rowPadding}px 10px`,
                          textAlign: 'center',
                          fontWeight: 500,
                          color: colors.textColor,
                        }}
                      >
                        {row.subjects[col.id] || t.examSchedule.sheet.noSubjectDash}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Examination Committee Guidelines Box */}
        {state.guidelines.show && state.guidelines.items.length > 0 && (
          <div
            style={{
              backgroundColor: colors.zebraBg,
              border: `1px solid ${colors.borderColor}`,
              borderInlineStart: `4px solid ${colors.accent}`,
              borderRadius: isModernCard ? '10px' : '6px',
              padding: '14px 18px',
              marginBottom: '16px',
            }}
          >
            <div
              style={{
                fontSize: `${state.fontSize + 1}px`,
                fontWeight: 700,
                color: colors.primary,
                marginBottom: '8px',
                borderBottom: `1px solid ${colors.borderColor}`,
                paddingBottom: '6px',
              }}
            >
              {localizeText(state.guidelines.title) || defaults.guidelinesTitle}
            </div>
            <ol
              style={{
                margin: 0,
                paddingInlineStart: '20px',
                fontSize: `${Math.max(8, state.fontSize - 1)}px`,
                lineHeight: 1.65,
                color: colors.textColor,
              }}
            >
              {state.guidelines.items.map((item, idx) => (
                <li key={idx} style={{ marginBottom: '3px' }}>
                  {formatNum(localizeText(item))}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      {/* Footer Signatures */}
      {state.signatures.show && (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '14px',
            borderTop: `1.5px solid ${colors.borderColor}`,
            fontSize: `${state.fontSize}px`,
          }}
        >
          <div style={{ textAlign: 'center', minWidth: '180px' }}>
            <div style={{ fontWeight: 700, color: colors.primary }}>
              {localizeText(state.signatures.committeeChairLabel)}
            </div>
            <div style={{ marginTop: '6px', fontWeight: 600, color: colors.textColor }}>
              {localizeText(state.signatures.committeeChairName)}
            </div>
          </div>

          {design.showStampBox && (
            <div
              style={{
                width: '74px',
                height: '74px',
                borderRadius: '9999px',
                border: `1.5px dashed ${hexToRgba(colors.accent, 0.65)}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                fontSize: `${Math.max(7.5, state.fontSize - 2)}px`,
                fontWeight: 600,
                color: hexToRgba(colors.primary, 0.55),
                padding: '6px',
              }}
            >
              {t.examSchedule.sheet.stampFallback}
            </div>
          )}

          <div style={{ textAlign: 'center', minWidth: '180px' }}>
            <div style={{ fontWeight: 700, color: colors.primary }}>
              {localizeText(state.signatures.directorLabel)}
            </div>
            <div
              style={{
                marginTop: '6px',
                fontWeight: 700,
                color: colors.primary,
                fontFamily: headingFont,
              }}
            >
              {localizeText(state.signatures.directorName)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

