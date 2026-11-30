import React, { useState } from 'react';
import { Check, Pencil } from 'lucide-react';
import { OfficialHeader } from '../types/schedule';
import { toKurdishDigits } from '../utils/kurdishNumbers';

interface OfficialHeaderBlockProps {
  header: OfficialHeader;
  hallsCount: number;
  daysCount: number;
  onChangeHeader: (next: OfficialHeader) => void;
}

export const OfficialHeaderBlock: React.FC<OfficialHeaderBlockProps> = ({
  header,
  hallsCount,
  daysCount,
  onChangeHeader,
}) => {
  const [editing, setEditing] = useState(false);

  const updateField = <K extends keyof OfficialHeader>(field: K, value: OfficialHeader[K]) => {
    onChangeHeader({ ...header, [field]: value });
  };

  return (
    <div className="relative border-b-2 border-[#0F2447] pb-5 mb-5 print:pb-3 print:mb-3">
      {/* Quick inline edit button (screen only) */}
      <div className="no-print flex justify-end mb-2">
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16325C] hover:text-[#0F2447] px-2.5 py-1 rounded border border-slate-200 hover:border-slate-300 bg-slate-50/70 transition-colors whitespace-nowrap shrink-0"
        >
          {editing ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>تەواوکردنی دەستکاری سەردێڕ</span>
            </>
          ) : (
            <>
              <Pencil className="w-3.5 h-3.5" />
              <span>دەستکاریکردنی سەردێڕی فەرمی</span>
            </>
          )}
        </button>
      </div>

      {editing ? (
        <div className="no-print grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-4 mb-2 text-sm">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناونیشانی هەرێم</label>
            <input
              type="text"
              value={header.regionTitle}
              onChange={(e) => updateField('regionTitle', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">وەزارەت</label>
            <input
              type="text"
              value={header.ministryTitle}
              onChange={(e) => updateField('ministryTitle', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">بەڕێوەبەرێتی پەروەردە</label>
            <input
              type="text"
              value={header.directorateName}
              onChange={(e) => updateField('directorateName', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناوی خوێندنگا</label>
            <input
              type="text"
              value={header.schoolName}
              onChange={(e) => updateField('schoolName', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">جۆری تاقیکردنەوە</label>
            <input
              type="text"
              value={header.examType}
              onChange={(e) => updateField('examType', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ساڵی خوێندن</label>
            <input
              type="text"
              value={header.academicYear}
              onChange={(e) => updateField('academicYear', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ناوی بەڕێوەبەر</label>
            <input
              type="text"
              value={header.principalName}
              onChange={(e) => updateField('principalName', e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-[#16325C]"
            />
          </div>
        </div>
      ) : null}

      {/* Formal 3-column institutional header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 print:grid-cols-3">
        {/* Right side: Institutional Hierarchy */}
        <div className="text-right space-y-0.5 text-xs sm:text-[13px] leading-relaxed text-[#0F2447] font-semibold">
          <div>{header.regionTitle}</div>
          <div>{header.ministryTitle}</div>
          <div className="text-slate-700 font-medium">{header.directorateName}</div>
          <div className="text-[#0F2447] font-bold">{header.schoolName}</div>
        </div>

        {/* Center: Official Emblem + Document Title */}
        <div className="text-center flex flex-col items-center">
          <div className="mb-1.5 flex items-center justify-center">
            <svg
              viewBox="0 0 64 40"
              className="w-12 h-8 text-[#B48A3E] print:w-10 print:h-7"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M32 6L12 15L32 24L52 15L32 6Z"
                stroke="#0F2447"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M19 19V29C19 29 25 34 32 34C39 34 45 29 45 29V19"
                stroke="#0F2447"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M52 15V26" stroke="#B48A3E" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="52" cy="28" r="2" fill="#B48A3E" />
              <line x1="8" y1="38" x2="56" y2="38" stroke="#B48A3E" strokeWidth="1.5" />
            </svg>
          </div>
          <h1 className="font-formal text-base sm:text-lg font-bold text-[#0F2447] leading-snug text-balance">
            {header.examType}
          </h1>
          <div className="mt-1 text-xs sm:text-[13px] text-slate-700 font-medium">
            ساڵی خوێندن: <span className="font-bold text-[#0F2447] tabular-nums">{header.academicYear}</span>
          </div>
        </div>

        {/* Left side: Structural counts */}
        <div className="text-right sm:text-left print:text-left space-y-1 text-xs text-slate-700 tabular-nums">
          <div className="text-slate-600">
            ژمارەی هۆڵ: <span className="font-semibold text-slate-900">{toKurdishDigits(hallsCount)}</span>
            <span className="mx-1.5 text-slate-300">·</span>
            ڕۆژەکان: <span className="font-semibold text-slate-900">{toKurdishDigits(daysCount)}</span>
          </div>
        </div>
      </div>

      {/* Subtle gold institutional hairline accent below header */}
      <div className="mt-3.5 h-[2px] w-full bg-[#B48A3E]/60 print:mt-2.5" />
    </div>
  );
};

interface OfficialSignatureFooterProps {
  header: OfficialHeader;
}

export const OfficialSignatureFooter: React.FC<OfficialSignatureFooterProps> = ({ header }) => {
  return (
    <div className="mt-6 pt-4 border-t border-slate-200 print:mt-4 print:pt-3 print:border-slate-400">
      {header.footerNote && (
        <p className="text-xs text-slate-600 leading-relaxed mb-6 print:mb-4 print:text-[10.5px] print:text-slate-800">
          {header.footerNote}
        </p>
      )}
      <div className="grid grid-cols-2 gap-8 text-center pt-2">
        <div>
          <div className="text-xs font-bold text-[#0F2447] mb-1">
            {header.committeeName || 'سەرۆکی لیژنەی تاقیکردنەوەکان'}
          </div>
          <div className="text-[11px] text-slate-500 mt-6">واژۆ و مۆر</div>
        </div>
        <div>
          <div className="text-xs font-bold text-[#0F2447] mb-1">بەڕێوەبەری خوێندنگا</div>
          <div className="text-xs font-medium text-slate-800">
            {header.principalName || '...........................'}
          </div>
          <div className="text-[11px] text-slate-500 mt-4">واژۆ و مۆر</div>
        </div>
      </div>
    </div>
  );
};
