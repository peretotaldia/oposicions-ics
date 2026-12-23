import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { CaseResult, Question, TestConfig, TestResultSummary } from '../types';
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
  /** Un resultat, o dos (test i supòsits) a la prova completa. */
  results: TestResultSummary[] | null;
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

/** Sessió de test en curs. Es desa al navegador perquè una prova de dues hores no es perdi en recarregar. */
export const useTestStore = create<TestStore>()(
  persist(
    (set, get) => ({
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
            results: null,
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
        // En mode examen les respostes es registren en lliurar
        if (s.config.mode === 'examen') {
          s.questions.forEach((q, i) => {
            const a = s.answers[i];
            if (a !== null) study.recordAnswer(q.id, a === q.correctIndex);
          });
        }

        const finishedAt = s.deadline ? Math.min(Date.now(), s.deadline) : Date.now();
        const date = new Date(finishedAt).toISOString();
        const grade = (include: (q: Question) => boolean) => {
          let correct = 0;
          let wrong = 0;
          let total = 0;
          s.questions.forEach((q, i) => {
            if (!include(q)) return;
            total++;
            const a = s.answers[i];
            if (a === q.correctIndex) correct++;
            else if (a !== null) wrong++;
          });
          return { correct, wrong, total, ...computeTestScore(correct, wrong, total, s.config.penalty) };
        };
        const summary = (id: string, exercise: 'test' | 'suposits', include: (q: Question) => boolean): TestResultSummary => {
          const g = grade(include);
          return {
            id,
            date,
            mode: s.config.mode,
            source: s.config.source,
            block: s.config.block,
            topicIds: s.config.topicIds,
            total: g.total,
            correct: g.correct,
            wrong: g.wrong,
            blank: g.total - g.correct - g.wrong,
            penalty: s.config.penalty,
            score50: g.score50,
            score100: g.score100,
            apte: g.apte,
            durationSec: Math.round((finishedAt - s.startedAt) / 1000),
            exercise,
          };
        };

        const results =
          s.config.exercise === 'prova'
            ? [summary(s.id, 'test', (q) => !q.caseId), summary(`${s.id}-suposits`, 'suposits', (q) => !!q.caseId)]
            : [summary(s.id, s.questions.every((q) => q.caseId) ? 'suposits' : 'test', () => true)];
        // No desem a l'historial un test sense cap resposta. Es desa en ordre invers perquè el primer quedi a dalt.
        for (const r of results.slice().reverse()) if (r.correct + r.wrong > 0) study.addTestResult(r);

        // Nota de cada supòsit, si se n'han fet totes les preguntes seguides
        if (s.config.exercise) {
          const byCase: Record<string, CaseResult> = {};
          for (const caseId of new Set(s.questions.flatMap((q) => q.caseId ?? []))) {
            const { correct, wrong, total, score50 } = grade((q) => q.caseId === caseId);
            if (correct + wrong > 0) byCase[caseId] = { date, correct, wrong, total, score50 };
          }
          if (Object.keys(byCase).length > 0) study.setCaseResults(byCase);
        }
        set({ session: { ...s, finishedAt, results } });
      },

      discard: () => set({ session: null }),
    }),
    {
      name: 'ics-c1-158-test-session',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ session: state.session }),
    },
  ),
);
