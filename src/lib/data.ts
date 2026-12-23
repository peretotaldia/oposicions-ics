import topicsJson from '../data/topics.json';
import studyPlanJson from '../data/studyPlan.json';
import questionsJson from '../data/questions.json';
import flashcardsJson from '../data/flashcards.json';
import casesJson from '../data/cases.json';
import type { Flashcard, PracticalCase, Question, StudyPlan, StudyTask, Topic } from '../types';

export const TOPICS = topicsJson as Topic[];
export const STUDY_PLAN = studyPlanJson as StudyPlan;
export const BASE_QUESTIONS = questionsJson as Question[];
export const BASE_FLASHCARDS = flashcardsJson as Flashcard[];
export const CASES = casesJson as PracticalCase[];
export const CASE_MAP: Record<string, PracticalCase> = Object.fromEntries(CASES.map((c) => [c.id, c]));
/** Preguntes dels supòsits. No surten als tests normals, però sí als repassos d'errors. */
export const CASE_QUESTIONS: Question[] = CASES.flatMap((c) =>
  c.questions.map((q) => ({ ...q, block: 'especific' as const, caseId: c.id })),
);

export const TOPIC_MAP: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
export const TOPIC_IDS = new Set(TOPICS.map((t) => t.id));

export interface FlatTask {
  task: StudyTask;
  week: number;
  month: number;
  focus: string;
}

/** Totes les sessions del pla en ordre cronològic. */
export const ALL_TASKS: FlatTask[] = STUDY_PLAN.months.flatMap((m) =>
  m.weeks.flatMap((w) => w.tasks.map((task) => ({ task, week: w.week, month: m.month, focus: w.focus }))),
);


/** Fusiona dues llistes per `id`: els elements de `extra` sobreescriuen els de `base`. */
export function mergeById<T extends { id: string }>(base: T[], extra: T[]): T[] {
  if (extra.length === 0) return base;
  const map = new Map<string, T>();
  for (const item of base) map.set(item.id, item);
  for (const item of extra) map.set(item.id, item);
  return Array.from(map.values());
}
