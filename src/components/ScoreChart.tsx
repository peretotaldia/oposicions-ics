import { useState } from 'react';
import { CircleCheck, CircleX, Table2, ChartBar } from 'lucide-react';
import type { ScoreBreakdown } from '../lib/scoring';
import { SCORING } from '../lib/scoring';
import { cn, fmt } from '../lib/utils';

type SegmentKey = 'ex1' | 'ex2' | 'experience' | 'training' | 'catalan' | 'actic' | 'others';

/** Ordre fix de la paleta categòrica: el color segueix el concepte, mai la posició. */
export const SEGMENTS: { key: SegmentKey; label: string; color: string; max: number }[] = [
  { key: 'ex1', label: 'Exercici 1', color: 'var(--viz-ex1)', max: SCORING.exerciseMax },
  { key: 'ex2', label: 'Exercici 2', color: 'var(--viz-ex2)', max: SCORING.exerciseMax },
  { key: 'experience', label: 'Experiència', color: 'var(--viz-experience)', max: SCORING.experienceMax },
  { key: 'training', label: 'Formació contínua', color: 'var(--viz-training)', max: SCORING.trainingMaxPoints },
  { key: 'catalan', label: 'Català C1', color: 'var(--viz-catalan)', max: SCORING.catalan },
  { key: 'actic', label: 'ACTIC', color: 'var(--viz-actic)', max: SCORING.actic },
  { key: 'others', label: 'Superació sense plaça', color: 'var(--viz-others)', max: SCORING.othersMax },
];

type Values = Record<SegmentKey, number>;

const OFFICIAL: Values = { ex1: 50, ex2: 50, experience: 30, training: 13, catalan: 1, actic: 1, others: 5 };
const PLAN: Values = { ex1: 50, ex2: 50, experience: 0, training: 13, catalan: 1, actic: 1, others: 0 };

const sum = (v: Values) => SEGMENTS.reduce((acc, s) => acc + v[s.key], 0);
const TICKS = [0, 25, 50, 75, 100, 125, 150];
const [BAND_LO, BAND_HI] = SCORING.targetBand;
const X = (v: number) => (v / SCORING.total) * 100;

interface RowProps {
  label: string;
  sublabel?: string;
  values: Values;
  highlight?: boolean;
}

function BarRow({ label, sublabel, values, highlight }: RowProps) {
  const [hover, setHover] = useState<SegmentKey | null>(null);
  const total = sum(values);
  const visible = SEGMENTS.filter((s) => values[s.key] > 0);
  let cursor = 0;

  return (
    <div className="grid grid-cols-1 items-center gap-x-4 gap-y-1 @lg:grid-cols-[10.5rem_1fr_3.5rem]">
      <div className="flex items-baseline justify-between gap-2 @lg:block">
        <div className={cn('text-sm', highlight ? 'font-semibold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300')}>
          {label}
        </div>
        {sublabel && <div className="text-xs text-slate-500 max-sm:hidden dark:text-slate-400">{sublabel}</div>}
        <div className="text-sm font-semibold tabular-nums text-slate-900 @lg:hidden dark:text-white">{fmt(total)}</div>
      </div>
      <div className="relative h-8" onMouseLeave={() => setHover(null)}>
        {visible.map((s, i) => {
          const left = X(cursor);
          const width = X(values[s.key]);
          cursor += values[s.key];
          const last = i === visible.length - 1;
          return (
            <div
              key={s.key}
              className="absolute inset-y-0"
              style={{ left: `${left}%`, width: `${width}%` }}
              onMouseEnter={() => setHover(s.key)}
              onFocus={() => setHover(s.key)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${s.label}: ${fmt(values[s.key])} punts`}
            >
              <div
                className={cn('h-full transition-opacity', hover && hover !== s.key && 'opacity-40')}
                style={{
                  background: s.color,
                  // 2px de separació amb el color de la superfície entre segments
                  marginRight: last ? 0 : 2,
                  borderTopRightRadius: last ? 4 : 0,
                  borderBottomRightRadius: last ? 4 : 0,
                }}
              />
              {hover === s.key && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-sm align-middle" style={{ background: s.color }} />
                  {s.label}: <strong className="tabular-nums">{fmt(values[s.key])}</strong>
                  <span className="opacity-70"> / {s.max} pts</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="hidden text-right text-sm font-semibold tabular-nums text-slate-900 @lg:block dark:text-white">{fmt(total)}</div>
    </div>
  );
}

interface ScoreChartProps {
  score: ScoreBreakdown;
  /** Només la fila de la simulació (per al tauler). */
  compact?: boolean;
}

export function ScoreChart({ score, compact = false }: ScoreChartProps) {
  const [showTable, setShowTable] = useState(false);
  const mine: Values = {
    ex1: score.ex1,
    ex2: score.ex2,
    experience: score.experience,
    training: score.training,
    catalan: score.catalan,
    actic: score.actic,
    others: score.others,
  };

  const rows: RowProps[] = compact
    ? [{ label: 'La teva simulació', values: mine, highlight: true }]
    : [
        { label: 'Màxim oficial', sublabel: 'Barem complet', values: OFFICIAL },
        { label: 'Sostre del pla', sublabel: 'Examen + 300 h + C1 + ACTIC', values: PLAN },
        { label: 'La teva simulació', values: mine, highlight: true },
      ];

  return (
    // Contenidor amb container queries: el gràfic s'adapta a l'amplada de la targeta, no de la finestra
    <div className="@container">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <ul className="flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Llegenda">
          {SEGMENTS.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />
              {s.label}
            </li>
          ))}
        </ul>
        {!compact && (
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-500/10"
          >
            {showTable ? <ChartBar className="h-3.5 w-3.5" /> : <Table2 className="h-3.5 w-3.5" />}
            {showTable ? 'Veure gràfic' : 'Veure taula'}
          </button>
        )}
      </div>

      {showTable ? (
        <ScoreTable mine={mine} />
      ) : (
        <div className="relative">
          {/* Eix, graella i franja objectiu dins la columna del gràfic */}
          <div className="pointer-events-none absolute inset-x-0 bottom-7 top-6 grid grid-cols-1 @lg:grid-cols-[10.5rem_1fr_3.5rem] @lg:gap-x-4">
            <div className="hidden @lg:block" />
            <div className="relative">
              {TICKS.map((t) => (
                <div key={t} className="absolute inset-y-0 hidden w-px bg-[var(--viz-grid)] @lg:block" style={{ left: `${X(t)}%` }} />
              ))}
              <div
                className="absolute inset-y-0 border-x border-dashed border-[var(--viz-band-edge)] bg-[var(--viz-band)]"
                style={{ left: `${X(BAND_LO)}%`, width: `${X(BAND_HI - BAND_LO)}%` }}
              />
            </div>
          </div>

          <div className="relative space-y-4 pb-7 pt-6">
            <div
              className="pointer-events-none absolute top-0 grid w-full grid-cols-1 @lg:grid-cols-[10.5rem_1fr_3.5rem] @lg:gap-x-4"
              aria-hidden
            >
              <div className="hidden @lg:block" />
              <div className="relative h-5">
                <span
                  className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-emerald-700 dark:text-emerald-400"
                  style={{ left: `${X((BAND_LO + BAND_HI) / 2)}%` }}
                >
                  Objectiu {BAND_LO}–{BAND_HI}
                </span>
              </div>
            </div>
            {rows.map((r) => (
              <BarRow key={r.label} {...r} />
            ))}
            <div className="pointer-events-none absolute bottom-0 grid w-full grid-cols-1 @lg:grid-cols-[10.5rem_1fr_3.5rem] @lg:gap-x-4" aria-hidden>
              <div className="hidden @lg:block" />
              <div className="relative h-5">
                {TICKS.map((t) => (
                  <span
                    key={t}
                    className="absolute -translate-x-1/2 text-[11px] tabular-nums text-slate-500 dark:text-slate-400"
                    style={{ left: `${X(t)}%` }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        {score.apte ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30">
            <CircleCheck className="h-4 w-4" aria-hidden /> Apte
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-semibold text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/30">
            <CircleX className="h-4 w-4" aria-hidden /> Eliminat
          </span>
        )}
        <span className="text-slate-600 dark:text-slate-400">
          {score.apte
            ? 'Superes el mínim de 25 punts a cada exercici.'
            : `Cal un mínim de 25/50 a cada exercici (${!score.ex1Apte ? 'Ex. 1' : ''}${!score.ex1Apte && !score.ex2Apte ? ' i ' : ''}${!score.ex2Apte ? 'Ex. 2' : ''} per sota).`}
        </span>
      </div>
    </div>
  );
}

function ScoreTable({ mine }: { mine: Values }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
            <th className="py-2 pr-3 font-medium">Concepte</th>
            <th className="px-3 py-2 text-right font-medium">Màxim oficial</th>
            <th className="px-3 py-2 text-right font-medium">Sostre del pla</th>
            <th className="py-2 pl-3 text-right font-medium">La teva simulació</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {SEGMENTS.map((s) => (
            <tr key={s.key} className="border-b border-slate-100 dark:border-slate-800">
              <td className="py-2 pr-3">
                <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: s.color }} />
                {s.label}
              </td>
              <td className="px-3 py-2 text-right">{fmt(OFFICIAL[s.key])}</td>
              <td className="px-3 py-2 text-right">{fmt(PLAN[s.key])}</td>
              <td className="py-2 pl-3 text-right font-semibold">{fmt(mine[s.key])}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td className="py-2 pr-3">Total</td>
            <td className="px-3 py-2 text-right">{fmt(sum(OFFICIAL))}</td>
            <td className="px-3 py-2 text-right">{fmt(sum(PLAN))}</td>
            <td className="py-2 pl-3 text-right">{fmt(sum(mine))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
