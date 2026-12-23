import { useMemo, useState, useSyncExternalStore } from 'react';
import { BookOpen, ClipboardList, Gauge, Info, Play, Target, Timer, type LucideIcon } from 'lucide-react';
import type { ActicExamLevel } from '../../types/actic';
import {
  AREAS,
  AREA_IDS,
  EXAM,
  LEVELS,
  areaOf,
  buildExam,
  itemsOfLevel,
  practicePool,
  progressOf,
  type PracticeSource,
} from '../../lib/actic';
import { useStudyStore } from '../../store/useStudyStore';
import { useActicSession } from '../../store/useActicSession';
import { cn, fmt, formatDate, formatDuration, shuffle } from '../../lib/utils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { PageHeader } from '../../components/ui/PageHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { Segmented } from '../../components/ui/Segmented';
import { ActicGuide, MeritNotice } from './ActicGuide';
import { ActicResults, ActicRunner } from './ActicRunner';
import { ActicSyllabus } from './ActicSyllabus';

const TABS = [
  { id: '', label: 'Resum', icon: Gauge },
  { id: 'practica', label: 'Practicar', icon: Target },
  { id: 'simulacre', label: 'Simulacre', icon: Timer },
  { id: 'temari', label: 'Temari', icon: BookOpen },
  { id: 'guia', label: 'La prova', icon: Info },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon }[];
type Tab = (typeof TABS)[number]['id'];

const LEVEL_OPTIONS = (Object.keys(LEVELS) as ActicExamLevel[]).map((value) => ({ value, label: LEVELS[value].label }));

function readTab(): Tab {
  const part = window.location.hash.replace(/^#\/?/, '').split('/')[1] ?? '';
  return TABS.find((t) => t.id === part)?.id ?? '';
}

const openTab = (tab: Tab) => {
  window.location.hash = tab ? `/actic/${tab}` : '/actic';
  window.scrollTo({ top: 0 });
};

function useTab(): Tab {
  return useSyncExternalStore((cb) => {
    window.addEventListener('hashchange', cb);
    return () => window.removeEventListener('hashchange', cb);
  }, readTab);
}

function Summary({ level }: { level: ActicExamLevel }) {
  const { stats, history, steps } = useStudyStore((s) => s.actic);
  const items = useMemo(() => itemsOfLevel(level), [level]);
  const all = progressOf(items, stats);
  const exams = history.filter((h) => h.level === level);
  const passed = exams.filter((h) => h.apte).length;
  const needsMitja = level === 'avancat' && !steps['mitja:certificat'];
  return (
    <div className="space-y-6">
      <MeritNotice />
      {needsMitja && (
        <p className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Per presentar-te a l'avançat necessites tenir abans el certificat de nivell mitjà o un d'equivalent.
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card
          title="Domini per àrees"
          subtitle={`${all.mastered} de ${all.total} activitats resoltes bé l'última vegada`}
          actions={
            <Button size="sm" icon={Play} onClick={() => openTab('practica')}>
              Practicar
            </Button>
          }
        >
          <ul className="space-y-4">
            {AREA_IDS.map((a) => {
              const p = progressOf(items.filter((x) => areaOf(x) === a), stats);
              return (
                <li key={a}>
                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-slate-700 dark:text-slate-300">
                      {a}. {AREAS[a]}
                    </span>
                    <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                      {p.mastered}/{p.total}
                    </span>
                  </div>
                  <ProgressBar value={p.mastered} max={p.total} label={AREAS[a]} />
                </li>
              );
            })}
          </ul>
        </Card>

        <Card
          title="Simulacres"
          subtitle={exams.length ? `${passed} de ${exams.length} aprovats` : undefined}
          actions={
            <Button size="sm" variant="secondary" icon={Timer} onClick={() => openTab('simulacre')}>
              Fer-ne un
            </Button>
          }
        >
          {exams.length === 0 ? (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Encara no n'has fet cap. Comença amb un de curt per saber on ets i reserva la prova quan aprovis tres simulacres complets seguits.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {exams.slice(0, 6).map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="text-slate-600 dark:text-slate-400">
                    {formatDate(h.date)}
                    <span className="block text-xs">
                      {h.total} activitats, {formatDuration(h.durationSec)}
                    </span>
                  </span>
                  <span className="flex items-center gap-2 font-semibold tabular-nums text-slate-900 dark:text-white">
                    {fmt(h.score)} %<Badge tone={h.apte ? 'emerald' : 'rose'}>{h.apte ? 'Apte' : 'No apte'}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

const COUNTS = [10, 20, 40].map((value) => ({ value, label: String(value) }));

function PracticeSetup({ level }: { level: ActicExamLevel }) {
  const stats = useStudyStore((s) => s.actic.stats);
  const start = useActicSession((s) => s.start);
  const [areas, setAreas] = useState<string[]>([]);
  const [source, setSource] = useState<PracticeSource>('tots');
  const [count, setCount] = useState(10);
  const size = (s: PracticeSource) => practicePool(level, areas, s, stats).length;
  const pool = practicePool(level, areas, source, stats);
  return (
    <Card title="Nova pràctica" subtitle="Corregeixes cada activitat a l'acte, amb explicació.">
      <div className="space-y-6">
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">Àrees</legend>
          <div className="flex flex-wrap gap-2">
            {[['', 'Totes'], ...AREA_IDS.map((a) => [a, `${a}. ${AREAS[a]}`])].map(([id, label]) => {
              const active = id ? areas.includes(id) : areas.length === 0;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setAreas(!id ? [] : active ? areas.filter((x) => x !== id) : [...areas, id])}
                  className={cn(
                    'rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
                    active
                      ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200'
                      : 'border-slate-300 text-slate-600 hover:border-indigo-400 dark:border-slate-700 dark:text-slate-300',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-6">
          <div>
            <p className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">Activitats</p>
            <Segmented
              ariaLabel="Quines activitats"
              value={source}
              onChange={setSource}
              options={[
                { value: 'tots', label: `Totes (${size('tots')})` },
                { value: 'noves', label: `Noves (${size('noves')})` },
                { value: 'errors', label: `Fallades (${size('errors')})` },
              ]}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">Quantes</p>
            <Segmented ariaLabel="Nombre d'activitats" value={count} onChange={setCount} options={COUNTS} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" icon={Play} disabled={!pool.length} onClick={() => start('practica', level, shuffle(pool).slice(0, count))}>
            Començar
          </Button>
          {!pool.length && (
            <p className="text-sm text-slate-500 dark:text-slate-400">{source === 'errors' ? 'No tens cap activitat fallada aquí.' : 'No queda cap activitat nova aquí.'}</p>
          )}
        </div>
      </div>
    </Card>
  );
}

const EXAMS = [
  { count: EXAM.questions, minutes: EXAM.minutes, title: 'Simulacre complet', text: 'Com la prova real: 60 activitats en 100 minuts.' },
  { count: 20, minutes: 33, title: 'Simulacre curt', text: '20 activitats en 33 minuts, al mateix ritme.' },
];

function ExamSetup({ level }: { level: ActicExamLevel }) {
  const start = useActicSession((s) => s.start);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {EXAMS.map((e) => (
        <Card key={e.count} title={e.title} subtitle={`Nivell ${LEVELS[level].label.toLowerCase()}`} icon={ClipboardList}>
          <p className="text-slate-700 dark:text-slate-300">{e.text}</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            S'aprova amb el {EXAM.passMark} %. No hi ha correccions fins al final, i pots tancar la finestra: el rellotge continua, però les respostes no es perden.
          </p>
          <Button className="mt-5" icon={Play} onClick={() => start('simulacre', level, buildExam(level, e.count), e.minutes)}>
            Començar
          </Button>
        </Card>
      ))}
    </div>
  );
}

export default function ActicView() {
  const tab = useTab();
  const level = useStudyStore((s) => s.actic.level);
  const setLevel = useStudyStore((s) => s.setActicLevel);
  const { session, start } = useActicSession();
  const sessionTab: Tab | null = session ? session.mode : null;
  const inSession = !!session && tab === sessionTab;

  const practiceCompetence = (code: string) => {
    start('practica', level, shuffle(practicePool(level, [code], 'tots', {})));
    openTab('practica');
  };

  return (
    <div>
      <PageHeader
        title="Preparar l'ACTIC"
        description={`Nivell ${LEVELS[level].label.toLowerCase()} (perfil ${LEVELS[level].profile.toLowerCase()}), amb els continguts vigents des del 15/9/2026.`}
        actions={!inSession && <Segmented ariaLabel="Nivell" value={level} onChange={setLevel} options={LEVEL_OPTIONS} />}
      />

      <nav className="mb-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-slate-200 dark:border-slate-800" aria-label="Seccions de l'ACTIC">
        {TABS.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={id ? `#/actic/${id}` : '#/actic'}
            aria-current={tab === id ? 'page' : undefined}
            className={cn(
              'inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
              tab === id
                ? 'border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </a>
        ))}
      </nav>

      {session && !inSession && !session.finishedAt && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
          <p className="text-sm font-medium text-indigo-900 dark:text-indigo-200">
            Tens {session.mode === 'simulacre' ? 'un simulacre' : 'una pràctica'} a mitges.
          </p>
          <Button size="sm" onClick={() => openTab(session.mode)}>
            Continuar
          </Button>
        </div>
      )}

      {inSession ? (
        session.finishedAt ? (
          <ActicResults session={session} />
        ) : (
          <ActicRunner session={session} />
        )
      ) : tab === 'practica' ? (
        <PracticeSetup key={level} level={level} />
      ) : tab === 'simulacre' ? (
        <ExamSetup level={level} />
      ) : tab === 'temari' ? (
        <ActicSyllabus level={level} onPractice={practiceCompetence} />
      ) : tab === 'guia' ? (
        <ActicGuide level={level} />
      ) : (
        <Summary level={level} />
      )}
    </div>
  );
}
