import { useMemo, useState, type ReactNode } from 'react';
import { CircleCheck, CircleX, Clock, GraduationCap, History, Info, Play, Target, Timer, Zap } from 'lucide-react';
import type { BlockFilter, Penalty, TestConfig, TestMode, TestSource } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Segmented } from '../../components/ui/Segmented';
import { TopicPicker } from '../../components/ui/TopicPicker';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Select';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAllQuestions } from '../../store/selectors';
import { useStudyStore } from '../../store/useStudyStore';
import { useTestStore } from '../../store/useTestStore';
import { useStartTest } from '../../hooks/useStartTest';
import { COUNT_OPTIONS, filterQuestions } from '../../lib/testBuilder';
import { PENALTY_OPTIONS } from '../../lib/scoring';
import { TOPIC_MAP } from '../../lib/data';
import { cn, fmt, formatDate, formatDuration } from '../../lib/utils';

const BLOCK_OPTIONS: { value: BlockFilter; label: string }[] = [
  { value: 'tots', label: 'Tots' },
  { value: 'transversal', label: 'Transversal' },
  { value: 'especific', label: 'Específic' },
];

const MINUTES_OPTIONS = [0.5, 0.75, 1, 1.2, 1.5, 2];

export function TestConfigPanel() {
  const all = useAllQuestions();
  const stats = useStudyStore((s) => s.questionStats);
  const history = useStudyStore((s) => s.testHistory);
  const { startWithConfig } = useStartTest();

  const [config, setConfig] = useState<TestConfig>(() => {
    const base = useStudyStore.getState().lastTestConfig;
    const preset = useTestStore.getState().preset;
    if (preset) useTestStore.getState().clearPreset();
    return { ...base, ...(preset ?? {}) };
  });

  const patch = (p: Partial<TestConfig>) => setConfig((c) => ({ ...c, ...p }));

  const setBlock = (block: BlockFilter) =>
    patch({
      block,
      topicIds: block === 'tots' ? config.topicIds : config.topicIds.filter((id) => TOPIC_MAP[id]?.block === block),
    });

  const available = useMemo(() => filterQuestions(all, config, stats), [all, config, stats]);

  const countsByTopic = useMemo(() => {
    const pool = filterQuestions(all, { ...config, topicIds: [] }, stats);
    const counts: Record<string, number> = {};
    for (const q of pool) counts[q.topicId] = (counts[q.topicId] ?? 0) + 1;
    return counts;
  }, [all, config, stats]);

  const failedTotal = useMemo(
    () => filterQuestions(all, { block: config.block, topicIds: config.topicIds, source: 'errors' }, stats).length,
    [all, config.block, config.topicIds, stats],
  );
  const newTotal = useMemo(
    () => filterQuestions(all, { block: config.block, topicIds: config.topicIds, source: 'noves' }, stats).length,
    [all, config.block, config.topicIds, stats],
  );

  /** Simulacre de l'exercici 1: tot el temari, mode examen i sense penalització. El tribunal pot fixar que els errors restin. */
  const startMock = () =>
    startWithConfig({ block: 'tots', topicIds: [], source: 'tots', count: 100, mode: 'examen', penalty: 0, minutesPerQuestion: 1 });

  const effectiveCount = Math.min(available.length, config.count);
  const totalMinutes = effectiveCount * config.minutesPerQuestion;

  return (
    <div>
      <PageHeader
        title="Tests interactius"
        description="Configura un test per bloc i tema. En mode pràctica veus la correcció a l'instant; en mode examen tens un cronòmetre i la correcció al final. Les opcions es barregen a cada test."
        actions={
          <Button variant="secondary" icon={GraduationCap} onClick={startMock} disabled={all.length === 0}>
            Simulacre d'examen (100 preguntes)
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card title="Configuració" icon={Target}>
          <div className="space-y-6">
            <Field label="Bloc">
              <Segmented ariaLabel="Bloc" value={config.block} options={BLOCK_OPTIONS} onChange={setBlock} />
            </Field>

            <Field label="Temes" hint="Clica per seleccionar-ne un o diversos. El número indica les preguntes disponibles.">
              <TopicPicker block={config.block} selected={config.topicIds} onChange={(topicIds) => patch({ topicIds })} counts={countsByTopic} />
            </Field>

            <Field label="Origen de les preguntes">
              <Segmented<TestSource>
                ariaLabel="Origen"
                value={config.source}
                onChange={(source) => patch({ source })}
                options={[
                  { value: 'tots', label: 'Tot el banc' },
                  { value: 'noves', label: `Mai respostes (${newTotal})` },
                  { value: 'errors', label: `Les meves fallades (${failedTotal})` },
                ]}
              />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="Nombre de preguntes">
                <Segmented<number>
                  ariaLabel="Nombre de preguntes"
                  value={config.count}
                  onChange={(count) => patch({ count })}
                  options={COUNT_OPTIONS.map((n) => ({ value: n, label: String(n) }))}
                />
              </Field>
              <Field label="Penalització per error" hint="Ho fixa cada tribunal. En les tres categories tècniques C1 amb criteris publicats, cada error del test resta ¼.">
                <Segmented<Penalty>
                  ariaLabel="Penalització"
                  size="sm"
                  value={config.penalty}
                  onChange={(penalty) => patch({ penalty })}
                  options={PENALTY_OPTIONS.map((p) => ({ value: p.value, label: p.value === 0 ? '0' : `−${fmt(p.value)}` }))}
                />
              </Field>
            </div>

            <Field label="Mode">
              <div role="radiogroup" aria-label="Mode" className="grid gap-3 sm:grid-cols-2">
                <ModeCard
                  active={config.mode === 'practica'}
                  onClick={() => patch({ mode: 'practica' })}
                  icon={Zap}
                  title="Pràctica"
                  text="Feedback immediat amb l'explicació després de cada resposta."
                  mode="practica"
                />
                <ModeCard
                  active={config.mode === 'examen'}
                  onClick={() => patch({ mode: 'examen' })}
                  icon={Timer}
                  title="Examen"
                  text="Cronometrat, pots canviar respostes i es corregeix en lliurar."
                  mode="examen"
                />
              </div>
            </Field>

            {config.mode === 'examen' && (
              <Field label="Temps per pregunta">
                <div className="flex flex-wrap items-center gap-3">
                  <Select
                    className="w-40"
                    value={config.minutesPerQuestion}
                    onChange={(e) => patch({ minutesPerQuestion: Number(e.target.value) })}
                    aria-label="Minuts per pregunta"
                  >
                    {MINUTES_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {fmt(m)} min / pregunta
                      </option>
                    ))}
                  </Select>
                  <span className="inline-flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <Clock className="h-4 w-4" aria-hidden /> Durada total: <strong>{formatDuration(totalMinutes * 60)}</strong>
                  </span>
                </div>
              </Field>
            )}

            <div className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
              <div className="text-sm text-slate-600 dark:text-slate-400">
                {available.length === 0 ? (
                  <span className="text-rose-600 dark:text-rose-400">Cap pregunta disponible amb aquests filtres.</span>
                ) : (
                  <>
                    <strong className="text-slate-900 dark:text-white">{effectiveCount}</strong> preguntes ·{' '}
                    {available.length} disponibles
                    {available.length < config.count && (
                      <span className="mt-1 flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
                        <Info className="h-3.5 w-3.5" aria-hidden /> El banc té menys preguntes de les demanades. Importa'n més des de «Dades».
                      </span>
                    )}
                  </>
                )}
              </div>
              <Button size="lg" icon={Play} disabled={available.length === 0} onClick={() => startWithConfig(config)}>
                Començar test
              </Button>
            </div>
          </div>
        </Card>

        <Card title="Últims tests" icon={History} bodyClassName="p-0">
          {history.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={History} title="Encara no has fet cap test">
                Els resultats apareixeran aquí.
              </EmptyState>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.slice(0, 10).map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      {h.mode === 'examen' ? 'Examen' : 'Pràctica'} · {h.total} preg.
                      {h.source === 'errors' && <span className="text-rose-600 dark:text-rose-400"> · errors</span>}
                      {h.source === 'noves' && <span className="text-sky-600 dark:text-sky-400"> · noves</span>}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{formatDate(h.date)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums text-slate-900 dark:text-white">{fmt(h.score50)}/50</div>
                    <div
                      className={cn(
                        'inline-flex items-center gap-1 text-xs font-medium',
                        h.apte ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400',
                      )}
                    >
                      {h.apte ? <CircleCheck className="h-3 w-3" /> : <CircleX className="h-3 w-3" />}
                      {h.apte ? 'Apte' : 'Eliminat'}
                    </div>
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

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="mb-2">
        <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{label}</div>
        {hint && <div className="text-xs text-slate-500 dark:text-slate-400">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

function ModeCard({
  active,
  onClick,
  icon: Icon,
  title,
  text,
  mode,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Zap;
  title: string;
  text: string;
  mode: TestMode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      data-mode={mode}
      onClick={onClick}
      className={cn(
        'flex items-start gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
        active
          ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500 dark:border-indigo-400 dark:bg-indigo-500/10 dark:ring-indigo-400'
          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600',
      )}
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400')} aria-hidden />
      <span>
        <span className="block text-sm font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{text}</span>
      </span>
    </button>
  );
}
