import { useMemo } from 'react';
import type { ActicLevel, Flashcard, Question, QuestionStat } from '../types';
import { BASE_FLASHCARDS, BASE_QUESTIONS, CASES, mergeById, STUDY_PLAN, TOPICS } from '../lib/data';
import { computeCourseHours, computePlanProgress, isFailed } from '../lib/progress';
import { caseScore50, computeScore, isActicLevel } from '../lib/scoring';
import { useStudyStore } from './useStudyStore';

/** Banc de preguntes complet (inicial + importades). */
export function useAllQuestions(): Question[] {
  const custom = useStudyStore((s) => s.customQuestions);
  return useMemo(() => mergeById(BASE_QUESTIONS, custom), [custom]);
}

/** Totes les flashcards (inicials + importades). */
export function useAllFlashcards(): Flashcard[] {
  const custom = useStudyStore((s) => s.customFlashcards);
  return useMemo(() => mergeById(BASE_FLASHCARDS, custom), [custom]);
}

export function useCourseHours() {
  const courseStatus = useStudyStore((s) => s.courseStatus);
  const acticStatus = useStudyStore((s) => s.acticStatus);
  return useMemo(() => computeCourseHours(courseStatus, acticStatus), [courseStatus, acticStatus]);
}

export function usePlanProgress() {
  const completed = useStudyStore((s) => s.completedTasks);
  return useMemo(() => computePlanProgress(completed), [completed]);
}

/** Nivell d'ACTIC previst al pla de mèrits. */
const PLAN_ACTIC_LEVEL: ActicLevel = isActicLevel(STUDY_PLAN.meritsPlan.actic.targetLevel)
  ? STUDY_PLAN.meritsPlan.actic.targetLevel
  : 'avancat';

/** Puntuació del simulador amb hores i ACTIC sincronitzats amb el pla si cal. */
export function useScore() {
  const sim = useStudyStore((s) => s.simulator);
  const hours = useCourseHours();
  return useMemo(
    () => computeScore(sim, { hours: hours.done, acticLevel: hours.acticDone ? PLAN_ACTIC_LEVEL : 'cap' }),
    [sim, hours],
  );
}

/** Mitjana (sobre 50) dels supòsits pràctics autoavaluats. */
export function useCasesAverage(): { avg: number | null; count: number } {
  const attempts = useStudyStore((s) => s.caseAttempts);
  return useMemo(() => {
    const scores: number[] = [];
    for (const c of CASES) {
      const a = attempts[c.id];
      if (a?.revealed) scores.push(caseScore50(c, a));
    }
    if (scores.length === 0) return { avg: null, count: 0 };
    return { avg: Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10, count: scores.length };
  }, [attempts]);
}

export interface FailedEntry {
  question: Question;
  stat: QuestionStat;
}

/** Preguntes fallades no dominades, de més a menys errors acumulats. */
export function useFailedQuestions(): FailedEntry[] {
  const questions = useAllQuestions();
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
  const questions = useAllQuestions();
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
