import type { Question, QuestionStat, TestConfig } from '../types';
import { isFailed } from './progress';
import { shuffle } from './utils';

export const COUNT_OPTIONS = [10, 20, 30, 50, 60, 100] as const;

/**
 * Prova completa amb el format de les categories tècniques C1 publicades el 22/12/2026
 * (55-60 preguntes de test i 35-50 de supòsits, unes 2 hores en total per a tots dos exercicis).
 */
export const FULL_EXAM = { questions: 60, cases: 4, minutesPerQuestion: 1.2 } as const;

/** Opcions que depenen de la posició o d'altres opcions: no es poden barrejar. */
const POSITIONAL_OPTION = /\b(anteriors|totes les|cap de les|ambdues|les dues|a i b|b i c|a, b|a o b)\b/i;

/** Retorna una còpia de la pregunta amb les opcions barrejades i l'índex correcte actualitzat. */
export function shuffleOptions(q: Question): Question {
  if (q.options.some((o) => POSITIONAL_OPTION.test(o))) return q;
  const order = shuffle(q.options.map((_, i) => i));
  return { ...q, options: order.map((i) => q.options[i]), correctIndex: order.indexOf(q.correctIndex) };
}

/** Preguntes que compleixen els filtres de bloc, tema i origen. */
export function filterQuestions(
  all: Question[],
  config: Pick<TestConfig, 'block' | 'topicIds' | 'source'>,
  stats: Record<string, QuestionStat>,
): Question[] {
  return all.filter((q) => {
    if (q.caseId && config.source !== 'errors') return false;
    if (config.block !== 'tots' && q.block !== config.block) return false;
    if (config.topicIds.length > 0 && !config.topicIds.includes(q.topicId)) return false;
    if (config.source === 'errors' && !isFailed(stats[q.id])) return false;
    if (config.source === 'noves' && (stats[q.id]?.attempts ?? 0) > 0) return false;
    return true;
  });
}

/** Selecciona i barreja les preguntes d'un test. En mode errors prioritza les més fallades. */
export function buildTest(all: Question[], config: TestConfig, stats: Record<string, QuestionStat>): Question[] {
  const pool = filterQuestions(all, config, stats);
  if (config.source === 'errors') {
    const prioritized = shuffle(pool).sort((a, b) => {
      const sa = stats[a.id];
      const sb = stats[b.id];
      return (sb?.wrong ?? 0) - (sa?.wrong ?? 0) || (sb?.errorStreak ?? 0) - (sa?.errorStreak ?? 0);
    });
    return shuffle(prioritized.slice(0, config.count));
  }
  return shuffle(pool).slice(0, config.count);
}
