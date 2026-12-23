import { useMemo, useState } from 'react';
import { BookOpen, CircleCheck, CircleMinus, CircleX, NotebookPen, RotateCcw, Settings2, Target } from 'lucide-react';
import type { TestResultSummary } from '../../types';
import type { TestSession } from '../../store/useTestStore';
import { CaseStatement } from './CaseStatement';
import { useTestStore } from '../../store/useTestStore';
import { useStartTest } from '../../hooks/useStartTest';
import { navigate } from '../../hooks/useHashRoute';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Segmented } from '../../components/ui/Segmented';
import { TopicTag } from '../../components/ui/TopicTag';
import { SCORING } from '../../lib/scoring';
import { cn, fmt, formatDuration, round } from '../../lib/utils';

type ReviewFilter = 'tots' | 'errors' | 'blanc' | 'encerts';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function TestResults({ session }: { session: TestSession }) {
  const results = session.results!;
  const { exercise, mode, penalty } = session.config;
  const discard = useTestStore((s) => s.discard);
  const { startCases, startFullExam, startWithConfig, startWithQuestions } = useStartTest();
  const [filter, setFilter] = useState<ReviewFilter>(results.some((r) => r.wrong > 0) ? 'errors' : 'tots');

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
  const countOf = (status: ReviewFilter) => items.filter((it) => it.status === status).length;
  const examScore = results.reduce((a, r) => a + r.score50, 0);
  const examApte = results.every((r) => r.apte);

  const repeat = () => {
    if (exercise === 'prova') startFullExam();
    else if (exercise === 'suposits') startCases([...new Set(session.questions.flatMap((q) => q.caseId ?? []))], mode);
    else startWithConfig({ ...session.config });
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {exercise === 'prova' ? 'Resultat de la prova completa' : exercise === 'suposits' ? 'Resultat dels supòsits' : 'Resultats del test'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'examen' ? 'Mode examen' : 'Mode pràctica'} · {items.length} preguntes · penalització {penalty === 0 ? '0' : `−${fmt(penalty)}`} ·{' '}
            {formatDuration(results[0].durationSec)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={Settings2} onClick={discard}>
            Tancar
          </Button>
          <Button variant="secondary" icon={RotateCcw} onClick={repeat}>
            {exercise === 'prova' ? 'Fer-ne una altra' : exercise === 'suposits' ? 'Repetir' : 'Repetir configuració'}
          </Button>
          {wrongQuestions.length > 0 && (
            <Button icon={Target} onClick={() => startWithQuestions(wrongQuestions, { ...session.config, mode: 'practica', source: 'tots' })}>
              Practicar les {wrongQuestions.length} no encertades
            </Button>
          )}
        </div>
      </div>

      {exercise === 'prova' && (
        <p className="mb-4 flex flex-wrap items-baseline gap-x-3 text-lg text-slate-700 dark:text-slate-300">
          <strong className={cn('text-3xl', examApte ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>{examApte ? 'Apte' : 'Eliminat'}</strong>
          <span className="tabular-nums">
            <strong className="text-slate-900 dark:text-white">{fmt(examScore)}</strong> / 100
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-400">Cal un mínim de {SCORING.exerciseMin} punts a cada exercici.</span>
        </p>
      )}
      <div className={cn('grid gap-4', results.length > 1 && 'lg:grid-cols-2')}>
        {results.map((r) => (
          <ResultCard key={r.id} result={r} title={r.exercise === 'suposits' ? 'Exercici 2: supòsits' : 'Exercici 1: test'} />
        ))}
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
              { value: 'errors', label: `Errors (${countOf('errors')})` },
              { value: 'blanc', label: `En blanc (${countOf('blanc')})` },
              { value: 'encerts', label: `Encerts (${countOf('encerts')})` },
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
                {q.caseId && <CaseStatement caseId={q.caseId} className="mb-3" />}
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

/** Nota d'un exercici sobre 50. */
function ResultCard({ result, title }: { result: TestResultSummary; title: string }) {
  const net = result.correct - result.wrong * result.penalty;
  // La nota no baixa de 0, així que els errors no poden restar més del que s'havia guanyat
  const lost = round((result.correct / result.total) * SCORING.exerciseMax - result.score50, 2);
  return (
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
          <div className="text-sm font-medium text-slate-600 dark:text-slate-400">{title}</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-5xl font-bold tabular-nums text-slate-900 dark:text-white">{fmt(result.score50)}</span>
            <span className="text-xl text-slate-500 dark:text-slate-400">/ 50</span>
          </div>
        </div>
        <span className={cn('inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-base font-bold text-white', result.apte ? 'bg-emerald-700' : 'bg-rose-600')}>
          {result.apte ? <CircleCheck className="h-5 w-5" aria-hidden /> : <CircleX className="h-5 w-5" aria-hidden />}
          {result.apte ? 'Apte' : 'Eliminat'}
        </span>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        <Stat icon={CircleCheck} label="Encerts" value={result.correct} tone="text-emerald-600 dark:text-emerald-400" />
        <Stat icon={CircleX} label="Errors" value={result.wrong} tone="text-rose-600 dark:text-rose-400" />
        <Stat icon={CircleMinus} label="En blanc" value={result.blank} tone="text-slate-500 dark:text-slate-400" />
      </dl>
      <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
        {result.correct} encerts − {result.wrong} errors × {fmt(result.penalty)} = {fmt(net)} punts nets sobre {result.total}.
        {lost > 0 && ` Els errors t'han restat ${fmt(lost)} punts sobre 50.`}
      </p>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tone }: { icon: typeof CircleX; label: string; value: string | number; tone: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
        <Icon className={cn('h-4 w-4', tone)} aria-hidden /> {label}
      </dt>
      <dd className="mt-0.5 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</dd>
    </div>
  );
}

function StatusPill({ tone, icon: Icon, text }: { tone: 'emerald' | 'rose' | 'slate'; icon: typeof CircleX; text: string }) {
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
