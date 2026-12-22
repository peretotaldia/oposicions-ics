import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  FileText,
  Pause,
  Play,
  RotateCcw,
  SquareCheckBig,
  Square,
} from 'lucide-react';
import type { CaseAttempt, PracticalCase } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { TopicTag } from '../components/ui/TopicTag';
import { ProgressBar } from '../components/ui/ProgressBar';
import { CASES } from '../lib/data';
import { caseScore50, caseTaskPoints, SCORING } from '../lib/scoring';
import { useCasesAverage } from '../store/selectors';
import { useStudyStore } from '../store/useStudyStore';
import { cn, fmt, formatDate, formatDuration } from '../lib/utils';

function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function CasesView() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = CASES.find((c) => c.id === selectedId) ?? null;

  if (selected) return <CaseDetail key={selected.id} item={selected} onBack={() => setSelectedId(null)} />;
  return <CaseList onOpen={setSelectedId} />;
}

function CaseList({ onOpen }: { onOpen: (id: string) => void }) {
  const attempts = useStudyStore((s) => s.caseAttempts);
  const { avg, count } = useCasesAverage();

  return (
    <div>
      <PageHeader
        title="Supòsits pràctics"
        description="L'exercici 2 consisteix en un o més supòsits pràctics del temari específic: val 50 punts, cal un mínim de 25 i és eliminatori. Respon per escrit com si fos l'examen, mostra la solució model i marca els punts clau que has cobert."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Supòsits disponibles" value={String(CASES.length)} />
        <Stat label="Autoavaluats" value={`${count} / ${CASES.length}`} />
        <Stat
          label="Mitjana autoavaluada"
          value={avg === null ? '—' : `${fmt(avg)} / 50`}
          tone={avg === null ? undefined : avg >= SCORING.exerciseMin ? 'ok' : 'ko'}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {CASES.map((c) => {
          const a = attempts[c.id];
          const answered = c.tasks.filter((t) => (a?.answers[t.id] ?? '').trim()).length;
          const score = a?.revealed ? caseScore50(c, a) : null;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpen(c.id)}
              className="group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{c.id}</span>
                {score !== null ? (
                  <Badge tone={score >= SCORING.exerciseMin ? 'emerald' : 'rose'}>{fmt(score)} / 50</Badge>
                ) : answered > 0 ? (
                  <Badge tone="amber">En curs · {answered}/{c.tasks.length}</Badge>
                ) : (
                  <Badge tone="slate">Pendent</Badge>
                )}
              </div>
              <h2 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">
                {c.title}
              </h2>
              <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                {c.topicIds.map((id) => (
                  <TopicTag key={id} id={id} />
                ))}
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" aria-hidden /> {c.minutes} min
                </span>
                <span>· {c.tasks.length} apartats</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'ko' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div
        className={cn(
          'mt-1 text-2xl font-bold tabular-nums',
          tone === 'ok' && 'text-emerald-700 dark:text-emerald-400',
          tone === 'ko' && 'text-rose-700 dark:text-rose-400',
          !tone && 'text-slate-900 dark:text-white',
        )}
      >
        {value}
      </div>
    </div>
  );
}

function useCountdown(totalSec: number) {
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  return { remaining: totalSec - elapsed, running, toggle: () => setRunning((r) => !r) };
}

function CaseDetail({ item, onBack }: { item: PracticalCase; onBack: () => void }) {
  const attempt = useStudyStore((s) => s.caseAttempts[item.id]) as CaseAttempt | undefined;
  const { setCaseAnswer, toggleCaseCheck, revealCase, resetCase } = useStudyStore.getState();
  const timer = useCountdown(item.minutes * 60);
  const revealed = attempt?.revealed ?? false;
  const maxPoints = item.tasks.reduce((a, t) => a + t.points, 0);
  const score = caseScore50(item, attempt);

  const reveal = () => {
    const empty = item.tasks.filter((t) => !(attempt?.answers[t.id] ?? '').trim()).length;
    if (empty > 0 && !window.confirm(`Tens ${empty} apartat(s) sense resposta. Vols veure la solució igualment?`)) return;
    revealCase(item.id);
    if (timer.running) timer.toggle();
  };

  const reset = () => {
    if (window.confirm('Vols esborrar les respostes i l\'autoavaluació d\'aquest supòsit?')) resetCase(item.id);
  };

  return (
    <div>
      <div className="mb-4">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={onBack}>
          Tots els supòsits
        </Button>
      </div>
      <PageHeader
        title={item.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{item.id}</span>
            {item.topicIds.map((id) => (
              <TopicTag key={id} id={id} withTitle />
            ))}
          </span>
        }
        actions={
          <>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-semibold tabular-nums',
                timer.remaining < 0
                  ? 'border-rose-300 text-rose-700 dark:border-rose-500/40 dark:text-rose-300'
                  : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200',
              )}
              aria-live="off"
            >
              <Clock className="h-4 w-4" aria-hidden />
              {timer.remaining < 0 ? `+${formatDuration(-timer.remaining)}` : formatDuration(timer.remaining)}
            </span>
            <Button variant="secondary" size="sm" icon={timer.running ? Pause : Play} onClick={timer.toggle}>
              {timer.running ? 'Pausa' : 'Cronòmetre'}
            </Button>
          </>
        }
      />

      <Card title="Enunciat" icon={FileText} className="mb-6">
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{item.context}</p>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Temps orientatiu: {item.minutes} min · {maxPoints} punts en total (escalats a 50).
          {attempt?.updatedAt && <> · Últim canvi: {formatDate(attempt.updatedAt)}</>}
        </p>
      </Card>

      <ol className="space-y-6">
        {item.tasks.map((t, idx) => {
          const text = attempt?.answers[t.id] ?? '';
          const checks = attempt?.checks[t.id];
          const got = caseTaskPoints(t.points, checks, t.keyPoints.length);
          return (
            <li key={t.id}>
              <Card
                title={
                  <span>
                    {String.fromCharCode(97 + idx)}) {t.prompt}
                  </span>
                }
                actions={
                  revealed ? (
                    <Badge tone={got >= t.points / 2 ? 'emerald' : 'rose'}>
                      {fmt(got)} / {t.points} pts
                    </Badge>
                  ) : (
                    <Badge tone="slate">{t.points} pts</Badge>
                  )
                }
              >
                <label htmlFor={`ans-${item.id}-${t.id}`} className="sr-only">
                  Resposta de l'apartat {String.fromCharCode(97 + idx)}
                </label>
                <textarea
                  id={`ans-${item.id}-${t.id}`}
                  value={text}
                  onChange={(e) => setCaseAnswer(item.id, t.id, e.target.value)}
                  rows={revealed ? 5 : 8}
                  placeholder="Escriu aquí la teva resposta, com a l'examen…"
                  className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <div className="mt-1 text-right text-xs text-slate-400">{wordCount(text)} paraules</div>

                {revealed && (
                  <div className="mt-4 grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/5">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                        <BookOpenCheck className="h-4 w-4" aria-hidden /> Solució model
                      </div>
                      <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                        {t.modelAnswer}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Autoavaluació: marca el que has inclòs
                      </div>
                      <ul className="space-y-1.5">
                        {t.keyPoints.map((kp, i) => {
                          const on = checks?.[i] ?? false;
                          const Icon = on ? SquareCheckBig : Square;
                          return (
                            <li key={i}>
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={on}
                                onClick={() => toggleCaseCheck(item.id, t.id, i, t.keyPoints.length)}
                                className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                <Icon
                                  className={cn('mt-0.5 h-4 w-4 shrink-0', on ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400')}
                                  aria-hidden
                                />
                                <span>{kp}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ol>

      <div className="sticky bottom-4 mt-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900/95">
          {revealed ? (
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 text-lg font-bold tabular-nums',
                  score >= SCORING.exerciseMin ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400',
                )}
              >
                {score >= SCORING.exerciseMin ? <CircleCheck className="h-5 w-5" /> : <CircleX className="h-5 w-5" />}
                {fmt(score)} / 50
              </span>
              <ProgressBar
                value={score}
                max={50}
                tone={score >= SCORING.exerciseMin ? 'emerald' : 'rose'}
                className="max-w-xs flex-1"
                label="Nota autoavaluada"
              />
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Les respostes es desen automàticament. Quan acabis, mostra la solució i autoavalua't.
            </p>
          )}
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" icon={RotateCcw} onClick={reset}>
              Reinicia
            </Button>
            {!revealed && (
              <Button icon={Eye} onClick={reveal}>
                Mostra la solució
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
