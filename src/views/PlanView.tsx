import { useState } from 'react';
import { ArrowRight, Award, BadgeCheck, CalendarCheck, Check, ChevronDown, Clock, GraduationCap, Languages } from 'lucide-react';
import type { CourseStatus, StudyMonth, StudyTask, StudyWeek } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Select } from '../components/ui/Select';
import { TopicTag } from '../components/ui/TopicTag';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { HoursBar } from '../components/HoursBar';
import { TaskActions } from '../components/TaskActions';
import { useCourseHours, usePlanProgress } from '../store/selectors';
import { useStudyStore } from '../store/useStudyStore';
import { navigate } from '../hooks/useHashRoute';
import { STUDY_PLAN } from '../lib/data';
import { ACTIC_POINTS, COURSE_STATUS_LABEL, SCORING, trainingPoints } from '../lib/scoring';
import { cn, fmt, formatDate, pct } from '../lib/utils';

const STATUS_TONE: Record<CourseStatus, BadgeTone> = {
  pendent: 'slate',
  en_curs: 'amber',
  acabat: 'sky',
  diploma_rebut: 'emerald',
};

/** El mateix pas «Baixar el certificat» de l'apartat de l'ACTIC. */
const ACTIC_CERTIFICATES = [
  { key: 'mitja:certificat', level: 'mitja', label: 'Mitjà' },
  { key: 'avancat:certificat', level: 'avancat', label: 'Avançat' },
] as const;

const STATUSES: CourseStatus[] = ['pendent', 'en_curs', 'acabat', 'diploma_rebut'];

export function PlanView() {
  const progress = usePlanProgress();
  const nextMonth = progress.next?.month ?? 1;
  const nextWeek = progress.next?.week ?? 1;
  const [openMonths, setOpenMonths] = useState<number[]>([nextMonth]);

  const toggleMonth = (m: number) => setOpenMonths((o) => (o.includes(m) ? o.filter((x) => x !== m) : [...o, m]));

  return (
    <div>
      <PageHeader
        title="Pla de 6 mesos"
        description={`24 setmanes · ${STUDY_PLAN.targetHoursPerWeek} h/setmana · 4 sessions setmanals. Marca les sessions fetes per seguir el progrés.`}
        actions={
          <Button variant="secondary" size="sm" onClick={() => setOpenMonths(openMonths.length === 6 ? [nextMonth] : [1, 2, 3, 4, 5, 6])}>
            {openMonths.length === 6 ? 'Plegar tot' : 'Desplegar tot'}
          </Button>
        }
      />

      <Card className="mb-6" bodyClassName="p-5">
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Progrés global</span>
              <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{progress.pct}%</span>
            </div>
            <ProgressBar value={progress.done} max={progress.total} size="md" label="Progrés global del pla" />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {progress.done} de {progress.total} sessions · {progress.weeksCompleted} de 24 setmanes completes
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
            <Clock className="h-8 w-8 text-indigo-500" aria-hidden />
            <div>
              <div className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {progress.hoursDone} <span className="text-sm font-normal text-slate-500">/ {progress.hoursTotal} h</span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Hores d'estudi del pla</div>
            </div>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        {STUDY_PLAN.months.map((m) => (
          <MonthSection
            key={m.month}
            month={m}
            open={openMonths.includes(m.month)}
            onToggle={() => toggleMonth(m.month)}
            progressPct={progress.byMonth.find((b) => b.month === m.month)?.pct ?? 0}
            defaultWeek={m.month === nextMonth ? nextWeek : m.weeks[0].week}
          />
        ))}
      </div>

      <CoursesSection />
    </div>
  );
}

function MonthSection({
  month,
  open,
  onToggle,
  progressPct,
  defaultWeek,
}: {
  month: StudyMonth;
  open: boolean;
  onToggle: () => void;
  progressPct: number;
  defaultWeek: number;
}) {
  const completed = useStudyStore((s) => s.completedTasks);
  const [openWeeks, setOpenWeeks] = useState<number[]>([defaultWeek]);
  const total = month.weeks.reduce((a, w) => a + w.tasks.length, 0);
  const done = month.weeks.reduce((a, w) => a + w.tasks.filter((t) => completed[t.id]).length, 0);
  const courses = STUDY_PLAN.meritsPlan.courses.filter((c) => c.targetMonth === month.month);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
      >
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold',
            progressPct === 100
              ? 'bg-emerald-600 text-white'
              : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300',
          )}
        >
          {progressPct === 100 ? <Check className="h-5 w-5" /> : month.month}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="truncate text-base font-semibold text-slate-900 dark:text-white">{month.title}</h2>
            <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {done}/{total} · {progressPct}%
            </span>
          </div>
          <ProgressBar value={done} max={total} size="xs" tone={progressPct === 100 ? 'emerald' : 'indigo'} className="mt-2" label={`Progrés del mes ${month.month}`} />
        </div>
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div className="border-t border-slate-100 px-3 pb-3 pt-2 sm:px-5 dark:border-slate-800">
          {courses.length > 0 && (
            <p className="mb-2 mt-1 flex flex-wrap items-center gap-1.5 px-2 text-xs text-slate-500 dark:text-slate-400">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden /> Cursos objectiu aquest mes:
              {courses.map((c) => (
                <span key={c.id} className="font-medium text-slate-700 dark:text-slate-300">
                  {c.id} ({c.hours} h)
                </span>
              ))}
            </p>
          )}
          <div className="space-y-2">
            {month.weeks.map((w) => (
              <WeekSection
                key={w.week}
                week={w}
                open={openWeeks.includes(w.week)}
                onToggle={() => setOpenWeeks((o) => (o.includes(w.week) ? o.filter((x) => x !== w.week) : [...o, w.week]))}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function WeekSection({ week, open, onToggle }: { week: StudyWeek; open: boolean; onToggle: () => void }) {
  const completed = useStudyStore((s) => s.completedTasks);
  const setTasksDone = useStudyStore((s) => s.setTasksDone);
  const done = week.tasks.filter((t) => completed[t.id]).length;
  const all = done === week.tasks.length;

  return (
    <div className="rounded-xl border border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2 px-3 py-2.5">
        <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', !open && '-rotate-90')} aria-hidden />
          <span
            className={cn(
              'shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
              all ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
            )}
          >
            S{week.week}
          </span>
          <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{week.focus}</span>
        </button>
        <span className="shrink-0 text-xs tabular-nums text-slate-500 dark:text-slate-400">
          {done}/{week.tasks.length}
        </span>
        <button
          type="button"
          onClick={() => setTasksDone(week.tasks.map((t) => t.id), !all)}
          className="hidden shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 sm:block dark:text-indigo-400 dark:hover:bg-indigo-500/10"
        >
          {all ? 'Desmarcar' : 'Marcar tota'}
        </button>
      </div>
      {open && (
        <ul className="space-y-1 px-2 pb-2">
          {week.tasks.map((t) => (
            <TaskRow key={t.id} task={t} doneAt={completed[t.id]} />
          ))}
        </ul>
      )}
    </div>
  );
}

function TaskRow({ task, doneAt }: { task: StudyTask; doneAt?: string }) {
  const toggleTask = useStudyStore((s) => s.toggleTask);
  const done = !!doneAt;
  return (
    <li
      className={cn(
        'flex flex-wrap items-start gap-3 rounded-lg px-2 py-2 transition-colors sm:flex-nowrap',
        done ? 'bg-emerald-50/50 dark:bg-emerald-500/5' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40',
      )}
    >
      <label className="flex min-w-0 flex-1 basis-full cursor-pointer items-start gap-3 sm:basis-0">
        <input
          type="checkbox"
          checked={done}
          onChange={() => toggleTask(task.id)}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-emerald-600"
        />
        <span className="min-w-0">
          <span className={cn('block text-sm', done ? 'text-slate-500 line-through dark:text-slate-500' : 'text-slate-800 dark:text-slate-200')}>
            {task.label}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-1">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <Clock className="h-3 w-3" aria-hidden /> {task.hours} h
            </span>
            {task.topicIds.length > 6 ? (
              <span className="text-[11px] text-slate-500 dark:text-slate-400">{task.topicIds.length} temes</span>
            ) : (
              task.topicIds.map((id) => <TopicTag key={id} id={id} />)
            )}
            {done && <span className="ml-1 text-[11px] text-emerald-700 dark:text-emerald-400">Feta el {formatDate(doneAt)}</span>}
          </span>
        </span>
      </label>
      <TaskActions task={task} label={task.kind === 'prova' ? 'Començar' : 'Practicar'} className="-mt-1 ml-5 sm:mt-0 sm:ml-0" />
    </li>
  );
}

function CoursesSection() {
  const courseStatus = useStudyStore((s) => s.courseStatus);
  const acticSteps = useStudyStore((s) => s.actic.steps);
  const setCourseStatus = useStudyStore((s) => s.setCourseStatus);
  const toggleActicStep = useStudyStore((s) => s.toggleActicStep);
  const syncWithPlan = useStudyStore((s) => s.simulator.syncWithPlan);
  const hours = useCourseHours();
  const { catalan } = STUDY_PLAN.meritsPlan;

  return (
    <Card
      className="mt-8"
      title="Formació continuada (300 h) i acreditacions"
      subtitle={`Hores comptabilitzades (acabat o diploma rebut) · ${SCORING.trainingRate.toString().replace('.', ',')} pts/h fins a ${SCORING.trainingMaxPoints} pts`}
      icon={Award}
      actions={<Badge tone={syncWithPlan ? 'emerald' : 'slate'}>{syncWithPlan ? 'Sincronitzat amb el simulador' : 'Simulador en mode manual'}</Badge>}
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <div className="mb-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{hours.done}</span>
            <span className="text-slate-500 dark:text-slate-400">/ {SCORING.trainingMaxHours} h</span>
            <span className="ml-2 text-sm text-slate-500 dark:text-slate-400">({pct(hours.done, SCORING.trainingMaxHours)}%)</span>
          </div>
          <HoursBar hours={hours} />
        </div>
        <div className="rounded-xl bg-amber-50 px-4 py-3 text-center dark:bg-amber-500/10">
          <div className="text-2xl font-bold tabular-nums text-amber-800 dark:text-amber-300">{fmt(trainingPoints(hours.done))}</div>
          <div className="text-xs text-amber-800/80 dark:text-amber-300/80">punts de formació</div>
        </div>
      </div>

      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {STUDY_PLAN.meritsPlan.courses.map((c) => {
          const st = courseStatus[c.id] ?? c.status;
          return (
            <li key={c.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{c.id}</span>
                  <span className="text-sm font-medium text-slate-900 dark:text-white">{c.title}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-300">{c.hours} h</span>
                  <span>· Objectiu: mes {c.targetMonth}</span>
                  {c.relatedTopics.map((t) => (
                    <TopicTag key={t} id={t} />
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={STATUS_TONE[st]} icon={st === 'diploma_rebut' ? BadgeCheck : undefined}>
                  {COURSE_STATUS_LABEL[st]}
                </Badge>
                <Select
                  className="w-40"
                  value={st}
                  onChange={(e) => setCourseStatus(c.id, e.target.value as CourseStatus)}
                  aria-label={`Estat del curs ${c.title}`}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {COURSE_STATUS_LABEL[s]}
                    </option>
                  ))}
                </Select>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-violet-500" aria-hidden />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">ACTIC (fins a +{SCORING.actic} pt)</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Marca el certificat quan el tinguis. Només compta el nivell més alt.</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {ACTIC_CERTIFICATES.map((c) => (
              <label key={c.key} className="flex cursor-pointer items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
                <input type="checkbox" checked={!!acticSteps[c.key]} onChange={() => toggleActicStep(c.key)} className="h-4 w-4 cursor-pointer accent-emerald-600" />
                {c.label} (+{fmt(ACTIC_POINTS[c.level])})
              </label>
            ))}
            <Button variant="ghost" size="sm" iconRight={ArrowRight} onClick={() => navigate('actic')}>
              Preparar-lo
            </Button>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <div className="mb-3 flex items-center gap-2">
            <Languages className="h-5 w-5 text-pink-500" aria-hidden />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Català {catalan.level} (+{SCORING.catalan} pt)</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Es gestiona des del simulador</div>
            </div>
          </div>
          <Badge tone={catalan.status === 'acreditat' ? 'emerald' : 'slate'} icon={BadgeCheck}>
            {catalan.status === 'acreditat' ? 'Acreditat' : catalan.status}
          </Badge>
        </div>
      </div>
    </Card>
  );
}
