import { BriefcaseMedical, Calculator, ChartBar, CircleCheck, CircleX, RefreshCw, Target, TrendingUp } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Slider } from '../components/ui/Slider';
import { Toggle } from '../components/ui/Toggle';
import { Button } from '../components/ui/Button';
import { Segmented } from '../components/ui/Segmented';
import { ScoreChart } from '../components/ScoreChart';
import { useCasesAverage, useCourseHours, useScore } from '../store/selectors';
import { createInitialData, useStudyStore } from '../store/useStudyStore';
import { ACTIC_OPTIONS, ACTIC_POINTS, experiencePoints, SCORING } from '../lib/scoring';
import type { ActicLevel } from '../types';
import { cn, fmt, round } from '../lib/utils';

export function SimulatorView() {
  const sim = useStudyStore((s) => s.simulator);
  const update = useStudyStore((s) => s.updateSimulator);
  const history = useStudyStore((s) => s.testHistory);
  const hours = useCourseHours();
  const score = useScore();
  const cases = useCasesAverage();

  const setMonths = (patch: { expMonthsICS?: number; expMonthsOther?: number }) => {
    const ics = Math.max(0, Math.floor(patch.expMonthsICS ?? sim.expMonthsICS));
    const other = Math.max(0, Math.floor(patch.expMonthsOther ?? sim.expMonthsOther));
    update({ expMonthsICS: ics, expMonthsOther: other, experience: experiencePoints(ics, other) });
  };
  const syncedActic: ActicLevel = (Object.entries(ACTIC_POINTS).find(([, v]) => v === score.actic)?.[0] as ActicLevel) ?? 'cap';

  const recent = history.slice(0, 5);
  const avgRecent = recent.length > 0 ? round(recent.reduce((a, h) => a + h.score50, 0) / recent.length, 1) : null;

  const [lo, hi] = SCORING.targetBand;
  const band =
    !score.apte ? 'eliminat' : score.total < lo ? 'sota' : score.total <= hi ? 'dins' : 'sobre';

  return (
    <div>
      <PageHeader
        title="Simulador de puntuació"
        description="Juga amb les notes i els mèrits per veure on quedes sobre els 150 punts del concurs-oposició."
        actions={
          <Button
            variant="ghost"
            size="sm"
            icon={RefreshCw}
            onClick={() => update({ ...createInitialData().simulator })}
          >
            Restablir valors
          </Button>
        }
      />

      {/* Resum */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile label="Total" value={`${fmt(score.total)}`} suffix="/ 150" emphasis />
        <SummaryTile label="Examen" value={fmt(score.exam)} suffix="/ 100" />
        <SummaryTile label="Mèrits" value={fmt(score.merits)} suffix="/ 50" />
        <div
          className={cn(
            'flex flex-col justify-center rounded-2xl border p-4',
            score.apte
              ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-500/10'
              : 'border-rose-200 bg-rose-50 dark:border-rose-500/30 dark:bg-rose-500/10',
          )}
        >
          <div className={cn('flex items-center gap-2 text-lg font-bold', score.apte ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300')}>
            {score.apte ? <CircleCheck className="h-5 w-5" /> : <CircleX className="h-5 w-5" />}
            {score.apte ? 'Apte' : 'Eliminat'}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {band === 'eliminat' && 'Algun exercici per sota de 25/50.'}
            {band === 'sota' && `Et falten ${fmt(round(lo - score.total, 2))} pts per a la franja objectiu.`}
            {band === 'dins' && `Dins la franja objectiu (${lo}–${hi}).`}
            {band === 'sobre' && `Per sobre de la franja objectiu (${lo}–${hi}). 👏`}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <Card title="Paràmetres" icon={Calculator}>
          <div className="space-y-6">
            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Fase d'oposició (100)</h3>
              <div className="space-y-5">
                <Slider
                  id="sim-ex1"
                  label="Exercici 1 · Test"
                  value={sim.ex1}
                  max={50}
                  step={0.5}
                  color="var(--viz-ex1)"
                  onChange={(ex1) => update({ ex1 })}
                  hint={<ExerciseHint ok={score.ex1Apte} />}
                />
                <Slider
                  id="sim-ex2"
                  label="Exercici 2 · Supòsits"
                  value={sim.ex2}
                  max={50}
                  step={0.5}
                  color="var(--viz-ex2)"
                  onChange={(ex2) => update({ ex2 })}
                  hint={<ExerciseHint ok={score.ex2Apte} />}
                />
                {avgRecent !== null && (
                  <button
                    type="button"
                    onClick={() => update({ ex1: avgRecent })}
                    className="flex items-center gap-1.5 text-left text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden /> Usar la mitjana dels últims {recent.length} tests a l'Ex. 1 ({fmt(avgRecent)}/50)
                  </button>
                )}
                {cases.avg !== null && (
                  <button
                    type="button"
                    onClick={() => update({ ex2: cases.avg ?? sim.ex2 })}
                    className="flex items-center gap-1.5 text-left text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <BriefcaseMedical className="h-3.5 w-3.5 shrink-0" aria-hidden /> Usar la mitjana de {cases.count} supòsit(s) autoavaluat(s) a l'Ex. 2 ({fmt(cases.avg)}/50)
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Fase de concurs · mèrits (50)</h3>
              <div className="space-y-5">
                <Toggle
                  checked={sim.syncWithPlan}
                  onChange={(syncWithPlan) => update({ syncWithPlan })}
                  label="Sincronitzar amb el Pla"
                  description="Hores dels cursos acabats o amb diploma i estat de l'ACTIC."
                />
                <Slider
                  id="sim-hours"
                  label="Hores de formació continuada"
                  value={sim.syncWithPlan ? hours.done : sim.courseHours}
                  max={SCORING.trainingMaxHours}
                  step={5}
                  suffix=" h"
                  color="var(--viz-training)"
                  disabled={sim.syncWithPlan}
                  onChange={(courseHours) => update({ courseHours })}
                  hint={`${fmt(score.training)} pts · ${String(SCORING.trainingRate).replace('.', ',')} pts/h (màx. ${SCORING.trainingMaxPoints} pts)`}
                />
                <div>
                  <Slider
                    id="sim-exp"
                    label="Experiència professional"
                    value={sim.experience}
                    max={SCORING.experienceMax}
                    step={0.5}
                    suffix=" pts"
                    color="var(--viz-experience)"
                    onChange={(experience) => update({ experience })}
                  />
                  <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <MonthsField
                      id="sim-months-ics"
                      label="Mesos ICS/SNS"
                      hint="0,358 pts/mes"
                      value={sim.expMonthsICS}
                      onChange={(expMonthsICS) => setMonths({ expMonthsICS })}
                    />
                    <MonthsField
                      id="sim-months-other"
                      label="Mesos SISCAT/altres"
                      hint="0,179 pts/mes (màx. 15)"
                      value={sim.expMonthsOther}
                      onChange={(expMonthsOther) => setMonths({ expMonthsOther })}
                    />
                    <p className="col-span-2 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                      Mesos complets en la mateixa categoria (dies treballats ÷ 30,41, sense decimals). Màxim 30 punts.
                    </p>
                  </div>
                </div>
                <Toggle checked={sim.catalanC1} onChange={(catalanC1) => update({ catalanC1 })} label="Català C1 (+1)" />
                <div>
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">ACTIC</span>
                    <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">+{fmt(score.actic)} pts</span>
                  </div>
                  <Segmented<ActicLevel>
                    ariaLabel="Nivell d'ACTIC"
                    size="sm"
                    value={sim.syncWithPlan ? syncedActic : sim.acticLevel}
                    options={ACTIC_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                    onChange={(acticLevel) => {
                      if (!sim.syncWithPlan) update({ acticLevel });
                    }}
                  />
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {sim.syncWithPlan
                      ? hours.acticDone
                        ? "Segons el Pla: ACTIC acabat (nivell objectiu)."
                        : "Segons el Pla: encara no acabat. Desactiva la sincronització per triar-lo."
                      : 'Bàsic 0,5 · Mitjà 0,8 · Avançat 1 punt.'}
                  </p>
                </div>
                <Toggle
                  checked={sim.others >= SCORING.superacio}
                  onChange={(on) => update({ others: on ? SCORING.superacio : 0 })}
                  label="Superació sense plaça (+5)"
                  description="Haver superat la fase d'oposició d'una convocatòria anterior de la mateixa categoria sense obtenir plaça."
                />
              </div>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Comparativa sobre 150 punts" subtitle="Barres apilades per concepte del barem" icon={ChartBar}>
            <ScoreChart score={score} />
          </Card>

          <Card title="Com es calcula" icon={Target}>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Row k="Exercici 1 + Exercici 2" v={`${fmt(score.ex1)} + ${fmt(score.ex2)} = ${fmt(score.exam)} / 100`} />
              <Row k="Mínim eliminatori" v="25 / 50 a cada exercici" />
              <Row k="Experiència" v={`${fmt(score.experience)} / ${SCORING.experienceMax}`} />
              <Row
                k="Formació continuada"
                v={`${fmt(score.trainingHours)} h × 0,044 = ${fmt(score.training)} / ${SCORING.trainingMaxPoints}`}
              />
              <Row k="Català C1 · ACTIC" v={`${fmt(score.catalan)} + ${fmt(score.actic)} / 2`} />
              <Row k="Superació sense plaça" v={`${fmt(score.others)} / ${SCORING.othersMax}`} />
              <Row k="Experiència per mes" v="ICS 0,358 · altres 0,179 (màx. 15)" />
              <Row k="Errors al test" v="Ho decideix el tribunal: pot ser −¼" />
              <Row k="Sostre accessible del pla" v={`${SCORING.planCeiling} pts (100 + 13 + 1 + 1)`} />
              <Row k="Franja objectiu" v={`${lo}–${hi} pts`} />
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MonthsField({
  id,
  label,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
      />
      <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">{hint}</span>
    </div>
  );
}

function ExerciseHint({ ok }: { ok: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1', ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>
      {ok ? <CircleCheck className="h-3.5 w-3.5" /> : <CircleX className="h-3.5 w-3.5" />}
      {ok ? 'Supera el mínim de 25' : 'Per sota del mínim de 25 (eliminatori)'}
    </span>
  );
}

function SummaryTile({ label, value, suffix, emphasis }: { label: string; value: string; suffix: string; emphasis?: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-4',
        emphasis
          ? 'border-indigo-200 bg-indigo-600 text-white dark:border-indigo-500/40 dark:bg-indigo-500'
          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900',
      )}
    >
      <div className={cn('text-xs font-medium', emphasis ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400')}>{label}</div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={cn('text-3xl font-bold tabular-nums', emphasis ? 'text-white' : 'text-slate-900 dark:text-white')}>{value}</span>
        <span className={cn('text-sm', emphasis ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400')}>{suffix}</span>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2 dark:border-slate-800">
      <dt className="text-slate-600 dark:text-slate-400">{k}</dt>
      <dd className="text-right font-medium tabular-nums text-slate-900 dark:text-white">{v}</dd>
    </div>
  );
}
