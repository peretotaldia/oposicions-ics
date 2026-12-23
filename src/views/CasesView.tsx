import { useState } from 'react';
import { ArrowLeft, BookOpenCheck, CircleCheck, CircleX, FileText, GraduationCap, Play, Timer } from 'lucide-react';
import type { CaseResult, PracticalCase } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { TopicTag } from '../components/ui/TopicTag';
import { CASES, CASE_MAP } from '../lib/data';
import { SCORING } from '../lib/scoring';
import { FULL_EXAM } from '../lib/testBuilder';
import { useStartTest } from '../hooks/useStartTest';
import { useCasesAverage } from '../store/selectors';
import { useStudyStore } from '../store/useStudyStore';
import { cn, fmt, formatDate } from '../lib/utils';

export function CasesView() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = selectedId ? CASE_MAP[selectedId] : null;

  if (selected) return <CaseDetail key={selected.id} item={selected} onBack={() => setSelectedId(null)} />;
  return <CaseList onOpen={setSelectedId} />;
}

function ScoreBadge({ result }: { result: CaseResult | undefined }) {
  if (!result) return <Badge tone="slate">Pendent</Badge>;
  return <Badge tone={result.score50 >= SCORING.exerciseMin ? 'emerald' : 'rose'}>{fmt(result.score50)} / 50</Badge>;
}

function CaseList({ onOpen }: { onOpen: (id: string) => void }) {
  const attempts = useStudyStore((s) => s.caseAttempts);
  const { startCasesExam, startFullExam } = useStartTest();
  const { avg, count } = useCasesAverage();
  const examQuestions = FULL_EXAM.cases * CASES[0].questions.length;

  return (
    <div>
      <PageHeader
        title="Supòsits pràctics"
        description="L'exercici 2 val 50 punts i en calen 25 per aprovar. Cada cas té preguntes de quatre opcions, amb l'enunciat sempre a la vista."
        actions={
          <>
            <Button variant="secondary" icon={GraduationCap} onClick={startFullExam}>
              Prova completa
            </Button>
            <Button icon={Timer} onClick={startCasesExam}>
              Simulacre de l'exercici 2
            </Button>
          </>
        }
      />
      <p className="mb-6 text-sm text-slate-600 dark:text-slate-400">
        El simulacre té {FULL_EXAM.cases} supòsits i {examQuestions} preguntes en {Math.round(examQuestions * FULL_EXAM.minutesPerQuestion)} minuts.{' '}
        {avg !== null ? (
          <>
            Portes <strong className="text-slate-900 dark:text-white">{count} de {CASES.length}</strong> supòsits fets, amb una mitjana de{' '}
            <strong className={cn('tabular-nums', avg >= SCORING.exerciseMin ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400')}>{fmt(avg)}/50</strong>.
          </>
        ) : (
          'Encara no n’has fet cap.'
        )}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {CASES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => onOpen(c.id)}
            className="group flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-colors hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">{c.id}</span>
              <ScoreBadge result={attempts[c.id]?.result} />
            </div>
            <h2 className="text-base font-semibold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-indigo-300">{c.title}</h2>
            <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {c.topicIds.map((id) => (
                <TopicTag key={id} id={id} />
              ))}
              <span>{c.questions.length} preguntes</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function CaseDetail({ item, onBack }: { item: PracticalCase; onBack: () => void }) {
  const attempt = useStudyStore((s) => s.caseAttempts[item.id]);
  const { startCases } = useStartTest();
  const result = attempt?.result;
  const written = item.tasks.filter((t) => attempt?.answers?.[t.id]?.trim());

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
      />

      <Card title="Enunciat" icon={FileText} className="mb-6">
        <p className="text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">{item.context}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button icon={Play} onClick={() => startCases([item.id], 'practica')}>
            Practicar les {item.questions.length} preguntes
          </Button>
          <Button variant="secondary" icon={Timer} onClick={() => startCases([item.id], 'examen')}>
            Fer-lo com a examen
          </Button>
        </div>
        {result && (
          <p className="mt-4 flex flex-wrap items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
            {result.score50 >= SCORING.exerciseMin ? (
              <CircleCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
            ) : (
              <CircleX className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden />
            )}
            Últim resultat, {formatDate(result.date)}: <strong className="tabular-nums text-slate-900 dark:text-white">{fmt(result.score50)}/50</strong> ({result.correct} encerts i{' '}
            {result.wrong} errors de {result.total})
          </p>
        )}
      </Card>

      <Card title="Solució desenvolupada" icon={BookOpenCheck} subtitle="Per estudiar el cas a fons. Millor que l'obris després de fer les preguntes.">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {item.tasks.map((t) => (
            <details key={t.id} className="py-1">
              <summary className="cursor-pointer rounded-lg py-3 text-sm font-medium text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600 dark:text-white">{t.prompt}</summary>
              <div className="pb-4 text-sm leading-relaxed break-words whitespace-pre-wrap text-slate-700 dark:text-slate-300">{t.modelAnswer}</div>
            </details>
          ))}
        </div>
      </Card>

      {written.length > 0 && (
        <Card title="Les teves respostes escrites" subtitle="Les que vas escriure amb el format anterior. Només es poden llegir." className="mt-6">
          <div className="space-y-4">
            {written.map((t) => (
              <div key={t.id}>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{t.prompt}</p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-slate-700 dark:text-slate-300">{attempt?.answers[t.id]}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
