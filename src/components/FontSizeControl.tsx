import React from 'react';
import { Minus, Plus, RotateCcw, Type } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { AppLanguage } from '../i18n/types';

interface FontSizeControlProps {
  value: number;
  onChange: (nextSize: number) => void;
  min?: number;
  max?: number;
  step?: number;
  variant?: 'compact' | 'panel';
  label?: string;
  isAuto?: boolean;
  onResetAuto?: () => void;
  unit?: string;
  icon?: React.ReactNode;
}

const FONT_SIZE_COPY: Record<
  AppLanguage,
  {
    defaultLabel: string;
    autoTag: string;
    decrease: string;
    increase: string;
    resetAuto: string;
  }
> = {
  ckb: {
    defaultLabel: 'قەبارەی نووسین:',
    autoTag: 'خۆکار',
    decrease: 'کەمکردنەوەی قەبارەی نووسین',
    increase: 'زیادکردنی قەبارەی نووسین',
    resetAuto: 'گەڕانەوە بۆ خۆکار',
  },
  badini: {
    defaultLabel: 'قەبارێ نڤیسینێ:',
    autoTag: 'خۆکار',
    decrease: 'کێمکرنا قەبارێ نڤیسینێ',
    increase: 'زێدەکرنا قەبارێ نڤیسینێ',
    resetAuto: 'ڤەگەڕاندن بۆ خۆکار',
  },
  ar: {
    defaultLabel: 'حجم النص:',
    autoTag: 'تلقائي',
    decrease: 'تصغير حجم النص',
    increase: 'تكبير حجم النص',
    resetAuto: 'العودة للتلقائي',
  },
  en: {
    defaultLabel: 'Text Size:',
    autoTag: 'Auto',
    decrease: 'Decrease text size',
    increase: 'Increase text size',
    resetAuto: 'Reset to auto',
  },
};

function clampAndRound(val: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, val));
  return Math.round(clamped * 10) / 10;
}

export const FontSizeControl: React.FC<FontSizeControlProps> = ({
  value,
  onChange,
  min = 7,
  max = 22,
  step = 0.5,
  variant = 'compact',
  label,
  isAuto = false,
  onResetAuto,
  unit = 'px',
  icon,
}) => {
  const { lang, formatNum } = useLanguage();
  const copy = FONT_SIZE_COPY[lang];
  const safeVal = clampAndRound(Number.isFinite(value) ? value : min, min, max);

  const handleDecrease = () => {
    onChange(clampAndRound(safeVal - step, min, max));
  };

  const handleIncrease = () => {
    onChange(clampAndRound(safeVal + step, min, max));
  };

  if (variant === 'panel') {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            {icon ?? <Type className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
            <span>{label ?? copy.defaultLabel}</span>
          </span>
          <div className="flex items-center gap-1.5 tabular-nums">
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-bold text-slate-800">
              {formatNum(safeVal)}
              {unit}
              {isAuto ? ` · ${copy.autoTag}` : ''}
            </span>
            {onResetAuto && !isAuto && (
              <button
                type="button"
                onClick={onResetAuto}
                title={copy.resetAuto}
                aria-label={copy.resetAuto}
                className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                <span>{copy.autoTag}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDecrease}
            disabled={safeVal <= min}
            title={copy.decrease}
            aria-label={copy.decrease}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-35 cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={safeVal}
            onChange={(e) => onChange(clampAndRound(Number(e.target.value), min, max))}
            aria-label={label ?? copy.defaultLabel}
            className="w-full accent-indigo-600 cursor-pointer"
          />

          <button
            type="button"
            onClick={handleIncrease}
            disabled={safeVal >= max}
            title={copy.increase}
            aria-label={copy.increase}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-35 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
        {icon ?? <Type className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
        <span>{label ?? copy.defaultLabel}</span>
      </span>

      <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5 shadow-2xs">
        <button
          type="button"
          onClick={handleDecrease}
          disabled={safeVal <= min}
          title={copy.decrease}
          aria-label={copy.decrease}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-35 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span className="min-w-[54px] px-1.5 text-center text-xs font-bold tabular-nums text-slate-800 whitespace-nowrap">
          {formatNum(safeVal)}
          {unit}
          {isAuto ? ` (${copy.autoTag})` : ''}
        </span>

        <button
          type="button"
          onClick={handleIncrease}
          disabled={safeVal >= max}
          title={copy.increase}
          aria-label={copy.increase}
          className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-35 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {onResetAuto && !isAuto && (
        <button
          type="button"
          onClick={onResetAuto}
          title={copy.resetAuto}
          aria-label={copy.resetAuto}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3 w-3" />
          <span>{copy.autoTag}</span>
        </button>
      )}
    </div>
  );
};
