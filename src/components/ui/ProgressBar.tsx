import { cn } from '../../lib/utils';

interface ProgressBarProps {
  value: number;
  max?: number;
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
  size?: 'xs' | 'sm' | 'md';
  label?: string;
  className?: string;
}

const TONES = {
  indigo: 'bg-indigo-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  sky: 'bg-sky-500',
};

const SIZES = { xs: 'h-1.5', sm: 'h-2', md: 'h-3' };

export function ProgressBar({ value, max = 100, tone = 'indigo', size = 'sm', label, className }: ProgressBarProps) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      className={cn('w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800', SIZES[size], className)}
    >
      <div className={cn('h-full rounded-full transition-[width] duration-500', TONES[tone])} style={{ width: `${pct}%` }} />
    </div>
  );
}
