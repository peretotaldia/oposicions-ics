// ---------- Contingut (dades estàtiques i importades) ----------

export type Block = 'transversal' | 'especific';
export type BlockFilter = Block | 'tots';

export interface Topic {
  id: string;
  code: string;
  block: Block;
  title: string;
  description: string;
}

export interface Question {
  id: string;
  topicId: string;
  block: Block;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  reference?: string;
}

export interface Flashcard {
  id: string;
  topicId: string;
  front: string;
  back: string;
}

export interface StudyTask {
  id: string;
  label: string;
  hours: number;
  topicIds: string[];
}

export interface StudyWeek {
  week: number;
  focus: string;
  tasks: StudyTask[];
}

export interface StudyMonth {
  month: number;
  title: string;
  weeks: StudyWeek[];
}

export type CourseStatus = 'pendent' | 'en_curs' | 'acabat' | 'diploma_rebut';

export interface Course {
  id: string;
  title: string;
  hours: number;
  targetMonth: number;
  relatedTopics: string[];
  status: CourseStatus;
}

export interface StudyPlan {
  targetHoursPerWeek: number;
  meritsPlan: {
    courses: Course[];
    actic: { targetMonth: number; targetLevel: string; status: CourseStatus };
    catalan: { level: string; status: string };
  };
  months: StudyMonth[];
}

// ---------- Estat de l'usuari (persistit) ----------

export interface QuestionStat {
  attempts: number;
  correct: number;
  wrong: number;
  /** Errors consecutius (es reinicia en encertar). */
  errorStreak: number;
  /** Encerts consecutius (per a l'auto-neteja després de 3). */
  correctStreak: number;
  /** ISO 8601 */
  lastAnswered: string | null;
  mastered: boolean;
  note: string;
}

export type FlashcardStatus = 'nova' | 'no_la_se' | 'dubte' | 'apresa';

export interface FlashcardStat {
  status: FlashcardStatus;
  reviews: number;
  lastReviewed: string | null;
}

export type ActicLevel = 'cap' | 'basic' | 'mitja' | 'avancat';

export interface SimulatorState {
  ex1: number;
  ex2: number;
  courseHours: number;
  syncWithPlan: boolean;
  /** Punts d'experiència (0-30). Es pot calcular a partir dels mesos treballats. */
  experience: number;
  /** Mesos complets a l'ICS/SNS en la mateixa categoria (0,358 pts/mes). */
  expMonthsICS: number;
  /** Mesos complets al SISCAT o altres administracions (0,179 pts/mes, màx. 15). */
  expMonthsOther: number;
  catalanC1: boolean;
  /** @deprecated substituït per acticLevel; es manté per compatibilitat amb còpies antigues. */
  actic: boolean;
  acticLevel: ActicLevel;
  /** Superació de la fase d'oposició en una convocatòria anterior sense plaça (5 punts) o altres mèrits. */
  others: number;
}

export type ThemeMode = 'light' | 'dark' | 'system';

export type TestMode = 'practica' | 'examen';
export type Penalty = 0 | 0.25 | 0.33;
export type TestSource = 'tots' | 'errors' | 'noves';

export interface TestConfig {
  block: BlockFilter;
  topicIds: string[];
  count: number;
  mode: TestMode;
  penalty: Penalty;
  source: TestSource;
  minutesPerQuestion: number;
}

export interface TestResultSummary {
  id: string;
  date: string;
  mode: TestMode;
  source: TestSource;
  block: BlockFilter;
  topicIds: string[];
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  penalty: Penalty;
  score50: number;
  score100: number;
  apte: boolean;
  durationSec: number;
}

// ---------- Supòsits pràctics (exercici 2) ----------

export interface CaseTask {
  id: string;
  prompt: string;
  points: number;
  modelAnswer: string;
  /** Punts clau que ha de contenir una bona resposta (autoavaluació). */
  keyPoints: string[];
}

export interface PracticalCase {
  id: string;
  title: string;
  topicIds: string[];
  minutes: number;
  context: string;
  tasks: CaseTask[];
}

export interface CaseAttempt {
  answers: Record<string, string>;
  /** taskId -> punts clau marcats com a presents a la resposta */
  checks: Record<string, boolean[]>;
  revealed: boolean;
  startedAt: string | null;
  updatedAt: string | null;
}

export interface BackupFile {
  app: 'ics-c1-158';
  version: number;
  exportedAt: string;
  data: Record<string, unknown>;
}
