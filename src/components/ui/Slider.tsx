import type { CSSProperties, ReactNode } from 'react';
import { fmt } from '../../lib/utils';

interface SliderProps {
  label: ReactNode;
  value: number;
  min?: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  suffix?: string;
  hint?: ReactNode;
  disabled?: boolean;
  /** Color de la part plena (CSS) */
  color?: string;
  id: string;
}

export function Slider({ label, value, min = 0, max, step = 1, onChange, suffix, hint, disabled, color, id }: SliderProps) {
  const pctValue = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const style = { '--range-pct': `${pctValue}%`, ...(color ? { '--range-fill': color } : {}) } as CSSProperties;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-slate-800 dark:text-slate-200">
          {label}
        </label>
        <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
          {fmt(value)}
          {suffix && <span className="ml-0.5 font-normal text-slate-500 dark:text-slate-400">{suffix}</span>}
        </span>
      </div>
      <input
        id={id}
        type="range"
        className="range w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        style={style}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {hint && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}
