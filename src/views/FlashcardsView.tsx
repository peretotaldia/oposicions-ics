import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleCheck, CircleHelp, CircleX, Layers, PartyPopper, RotateCcw, Shuffle, Keyboard } from 'lucide-react';
import type { BlockFilter, Flashcard, FlashcardStat, FlashcardStatus } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Segmented } from '../components/ui/Segmented';
import { Select } from '../components/ui/Select';
import { Toggle } from '../components/ui/Toggle';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { TopicTag } from '../components/ui/TopicTag';
import { useAllFlashcards } from '../store/selectors';
import { useStudyStore } from '../store/useStudyStore';
import { TOPIC_MAP, TOPICS } from '../lib/data';
import { cn, shuffle } from '../lib/utils';

const STATUS_ORDER: Record<FlashcardStatus, number> = { no_la_se: 0, dubte: 1, nova: 2, apresa: 3 };
const STATUS_LABEL: Record<FlashcardStatus, string> = { nova: 'Nova', no_la_se: 'No la sé', dubte: 'Dubte', apresa: 'Apresa' };

/** Posició on torna a entrar la targeta segons l'autoavaluació. */
const REINSERT_NO = 2;

function buildQueue(cards: Flashcard[], stats: Record<string, FlashcardStat>, includeLearned: boolean): string[] {
  const pool = cards.filter((c) => includeLearned || stats[c.id]?.status !== 'apresa');
  return shuffle(pool)
    .sort((a, b) => STATUS_ORDER[stats[a.id]?.status ?? 'nova'] - STATUS_ORDER[stats[b.id]?.status ?? 'nova'])
    .map((c) => c.id);
}

export function FlashcardsView() {
  const cards = useAllFlashcards();
  const stats = useStudyStore((s) => s.flashcardStats);
  const rateFlashcard = useStudyStore((s) => s.rateFlashcard);
  const resetFlashcards = useStudyStore((s) => s.resetFlashcards);

  const [block, setBlock] = useState<BlockFilter>('tots');
  const [topic, setTopic] = useState('');
  const [includeLearned, setIncludeLearned] = useState(false);
  const [queue, setQueue] = useState<string[]>([]);
  const [flipped, setFlipped] = useState(false);
  const [session, setSession] = useState({ no: 0, dubte: 0, se: 0 });

  const filteredCards = useMemo(
    () =>
      cards.filter((c) => {
        const t = TOPIC_MAP[c.topicId];
        if (!t) return false;
        if (block !== 'tots' && t.block !== block) return false;
        if (topic && c.topicId !== topic) return false;
        return true;
      }),
    [cards, block, topic],
  );

  const cardMap = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const restart = useCallback(() => {
    setQueue(buildQueue(filteredCards, useStudyStore.getState().flashcardStats, includeLearned));
    setFlipped(false);
    setSession({ no: 0, dubte: 0, se: 0 });
  }, [filteredCards, includeLearned]);

  // Reconstrueix la cua quan canvien els filtres
  useEffect(() => {
    restart();
  }, [restart]);

  const current = queue.length > 0 ? cardMap.get(queue[0]) : undefined;

  const rate = useCallback(
    (status: Exclude<FlashcardStatus, 'nova'>) => {
      if (!current) return;
      rateFlashcard(current.id, status);
      setFlipped(false);
      setSession((s) => ({
        no: s.no + (status === 'no_la_se' ? 1 : 0),
        dubte: s.dubte + (status === 'dubte' ? 1 : 0),
        se: s.se + (status === 'apresa' ? 1 : 0),
      }));
      setQueue((q) => {
        const [head, ...rest] = q;
        if (status === 'apresa') return rest;
        if (status === 'no_la_se') {
          const pos = Math.min(REINSERT_NO, rest.length);
          return [...rest.slice(0, pos), head, ...rest.slice(pos)];
        }
        return [...rest, head];
      });
    },
    [current, rateFlashcard],
  );

  // Teclat: espai per girar, 1/2/3 per autoavaluar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || !current) return;
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && e.key === '1') rate('no_la_se');
      else if (flipped && e.key === '2') rate('dubte');
      else if (flipped && e.key === '3') rate('apresa');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, flipped, rate]);

  // Comptadors per tema
  const perTopic = useMemo(() => {
    const visibleTopics = TOPICS.filter((t) => block === 'tots' || t.block === block);
    return visibleTopics.map((t) => {
      const list = cards.filter((c) => c.topicId === t.id);
      const learned = list.filter((c) => stats[c.id]?.status === 'apresa').length;
      const doubt = list.filter((c) => stats[c.id]?.status === 'dubte').length;
      const unknown = list.filter((c) => stats[c.id]?.status === 'no_la_se').length;
      return { topic: t, total: list.length, learned, doubt, unknown, pending: list.length - learned };
    });
  }, [cards, stats, block]);

  const totals = useMemo(() => {
    const learned = filteredCards.filter((c) => stats[c.id]?.status === 'apresa').length;
    return { total: filteredCards.length, learned, pending: filteredCards.length - learned };
  }, [filteredCards, stats]);

  const topicOptions = TOPICS.filter((t) => block === 'tots' || t.block === block);

  return (
    <div>
      <PageHeader
        title="Targetes d'estudi"
        description="Gira la targeta (clic o barra espaiadora) i autoavalua't. Les que no saps tornen a sortir aviat; les que saps es marquen com a apreses."
      />

      <Card className="mb-6" bodyClassName="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Segmented<BlockFilter>
              ariaLabel="Bloc"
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
            <Select className="w-60" value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Filtrar per tema">
              <option value="">Tots els temes</option>
              {topicOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.id} · {t.title}
                </option>
              ))}
            </Select>
          </div>
          <Toggle className="lg:max-w-xs" checked={includeLearned} onChange={setIncludeLearned} label="Incloure les apreses" description="Per fer un repàs complet." />
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="text-slate-600 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-white">{queue.length}</strong> a la cua ·{' '}
              <span className="text-emerald-700 dark:text-emerald-400">{totals.learned} apreses</span> /{' '}
              <span>{totals.pending} pendents</span>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" icon={Shuffle} onClick={restart}>
                Barrejar
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={RotateCcw}
                disabled={filteredCards.length === 0}
                onClick={() => {
                  if (window.confirm('Vols reiniciar el progrés de les targetes filtrades?')) {
                    resetFlashcards(filteredCards.map((c) => c.id));
                    setTimeout(restart, 0);
                  }
                }}
              >
                Reiniciar progrés
              </Button>
            </div>
          </div>

          {filteredCards.length === 0 ? (
            <EmptyState icon={Layers} title="No hi ha targetes per a aquest filtre">
              Importa'n més des de la secció «Dades i còpies».
            </EmptyState>
          ) : !current ? (
            <EmptyState icon={PartyPopper} title="Sessió completada!">
              <p>
                Has marcat {session.se} targetes com a apreses
                {session.no + session.dubte > 0 && `, amb ${session.no} «no la sé» i ${session.dubte} «dubte»`}.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button icon={RotateCcw} onClick={restart}>
                  Tornar a començar
                </Button>
                {!includeLearned && (
                  <Button variant="secondary" onClick={() => setIncludeLearned(true)}>
                    Repassar també les apreses
                  </Button>
                )}
              </div>
            </EmptyState>
          ) : (
            <>
              <FlipCard card={current} status={stats[current.id]?.status ?? 'nova'} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />

              <div className="mt-5 grid grid-cols-3 gap-3">
                <RateButton
                  disabled={!flipped}
                  onClick={() => rate('no_la_se')}
                  icon={CircleX}
                  label="No la sé"
                  hint="1"
                  className="border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                />
                <RateButton
                  disabled={!flipped}
                  onClick={() => rate('dubte')}
                  icon={CircleHelp}
                  label="Dubte"
                  hint="2"
                  className="border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:hover:bg-amber-500/10"
                />
                <RateButton
                  disabled={!flipped}
                  onClick={() => rate('apresa')}
                  icon={CircleCheck}
                  label="La sé"
                  hint="3"
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300 dark:hover:bg-emerald-500/10"
                />
              </div>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Keyboard className="h-3.5 w-3.5" aria-hidden />
                {flipped ? 'Autoavalua’t amb 1, 2 o 3' : 'Gira la targeta per poder autoavaluar-te (clic o espai)'}
              </p>
            </>
          )}
        </div>

        <Card title="Progrés per tema" icon={Layers} bodyClassName="p-0">
          <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {perTopic.map(({ topic: t, total, learned, doubt, unknown, pending }) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setTopic(topic === t.id ? '' : t.id)}
                  className={cn(
                    'w-full px-5 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50',
                    topic === t.id && 'bg-indigo-50/60 dark:bg-indigo-500/10',
                  )}
                  title={t.title}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                      {t.id} <span className="font-normal text-slate-500 dark:text-slate-400">· {t.title}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-slate-600 dark:text-slate-400">
                      {learned}/{total}
                    </span>
                  </div>
                  <ProgressBar value={learned} max={Math.max(1, total)} tone="emerald" size="xs" />
                  <div className="mt-1 flex gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{pending} pendents</span>
                    {unknown > 0 && <span className="text-rose-600 dark:text-rose-400">{unknown} no la sé</span>}
                    {doubt > 0 && <span className="text-amber-600 dark:text-amber-400">{doubt} dubte</span>}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function FlipCard({ card, status, flipped, onFlip }: { card: Flashcard; status: FlashcardStatus; flipped: boolean; onFlip: () => void }) {
  return (
    <div className="flip-scene">
      <button
        type="button"
        onClick={onFlip}
        aria-label={flipped ? 'Mostrar la pregunta' : 'Mostrar la resposta'}
        aria-pressed={flipped}
        className={cn('flip-card block h-72 w-full rounded-3xl text-left focus-visible:outline-none sm:h-80', flipped && 'is-flipped')}
      >
        <div className="flip-face flex flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-md sm:p-8 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <TopicTag id={card.topicId} withTitle className="max-w-[75%]" />
            <span className="text-xs font-medium text-slate-400">{STATUS_LABEL[status]}</span>
          </div>
          <div className="flex flex-1 items-center justify-center overflow-y-auto py-4">
            <p className="text-center text-xl font-semibold leading-snug text-slate-900 sm:text-2xl dark:text-white">{card.front}</p>
          </div>
          <p className="text-center text-xs text-slate-400">Clica o prem espai per girar</p>
        </div>
        <div className="flip-face flip-face-back flex flex-col rounded-3xl border border-indigo-200 bg-indigo-50 p-6 shadow-md sm:p-8 dark:border-indigo-500/30 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">Resposta</span>
            <TopicTag id={card.topicId} />
          </div>
          <div className="flex flex-1 items-center justify-center overflow-y-auto py-4">
            <p className="text-center text-base leading-relaxed text-slate-800 sm:text-lg dark:text-slate-100">{card.back}</p>
          </div>
          <p className="text-center text-xs text-slate-500 dark:text-slate-400">{card.front}</p>
        </div>
      </button>
    </div>
  );
}

function RateButton({
  disabled,
  onClick,
  icon: Icon,
  label,
  hint,
  className,
}: {
  disabled: boolean;
  onClick: () => void;
  icon: typeof CircleX;
  label: string;
  hint: string;
  className: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex flex-col items-center gap-1 rounded-2xl border bg-white px-3 py-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 dark:bg-slate-900',
        className,
      )}
    >
      <Icon className="h-5 w-5" aria-hidden />
      {label}
      <kbd className="rounded border border-current/30 px-1.5 text-[10px] font-medium opacity-70">{hint}</kbd>
    </button>
  );
}
