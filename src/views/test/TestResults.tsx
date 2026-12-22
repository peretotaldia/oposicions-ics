import { useMemo, useState } from 'react';
import { BookOpen, CircleCheck, CircleMinus, CircleX, Clock, NotebookPen, RotateCcw, Settings2, Target } from 'lucide-react';
import type { TestSession } from '../../store/useTestStore';
import { useTestStore } from '../../store/useTestStore';
import { useStartTest } from '../../hooks/useStartTest';
import { navigate } from '../../hooks/useHashRoute';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Segmented } from '../../components/ui/Segmented';
import { TopicTag } from '../../components/ui/TopicTag';
import { SCORING } from '../../lib/scoring';
import { cn, fmt, formatDuration } from '../../lib/utils';

type ReviewFilter = 'tots' | 'errors' | 'blanc' | 'encerts';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function TestResults({ session }: { session: TestSession }) {
  const result = session.result!;
  const discard = useTestStore((s) => s.discard);
  const { startWithConfig, startWithQuestions } = useStartTest();
  const [filter, setFilter] = useState<ReviewFilter>(result.wrong > 0 ? 'errors' : 'tots');

  const items = useMemo(
    () =>
      session.questions.map((q, idx) => {
        const a = session.answers[idx];
        const status: Exclude<ReviewFilter, 'tots'> = a === null ? 'blanc' : a === q.correctIndex ? 'encerts' : 'errors';
        return { q, idx, answer: a, status };
      }),
    [session],
  );

  const visible = filter === 'tots' ? items : items.filter((it) => it.status === filter);
  const wrongQuestions = items.filter((it) => it.status !== 'encerts').map((it) => it.q);
  const net = result.correct - result.wrong * result.penalty;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">Resultats del test</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {result.mode === 'examen' ? 'Mode examen' : 'Mode pràctica'} · {result.total} preguntes · penalització{' '}
            {result.penalty === 0 ? '0' : `−${fmt(result.penalty)}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={Settings2} onClick={discard}>
            Nou test
          </Button>
          <Button variant="secondary" icon={RotateCcw} onClick={() => startWithConfig({ ...session.config })}>
            Repetir configuració
          </Button>
          {wrongQuestions.length > 0 && (
            <Button icon={Target} onClick={() => startWithQuestions(wrongQuestions, { ...session.config, mode: 'practica', source: 'tots' })}>
              Practicar les {wrongQuestions.length} no encertades
            </Button>
          )}
        </div>
      </div>

      {/* Resum de la nota */}
      <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
        <div
          className={cn(
            'rounded-2xl border p-6',
            result.apte
              ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/5'
              : 'border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/5',
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-slate-600 dark:text-slate-400">Puntuació (Exercici sobre 50)</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-5xl font-bold tabular-nums text-slate-900 dark:text-white">{fmt(result.score50)}</span>
                <span className="text-xl text-slate-500 dark:text-slate-400">/ 50</span>
              </div>
              <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Equivalent a <strong className="tabular-nums">{fmt(result.score100)}</strong> / 100
              </div>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-base font-bold',
                result.apte ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white',
              )}
            >
              {result.apte ? <CircleCheck className="h-5 w-5" /> : <CircleX className="h-5 w-5" />}
              {result.apte ? 'Apte' : 'Eliminat'}
            </span>
          </div>
          <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
            Mínim per superar l'exercici: {SCORING.exerciseMin}/50. Càlcul: ({result.correct} encerts − {result.wrong} errors ×{' '}
            {fmt(result.penalty)}) = {fmt(net)} punts nets sobre {result.total}.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Stat icon={CircleCheck} label="Encerts" value={result.correct} tone="text-emerald-600 dark:text-emerald-400" />
          <Stat icon={CircleX} label="Errors" value={result.wrong} tone="text-rose-600 dark:text-rose-400" />
          <Stat icon={CircleMinus} label="En blanc" value={result.blank} tone="text-slate-500 dark:text-slate-400" />
          <Stat icon={Clock} label="Durada" value={formatDuration(result.durationSec)} tone="text-indigo-600 dark:text-indigo-400" />
        </div>
      </div>

      {/* Revisió detallada */}
      <Card
        className="mt-6"
        title="Revisió detallada"
        icon={BookOpen}
        actions={
          <Segmented<ReviewFilter>
            ariaLabel="Filtrar revisió"
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'tots', label: `Totes (${items.length})` },
              { value: 'errors', label: `Errors (${result.wrong})` },
              { value: 'blanc', label: `En blanc (${result.blank})` },
              { value: 'encerts', label: `Encerts (${result.correct})` },
            ]}
          />
        }
      >
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">No hi ha preguntes en aquesta categoria.</p>
        ) : (
          <ol className="space-y-4">
            {visible.map(({ q, idx, answer, status }) => (
              <li
                key={q.id}
                className={cn(
                  'rounded-xl border p-4 sm:p-5',
                  status === 'encerts' && 'border-emerald-200 dark:border-emerald-500/30',
                  status === 'errors' && 'border-rose-200 dark:border-rose-500/30',
                  status === 'blanc' && 'border-slate-200 dark:border-slate-700',
                )}
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">#{idx + 1}</span>
                  <TopicTag id={q.topicId} />
                  {status === 'encerts' && <StatusPill tone="emerald" icon={CircleCheck} text="Correcta" />}
                  {status === 'errors' && <StatusPill tone="rose" icon={CircleX} text="Incorrecta" />}
                  {status === 'blanc' && <StatusPill tone="slate" icon={CircleMinus} text="En blanc" />}
                </div>
                <p className="font-medium text-slate-900 dark:text-white">{q.question}</p>
                <ul className="mt-3 space-y-1.5">
                  {q.options.map((opt, oi) => {
                    const correct = oi === q.correctIndex;
                    const mine = oi === answer;
                    return (
                      <li
                        key={oi}
                        className={cn(
                          'flex items-start gap-2 rounded-lg px-3 py-2 text-sm',
                          correct && 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200',
                          mine && !correct && 'bg-rose-50 text-rose-900 line-through decoration-rose-400 dark:bg-rose-500/10 dark:text-rose-200',
                          !correct && !mine && 'text-slate-600 dark:text-slate-400',
                        )}
                      >
                        <span className="font-semibold">{LETTERS[oi]}.</span>
                        <span className="flex-1">{opt}</span>
                        {correct && <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Correcta" />}
                        {mine && !correct && <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-label="La teva resposta" />}
                      </li>
                    );
                  })}
                </ul>
                {q.explanation && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                    {q.explanation}
                  </p>
                )}
                {q.reference && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden /> {q.reference}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
        <div className="mt-6 flex justify-end">
          <Button variant="ghost" icon={NotebookPen} onClick={() => navigate('errors')}>
            Anar al document d'errors
          </Button>
        </div>
      </Card>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof Clock; label: string; value: string | number; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <Icon className={cn('h-5 w-5', tone)} aria-hidden />
      <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</div>
      <div className="text-xs text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

function StatusPill({ tone, icon: Icon, text }: { tone: 'emerald' | 'rose' | 'slate'; icon: typeof Clock; text: string }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300',
    slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  };
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold', tones[tone])}>
      <Icon className="h-3 w-3" aria-hidden /> {text}
    </span>
  );
}
