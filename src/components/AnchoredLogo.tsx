import React from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';

interface AnchoredLogoProps {
  src: string;
  alt: string;
  size: number;
  slotSize?: number;
  borderRadius?: string;
  backgroundColor?: string;
  padding?: string;
  zIndex?: number;
  style?: React.CSSProperties;
}

/**
 * Renders a logo inside a fixed-footprint anchor box (`slotSize × slotSize`)
 * so enlarging or shrinking `size` scales visually around its center without
 * shifting, squeezing, or stretching surrounding cells or containers.
 */
export const AnchoredLogo: React.FC<AnchoredLogoProps> = ({
  src,
  alt,
  size,
  slotSize = 56,
  borderRadius = '6px',
  backgroundColor = 'transparent',
  padding = '0px',
  zIndex = 1,
  style,
}) => {
  const [imgError, setImgError] = React.useState(false);

  React.useEffect(() => {
    setImgError(false);
  }, [src]);

  return (
    <div
      style={{
        position: 'relative',
        width: `${slotSize}px`,
        height: `${slotSize}px`,
        flexShrink: 0,
        overflow: 'visible',
        zIndex,
        pointerEvents: 'none',
        ...style,
      }}
    >
      {!imgError && src && (
        <img
          src={src}
          alt={alt}
          onError={() => setImgError(true)}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: `${size}px`,
            height: `${size}px`,
            maxWidth: 'none',
            maxHeight: 'none',
            objectFit: 'contain',
            borderRadius,
            backgroundColor,
            padding,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};

interface LogoSizeControlProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  defaultSize?: number;
  formattedValue?: string;
  accentClass?: string;
  onChange: (nextSize: number) => void;
}

export const LogoSizeControl: React.FC<LogoSizeControlProps> = ({
  label,
  value,
  min = 16,
  max = 220,
  defaultSize = 58,
  formattedValue,
  accentClass = 'accent-[#0f1e38]',
  onChange,
}) => {
  const clamp = (n: number) => Math.max(min, Math.min(max, Math.round(n)));

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-semibold text-slate-700 tabular-nums">
          {label} ({formattedValue ?? value}px)
        </label>
        {value !== defaultSize && (
          <button
            type="button"
            onClick={() => onChange(defaultSize)}
            className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
            title={`${defaultSize}px`}
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChange(clamp(value - 4))}
          disabled={value <= min}
          aria-label="-"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <input
          type="range"
          min={min}
          max={max}
          step={1}
          value={clamp(value)}
          onChange={(e) => onChange(clamp(Number(e.target.value)))}
          className={`flex-1 min-w-0 ${accentClass} cursor-pointer`}
        />
        <button
          type="button"
          onClick={() => onChange(clamp(value + 4))}
          disabled={value >= max}
          aria-label="+"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
