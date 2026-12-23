import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { ActicAnswer, ActicArea, ActicExamLevel, ActicExamResult, ActicItem } from '../types/actic';
import {
  AREA_IDS,
  EXAM,
  acticItem,
  areaOf,
  createView,
  emptyAnswer,
  scoreItem,
  weightedScore,
  type ActicView,
} from '../lib/actic';
import { round, uid } from '../lib/utils';
import { useStudyStore } from './useStudyStore';

export interface ActicSession {
  id: string;
  mode: 'practica' | 'simulacre';
  level: ActicExamLevel;
  itemIds: string[];
  views: ActicView[];
  answers: ActicAnswer[];
  /** Pràctica: activitat ja corregida. */
  checked: boolean[];
  current: number;
  startedAt: number;
  deadline: number | null;
  finishedAt: number | null;
  result: ActicExamResult | null;
}

interface ActicSessionStore {
  session: ActicSession | null;
  start: (mode: ActicSession['mode'], level: ActicExamLevel, items: ActicItem[], minutes?: number) => void;
  setAnswer: (answer: ActicAnswer) => void;
  check: () => void;
  goTo: (index: number) => void;
  finish: () => void;
  discard: () => void;
}

const replaceAt = <T,>(list: T[], index: number, value: T) => list.map((x, i) => (i === index ? value : x));

/** Sessió ACTIC en curs. Es desa al navegador perquè un simulacre de 100 minuts no es perdi en recarregar. */
export const useActicSession = create<ActicSessionStore>()(
  persist(
    (set, get) => ({
      session: null,

      start: (mode, level, items, minutes) => {
        const now = Date.now();
        set({
          session: {
            id: uid('actic'),
            mode,
            level,
            itemIds: items.map((x) => x.id),
            views: items.map(createView),
            answers: items.map(emptyAnswer),
            checked: items.map(() => false),
            current: 0,
            startedAt: now,
            deadline: minutes ? now + minutes * 60_000 : null,
            finishedAt: null,
            result: null,
          },
        });
      },

      setAnswer: (answer) => {
        const s = get().session;
        if (!s || s.finishedAt || s.checked[s.current]) return;
        set({ session: { ...s, answers: replaceAt(s.answers, s.current, answer) } });
      },

      check: () => {
        const s = get().session;
        if (!s || s.mode !== 'practica' || s.checked[s.current]) return;
        const item = acticItem(s.itemIds[s.current]);
        if (!item) return;
        useStudyStore.getState().recordActic([{ id: item.id, fraction: scoreItem(item, s.answers[s.current]) }]);
        set({ session: { ...s, checked: replaceAt(s.checked, s.current, true) } });
      },

      goTo: (index) => {
        const s = get().session;
        if (s) set({ session: { ...s, current: Math.max(0, Math.min(s.itemIds.length - 1, index)) } });
      },

      finish: () => {
        const s = get().session;
        if (!s || s.finishedAt) return;
        const now = Date.now();
        const finishedAt = s.deadline ? Math.min(now, s.deadline) : now;
        const entries = sessionEntries(s);
        if (s.mode === 'practica') {
          set({ session: { ...s, finishedAt } });
          return;
        }
        const score = weightedScore(entries);
        const result: ActicExamResult = {
          id: s.id,
          date: new Date(finishedAt).toISOString(),
          level: s.level,
          total: s.itemIds.length,
          score: round(score, 1),
          apte: score >= EXAM.passMark,
          durationSec: Math.round((finishedAt - s.startedAt) / 1000),
          areas: Object.fromEntries(
            AREA_IDS.map((a) => [a, round(weightedScore(entries.filter((e) => areaOf(e.item) === a)), 1)]),
          ) as Record<ActicArea, number>,
        };
        const study = useStudyStore.getState();
        study.recordActic(entries.map((e) => ({ id: e.item.id, fraction: e.fraction })));
        study.addActicResult(result);
        set({ session: { ...s, finishedAt, result } });
      },

      discard: () => set({ session: null }),
    }),
    {
      name: 'ics-c1-158-actic-session',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ session: s.session }),
      // Si el banc ha canviat i falta alguna activitat, la sessió desada ja no serveix
      merge: (persisted, current) => {
        const session = (persisted as { session?: ActicSession | null } | undefined)?.session ?? null;
        const valid = !!session && Array.isArray(session.itemIds) && session.itemIds.every((id) => acticItem(id));
        return { ...current, session: valid ? session : null };
      },
    },
  ),
);

export function sessionEntries(s: ActicSession): { item: ActicItem; answer: ActicAnswer; view: ActicView; fraction: number }[] {
  return s.itemIds.map((id, i) => {
    const item = acticItem(id)!;
    return { item, answer: s.answers[i], view: s.views[i], fraction: scoreItem(item, s.answers[i]) };
  });
}
