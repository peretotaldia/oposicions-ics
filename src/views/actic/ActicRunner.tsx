import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleCheck, CircleX, Flag, Lightbulb, RotateCcw, Timer, X } from 'lucide-react';
import type { ActicExamResult } from '../../types/actic';
import { AREAS, AREA_IDS, EXAM, LEVELS, TYPE_INFO, areaOf, isAnswered, isComplete, scoreItem } from '../../lib/actic';
import { sessionEntries, useActicSession, type ActicSession } from '../../store/useActicSession';
import { cn, fmt, formatDuration } from '../../lib/utils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ActicItemView } from './ActicItemView';

function scoreTone(fraction: number): 'ok' | 'part' | 'ko' {
  return fraction >= 0.999 ? 'ok' : fraction > 0 ? 'part' : 'ko';
}

const FEEDBACK = {
  ok: { title: 'Correcte', box: 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/5', text: 'text-emerald-800 dark:text-emerald-300' },
  part: { title: 'Parcialment correcte', box: 'border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/5', text: 'text-amber-800 dark:text-amber-300' },
  ko: { title: 'Incorrecte', box: 'border-rose-200 bg-rose-50/60 dark:border-rose-500/30 dark:bg-rose-500/5', text: 'text-rose-800 dark:text-rose-300' },
};

function Feedback({ fraction, explanation, indicator }: { fraction: number; explanation: string; indicator: string }) {
  const tone = scoreTone(fraction);
  const style = FEEDBACK[tone];
  return (
    <div className={cn('mt-6 rounded-xl border p-4', style.box)} role="status">
      <p className={cn('mb-1.5 flex items-center gap-2 text-sm font-semibold', style.text)}>
        {tone === 'ko' ? <CircleX className="h-4 w-4" aria-hidden /> : <CircleCheck className="h-4 w-4" aria-hidden />}
        {style.title}
        {tone === 'part' && ` (${Math.round(fraction * 100)} %)`}
      </p>
      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{explanation}</p>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Indicador oficial {indicator}</p>
    </div>
  );
}

function Countdown({ deadline, onEnd }: { deadline: number; onEnd: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, (deadline - now) / 1000);
  useEffect(() => {
    if (left <= 0) onEnd();
  }, [left, onEnd]);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold tabular-nums',
        left <= 300
          ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
          : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
      )}
    >
      <Timer className="h-4 w-4" aria-hidden /> {formatDuration(left)}
    </span>
  );
}

export function ActicRunner({ session }: { session: ActicSession }) {
  const { setAnswer, check, goTo, finish, discard } = useActicSession();
  const [confirm, setConfirm] = useState<'finish' | 'discard' | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const exam = session.mode === 'simulacre';
  const entries = useMemo(() => sessionEntries(session), [session]);
  const i = session.current;
  const { item, view, answer, fraction } = entries[i];
  const total = entries.length;
  const checked = session.checked[i];
  const doneCount = exam ? session.answers.filter(isAnswered).length : session.checked.filter(Boolean).length;
  const last = i === total - 1;

  const go = (index: number) => {
    goTo(index);
    setConfirm(null);
    topRef.current?.scrollIntoView({ block: 'start' });
  };

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={exam ? 'violet' : 'indigo'}>{exam ? 'Simulacre' : 'Pràctica'}</Badge>
          <Badge>Nivell {LEVELS[session.level].label.toLowerCase()}</Badge>
        </div>
        <div className="flex items-center gap-2">
          {session.deadline && <Countdown deadline={session.deadline} onEnd={finish} />}
          <Button variant="ghost" size="sm" icon={X} onClick={() => setConfirm('discard')}>
            Abandonar
          </Button>
        </div>
      </div>

      {confirm && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10" role="alertdialog" aria-label="Confirmació">
          <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
            {confirm === 'discard'
              ? exam
                ? 'Si abandones, el simulacre no es corregirà ni es desarà.'
                : 'Vols deixar la pràctica? Les activitats ja corregides queden desades.'
              : doneCount < total
                ? `Et queden ${total - doneCount} activitats sense resposta. Vols lliurar igualment?`
                : 'Vols lliurar el simulacre?'}
          </p>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setConfirm(null)}>
              Continuar
            </Button>
            <Button size="sm" variant={confirm === 'discard' ? 'danger' : 'primary'} onClick={confirm === 'discard' ? discard : finish}>
              {confirm === 'discard' ? 'Abandonar' : 'Lliurar'}
            </Button>
          </div>
        </div>
      )}

      <div className="mb-2 flex items-center justify-between text-sm text-slate-600 dark:text-slate-400">
        <span>
          Activitat <strong className="text-slate-900 dark:text-white">{i + 1}</strong> de {total}
        </span>
        <span>
          {doneCount} {exam ? 'respostes' : 'corregides'}
        </span>
      </div>
      <ProgressBar value={doneCount} max={total} size="xs" label="Progrés" className="mb-6" />

      <div className={cn('grid gap-6', exam && 'lg:grid-cols-[1fr_16rem]')}>
        <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge tone="sky">{TYPE_INFO[item.type].label}</Badge>
            <Badge>
              {item.indicator[0]}. {AREAS[areaOf(item)]}
            </Badge>
          </div>
          <h2 className="text-lg font-semibold leading-relaxed text-slate-900 sm:text-xl dark:text-white">{item.text}</h2>
          <p className="mt-1 mb-5 text-sm text-slate-500 dark:text-slate-400">{TYPE_INFO[item.type].hint}</p>

          <ActicItemView key={item.id} item={item} view={view} answer={answer} onChange={setAnswer} revealed={checked} />

          {checked && <Feedback fraction={fraction} explanation={item.explanation} indicator={item.indicator} />}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" icon={ChevronLeft} disabled={i === 0} onClick={() => go(i - 1)}>
              Anterior
            </Button>
            <div className="flex flex-wrap gap-2">
              {!exam && !checked && (
                <>
                  <Button variant="ghost" icon={Lightbulb} onClick={check}>
                    No ho sé
                  </Button>
                  <Button onClick={check} disabled={!isComplete(answer)}>
                    Comprovar
                  </Button>
                </>
              )}
              {(exam || checked) &&
                (last ? (
                  <Button icon={Flag} onClick={() => (exam ? setConfirm('finish') : finish())}>
                    {exam ? 'Lliurar' : 'Veure el resum'}
                  </Button>
                ) : (
                  <Button iconRight={ChevronRight} onClick={() => go(i + 1)}>
                    Següent
                  </Button>
                ))}
            </div>
          </div>
        </article>

        {exam && (
          <aside className="space-y-4">
            <Card title="Activitats" bodyClassName="pt-3">
              <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
                {entries.map((e, k) => {
                  const done = isAnswered(e.answer);
                  return (
                    <button
                      key={e.item.id}
                      type="button"
                      onClick={() => go(k)}
                      aria-current={k === i ? 'true' : undefined}
                      aria-label={`Activitat ${k + 1}${done ? ', amb resposta' : ', sense resposta'}`}
                      className={cn(
                        'h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
                        done
                          ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700',
                        k === i && 'ring-2 ring-indigo-600 dark:ring-indigo-400',
                      )}
                    >
                      {k + 1}
                    </button>
                  );
                })}
              </div>
            </Card>
            <Button className="w-full" variant="secondary" icon={Flag} onClick={() => setConfirm('finish')}>
              Lliurar
            </Button>
          </aside>
        )}
      </div>
    </div>
  );
}

/** Barres per àrea amb la marca del 70 % per aprovar. */
export function AreaScores({ areas }: { areas: ActicExamResult['areas'] }) {
  return (
    <ul className="space-y-3">
      {AREA_IDS.map((a) => {
        const v = areas[a];
        const pass = v >= EXAM.passMark;
        return (
          <li key={a}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-slate-700 dark:text-slate-300">
                {a}. {AREAS[a]}
              </span>
              <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{fmt(v)} %</span>
            </div>
            <div className="relative">
              <ProgressBar value={v} tone={pass ? 'emerald' : 'rose'} label={AREAS[a]} />
              <span className="absolute -top-1 h-4 w-0.5 rounded bg-slate-600 dark:bg-slate-300" style={{ left: `${EXAM.passMark}%` }} aria-hidden />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ActicResults({ session }: { session: ActicSession }) {
  const { discard } = useActicSession();
  const [onlyWrong, setOnlyWrong] = useState(true);
  const entries = useMemo(() => sessionEntries(session), [session]);
  const result = session.result;
  const graded = entries.map((e, i) => ({ ...e, n: i + 1 })).filter((e) => result || session.checked[e.n - 1]);
  const right = graded.filter((e) => scoreTone(e.fraction) === 'ok').length;
  const list = onlyWrong ? graded.filter((e) => scoreTone(e.fraction) !== 'ok') : graded;

  return (
    <div className="space-y-6">
      {result ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <Card>
            <p className="text-sm text-slate-500 dark:text-slate-400">Resultat del simulacre, nivell {LEVELS[result.level].label.toLowerCase()}</p>
            <p className={cn('mt-2 text-4xl font-bold', result.apte ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>
              {result.apte ? 'Apte' : 'No apte'}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{fmt(result.score)} %</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Cal un {EXAM.passMark} % per aprovar</p>
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
              {right} de {result.total} activitats perfectes, en {formatDuration(result.durationSec)}.
            </p>
            <Button className="mt-5" icon={RotateCcw} onClick={discard}>
              Tancar i tornar
            </Button>
          </Card>
          <Card title="Resultat per àrees" subtitle="La marca vertical és el 70 % que cal en el conjunt de la prova.">
            <AreaScores areas={result.areas} />
          </Card>
        </div>
      ) : (
        <Card title="Resum de la pràctica">
          <p className="text-slate-700 dark:text-slate-300">
            {right} de {graded.length} activitats perfectes. Les que has fallat queden a la font «Fallades» fins que les resolguis bé.
          </p>
          <Button className="mt-4" icon={RotateCcw} onClick={discard}>
            Nova pràctica
          </Button>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{onlyWrong ? 'Activitats per repassar' : 'Totes les activitats'}</h2>
        <Button variant="secondary" size="sm" onClick={() => setOnlyWrong(!onlyWrong)}>
          {onlyWrong ? 'Veure-les totes' : 'Veure només les fallades'}
        </Button>
      </div>
      {list.length === 0 && <p className="text-slate-600 dark:text-slate-400">Cap error. Molt bé!</p>}
      {list.map((e) => (
        <Card key={e.item.id}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge>{e.n}</Badge>
            <Badge tone="sky">{TYPE_INFO[e.item.type].label}</Badge>
            {result && !isAnswered(e.answer) && <Badge tone="amber">Sense resposta</Badge>}
          </div>
          <h3 className="mb-4 font-semibold text-slate-900 dark:text-white">{e.item.text}</h3>
          <ActicItemView item={e.item} view={e.view} answer={e.answer} onChange={() => undefined} revealed />
          <Feedback fraction={scoreItem(e.item, e.answer)} explanation={e.item.explanation} indicator={e.item.indicator} />
        </Card>
      ))}
    </div>
  );
}
