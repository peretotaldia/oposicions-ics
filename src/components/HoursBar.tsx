import type { CourseHours } from '../lib/progress';
import { SCORING } from '../lib/scoring';
import { fmt } from '../lib/utils';

const PARTS = [
  { key: 'diploma', label: 'Diploma rebut', className: 'bg-emerald-600 dark:bg-emerald-500' },
  { key: 'finished', label: 'Acabat', className: 'bg-emerald-400 dark:bg-emerald-300' },
  { key: 'inProgress', label: 'En curs', className: 'bg-amber-400 dark:bg-amber-400' },
] as const;

/** Barra segmentada de les 300 h de formació continuada per estat. */
export function HoursBar({ hours, showLegend = true }: { hours: CourseHours; showLegend?: boolean }) {
  const max = SCORING.trainingMaxHours;
  return (
    <div>
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
        role="img"
        aria-label={`${hours.diploma} h amb diploma, ${hours.finished} h acabades, ${hours.inProgress} h en curs de ${max} h`}
      >
        {PARTS.map((p) => {
          const v = hours[p.key];
          if (v <= 0) return null;
          return <div key={p.key} className={`${p.className} h-full border-r-2 border-white last:border-r-0 dark:border-slate-900`} style={{ width: `${(v / max) * 100}%` }} title={`${p.label}: ${v} h`} />;
        })}
      </div>
      {showLegend && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          {PARTS.map((p) => (
            <li key={p.key} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-sm ${p.className}`} aria-hidden />
              {p.label} <span className="tabular-nums font-medium text-slate-800 dark:text-slate-200">{fmt(hours[p.key])} h</span>
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 dark:bg-slate-700" aria-hidden />
            Pendent <span className="tabular-nums font-medium text-slate-800 dark:text-slate-200">{fmt(hours.pending)} h</span>
          </li>
        </ul>
      )}
    </div>
  );
}
