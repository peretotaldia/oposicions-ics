import { TOPICS } from '../../lib/data';
import type { BlockFilter } from '../../types';
import { cn } from '../../lib/utils';

interface TopicPickerProps {
  block: BlockFilter;
  selected: string[];
  onChange: (ids: string[]) => void;
  /** Comptador opcional per tema (p. ex. preguntes disponibles) */
  counts?: Record<string, number>;
}

/** Selecció múltiple de temes amb xips. Cap seleccionat = tots. */
export function TopicPicker({ block, selected, onChange, counts }: TopicPickerProps) {
  const visible = TOPICS.filter((t) => block === 'tots' || t.block === block);
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {selected.length === 0 ? 'Tots els temes del bloc' : `${selected.length} tema(es) seleccionat(s)`}
        </span>
        {selected.length > 0 && (
          <button type="button" onClick={() => onChange([])} className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Esborrar selecció
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {visible.map((t) => {
          const active = selected.includes(t.id);
          const count = counts?.[t.id];
          return (
            <button
              key={t.id}
              type="button"
              title={`${t.code}: ${t.title}`}
              aria-pressed={active}
              onClick={() => toggle(t.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
                active
                  ? 'border-indigo-500 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300',
              )}
            >
              {t.id}
              {count !== undefined && (
                <span className={cn('tabular-nums', active ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500')}>{count}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
