import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  CaseAttempt,
  CaseResult,
  CourseStatus,
  Flashcard,
  FlashcardStat,
  FlashcardStatus,
  Question,
  QuestionStat,
  SimulatorState,
  TestConfig,
  TestResultSummary,
  ThemeMode,
} from '../types';
import type { ActicData, ActicExamLevel, ActicExamResult } from '../types/actic';
import { CASE_QUESTIONS, STUDY_PLAN } from '../lib/data';
import { CRITERIA_VERSION, DEFAULT_PENALTY, DONE_STATUSES, isActicLevel } from '../lib/scoring';

export const STORAGE_KEY = 'ics-c1-158-store';
export const STORE_VERSION = 1;
const MAX_HISTORY = 100;
export const AUTO_MASTER_STREAK = 3;

/** Dades persistides de l'usuari (sense accions). */
export interface StudyData {
  questionStats: Record<string, QuestionStat>;
  flashcardStats: Record<string, FlashcardStat>;
  /** taskId -> data ISO en què es va completar */
  completedTasks: Record<string, string>;
  courseStatus: Record<string, CourseStatus>;
  simulator: SimulatorState;
  customQuestions: Question[];
  customFlashcards: Flashcard[];
  testHistory: TestResultSummary[];
  /** Darrer cop que s'han esborrat els tests (ISO). En sincronitzar, el que sigui anterior no torna. */
  testsResetAt: string | null;
  /** Darrer resultat de cada supòsit pràctic. */
  caseAttempts: Record<string, CaseAttempt>;
  /** Apartat ACTIC: progrés separat del de les oposicions. */
  actic: ActicData;
  theme: ThemeMode;
  autoMaster: boolean;
  lastTestConfig: TestConfig;
}

interface StudyActions {
  recordAnswer: (questionId: string, isCorrect: boolean) => void;
  setNote: (questionId: string, note: string) => void;
  setMastered: (questionId: string, mastered: boolean) => void;
  resetQuestionStat: (questionId: string) => void;
  rateFlashcard: (flashcardId: string, status: FlashcardStatus) => void;
  resetFlashcards: (ids?: string[]) => void;
  toggleTask: (taskId: string) => void;
  setTasksDone: (taskIds: string[], done: boolean) => void;
  setCourseStatus: (courseId: string, status: CourseStatus) => void;
  updateSimulator: (patch: Partial<SimulatorState>) => void;
  addTestResult: (result: TestResultSummary) => void;
  clearTests: () => void;
  setCaseResults: (results: Record<string, CaseResult>) => void;
  setActicLevel: (level: ActicExamLevel) => void;
  recordActic: (results: { id: string; fraction: number }[]) => void;
  addActicResult: (result: ActicExamResult) => void;
  toggleActicStep: (key: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setAutoMaster: (value: boolean) => void;
  setLastTestConfig: (config: TestConfig) => void;
  importContent: (questions: Question[], flashcards: Flashcard[]) => { added: number; updated: number };
  removeCustomContent: () => void;
  restoreBackup: (data: Partial<StudyData>) => void;
  resetAll: () => void;
}

export type StudyStore = StudyData & StudyActions;

export const emptyQuestionStat = (): QuestionStat => ({
  attempts: 0,
  correct: 0,
  wrong: 0,
  errorStreak: 0,
  correctStreak: 0,
  lastAnswered: null,
  mastered: false,
  note: '',
});

export function createInitialData(): StudyData {
  const plan = STUDY_PLAN.meritsPlan;
  return {
    questionStats: {},
    flashcardStats: {},
    completedTasks: {},
    courseStatus: Object.fromEntries(plan.courses.map((c) => [c.id, c.status])),
    simulator: {
      ex1: 35,
      ex2: 35,
      courseHours: 0,
      syncWithPlan: true,
      experience: 0,
      expMonthsICS: 0,
      expMonthsOther: 0,
      catalanC1: plan.catalan.status === 'acreditat',
      actic: false,
      acticLevel: 'cap',
      others: 0,
    },
    customQuestions: [],
    customFlashcards: [],
    testHistory: [],
    testsResetAt: null,
    caseAttempts: {},
    actic: { level: 'mitja', stats: {}, history: [], steps: {} },
    theme: 'system',
    autoMaster: true,
    lastTestConfig: {
      block: 'tots',
      topicIds: [],
      count: 20,
      mode: 'practica',
      penalty: DEFAULT_PENALTY,
      source: 'tots',
      minutesPerQuestion: 1,
      criteria: CRITERIA_VERSION,
    },
  };
}

/** Combina dades parcials (backup o versió antiga) amb els valors per defecte. */
export function sanitizeData(partial: Partial<StudyData> | undefined | null): StudyData {
  const base = createInitialData();
  if (!partial || typeof partial !== 'object') return base;
  return {
    ...base,
    ...partial,
    courseStatus: { ...base.courseStatus, ...(partial.courseStatus ?? {}) },
    simulator: migrateSimulator({ ...base.simulator, ...(partial.simulator ?? {}) }, partial.simulator),
    lastTestConfig: migrateConfig(base.lastTestConfig, partial.lastTestConfig),
    questionStats: partial.questionStats ?? {},
    flashcardStats: partial.flashcardStats ?? {},
    completedTasks: partial.completedTasks ?? {},
    customQuestions: Array.isArray(partial.customQuestions) ? partial.customQuestions : [],
    customFlashcards: Array.isArray(partial.customFlashcards) ? partial.customFlashcards : [],
    testHistory: Array.isArray(partial.testHistory) ? partial.testHistory : [],
    testsResetAt: partial.testsResetAt ?? null,
    caseAttempts: partial.caseAttempts && typeof partial.caseAttempts === 'object' ? partial.caseAttempts : {},
    actic: {
      level: partial.actic?.level === 'avancat' ? 'avancat' : 'mitja',
      stats: partial.actic?.stats ?? {},
      history: Array.isArray(partial.actic?.history) ? partial.actic.history : [],
      steps: migrateActicSteps(partial),
    },
  };
}

/** L'ACTIC es marcava al pla amb un estat a part; ara val el certificat marcat a l'apartat de l'ACTIC. */
function migrateActicSteps(partial: Partial<StudyData>): Record<string, string> {
  const steps = partial.actic?.steps ?? {};
  const old = (partial as { acticStatus?: CourseStatus }).acticStatus;
  if (!old || !DONE_STATUSES.includes(old) || steps['avancat:certificat']) return steps;
  return { ...steps, 'avancat:certificat': new Date().toISOString() };
}

/** Fins al 23/12/2026 l'app deia per error que els errors no restaven i desava 0 com a valor per defecte. */
function migrateConfig(base: TestConfig, saved: Partial<TestConfig> | undefined): TestConfig {
  const config = { ...base, ...saved };
  if (saved && !saved.criteria) return { ...config, penalty: saved.penalty || DEFAULT_PENALTY, criteria: CRITERIA_VERSION };
  return config;
}

/** Còpies antigues tenien l'ACTIC com a booleà (+1): es tradueix a nivell avançat. */
function migrateSimulator(sim: SimulatorState, raw: Partial<SimulatorState> | undefined): SimulatorState {
  const acticLevel = isActicLevel(raw?.acticLevel) ? raw.acticLevel : raw?.actic ? 'avancat' : 'cap';
  return {
    ...sim,
    acticLevel,
    expMonthsICS: Number.isFinite(sim.expMonthsICS) ? sim.expMonthsICS : 0,
    expMonthsOther: Number.isFinite(sim.expMonthsOther) ? sim.expMonthsOther : 0,
  };
}

const CASE_QUESTION_IDS = new Set(CASE_QUESTIONS.map((q) => q.id));

/** Treu els tests i les respostes fins a `resetAt`. Conserva els supòsits i les notes personals. */
export function dropTestsUntil<T extends Pick<StudyData, 'questionStats' | 'testHistory'>>(data: T, resetAt: string | null): T {
  if (!resetAt) return data;
  const questionStats: Record<string, QuestionStat> = {};
  for (const [id, stat] of Object.entries(data.questionStats)) {
    if (CASE_QUESTION_IDS.has(id) || (stat.lastAnswered ?? '') > resetAt) questionStats[id] = stat;
    else if (stat.note) questionStats[id] = { ...emptyQuestionStat(), note: stat.note };
  }
  return { ...data, questionStats, testHistory: data.testHistory.filter((h) => h.exercise === 'suposits' || h.date > resetAt) };
}

export function pickData(state: StudyStore): StudyData {
  return {
    questionStats: state.questionStats,
    flashcardStats: state.flashcardStats,
    completedTasks: state.completedTasks,
    courseStatus: state.courseStatus,
    simulator: state.simulator,
    customQuestions: state.customQuestions,
    customFlashcards: state.customFlashcards,
    testHistory: state.testHistory,
    testsResetAt: state.testsResetAt,
    caseAttempts: state.caseAttempts,
    actic: state.actic,
    theme: state.theme,
    autoMaster: state.autoMaster,
    lastTestConfig: state.lastTestConfig,
  };
}

function upsertById<T extends { id: string }>(current: T[], incoming: T[]): { list: T[]; added: number; updated: number } {
  const map = new Map(current.map((x) => [x.id, x]));
  let added = 0;
  let updated = 0;
  for (const item of incoming) {
    if (map.has(item.id)) updated++;
    else added++;
    map.set(item.id, item);
  }
  return { list: Array.from(map.values()), added, updated };
}

export const useStudyStore = create<StudyStore>()(
  persist(
    (set, get) => ({
      ...createInitialData(),

      recordAnswer: (questionId, isCorrect) =>
        set((s) => {
          const prev = s.questionStats[questionId] ?? emptyQuestionStat();
          const next: QuestionStat = {
            ...prev,
            attempts: prev.attempts + 1,
            correct: prev.correct + (isCorrect ? 1 : 0),
            wrong: prev.wrong + (isCorrect ? 0 : 1),
            errorStreak: isCorrect ? 0 : prev.errorStreak + 1,
            correctStreak: isCorrect ? prev.correctStreak + 1 : 0,
            lastAnswered: new Date().toISOString(),
          };
          if (!isCorrect) next.mastered = false;
          else if (s.autoMaster && next.wrong > 0 && next.correctStreak >= AUTO_MASTER_STREAK) next.mastered = true;
          return { questionStats: { ...s.questionStats, [questionId]: next } };
        }),

      setNote: (questionId, note) =>
        set((s) => {
          const prev = s.questionStats[questionId] ?? emptyQuestionStat();
          return { questionStats: { ...s.questionStats, [questionId]: { ...prev, note } } };
        }),

      setMastered: (questionId, mastered) =>
        set((s) => {
          const prev = s.questionStats[questionId] ?? emptyQuestionStat();
          return {
            questionStats: {
              ...s.questionStats,
              [questionId]: { ...prev, mastered, correctStreak: mastered ? prev.correctStreak : 0 },
            },
          };
        }),

      resetQuestionStat: (questionId) =>
        set((s) => {
          const prev = s.questionStats[questionId];
          return {
            questionStats: { ...s.questionStats, [questionId]: { ...emptyQuestionStat(), note: prev?.note ?? '' } },
          };
        }),

      rateFlashcard: (flashcardId, status) =>
        set((s) => {
          const prev = s.flashcardStats[flashcardId];
          return {
            flashcardStats: {
              ...s.flashcardStats,
              [flashcardId]: { status, reviews: (prev?.reviews ?? 0) + 1, lastReviewed: new Date().toISOString() },
            },
          };
        }),

      resetFlashcards: (ids) =>
        set((s) => {
          if (!ids) return { flashcardStats: {} };
          const next = { ...s.flashcardStats };
          for (const id of ids) delete next[id];
          return { flashcardStats: next };
        }),

      toggleTask: (taskId) =>
        set((s) => {
          const next = { ...s.completedTasks };
          if (next[taskId]) delete next[taskId];
          else next[taskId] = new Date().toISOString();
          return { completedTasks: next };
        }),

      setTasksDone: (taskIds, done) =>
        set((s) => {
          const next = { ...s.completedTasks };
          const now = new Date().toISOString();
          for (const id of taskIds) {
            if (done) next[id] = next[id] ?? now;
            else delete next[id];
          }
          return { completedTasks: next };
        }),

      setCourseStatus: (courseId, status) => set((s) => ({ courseStatus: { ...s.courseStatus, [courseId]: status } })),

      updateSimulator: (patch) => set((s) => ({ simulator: { ...s.simulator, ...patch } })),

      addTestResult: (result) => set((s) => ({ testHistory: [result, ...s.testHistory].slice(0, MAX_HISTORY) })),

      clearTests: () =>
        set((s) => {
          const testsResetAt = new Date().toISOString();
          const { questionStats, testHistory } = dropTestsUntil(s, testsResetAt);
          return { questionStats, testHistory, testsResetAt };
        }),

      setCaseResults: (results) =>
        set((s) => {
          const next = { ...s.caseAttempts };
          for (const [id, result] of Object.entries(results)) {
            next[id] = { ...next[id], answers: next[id]?.answers ?? {}, result, updatedAt: result.date };
          }
          return { caseAttempts: next };
        }),

      setActicLevel: (level) => set((s) => ({ actic: { ...s.actic, level } })),

      recordActic: (results) =>
        set((s) => {
          const stats = { ...s.actic.stats };
          const now = new Date().toISOString();
          for (const { id, fraction } of results) {
            const prev = stats[id];
            stats[id] = {
              attempts: (prev?.attempts ?? 0) + 1,
              last: fraction,
              best: Math.max(prev?.best ?? 0, fraction),
              lastAnswered: now,
            };
          }
          return { actic: { ...s.actic, stats } };
        }),

      addActicResult: (result) =>
        set((s) => ({ actic: { ...s.actic, history: [result, ...s.actic.history].slice(0, MAX_HISTORY) } })),

      toggleActicStep: (key) =>
        set((s) => {
          const steps = { ...s.actic.steps };
          if (steps[key]) delete steps[key];
          else steps[key] = new Date().toISOString();
          return { actic: { ...s.actic, steps } };
        }),

      setTheme: (theme) => set({ theme }),

      setAutoMaster: (value) => set({ autoMaster: value }),

      setLastTestConfig: (config) => set({ lastTestConfig: config }),

      importContent: (questions, flashcards) => {
        const s = get();
        const q = upsertById(s.customQuestions, questions);
        const f = upsertById(s.customFlashcards, flashcards);
        set({ customQuestions: q.list, customFlashcards: f.list });
        return { added: q.added + f.added, updated: q.updated + f.updated };
      },

      removeCustomContent: () => set({ customQuestions: [], customFlashcards: [] }),

      restoreBackup: (data) => set(sanitizeData(data)),

      resetAll: () => set(createInitialData()),
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => pickData(state),
      merge: (persisted, current) => ({ ...current, ...sanitizeData(persisted as Partial<StudyData>) }),
    },
  ),
);
