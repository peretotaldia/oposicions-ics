import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CircleCheck, CircleX, Flag, Send, Timer, X } from 'lucide-react';
import type { TestSession } from '../../store/useTestStore';
import { useTestStore } from '../../store/useTestStore';
import { toast } from '../../store/useToastStore';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { TopicTag } from '../../components/ui/TopicTag';
import { cn, fmt, formatDuration } from '../../lib/utils';
import { computeTestScore } from '../../lib/scoring';
import { CaseStatement } from './CaseStatement';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

export function TestRunner({ session }: { session: TestSession }) {
  const { choose, goTo, toggleFlag, finish, discard } = useTestStore.getState();
  const isExam = session.config.mode === 'examen';
  const now = useNow(true);
  const total = session.questions.length;
  const i = session.current;
  const q = session.questions[i];
  const answer = session.answers[i];
  const checked = session.checked[i];
  const isLast = i === total - 1;
  const answeredCount = session.answers.filter((a) => a !== null).length;
  const topRef = useRef<HTMLDivElement>(null);

  // Temps límit en mode examen: lliurament automàtic
  const remaining = session.deadline ? Math.max(0, Math.round((session.deadline - now) / 1000)) : null;
  const expiredRef = useRef(false);
  useEffect(() => {
    if (remaining === 0 && !expiredRef.current) {
      expiredRef.current = true;
      finish();
      toast("S'ha esgotat el temps. L'examen s'ha lliurat automàticament.", 'info');
    }
  }, [remaining, finish]);

  // Puntuació parcial en mode pràctica
  const practiceStats = (() => {
    let correct = 0;
    let wrong = 0;
    session.questions.forEach((qq, idx) => {
      if (!session.checked[idx]) return;
      if (session.answers[idx] === qq.correctIndex) correct++;
      else wrong++;
    });
    return { correct, wrong };
  })();

  const handleFinish = () => {
    if (isExam) {
      const blanks = total - answeredCount;
      const msg = blanks > 0 ? `Tens ${blanks} pregunta(es) en blanc. Vols lliurar l'examen igualment?` : "Vols lliurar l'examen?";
      if (!window.confirm(msg)) return;
    } else if (answeredCount < total && !window.confirm('Encara queden preguntes sense respondre. Vols acabar el test?')) {
      return;
    }
    finish();
  };

  const handleAbandon = () => {
    if (window.confirm('Vols abandonar aquest test? Les respostes de pràctica ja registrades es mantenen.')) discard();
  };

  const next = () => {
    if (isLast) {
      if (!isExam && answeredCount === total) finish();
      return;
    }
    goTo(i + 1);
  };

  // Desplaça a dalt en canviar de pregunta
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [i]);

  // Dreceres de teclat: 1-4 / A-D per respondre, fletxes i Enter per navegar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toUpperCase();
      const num = Number(key);
      let idx = -1;
      if (num >= 1 && num <= q.options.length) idx = num - 1;
      else if (LETTERS.slice(0, q.options.length).includes(key)) idx = LETTERS.indexOf(key);
      if (idx >= 0) {
        e.preventDefault();
        choose(idx);
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && (isExam || checked))) {
        e.preventDefault();
        next();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goTo(i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const lowTime = remaining !== null && remaining <= 300;

  return (
    <div ref={topRef} className="scroll-mt-24">
      {/* Capçalera del test */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isExam ? 'violet' : 'indigo'}>{isExam ? 'Mode examen' : 'Mode pràctica'}</Badge>
          {session.config.exercise === 'prova' && <Badge tone="indigo">{q.caseId ? 'Exercici 2: supòsits' : 'Exercici 1: test'}</Badge>}
          {session.config.source === 'errors' && <Badge tone="rose">Preguntes fallades</Badge>}
          <Badge tone="slate">Penalització {session.config.penalty === 0 ? '0' : `−${fmt(session.config.penalty)}`}</Badge>
        </div>
        <div className="flex items-center gap-2">
          {remaining !== null ? (
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold tabular-nums',
                lowTime
                  ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
                  : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
              )}
              aria-live="off"
            >
              <Timer className="h-4 w-4" aria-hidden /> {formatDuration(remaining)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-3 rounded-xl bg-slate-100 px-3 py-1.5 text-sm font-medium tabular-nums dark:bg-slate-800">
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <CircleCheck className="h-4 w-4" aria-hidden /> {practiceStats.correct}
              </span>
              <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                <CircleX className="h-4 w-4" aria-hidden /> {practiceStats.wrong}
              </span>
              <span className="text-slate-500 dark:text-slate-400">{formatDuration((now - session.startedAt) / 1000)}</span>
            </span>
          )}
          <Button variant="ghost" size="sm" icon={X} onClick={handleAbandon}>
            Abandonar
          </Button>
        </div>
      </div>

      <div className="mb-2 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
        <span>
          Pregunta <strong className="text-slate-900 dark:text-white">{i + 1}</strong> de {total}
        </span>
        <span>{answeredCount} respostes</span>
      </div>
      <ProgressBar value={answeredCount} max={total} size="xs" label="Progrés del test" className="mb-6" />

      <div className="grid gap-6 lg:grid-cols-[1fr_16rem]">
        {/* Pregunta */}
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between gap-3">
            <TopicTag id={q.topicId} withTitle />
            {isExam && (
              <button
                type="button"
                onClick={toggleFlag}
                aria-pressed={session.flagged[i]}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors',
                  session.flagged[i]
                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                    : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800',
                )}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden /> {session.flagged[i] ? 'Marcada' : 'Marcar per revisar'}
              </button>
            )}
          </div>

          {q.caseId && <CaseStatement key={q.caseId} caseId={q.caseId} open className="mb-5" />}

          <h2 className="text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl dark:text-white">{q.question}</h2>

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Opcions de resposta">
            {q.options.map((opt, idx) => {
              const selected = answer === idx;
              const isCorrect = idx === q.correctIndex;
              let state: 'idle' | 'selected' | 'correct' | 'wrong' | 'dim' = 'idle';
              if (!isExam && checked) {
                if (isCorrect) state = 'correct';
                else if (selected) state = 'wrong';
                else state = 'dim';
              } else if (selected) state = 'selected';
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!isExam && checked}
                  onClick={() => choose(idx)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors sm:text-base',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default',
                    state === 'idle' &&
                      'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:hover:border-indigo-500 dark:hover:bg-indigo-500/5',
                    state === 'selected' && 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500 dark:bg-indigo-500/10',
                    state === 'correct' &&
                      'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 dark:border-emerald-500 dark:bg-emerald-500/10',
                    state === 'wrong' && 'border-rose-500 bg-rose-50 ring-1 ring-rose-500 dark:bg-rose-500/10',
                    state === 'dim' && 'border-slate-200 opacity-60 dark:border-slate-800',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold',
                      state === 'correct'
                        ? 'bg-emerald-600 text-white'
                        : state === 'wrong'
                          ? 'bg-rose-600 text-white'
                          : state === 'selected'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                    )}
                  >
                    {state === 'correct' ? <CircleCheck className="h-4 w-4" /> : state === 'wrong' ? <CircleX className="h-4 w-4" /> : LETTERS[idx]}
                  </span>
                  <span className="pt-0.5 text-slate-800 dark:text-slate-200">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Feedback immediat (pràctica) */}
          {!isExam && checked && (
            <div
              className={cn(
                'mt-6 rounded-xl border p-4',
                answer === q.correctIndex
                  ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/5'
                  : 'border-rose-200 bg-rose-50/60 dark:border-rose-500/30 dark:bg-rose-500/5',
              )}
              role="status"
            >
              <div
                className={cn(
                  'mb-1.5 flex items-center gap-2 text-sm font-semibold',
                  answer === q.correctIndex ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300',
                )}
              >
                {answer === q.correctIndex ? <CircleCheck className="h-4 w-4" /> : <CircleX className="h-4 w-4" />}
                {answer === q.correctIndex ? 'Correcte!' : `Incorrecte. La resposta correcta és la ${LETTERS[q.correctIndex]}.`}
              </div>
              {q.explanation && <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{q.explanation}</p>}
              {q.reference && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden /> {q.reference}
                </p>
              )}
            </div>
          )}

          {/* Navegació */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <Button variant="secondary" icon={ArrowLeft} onClick={() => goTo(i - 1)} disabled={i === 0}>
              Anterior
            </Button>
            <div className="flex flex-wrap gap-2">
              {!isExam && !checked && !isLast && (
                <Button variant="ghost" onClick={() => goTo(i + 1)}>
                  Saltar
                </Button>
              )}
              {isLast || (!isExam && answeredCount === total) ? (
                <Button variant={isExam ? 'primary' : 'success'} icon={Send} onClick={handleFinish}>
                  {isExam ? "Lliurar l'examen" : 'Veure resultats'}
                </Button>
              ) : (
                <Button iconRight={ArrowRight} onClick={next} disabled={!isExam && !checked}>
                  Següent
                </Button>
              )}
            </div>
          </div>
        </article>

        {/* Navegador de preguntes */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">Preguntes</h3>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-5">
            {session.questions.map((qq, idx) => {
              const a = session.answers[idx];
              const done = a !== null;
              const practiceOk = !isExam && session.checked[idx] && a === qq.correctIndex;
              const practiceKo = !isExam && session.checked[idx] && a !== qq.correctIndex;
              return (
                <button
                  key={qq.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Pregunta ${idx + 1}${done ? ', resposta' : ''}${session.flagged[idx] ? ', marcada' : ''}`}
                  aria-current={idx === i ? 'step' : undefined}
                  className={cn(
                    'relative flex h-8 items-center justify-center rounded-lg text-xs font-semibold tabular-nums transition-colors',
                    idx === i && 'ring-2 ring-indigo-500 ring-offset-1 ring-offset-white dark:ring-offset-slate-900',
                    practiceOk
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                      : practiceKo
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                        : done
                          ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
                  )}
                >
                  {idx + 1}
                  {session.config.exercise === 'prova' && qq.caseId && <span className="absolute inset-x-1.5 bottom-1 h-0.5 rounded bg-current opacity-50" />}
                  {session.flagged[idx] && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>
          {isExam && (
            <>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                {session.config.exercise === 'prova'
                  ? 'Les subratllades són dels supòsits. Reparteix-te el temps com vulguis entre els dos exercicis.'
                  : 'La nota surt en lliurar.'}
              </p>
              <Button className="mt-4 w-full" icon={Send} onClick={handleFinish}>
                Lliurar l'examen
              </Button>
            </>
          )}
          {!isExam && (
            <>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Nota actual (sobre les respostes fetes):{' '}
                <strong className="tabular-nums text-slate-700 dark:text-slate-300">
                  {fmt(
                    computeTestScore(
                      practiceStats.correct,
                      practiceStats.wrong,
                      Math.max(1, practiceStats.correct + practiceStats.wrong),
                      session.config.penalty,
                    ).score50,
                  )}
                  /50
                </strong>
              </p>
              <Button variant="secondary" className="mt-4 w-full" onClick={handleFinish} disabled={answeredCount === 0}>
                Acabar ara
              </Button>
            </>
          )}
          <p className="mt-4 hidden text-[11px] leading-relaxed text-slate-400 lg:block dark:text-slate-500">
            Teclat: 1–4 o A–D per respondre · ← → per navegar · Enter per continuar
          </p>
        </aside>
      </div>
    </div>
  );
}
