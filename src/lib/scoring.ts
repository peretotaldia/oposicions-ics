import type { ActicLevel, CaseAttempt, CourseStatus, Penalty, PracticalCase, SimulatorState } from '../types';
import { clamp, round } from './utils';

/** Barem del concurs-oposició (150 punts). */
export const SCORING = {
  total: 150,
  examMax: 100,
  exerciseMax: 50,
  exerciseMin: 25,
  meritsMax: 50,
  experienceMax: 30,
  trainingRate: 0.044,
  trainingMaxHours: 300,
  trainingMaxPoints: 13,
  catalan: 1,
  actic: 1,
  othersMax: 5,
  /** Base 11.5 b.1: superació de la fase d'oposició sense plaça. */
  superacio: 5,
  /** Base 11.5 a.1: per mes complet a l'ICS/SNS en la mateixa categoria. */
  expRateICS: 0.358,
  /** Base 11.5 a.2: per mes complet al SISCAT o altres administracions. */
  expRateOther: 0.179,
  expOtherMax: 15,
  /** Dies per mes per convertir dies treballats en mesos complets. */
  daysPerMonth: 30.41,
  /** Examen 100 + formació 13 + català 1 + ACTIC 1 */
  planCeiling: 115,
  targetBand: [90, 100] as const,
} as const;

export const DONE_STATUSES: CourseStatus[] = ['acabat', 'diploma_rebut'];

export function isCourseDone(status: CourseStatus): boolean {
  return DONE_STATUSES.includes(status);
}

/** Base 11.5 b.4: punts de l'ACTIC segons el nivell acreditat. */
export const ACTIC_POINTS: Record<ActicLevel, number> = { cap: 0, basic: 0.5, mitja: 0.8, avancat: 1 };

export const ACTIC_OPTIONS: { value: ActicLevel; label: string }[] = [
  { value: 'cap', label: 'Cap' },
  { value: 'basic', label: 'Bàsic' },
  { value: 'mitja', label: 'Mitjà' },
  { value: 'avancat', label: 'Avançat' },
];

export function isActicLevel(v: unknown): v is ActicLevel {
  return v === 'cap' || v === 'basic' || v === 'mitja' || v === 'avancat';
}

/** Mesos complets a partir de dies treballats (dies / 30,41, sense decimals). */
export function daysToMonths(days: number): number {
  return Math.max(0, Math.floor(days / SCORING.daysPerMonth));
}

/** Punts d'experiència: ICS/SNS a 0,358 pts/mes i altres a 0,179 pts/mes (màx. 15), total màx. 30. */
export function experiencePoints(monthsICS: number, monthsOther: number): number {
  const ics = Math.max(0, Math.floor(monthsICS)) * SCORING.expRateICS;
  const other = Math.min(SCORING.expOtherMax, Math.max(0, Math.floor(monthsOther)) * SCORING.expRateOther);
  return round(Math.min(SCORING.experienceMax, ics + other), 3);
}

export function trainingPoints(hours: number): number {
  const h = clamp(hours, 0, SCORING.trainingMaxHours);
  return round(Math.min(SCORING.trainingMaxPoints, h * SCORING.trainingRate), 2);
}

export interface ScoreBreakdown {
  ex1: number;
  ex2: number;
  exam: number;
  experience: number;
  training: number;
  trainingHours: number;
  catalan: number;
  actic: number;
  others: number;
  merits: number;
  total: number;
  ex1Apte: boolean;
  ex2Apte: boolean;
  apte: boolean;
}

/**
 * Calcula la puntuació del simulador.
 * `effective` permet substituir hores i ACTIC pels valors sincronitzats amb el pla.
 */
export function computeScore(sim: SimulatorState, effective?: { hours: number; acticLevel: ActicLevel }): ScoreBreakdown {
  const hours = effective && sim.syncWithPlan ? effective.hours : sim.courseHours;
  const acticLevel = effective && sim.syncWithPlan ? effective.acticLevel : sim.acticLevel;

  const ex1 = clamp(sim.ex1, 0, SCORING.exerciseMax);
  const ex2 = clamp(sim.ex2, 0, SCORING.exerciseMax);
  const experience = clamp(sim.experience, 0, SCORING.experienceMax);
  const training = trainingPoints(hours);
  const catalan = sim.catalanC1 ? SCORING.catalan : 0;
  const actic = ACTIC_POINTS[isActicLevel(acticLevel) ? acticLevel : 'cap'];
  const others = clamp(sim.others, 0, SCORING.othersMax);

  const exam = round(ex1 + ex2, 2);
  const merits = round(experience + training + catalan + actic + others, 2);
  const ex1Apte = ex1 >= SCORING.exerciseMin;
  const ex2Apte = ex2 >= SCORING.exerciseMin;

  return {
    ex1,
    ex2,
    exam,
    experience,
    training,
    trainingHours: clamp(hours, 0, SCORING.trainingMaxHours),
    catalan,
    actic,
    others,
    merits,
    total: round(exam + merits, 2),
    ex1Apte,
    ex2Apte,
    apte: ex1Apte && ex2Apte,
  };
}

/** Punts d'una tasca d'un supòsit segons els punts clau marcats. */
export function caseTaskPoints(points: number, checks: boolean[] | undefined, keyCount: number): number {
  if (!checks || keyCount === 0) return 0;
  const hit = checks.slice(0, keyCount).filter(Boolean).length;
  return round((hit / keyCount) * points, 2);
}

/** Nota autoavaluada d'un supòsit, escalada a 50. */
export function caseScore50(c: PracticalCase, attempt: CaseAttempt | undefined): number {
  if (!attempt) return 0;
  const max = c.tasks.reduce((a, t) => a + t.points, 0);
  if (max <= 0) return 0;
  const got = c.tasks.reduce((a, t) => a + caseTaskPoints(t.points, attempt.checks[t.id], t.keyPoints.length), 0);
  return round((got / max) * SCORING.exerciseMax, 2);
}

export interface TestScore {
  net: number;
  score50: number;
  score100: number;
  apte: boolean;
}

/** Nota d'un test: encerts − errors × penalització, escalada a 50 i a 100. */
export function computeTestScore(correct: number, wrong: number, total: number, penalty: Penalty): TestScore {
  if (total <= 0) return { net: 0, score50: 0, score100: 0, apte: false };
  const net = correct - wrong * penalty;
  const ratio = clamp(net / total, 0, 1);
  const score50 = round(ratio * SCORING.exerciseMax, 2);
  const score100 = round(ratio * 100, 2);
  return { net: round(net, 2), score50, score100, apte: score50 >= SCORING.exerciseMin };
}

export const PENALTY_OPTIONS: { value: Penalty; label: string }[] = [
  { value: 0, label: 'Sense penalització (com a l\'examen oficial)' },
  { value: 0.25, label: '−0,25 per error' },
  { value: 0.33, label: '−0,33 per error' },
];

export const COURSE_STATUS_LABEL: Record<CourseStatus, string> = {
  pendent: 'Pendent',
  en_curs: 'En curs',
  acabat: 'Acabat',
  diploma_rebut: 'Diploma rebut',
};
