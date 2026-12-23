import { useEffect, useMemo, useRef, useState } from 'react';
import { BadgeCheck, BookOpen, CircleCheck, Flame, PartyPopper, Play, RotateCcw, StickyNote, Undo2 } from 'lucide-react';
import type { BlockFilter, Question, QuestionStat } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Segmented } from '../components/ui/Segmented';
import { Select } from '../components/ui/Select';
import { Toggle } from '../components/ui/Toggle';
import { EmptyState } from '../components/ui/EmptyState';
import { TopicTag } from '../components/ui/TopicTag';
import { useFailedQuestions, useQuestionPool, type FailedEntry } from '../store/selectors';
import { AUTO_MASTER_STREAK, useStudyStore } from '../store/useStudyStore';
import { toast } from '../store/useToastStore';
import { useStartTest } from '../hooks/useStartTest';
import { TOPICS } from '../lib/data';
import { CaseStatement } from './test/CaseStatement';
import { cn, formatDate } from '../lib/utils';

type Tab = 'pendents' | 'dominades';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function ErrorsView() {
  const failed = useFailedQuestions();
  const all = useQuestionPool();
  const stats = useStudyStore((s) => s.questionStats);
  const autoMaster = useStudyStore((s) => s.autoMaster);
  const setAutoMaster = useStudyStore((s) => s.setAutoMaster);
  const { startWithConfig } = useStartTest();

  const [tab, setTab] = useState<Tab>('pendents');
  const [block, setBlock] = useState<BlockFilter>('tots');
  const [topic, setTopic] = useState<string>('');

  const mastered: FailedEntry[] = useMemo(
    () =>
      all
        .filter((q) => stats[q.id]?.mastered)
        .map((q) => ({ question: q, stat: stats[q.id] }))
        .sort((a, b) => b.stat.wrong - a.stat.wrong),
    [all, stats],
  );

  const source = tab === 'pendents' ? failed : mastered;
  const filtered = source.filter(
    ({ question }) => (block === 'tots' || question.block === block) && (!topic || question.topicId === topic),
  );

  const failedFilteredCount = failed.filter(
    ({ question }) => (block === 'tots' || question.block === block) && (!topic || question.topicId === topic),
  ).length;

  const topicOptions = TOPICS.filter((t) => block === 'tots' || t.block === block);

  const startErrorsTest = () =>
    startWithConfig({
      source: 'errors',
      block,
      topicIds: topic ? [topic] : [],
      mode: 'practica',
      count: Math.min(50, Math.max(1, failedFilteredCount)),
    });

  return (
    <div>
      <PageHeader
        title="Document d'errors"
        description="Totes les preguntes que has fallat, ordenades de més a menys errors acumulats. Afegeix-hi notes i repassa-les fins dominar-les."
        actions={
          <Button icon={Play} onClick={startErrorsTest} disabled={failedFilteredCount === 0} className="max-sm:h-auto max-sm:min-h-10 max-sm:max-w-full max-sm:py-2">
            Fer test només amb les meves preguntes fallades
          </Button>
        }
      />

      <Card className="mb-6" bodyClassName="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented<Tab>
              ariaLabel="Llista"
              value={tab}
              onChange={setTab}
              options={[
                { value: 'pendents', label: `Pendents (${failed.length})` },
                { value: 'dominades', label: `Dominades (${mastered.length})` },
              ]}
            />
            <Segmented<BlockFilter>
              ariaLabel="Bloc"
              size="sm"
              value={block}
              onChange={(b) => {
                setBlock(b);
                setTopic('');
              }}
              options={[
                { value: 'tots', label: 'Tots' },
                { value: 'transversal', label: 'Transversal' },
                { value: 'especific', label: 'Específic' },
              ]}
            />
            <Select className="w-56" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filtrar per tema">
              <option value="">Tots els temes</option>
              {topicOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {t.title}
                </option>
              ))}
            </Select>
          </div>
          <Toggle
            className="lg:max-w-xs"
            checked={autoMaster}
            onChange={setAutoMaster}
            label="Auto-netejar"
            description={`Marca com a dominada en encertar-la ${AUTO_MASTER_STREAK} cops seguits.`}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        tab === 'pendents' ? (
          <EmptyState icon={PartyPopper} title={failed.length === 0 ? 'Encara no tens errors registrats' : 'Cap error amb aquests filtres'}>
            {failed.length === 0
              ? 'Fes algun test: les preguntes que fallis apareixeran aquí automàticament.'
              : 'Prova de canviar el bloc o el tema.'}
          </EmptyState>
        ) : (
          <EmptyState icon={BadgeCheck} title="Cap pregunta dominada encara">
            Marca-les manualment o encerta-les {AUTO_MASTER_STREAK} cops seguits.
          </EmptyState>
        )
      ) : (
        <ol className="space-y-4">
          {filtered.map((entry, idx) => (
            <ErrorItem key={entry.question.id} rank={idx + 1} question={entry.question} stat={entry.stat} mastered={tab === 'dominades'} />
          ))}
        </ol>
      )}
    </div>
  );
}

function ErrorItem({ rank, question: q, stat, mastered }: { rank: number; question: Question; stat: QuestionStat; mastered: boolean }) {
  const setMastered = useStudyStore((s) => s.setMastered);
  const resetQuestionStat = useStudyStore((s) => s.resetQuestionStat);
  const accuracy = stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : 0;

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-slate-100 px-1.5 text-xs font-bold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {rank}
        </span>
        <TopicTag id={q.topicId} withTitle className="max-w-[16rem]" />
        <Badge tone="rose" icon={Flame}>
          Fallada {stat.wrong} {stat.wrong === 1 ? 'cop' : 'cops'}
        </Badge>
        {stat.errorStreak > 1 && <Badge tone="amber">{stat.errorStreak} errors seguits</Badge>}
        <Badge tone="slate">{accuracy}% encerts</Badge>
        {!mastered && stat.correctStreak > 0 && (
          <Badge tone="emerald" icon={CircleCheck}>
            {stat.correctStreak}/{AUTO_MASTER_STREAK} encerts seguits
          </Badge>
        )}
        <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">Últim intent: {formatDate(stat.lastAnswered)}</span>
      </div>

      {q.caseId && <CaseStatement caseId={q.caseId} className="mt-3" />}
      <p className="mt-3 font-medium leading-relaxed text-slate-900 dark:text-white">{q.question}</p>

      <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/30 dark:bg-emerald-500/5">
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
          <CircleCheck className="h-3.5 w-3.5" aria-hidden /> Resposta correcta
        </div>
        <p className="text-sm text-emerald-950 dark:text-emerald-100">
          <strong>{LETTERS[q.correctIndex]}.</strong> {q.options[q.correctIndex]}
        </p>
      </div>

      {q.explanation && <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{q.explanation}</p>}
      {q.reference && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <BookOpen className="h-3.5 w-3.5" aria-hidden /> {q.reference}
        </p>
      )}

      <NoteEditor questionId={q.id} initial={stat.note} />

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          icon={RotateCcw}
          onClick={() => {
            if (window.confirm('Reiniciar els comptadors d\'aquesta pregunta? La nota personal es manté.')) resetQuestionStat(q.id);
          }}
        >
          Reiniciar estadística
        </Button>
        {mastered ? (
          <Button variant="secondary" size="sm" icon={Undo2} onClick={() => setMastered(q.id, false)}>
            Tornar a pendents
          </Button>
        ) : (
          <Button
            variant="success"
            size="sm"
            icon={BadgeCheck}
            onClick={() => {
              setMastered(q.id, true);
              toast('Pregunta marcada com a dominada.', 'success');
            }}
          >
            Marcar com a dominada
          </Button>
        )}
      </div>
    </li>
  );
}

function NoteEditor({ questionId, initial }: { questionId: string; initial: string }) {
  const setNote = useStudyStore((s) => s.setNote);
  const [value, setValue] = useState(initial);
  const lastSaved = useRef(initial);
  const saved = value === lastSaved.current;
  const [, forceRender] = useState(0);

  // Desa automàticament mig segon després de deixar d'escriure
  useEffect(() => {
    if (value === lastSaved.current) return;
    const id = window.setTimeout(() => {
      setNote(questionId, value);
      lastSaved.current = value;
      forceRender((n) => n + 1);
    }, 500);
    return () => window.clearTimeout(id);
  }, [value, questionId, setNote]);

  return (
    <div className="mt-4">
      <label htmlFor={`note-${questionId}`} className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <StickyNote className="h-3.5 w-3.5" aria-hidden /> Nota personal
        </span>
        <span className={cn('font-normal', saved ? 'text-slate-400' : 'text-amber-600 dark:text-amber-400')}>
          {saved ? (value ? 'Desada' : '') : 'Desant…'}
        </span>
      </label>
      <textarea
        id={`note-${questionId}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={2}
        placeholder="Per què l'has fallada? Truc per recordar-la, article clau…"
        className="w-full resize-y rounded-xl border border-amber-200 bg-amber-50/50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/30 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-slate-200"
      />
    </div>
  );
}
