// ---------- Apartat ACTIC (independent de les oposicions) ----------

export type ActicExamLevel = 'mitja' | 'avancat';
export type ActicArea = '1' | '2' | '3' | '4' | '5';

interface ActicItemBase {
  id: string;
  level: ActicExamLevel;
  /** Indicador oficial, p. ex. «1.3.2». */
  indicator: string;
  text: string;
  explanation: string;
}

export interface ActicSimStep {
  prompt: string;
  /** Pas de tria: opcions i índex de la correcta. */
  options?: string[];
  correct?: number;
  /** Pas d'escriptura: respostes acceptades. */
  accepted?: string[];
}

export type ActicItem = ActicItemBase &
  (
    | { type: 'tf'; answer: boolean }
    | { type: 'single' | 'multi'; options: string[]; correct: number[] }
    | { type: 'match'; pairs: [string, string][] }
    | { type: 'group'; groups: { name: string; items: string[] }[] }
    | { type: 'blanks'; segments: string[]; blanks: string[][] }
    | { type: 'order'; steps: string[] }
    | { type: 'sim'; context: string; table?: string[][]; simSteps: ActicSimStep[] }
  );

export type ActicItemType = ActicItem['type'];

/** Estat d'un pas de simulació: intents fallats (índex d'opció o text) i si s'ha resolt. */
export interface ActicSimStepState {
  fails: (number | string)[];
  solved: boolean;
}

/**
 * Resposta d'una activitat, sempre amb els índexs originals del banc:
 * - tf: [0|1] · single/multi: opcions triades · match: parella de cada element
 * - group: grup de cada element · blanks: opció de cada buit · order: ordre dels passos
 */
export type ActicAnswer = { kind: 'values'; values: (number | null)[] } | { kind: 'sim'; steps: ActicSimStepState[] };

export interface ActicItemStat {
  attempts: number;
  /** Darrera puntuació, de 0 a 1. */
  last: number;
  best: number;
  lastAnswered: string | null;
}

export interface ActicExamResult {
  id: string;
  date: string;
  level: ActicExamLevel;
  total: number;
  /** Percentatge sobre la puntuació màxima ponderada. */
  score: number;
  apte: boolean;
  durationSec: number;
  areas: Record<ActicArea, number>;
}

/** Dades persistides i sincronitzades de l'apartat. */
export interface ActicData {
  level: ActicExamLevel;
  stats: Record<string, ActicItemStat>;
  history: ActicExamResult[];
  /** Passos del tràmit fets: «mitja:pagament» -> data ISO. */
  steps: Record<string, string>;
}
