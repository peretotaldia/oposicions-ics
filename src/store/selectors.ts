import { useMemo } from 'react';
import type { Flashcard, Question, QuestionStat } from '../types';
import { BASE_FLASHCARDS, BASE_QUESTIONS, CASES, CASE_QUESTIONS, mergeById, TOPICS } from '../lib/data';
import { acticLevelObtained, computeCourseHours, computePlanProgress, isFailed } from '../lib/progress';
import { computeScore } from '../lib/scoring';
import { round } from '../lib/utils';
import { useStudyStore } from './useStudyStore';

/** Banc de preguntes complet (inicial + importades). */
export function useAllQuestions(): Question[] {
  const custom = useStudyStore((s) => s.customQuestions);
  return useMemo(() => mergeById(BASE_QUESTIONS, custom), [custom]);
}

/** Banc de preguntes més les dels supòsits, per a errors i rendiment. */
export function useQuestionPool(): Question[] {
  const all = useAllQuestions();
  return useMemo(() => [...all, ...CASE_QUESTIONS], [all]);
}

/** Totes les flashcards (inicials + importades). */
export function useAllFlashcards(): Flashcard[] {
  const custom = useStudyStore((s) => s.customFlashcards);
  return useMemo(() => mergeById(BASE_FLASHCARDS, custom), [custom]);
}

export function usePlanProgress() {
  const completed = useStudyStore((s) => s.completedTasks);
  return useMemo(() => computePlanProgress(completed), [completed]);
}

export function useCourseHours() {
  const courseStatus = useStudyStore((s) => s.courseStatus);
  return useMemo(() => computeCourseHours(courseStatus), [courseStatus]);
}

/** Puntuació del simulador, amb les hores i l'ACTIC del pla si hi està sincronitzat. */
export function useScore() {
  const sim = useStudyStore((s) => s.simulator);
  const steps = useStudyStore((s) => s.actic.steps);
  const { done } = useCourseHours();
  return useMemo(() => computeScore(sim, { hours: done, acticLevel: acticLevelObtained(steps) }), [sim, steps, done]);
}

const average = (values: number[]) => (values.length ? round(values.reduce((a, b) => a + b, 0) / values.length, 1) : null);

/** Mitjana (sobre 50) del darrer resultat de cada supòsit pràctic. */
export function useCasesAverage(): { avg: number | null; count: number } {
  const attempts = useStudyStore((s) => s.caseAttempts);
  return useMemo(() => {
    const scores = CASES.flatMap((c) => attempts[c.id]?.result?.score50 ?? []);
    return { avg: average(scores), count: scores.length };
  }, [attempts]);
}

/** Mitjana (sobre 50) dels últims cinc tests de l'exercici 1. */
export function useRecentTestAverage(): { avg: number | null; count: number } {
  const history = useStudyStore((s) => s.testHistory);
  return useMemo(() => {
    const recent = history.filter((h) => h.exercise !== 'suposits').slice(0, 5);
    return { avg: average(recent.map((h) => h.score50)), count: recent.length };
  }, [history]);
}

export interface FailedEntry {
  question: Question;
  stat: QuestionStat;
}

/** Preguntes fallades no dominades, de més a menys errors acumulats. */
export function useFailedQuestions(): FailedEntry[] {
  const questions = useQuestionPool();
  const stats = useStudyStore((s) => s.questionStats);
  return useMemo(() => {
    const list: FailedEntry[] = [];
    for (const q of questions) {
      const st = stats[q.id];
      if (isFailed(st)) list.push({ question: q, stat: st });
    }
    return list.sort(
      (a, b) =>
        b.stat.wrong - a.stat.wrong ||
        b.stat.errorStreak - a.stat.errorStreak ||
        (b.stat.lastAnswered ?? '').localeCompare(a.stat.lastAnswered ?? ''),
    );
  }, [questions, stats]);
}

export interface TopicPerformance {
  topicId: string;
  attempts: number;
  correct: number;
  wrong: number;
  accuracy: number | null;
  questionCount: number;
}

export function useTopicPerformance(): TopicPerformance[] {
  const questions = useQuestionPool();
  const stats = useStudyStore((s) => s.questionStats);
  return useMemo(() => {
    const map = new Map<string, TopicPerformance>(
      TOPICS.map((t) => [t.id, { topicId: t.id, attempts: 0, correct: 0, wrong: 0, accuracy: null, questionCount: 0 }]),
    );
    for (const q of questions) {
      const tp = map.get(q.topicId);
      if (!tp) continue;
      tp.questionCount++;
      const st = stats[q.id];
      if (st) {
        tp.attempts += st.attempts;
        tp.correct += st.correct;
        tp.wrong += st.wrong;
      }
    }
    for (const tp of map.values()) tp.accuracy = tp.attempts > 0 ? Math.round((tp.correct / tp.attempts) * 100) : null;
    return Array.from(map.values());
  }, [questions, stats]);
}
