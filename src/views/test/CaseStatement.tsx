import { ChevronDown } from 'lucide-react';
import { CASE_MAP } from '../../lib/data';
import { cn } from '../../lib/utils';

/** Enunciat d'un supòsit, plegable, per tenir-lo a la vista mentre se'n responen les preguntes. */
export function CaseStatement({ caseId, open = false, className }: { caseId: string; open?: boolean; className?: string }) {
  const item = CASE_MAP[caseId];
  if (!item) return null;
  return (
    <details open={open} className={cn('group rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/50', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl p-4 text-sm font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-slate-200 [&::-webkit-details-marker]:hidden">
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden />
        <span className="flex-1">
          Supòsit {item.id}: {item.title}
        </span>
      </summary>
      <p className="px-4 pb-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{item.context}</p>
    </details>
  );
}
