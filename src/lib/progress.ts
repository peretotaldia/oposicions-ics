import type { ActicLevel, CourseStatus, QuestionStat } from '../types';
import { ALL_TASKS, STUDY_PLAN, type FlatTask } from './data';
import { isCourseDone, SCORING } from './scoring';
import { pct } from './utils';

export interface CourseHours {
  /** Hores comptabilitzables (acabat + diploma rebut), limitades a 300 */
  done: number;
  diploma: number;
  finished: number;
  inProgress: number;
  pending: number;
  planned: number;
  coursesDone: number;
  coursesTotal: number;
}

export function computeCourseHours(courseStatus: Record<string, CourseStatus>): CourseHours {
  let diploma = 0;
  let finished = 0;
  let inProgress = 0;
  let pending = 0;
  let coursesDone = 0;
  for (const c of STUDY_PLAN.meritsPlan.courses) {
    const st = courseStatus[c.id] ?? c.status;
    if (st === 'diploma_rebut') diploma += c.hours;
    else if (st === 'acabat') finished += c.hours;
    else if (st === 'en_curs') inProgress += c.hours;
    else pending += c.hours;
    if (isCourseDone(st)) coursesDone++;
  }
  return {
    done: Math.min(SCORING.trainingMaxHours, diploma + finished),
    diploma,
    finished,
    inProgress,
    pending,
    planned: diploma + finished + inProgress + pending,
    coursesDone,
    coursesTotal: STUDY_PLAN.meritsPlan.courses.length,
  };
}

/** Nivell d'ACTIC que ja tens, segons els certificats marcats. Només compta el més alt. */
export function acticLevelObtained(steps: Record<string, string>): ActicLevel {
  if (steps['avancat:certificat']) return 'avancat';
  return steps['mitja:certificat'] ? 'mitja' : 'cap';
}

export interface MonthProgress {
  month: number;
  title: string;
  done: number;
  total: number;
  pct: number;
}

export interface PlanProgress {
  done: number;
  total: number;
  pct: number;
  hoursDone: number;
  hoursTotal: number;
  weeksCompleted: number;
  byMonth: MonthProgress[];
  next: FlatTask | null;
}

export function computePlanProgress(completed: Record<string, string>): PlanProgress {
  let done = 0;
  let hoursDone = 0;
  let hoursTotal = 0;
  let next: FlatTask | null = null;
  for (const ft of ALL_TASKS) {
    hoursTotal += ft.task.hours;
    if (completed[ft.task.id]) {
      done++;
      hoursDone += ft.task.hours;
    } else if (!next) {
      next = ft;
    }
  }
  let weeksCompleted = 0;
  const byMonth = STUDY_PLAN.months.map((m) => {
    let mDone = 0;
    let mTotal = 0;
    for (const w of m.weeks) {
      const wDone = w.tasks.filter((t) => completed[t.id]).length;
      if (wDone === w.tasks.length) weeksCompleted++;
      mDone += wDone;
      mTotal += w.tasks.length;
    }
    return { month: m.month, title: m.title, done: mDone, total: mTotal, pct: pct(mDone, mTotal) };
  });
  return { done, total: ALL_TASKS.length, pct: pct(done, ALL_TASKS.length), hoursDone, hoursTotal, weeksCompleted, byMonth, next };
}

export function isFailed(stat: QuestionStat | undefined): boolean {
  return !!stat && stat.wrong > 0 && !stat.mastered;
}
