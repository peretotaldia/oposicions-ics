import { create } from 'zustand';
import type { Question, TestConfig, TestResultSummary } from '../types';
import { computeTestScore } from '../lib/scoring';
import { shuffleOptions } from '../lib/testBuilder';
import { uid } from '../lib/utils';
import { useStudyStore } from './useStudyStore';

export interface TestSession {
  id: string;
  config: TestConfig;
  questions: Question[];
  answers: (number | null)[];
  /** Mode pràctica: la pregunta ja s'ha corregit. */
  checked: boolean[];
  /** Mode examen: marcada per revisar. */
  flagged: boolean[];
  current: number;
  startedAt: number;
  deadline: number | null;
  finishedAt: number | null;
  result: TestResultSummary | null;
}

interface TestStore {
  session: TestSession | null;
  /** Configuració suggerida per una altra vista (p. ex. una sessió del pla). */
  preset: Partial<TestConfig> | null;
  setPreset: (config: Partial<TestConfig>) => void;
  clearPreset: () => void;
  start: (config: TestConfig, questions: Question[]) => void;
  choose: (optionIndex: number) => void;
  goTo: (index: number) => void;
  toggleFlag: () => void;
  finish: () => void;
  discard: () => void;
}

/** Estat de la sessió de test en curs (no persistit, sobreviu als canvis de vista). */
export const useTestStore = create<TestStore>()((set, get) => ({
  session: null,
  preset: null,

  setPreset: (config) => set({ preset: config }),
  clearPreset: () => set({ preset: null }),

  start: (config, rawQuestions) => {
    const now = Date.now();
    // Les opcions es barregen a cada sessió per no memoritzar la posició de la resposta
    const questions = rawQuestions.map(shuffleOptions);
    set({
      preset: null,
      session: {
        id: uid('test'),
        config,
        questions,
        answers: questions.map(() => null),
        checked: questions.map(() => false),
        flagged: questions.map(() => false),
        current: 0,
        startedAt: now,
        deadline: config.mode === 'examen' ? now + Math.round(questions.length * config.minutesPerQuestion * 60_000) : null,
        finishedAt: null,
        result: null,
      },
    });
  },

  choose: (optionIndex) => {
    const s = get().session;
    if (!s || s.finishedAt) return;
    const i = s.current;
    const answers = s.answers.slice();
    if (s.config.mode === 'practica') {
      if (s.checked[i]) return;
      answers[i] = optionIndex;
      const checked = s.checked.slice();
      checked[i] = true;
      const q = s.questions[i];
      useStudyStore.getState().recordAnswer(q.id, optionIndex === q.correctIndex);
      set({ session: { ...s, answers, checked } });
    } else {
      answers[i] = answers[i] === optionIndex ? null : optionIndex;
      set({ session: { ...s, answers } });
    }
  },

  goTo: (index) => {
    const s = get().session;
    if (!s) return;
    const current = Math.max(0, Math.min(s.questions.length - 1, index));
    set({ session: { ...s, current } });
  },

  toggleFlag: () => {
    const s = get().session;
    if (!s || s.finishedAt) return;
    const flagged = s.flagged.slice();
    flagged[s.current] = !flagged[s.current];
    set({ session: { ...s, flagged } });
  },

  finish: () => {
    const s = get().session;
    if (!s || s.finishedAt) return;
    const study = useStudyStore.getState();
    let correct = 0;
    let wrong = 0;
    s.questions.forEach((q, i) => {
      const a = s.answers[i];
      if (a === null) return;
      const ok = a === q.correctIndex;
      if (ok) correct++;
      else wrong++;
      // En mode examen les respostes es registren en lliurar
      if (s.config.mode === 'examen') study.recordAnswer(q.id, ok);
    });
    const total = s.questions.length;
    const blank = total - correct - wrong;
    const score = computeTestScore(correct, wrong, total, s.config.penalty);
    const finishedAt = Date.now();
    const result: TestResultSummary = {
      id: s.id,
      date: new Date(finishedAt).toISOString(),
      mode: s.config.mode,
      source: s.config.source,
      block: s.config.block,
      topicIds: s.config.topicIds,
      total,
      correct,
      wrong,
      blank,
      penalty: s.config.penalty,
      score50: score.score50,
      score100: score.score100,
      apte: score.apte,
      durationSec: Math.round((finishedAt - s.startedAt) / 1000),
    };
    // No desem a l'historial un test de pràctica abandonat sense cap resposta
    if (correct + wrong > 0) study.addTestResult(result);
    set({ session: { ...s, finishedAt, result } });
  },

  discard: () => set({ session: null }),
}));
