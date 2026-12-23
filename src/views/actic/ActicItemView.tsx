import { useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, CircleCheck, CircleX, CornerDownLeft } from 'lucide-react';
import type { ActicAnswer, ActicItem, ActicSimStep, ActicSimStepState } from '../../types/actic';
import { SIM_ATTEMPTS, groupEntries, isSimStepRight, simStepClosed, type ActicView } from '../../lib/actic';
import { cn } from '../../lib/utils';
import { Button } from '../../components/ui/Button';

interface ItemProps<T extends ActicItem['type']> {
  item: Extract<ActicItem, { type: T }>;
  view: ActicView;
  values: (number | null)[];
  onChange: (values: (number | null)[]) => void;
  revealed: boolean;
}

type Mark = 'ok' | 'ko' | null;

const selectClass = (mark: Mark) =>
  cn(
    'h-10 max-w-full rounded-lg border bg-white px-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:opacity-100 dark:bg-slate-900 dark:text-slate-200',
    mark === 'ok' && 'border-emerald-500 ring-1 ring-emerald-500',
    mark === 'ko' && 'border-rose-500 ring-1 ring-rose-500',
    !mark && 'border-slate-300 dark:border-slate-700',
  );

function MarkIcon({ mark }: { mark: Mark }) {
  if (!mark) return null;
  return mark === 'ok' ? (
    <CircleCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Correcte" />
  ) : (
    <CircleX className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-label="Incorrecte" />
  );
}

function Solution({ children }: { children: ReactNode }) {
  return <p className="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">Correcte: {children}</p>;
}

/** Cert/fals, selecció simple i selecció múltiple. */
function ChoiceItem({ item, view, values, onChange, revealed }: ItemProps<'tf' | 'single' | 'multi'>) {
  const options = item.type === 'tf' ? ['Fals', 'Cert'] : item.options;
  const correct = item.type === 'tf' ? [item.answer ? 1 : 0] : item.correct;
  const multi = item.type === 'multi';
  return (
    <div className="space-y-3" role={multi ? 'group' : 'radiogroup'} aria-label="Opcions de resposta">
      {view.main.map((idx) => {
        const selected = values.includes(idx);
        const right = correct.includes(idx);
        const mark: Mark = revealed ? (right ? 'ok' : selected ? 'ko' : null) : null;
        return (
          <button
            key={idx}
            type="button"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={selected}
            disabled={revealed}
            onClick={() => {
              if (!multi) onChange([idx]);
              else onChange(selected ? values.filter((v) => v !== idx) : [...values, idx]);
            }}
            className={cn(
              'flex w-full items-start gap-3 rounded-xl border p-4 text-left text-sm transition-colors sm:text-base',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-default',
              mark === 'ok' && 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500 dark:bg-emerald-500/10',
              mark === 'ko' && 'border-rose-500 bg-rose-50 ring-1 ring-rose-500 dark:bg-rose-500/10',
              !mark && selected && 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500 dark:bg-indigo-500/10',
              !mark &&
                !selected &&
                (revealed
                  ? 'border-slate-200 opacity-60 dark:border-slate-800'
                  : 'border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:hover:border-indigo-500 dark:hover:bg-indigo-500/5'),
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-2',
                multi ? 'rounded' : 'rounded-full',
                selected ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500' : 'border-slate-300 dark:border-slate-600',
              )}
              aria-hidden
            >
              {selected && <span className={cn('h-2 w-2 bg-white', multi ? 'rounded-xs' : 'rounded-full')} />}
            </span>
            <span className="flex-1 text-slate-800 dark:text-slate-200">
              {options[idx]}
              {revealed && multi && right && !selected && (
                <span className="ml-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">Et faltava</span>
              )}
            </span>
            <MarkIcon mark={mark} />
          </button>
        );
      })}
    </div>
  );
}

function MatchItem({ item, view, values, onChange, revealed }: ItemProps<'match'>) {
  return (
    <ul className="space-y-3">
      {view.main.map((i) => {
        const value = values[i];
        const mark: Mark = revealed ? (value === i ? 'ok' : 'ko') : null;
        return (
          <li key={i} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div className="grid items-center gap-2 sm:grid-cols-2 sm:gap-4">
              <span className="font-medium wrap-anywhere text-slate-900 dark:text-white">{item.pairs[i][0]}</span>
              <span className="flex min-w-0 items-center gap-2">
                <select
                  className={cn(selectClass(mark), 'w-full')}
                  aria-label={`Parella de ${item.pairs[i][0]}`}
                  disabled={revealed}
                  value={value ?? ''}
                  onChange={(e) => onChange(values.map((v, k) => (k === i ? (e.target.value === '' ? null : Number(e.target.value)) : v)))}
                >
                  <option value="">Tria…</option>
                  {view.sub[0].map((r) => (
                    <option key={r} value={r}>
                      {item.pairs[r][1]}
                    </option>
                  ))}
                </select>
                <MarkIcon mark={mark} />
              </span>
            </div>
            {mark === 'ko' && <Solution>{item.pairs[i][1]}</Solution>}
          </li>
        );
      })}
    </ul>
  );
}

function GroupItem({ item, view, values, onChange, revealed }: ItemProps<'group'>) {
  const entries = groupEntries(item);
  return (
    <ul className="space-y-3">
      {view.main.map((i) => {
        const mark: Mark = revealed ? (values[i] === entries[i].group ? 'ok' : 'ko') : null;
        return (
          <li key={i} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-medium text-slate-900 dark:text-white">{entries[i].text}</span>
              <MarkIcon mark={mark} />
            </div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`Grup de ${entries[i].text}`}>
              {item.groups.map((g, gi) => {
                const active = values[i] === gi;
                return (
                  <button
                    key={g.name}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={revealed}
                    onClick={() => onChange(values.map((v, k) => (k === i ? gi : v)))}
                    className={cn(
                      'rounded-lg border px-3 py-1.5 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-indigo-600',
                      active
                        ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200'
                        : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300',
                      !active && !revealed && 'hover:border-indigo-400',
                    )}
                  >
                    {g.name}
                  </button>
                );
              })}
            </div>
            {mark === 'ko' && <Solution>{item.groups[entries[i].group].name}</Solution>}
          </li>
        );
      })}
    </ul>
  );
}

function BlanksItem({ item, view, values, onChange, revealed }: ItemProps<'blanks'>) {
  return (
    <div>
      <p className="text-base leading-[3.25rem] text-slate-800 dark:text-slate-200">
        {item.segments.map((text, i) => (
          <span key={i}>
            {text}
            {i < item.blanks.length && (
              <select
                className={cn(selectClass(revealed ? (values[i] === 0 ? 'ok' : 'ko') : null), 'mx-1 align-middle')}
                aria-label={`Buit ${i + 1}`}
                disabled={revealed}
                value={values[i] ?? ''}
                onChange={(e) => onChange(values.map((v, k) => (k === i ? (e.target.value === '' ? null : Number(e.target.value)) : v)))}
              >
                <option value="">…</option>
                {view.sub[i].map((o) => (
                  <option key={o} value={o}>
                    {item.blanks[i][o]}
                  </option>
                ))}
              </select>
            )}
          </span>
        ))}
      </p>
      {revealed && values.some((v) => v !== 0) && <Solution>{item.blanks.map((b) => b[0]).join(' · ')}</Solution>}
    </div>
  );
}

function OrderItem({ item, view, values, onChange, revealed }: ItemProps<'order'>) {
  const order = values.length ? (values as number[]) : view.main;
  const move = (from: number, to: number) => {
    const next = order.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <>
      <ol className="space-y-2">
        {order.map((idx, pos) => {
          const mark: Mark = revealed ? (idx === pos ? 'ok' : 'ko') : null;
          return (
            <li
              key={idx}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-2.5 pl-4',
                mark === 'ok' && 'border-emerald-500',
                mark === 'ko' && 'border-rose-500',
                !mark && 'border-slate-200 dark:border-slate-700',
              )}
            >
              <span className="w-5 text-sm font-semibold tabular-nums text-slate-500 dark:text-slate-400">{pos + 1}</span>
              <span className="flex-1 text-sm text-slate-800 sm:text-base dark:text-slate-200">{item.steps[idx]}</span>
              {mark ? (
                <MarkIcon mark={mark} />
              ) : (
                <span className="flex gap-1">
                  <Button variant="ghost" size="sm" icon={ArrowUp} className="px-2" disabled={pos === 0} onClick={() => move(pos, pos - 1)} aria-label={`Puja «${item.steps[idx]}»`} />
                  <Button variant="ghost" size="sm" icon={ArrowDown} className="px-2" disabled={pos === order.length - 1} onClick={() => move(pos, pos + 1)} aria-label={`Baixa «${item.steps[idx]}»`} />
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {revealed && order.some((x, i) => x !== i) && (
        <div className="mt-4 text-sm text-slate-700 dark:text-slate-300">
          <p className="font-medium text-emerald-700 dark:text-emerald-400">Ordre correcte</p>
          <ol className="mt-1 list-decimal space-y-0.5 pl-5">
            {item.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      )}
    </>
  );
}

const stepSolution = (s: ActicSimStep) => (s.options ? s.options[s.correct ?? 0] : (s.accepted?.[0] ?? ''));

function SimInput({ onSubmit, autoFocus }: { onSubmit: (text: string) => void; autoFocus: boolean }) {
  const [text, setText] = useState('');
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSubmit(text);
        setText('');
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        autoFocus={autoFocus}
        aria-label="La teva resposta"
        placeholder="Escriu-ho aquí"
        autoComplete="off"
        spellCheck={false}
        className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 dark:border-slate-600 dark:bg-slate-950 dark:text-white"
      />
      <Button type="submit" icon={CornerDownLeft} disabled={!text.trim()}>
        Introdueix
      </Button>
    </form>
  );
}

function SimTable({ rows }: { rows: string[][] }) {
  const [head, ...body] = rows;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="bg-slate-100 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            <th className="w-8 border border-slate-200 dark:border-slate-700" />
            {head.map((_, i) => (
              <th key={i} className="border border-slate-200 px-2 py-0.5 text-center font-medium dark:border-slate-700">
                {String.fromCharCode(65 + i)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[head, ...body].map((row, r) => (
            <tr key={r}>
              <th className="border border-slate-200 bg-slate-100 text-center text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                {r + 1}
              </th>
              {head.map((_, c) => (
                <td
                  key={c}
                  className={cn(
                    'border border-slate-200 px-2 py-1 font-mono text-[13px] whitespace-pre text-slate-800 dark:border-slate-700 dark:text-slate-200',
                    r === 0 && 'font-semibold',
                  )}
                >
                  {row[c] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SimItem({
  item,
  view,
  steps,
  onChange,
  revealed,
}: {
  item: Extract<ActicItem, { type: 'sim' }>;
  view: ActicView;
  steps: ActicSimStepState[];
  onChange: (steps: ActicSimStepState[]) => void;
  revealed: boolean;
}) {
  const active = revealed ? -1 : steps.findIndex((s) => !simStepClosed(s));
  const attempt = (i: number, value: number | string) => {
    const ok = isSimStepRight(item.simSteps[i], value);
    onChange(steps.map((s, k) => (k !== i ? s : ok ? { ...s, solved: true } : { ...s, fails: [...s.fails, value] })));
  };
  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
      <div className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
        ))}
        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">Simulació</span>
      </div>
      <div className="space-y-4 p-4">
        <p className="text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-300">{item.context}</p>
        {item.table && <SimTable rows={item.table} />}
        <ol className="space-y-3">
          {item.simSteps.map((step, i) => {
            const state = steps[i];
            const closed = revealed || simStepClosed(state);
            if (!closed && i !== active) return null;
            const left = SIM_ATTEMPTS - state.fails.length;
            return (
              <li
                key={i}
                className={cn(
                  'rounded-xl border p-3 sm:p-4',
                  closed ? 'border-slate-200 dark:border-slate-700' : 'border-indigo-400 bg-indigo-50/40 dark:border-indigo-500/60 dark:bg-indigo-500/5',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-slate-900 sm:text-base dark:text-white">
                    <span className="mr-1.5 tabular-nums text-slate-500 dark:text-slate-400">
                      {i + 1}/{item.simSteps.length}
                    </span>
                    {step.prompt}
                  </p>
                  {closed && <MarkIcon mark={state.solved ? 'ok' : 'ko'} />}
                </div>
                {closed ? (
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <span className={cn(step.accepted && 'font-mono')}>{stepSolution(step)}</span>
                    {state.solved && state.fails.length > 0 && (
                      <span className="ml-2 text-amber-700 dark:text-amber-400">al {state.fails.length === 1 ? '2n' : '3r'} intent</span>
                    )}
                  </p>
                ) : (
                  <div className="mt-3">
                    {step.options ? (
                      <div className="flex flex-wrap gap-2">
                        {view.sub[i].map((o) => (
                          <button
                            key={o}
                            type="button"
                            disabled={state.fails.includes(o)}
                            onClick={() => attempt(i, o)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-sm text-slate-800 transition-colors hover:border-indigo-500 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:border-rose-300 disabled:text-slate-400 disabled:line-through dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:disabled:border-rose-500/40 dark:disabled:text-slate-500"
                          >
                            {step.options?.[o]}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <SimInput autoFocus={i > 0} onSubmit={(text) => attempt(i, text)} />
                    )}
                    {state.fails.length > 0 && (
                      <p className="mt-2 text-sm text-rose-700 dark:text-rose-400" role="status">
                        No és correcte{typeof state.fails.at(-1) === 'string' ? `: ${state.fails.at(-1)}` : ''}. {left === 1 ? 'Et queda 1 intent.' : `Et queden ${left} intents.`}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

/** Mostra una activitat i en recull la resposta. Amb `revealed`, en mostra la correcció. */
export function ActicItemView({
  item,
  view,
  answer,
  onChange,
  revealed,
}: {
  item: ActicItem;
  view: ActicView;
  answer: ActicAnswer;
  onChange: (answer: ActicAnswer) => void;
  revealed: boolean;
}) {
  if (item.type === 'sim')
    return (
      <SimItem
        item={item}
        view={view}
        steps={answer.kind === 'sim' ? answer.steps : []}
        onChange={(steps) => onChange({ kind: 'sim', steps })}
        revealed={revealed}
      />
    );
  const common = {
    view,
    values: answer.kind === 'values' ? answer.values : [],
    onChange: (values: (number | null)[]) => onChange({ kind: 'values', values }),
    revealed,
  };
  switch (item.type) {
    case 'match':
      return <MatchItem item={item} {...common} />;
    case 'group':
      return <GroupItem item={item} {...common} />;
    case 'blanks':
      return <BlanksItem item={item} {...common} />;
    case 'order':
      return <OrderItem item={item} {...common} />;
    default:
      return <ChoiceItem item={item} {...common} />;
  }
}
