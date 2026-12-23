import type { ReactNode } from 'react';
import {
  ArrowRight,
  Award,
  BriefcaseMedical,
  CalendarCheck,
  ChartBar,
  CircleCheck,
  CircleX,
  Clock,
  Flame,
  Gauge,
  Layers,
  NotebookPen,
  Play,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { TopicTag } from '../components/ui/TopicTag';
import { HoursBar } from '../components/HoursBar';
import { ScoreChart } from '../components/ScoreChart';
import { TaskActions } from '../components/TaskActions';
import { useAllFlashcards, useCasesAverage, useCourseHours, useFailedQuestions, usePlanProgress, useRecentTestAverage, useScore, useTopicPerformance } from '../store/selectors';
import { useStudyStore } from '../store/useStudyStore';
import { useStartTest } from '../hooks/useStartTest';
import { navigate } from '../hooks/useHashRoute';
import { CASES, STUDY_PLAN, TOPIC_MAP } from '../lib/data';
import { SCORING, trainingPoints } from '../lib/scoring';
import { cn, fmt, formatDate } from '../lib/utils';

export function DashboardView() {
  const plan = usePlanProgress();
  const cases = useCasesAverage();
  const hours = useCourseHours();
  const tests = useRecentTestAverage();
  const testsPass = (tests.avg ?? 0) >= SCORING.exerciseMin;
  const score = useScore();
  const failed = useFailedQuestions();
  const flashcards = useAllFlashcards();
  const fcStats = useStudyStore((s) => s.flashcardStats);
  const history = useStudyStore((s) => s.testHistory);
  const completed = useStudyStore((s) => s.completedTasks);
  const toggleTask = useStudyStore((s) => s.toggleTask);
  const performance = useTopicPerformance();
  const { startWithConfig, startTask } = useStartTest();

  const learnedCards = flashcards.filter((c) => fcStats[c.id]?.status === 'apresa').length;
  const recent = history.slice(0, 5);

  const next = plan.next;
  const nextWeek = next
    ? STUDY_PLAN.months.find((m) => m.month === next.month)?.weeks.find((w) => w.week === next.week)
    : undefined;

  const weakest = performance
    .filter((p) => p.attempts > 0 && p.accuracy !== null)
    .sort((a, b) => (a.accuracy ?? 0) - (b.accuracy ?? 0))
    .slice(0, 5);

  const quickTest = () => startWithConfig({ source: 'tots', block: 'tots', topicIds: [], count: 10, mode: 'practica' });

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
          {next ? `Mes ${next.month} · Setmana ${next.week} de 24` : 'Pla completat'}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">Tauler d'estudi</h1>
        <p className="mt-1 text-sm text-slate-500 sm:text-base dark:text-slate-400">
          Oposicions ICS · C1-158 Tècnic/a especialista de grau superior no sanitari en informàtica
        </p>
      </div>

      {/* Accessos ràpids */}
      <div className="mb-6 grid gap-3 md:grid-cols-3">
        <QuickAction
          icon={NotebookPen}
          tone="rose"
          title="Repassar errors habituals"
          text={failed.length > 0 ? `${failed.length} preguntes fallades pendents` : 'Encara no tens errors registrats'}
          onClick={() => navigate('errors')}
        />
        <QuickAction icon={Zap} tone="indigo" title="Fer test ràpid" text="10 preguntes de tot el temari, mode pràctica" onClick={quickTest} />
        <QuickAction
          icon={CalendarCheck}
          tone="emerald"
          title="Següent sessió del pla"
          text={next ? next.task.label : 'Has completat totes les sessions!'}
          onClick={() => (next ? startTask(next.task) : navigate('plan'))}
        />
      </div>

      {/* Indicadors */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile className="sm:max-xl:col-span-2" icon={CalendarCheck} label="Progrés del pla" value={`${plan.pct}%`} detail={`${plan.done} de ${plan.total} sessions · ${plan.weeksCompleted}/24 setmanes`}>
          <ProgressBar value={plan.done} max={plan.total} size="sm" label="Progrés global del pla" />
        </StatTile>
        <StatTile
          icon={BriefcaseMedical}
          label="Supòsits pràctics"
          value={cases.avg === null ? '–' : fmt(cases.avg)}
          suffix="/ 50"
          detail={`${cases.count} de ${CASES.length} supòsits fets`}
        >
          <ProgressBar value={cases.count} max={CASES.length} size="sm" label="Supòsits fets" />
        </StatTile>
        <StatTile
          icon={Award}
          label="Formació continuada"
          value={`${hours.done} h`}
          suffix={`/ ${SCORING.trainingMaxHours} h`}
          detail={`${hours.coursesDone}/${hours.coursesTotal} cursos · ${fmt(trainingPoints(hours.done))} pts`}
        >
          <HoursBar hours={hours} showLegend={false} />
        </StatTile>
        <StatTile
          icon={Gauge}
          label="Puntuació estimada"
          value={tests.avg === null ? '–' : fmt(tests.avg)}
          suffix="/ 50"
          detail={
            tests.avg === null ? (
              'Encara no has fet cap test'
            ) : (
              <span className={cn('inline-flex items-center gap-1 font-medium', testsPass ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>
                {testsPass ? <CircleCheck className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <CircleX className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                {tests.count === 1 ? 'Nota del teu últim test' : `Mitjana dels teus últims ${tests.count} tests`}
              </span>
            )
          }
        >
          <ProgressBar value={tests.avg ?? 0} max={SCORING.exerciseMax} size="sm" tone={testsPass ? 'emerald' : 'rose'} label="Mitjana dels últims tests sobre 50" />
        </StatTile>
        <StatTile
          icon={Layers}
          label="Flashcards apreses"
          value={String(learnedCards)}
          suffix={`/ ${flashcards.length}`}
          detail={`${failed.length} errors pendents al document`}
        >
          <ProgressBar value={learnedCards} max={Math.max(1, flashcards.length)} tone="emerald" size="sm" label="Flashcards apreses" />
        </StatTile>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Puntuació */}
        <Card
          title="Resum de puntuació (150 punts)"
          subtitle="Segons els valors del simulador i els cursos del pla"
          icon={ChartBar}
          actions={
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('simulator')}>
              Simulador
            </Button>
          }
        >
          <ScoreChart score={score} compact />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <BreakdownBox
              title="Examen"
              total={`${fmt(score.exam)} / 100`}
              rows={[
                ['Exercici 1 (mín. 25)', `${fmt(score.ex1)} / 50`, score.ex1Apte],
                ['Exercici 2 (mín. 25)', `${fmt(score.ex2)} / 50`, score.ex2Apte],
              ]}
            />
            <BreakdownBox
              title="Mèrits"
              total={`${fmt(score.merits)} / 50`}
              rows={[
                ['Experiència', `${fmt(score.experience)} / 30`],
                [`Formació (${fmt(score.trainingHours)} h)`, `${fmt(score.training)} / 13`],
                ['Català C1', `${fmt(score.catalan)} / 1`],
                ['ACTIC', `${fmt(score.actic)} / 1`],
                ['Superació sense plaça', `${fmt(score.others)} / 5`],
              ]}
            />
          </div>
        </Card>

        {/* Següent sessió */}
        <Card
          title="Aquesta setmana"
          subtitle={nextWeek ? `S${nextWeek.week} · ${nextWeek.focus}` : 'Pla completat'}
          icon={CalendarCheck}
          actions={
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('plan')}>
              Pla
            </Button>
          }
        >
          {nextWeek ? (
            <ul className="space-y-2">
              {nextWeek.tasks.map((t) => {
                const done = !!completed[t.id];
                const isNext = next?.task.id === t.id;
                return (
                  <li
                    key={t.id}
                    className={cn(
                      'rounded-xl border p-3',
                      isNext ? 'border-indigo-300 bg-indigo-50/60 dark:border-indigo-500/40 dark:bg-indigo-500/10' : 'border-slate-200 dark:border-slate-800',
                    )}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => toggleTask(t.id)}
                        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-emerald-600"
                      />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm', done ? 'text-slate-500 line-through' : 'text-slate-800 dark:text-slate-200')}>{t.label}</span>
                        <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock className="h-3 w-3" aria-hidden /> {t.hours} h
                        </span>
                      </span>
                    </label>
                    {isNext && (
                      <TaskActions task={t} label="Començar aquesta sessió" variant="primary" className="mt-2 ml-8" />
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">Has completat les 24 setmanes. Molta sort a l'examen! 🎓</p>
          )}
        </Card>

        {/* Temes més febles */}
        <Card title="Temes amb menys encerts" icon={Flame}>
          {weakest.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Fes alguns tests per veure el teu rendiment per tema.</p>
          ) : (
            <ul className="space-y-3">
              {weakest.map((p) => (
                <li key={p.topicId}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <TopicTag id={p.topicId} />
                      <span className="truncate text-slate-700 dark:text-slate-300">{TOPIC_MAP[p.topicId]?.title}</span>
                    </span>
                    <span className="shrink-0 tabular-nums font-semibold text-slate-900 dark:text-white">{p.accuracy}%</span>
                  </div>
                  <ProgressBar
                    value={p.accuracy ?? 0}
                    max={100}
                    size="xs"
                    tone={(p.accuracy ?? 0) >= 70 ? 'emerald' : (p.accuracy ?? 0) >= 50 ? 'amber' : 'rose'}
                    label={`Encerts ${p.topicId}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Últims tests */}
        <Card
          title="Últims tests"
          icon={Play}
          actions={
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('test')}>
              Tests
            </Button>
          }
          bodyClassName="p-0"
        >
          {recent.length === 0 ? (
            <p className="p-5 text-sm text-slate-500 dark:text-slate-400">Encara no has fet cap test.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {recent.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div>
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {h.exercise === 'suposits' ? 'Supòsits' : h.mode === 'examen' ? 'Examen' : 'Pràctica'} · {h.correct}/{h.total} encerts
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{formatDate(h.date)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{fmt(h.score50)}/50</span>
                    {h.apte ? (
                      <CircleCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-label="Apte" />
                    ) : (
                      <CircleX className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-label="Eliminat" />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

const QUICK_TONES = {
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
};

function QuickAction({
  icon: Icon,
  tone,
  title,
  text,
  onClick,
}: {
  icon: LucideIcon;
  tone: keyof typeof QUICK_TONES;
  title: string;
  text: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
    >
      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-xl', QUICK_TONES[tone])}>
        <Icon className="h-6 w-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-slate-500 dark:text-slate-400">{text}</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500 dark:text-slate-600" aria-hidden />
    </button>
  );
}

function StatTile({
  icon: Icon,
  label,
  value,
  suffix,
  detail,
  children,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  suffix?: string;
  detail?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900', className)}>
      <div className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400">
        <Icon className="h-4 w-4" aria-hidden /> {label}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</span>
        {suffix && <span className="text-sm text-slate-500 dark:text-slate-400">{suffix}</span>}
      </div>
      {children && <div className="mt-3">{children}</div>}
      {detail && <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">{detail}</div>}
    </div>
  );
}

function BreakdownBox({ title, total, rows }: { title: string; total: string; rows: [string, string, boolean?][] }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</span>
        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">{total}</span>
      </div>
      <dl className="space-y-1 text-xs">
        {rows.map(([k, v, ok]) => (
          <div key={k} className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
              {ok === true && <CircleCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400" aria-label="Apte" />}
              {ok === false && <CircleX className="h-3 w-3 text-rose-600 dark:text-rose-400" aria-label="Per sota del mínim" />}
              {k}
            </dt>
            <dd className="tabular-nums font-medium text-slate-800 dark:text-slate-200">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
