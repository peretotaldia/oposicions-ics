import acticJson from '../data/actic.json';
import type {
  ActicAnswer,
  ActicArea,
  ActicExamLevel,
  ActicItem,
  ActicItemStat,
  ActicItemType,
  ActicSimStep,
} from '../types/actic';
import { shuffle } from './utils';

interface ActicBank {
  indicators: Record<ActicExamLevel, { code: string; text: string }[]>;
  notes: Record<ActicExamLevel, Record<string, string[]>>;
  items: ActicItem[];
}

const BANK = acticJson as unknown as ActicBank;

export const ACTIC_ITEMS = BANK.items;
export const ACTIC_INDICATORS = BANK.indicators;
export const ACTIC_NOTES = BANK.notes;
const BY_ID = new Map(ACTIC_ITEMS.map((x) => [x.id, x]));
export const acticItem = (id: string) => BY_ID.get(id);

export const LEVELS: Record<ActicExamLevel, { label: string; profile: string }> = {
  mitja: { label: 'Mitjà', profile: 'Actiu' },
  avancat: { label: 'Avançat', profile: 'Transformador' },
};

export const AREAS: Record<ActicArea, string> = {
  '1': 'Cerca, gestió i anàlisi de la informació',
  '2': 'Comunicació i col·laboració',
  '3': 'Creació de continguts, programació i fabricació',
  '4': 'Seguretat, benestar i civisme digital',
  '5': 'Autonomia i resolució de problemes',
};
export const AREA_IDS = Object.keys(AREAS) as ActicArea[];

export const COMPETENCES: Record<string, string> = {
  '1.1': 'Cerca, selecciona i contrasta informació',
  '1.2': 'Organitza la informació i les dades',
  '1.3': 'Analitza, explota i visualitza dades',
  '2.1': 'Interacciona i comparteix informació',
  '2.2': 'Col·labora amb altres persones',
  '2.3': 'Participa en la transformació social i cultural',
  '3.1': 'Crea i edita continguts digitals',
  '3.2': 'Dissenya, integra i reelabora continguts',
  '3.3': 'Dissenya i fabrica objectes',
  '3.4': 'Programa',
  '4.1': 'Protegeix sistemes, dispositius i continguts',
  '4.2': 'Protegeix dades personals i la privacitat',
  '4.3': "Protegeix la salut, el benestar i l'entorn",
  '4.4': 'Gestiona la identitat i els perfils digitals',
  '4.5': "Actua cívicament en l'entorn digital",
  '5.1': 'Comprèn els fonaments de la tecnologia digital',
  '5.2': 'Identifica necessitats i aplica solucions digitals',
  '5.3': "S'actualitza en competència digital",
  '5.4': 'Resol problemes tècnics',
};

/** Pes segons el grau d'interacció (matriu oficial vigent des del 15/9/2026). */
export const TYPE_INFO: Record<ActicItemType, { label: string; weight: number; hint: string }> = {
  tf: { label: 'Cert o fals', weight: 0.8, hint: "Digues si l'afirmació és certa o falsa." },
  single: { label: 'Selecció simple', weight: 0.8, hint: 'Només una resposta és correcta.' },
  multi: { label: 'Selecció múltiple', weight: 0.8, hint: "Tria totes les respostes correctes. N'hi ha més d'una." },
  match: { label: 'Aparellar', weight: 1, hint: 'Tria la parella de cada element.' },
  group: { label: 'Agrupar', weight: 1, hint: 'Assigna cada element al seu grup.' },
  blanks: { label: 'Omplir buits', weight: 1, hint: 'Tria què va a cada buit.' },
  order: { label: 'Ordenar accions', weight: 1.2, hint: "Posa els passos en ordre amb les fletxes, de dalt a baix." },
  sim: { label: 'Simulació', weight: 1.2, hint: 'Resol cada pas. Tens tres intents: valen 100 %, 50 % i 25 %.' },
};

export const SIM_ATTEMPTS = 3;
const SIM_COEFFICIENTS = [1, 0.5, 0.25];

export const EXAM = { questions: 60, minutes: 100, passMark: 70 } as const;

export const areaOf = (item: ActicItem) => item.indicator[0] as ActicArea;
export const competenceOf = (item: ActicItem) => item.indicator.slice(0, 3);
export const itemsOfLevel = (level: ActicExamLevel) => ACTIC_ITEMS.filter((x) => x.level === level);

// ---------------------------------------------------------------- respostes

/** Elements d'una activitat d'agrupar, amb el grup correcte de cadascun. */
export function groupEntries(item: ActicItem): { text: string; group: number }[] {
  return item.type === 'group' ? item.groups.flatMap((g, i) => g.items.map((text) => ({ text, group: i }))) : [];
}

/** Ordre de presentació barrejat (índexs originals). */
export interface ActicView {
  main: number[];
  /** Una llista per buit o per pas de simulació. */
  sub: number[][];
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

function shuffledNotSorted(n: number): number[] {
  for (let i = 0; i < 20; i++) {
    const order = shuffle(range(n));
    if (order.some((x, k) => x !== k)) return order;
  }
  return range(n).reverse();
}

export function createView(item: ActicItem): ActicView {
  switch (item.type) {
    case 'tf':
      return { main: [1, 0], sub: [] };
    case 'single':
    case 'multi':
      return { main: shuffle(range(item.options.length)), sub: [] };
    case 'match':
      return { main: shuffle(range(item.pairs.length)), sub: [shuffle(range(item.pairs.length))] };
    case 'group':
      return { main: shuffle(range(groupEntries(item).length)), sub: [] };
    case 'blanks':
      return { main: [], sub: item.blanks.map((b) => shuffle(range(b.length))) };
    case 'order':
      return { main: shuffledNotSorted(item.steps.length), sub: [] };
    case 'sim':
      return { main: [], sub: item.simSteps.map((s) => shuffle(range(s.options?.length ?? 0))) };
  }
}

export function emptyAnswer(item: ActicItem): ActicAnswer {
  switch (item.type) {
    case 'sim':
      return { kind: 'sim', steps: item.simSteps.map(() => ({ fails: [], solved: false })) };
    case 'match':
      return { kind: 'values', values: item.pairs.map(() => null) };
    case 'group':
      return { kind: 'values', values: groupEntries(item).map(() => null) };
    case 'blanks':
      return { kind: 'values', values: item.blanks.map(() => null) };
    default:
      return { kind: 'values', values: [] };
  }
}

/** Pas de simulació tancat: resolt o amb els tres intents gastats. */
export const simStepClosed = (s: { fails: unknown[]; solved: boolean }) => s.solved || s.fails.length >= SIM_ATTEMPTS;

export function isAnswered(answer: ActicAnswer): boolean {
  if (answer.kind === 'sim') return answer.steps.some((s) => s.solved || s.fails.length > 0);
  return answer.values.some((v) => v !== null);
}

/** Es pot corregir: totes les parts tenen resposta. */
export function isComplete(answer: ActicAnswer): boolean {
  if (answer.kind === 'sim') return answer.steps.every(simStepClosed);
  return answer.values.length > 0 && answer.values.every((v) => v !== null);
}

function normalizeInput(raw: string): string {
  const text = raw.replace(/[“”«»]/g, '"').trim().toUpperCase();
  // A les fórmules no compten els espais, i s'accepta la coma com a separador
  return text.startsWith('=') ? text.replace(/\s+/g, '').replace(/,/g, ';') : text.replace(/\s+/g, ' ');
}

export function isSimStepRight(step: ActicSimStep, value: number | string): boolean {
  if (typeof value === 'number') return value === step.correct;
  return (step.accepted ?? []).some((a) => normalizeInput(a) === normalizeInput(value));
}

/** Puntuació de 0 a 1, proporcional a la part resolta. */
export function scoreItem(item: ActicItem, answer: ActicAnswer): number {
  if (answer.kind === 'sim') {
    const sum = answer.steps.reduce((acc, s) => acc + (s.solved ? (SIM_COEFFICIENTS[s.fails.length] ?? 0) : 0), 0);
    return answer.steps.length ? sum / answer.steps.length : 0;
  }
  const v = answer.values;
  if (!isAnswered(answer)) return 0;
  const share = (total: number, ok: (i: number) => boolean) => range(total).filter(ok).length / total;
  switch (item.type) {
    case 'tf':
      return v[0] === (item.answer ? 1 : 0) ? 1 : 0;
    case 'single':
      return v[0] === item.correct[0] ? 1 : 0;
    case 'multi': {
      const hits = v.filter((x) => x !== null && item.correct.includes(x)).length;
      const misses = v.length - hits;
      return Math.max(0, hits - misses) / item.correct.length;
    }
    case 'match':
      return share(item.pairs.length, (i) => v[i] === i);
    case 'group': {
      const entries = groupEntries(item);
      return share(entries.length, (i) => v[i] === entries[i].group);
    }
    case 'blanks':
      return share(item.blanks.length, (i) => v[i] === 0);
    case 'order':
      return share(item.steps.length, (i) => v[i] === i);
    default:
      return 0;
  }
}

/** Percentatge ponderat pel grau d'interacció, com a la prova oficial. */
export function weightedScore(entries: { item: ActicItem; fraction: number }[]): number {
  let got = 0;
  let max = 0;
  for (const { item, fraction } of entries) {
    const w = TYPE_INFO[item.type].weight;
    got += w * fraction;
    max += w;
  }
  return max ? (got / max) * 100 : 0;
}

// ---------------------------------------------------------------- selecció

const isMastered = (s: ActicItemStat | undefined) => !!s && s.last >= 0.999;
export const isFailed = (s: ActicItemStat | undefined) => !!s && s.last < 0.999;

/** Examen equilibrat: el mateix nombre d'activitats de cada àrea. */
export function buildExam(level: ActicExamLevel, count: number): ActicItem[] {
  const per = Math.floor(count / AREA_IDS.length);
  const picked = AREA_IDS.flatMap((a) =>
    shuffle(itemsOfLevel(level).filter((x) => areaOf(x) === a)).slice(0, per),
  );
  return shuffle(picked);
}

export type PracticeSource = 'tots' | 'noves' | 'errors';

export function practicePool(
  level: ActicExamLevel,
  areas: string[],
  source: PracticeSource,
  stats: Record<string, ActicItemStat>,
): ActicItem[] {
  return itemsOfLevel(level).filter(
    (x) =>
      (!areas.length || areas.includes(areaOf(x)) || areas.includes(competenceOf(x))) &&
      (source === 'tots' || (source === 'noves' ? !stats[x.id] : isFailed(stats[x.id]))),
  );
}

export interface ActicProgress {
  total: number;
  seen: number;
  mastered: number;
  failed: number;
}

export function progressOf(items: ActicItem[], stats: Record<string, ActicItemStat>): ActicProgress {
  let seen = 0;
  let mastered = 0;
  for (const x of items) {
    const s = stats[x.id];
    if (s) seen++;
    if (isMastered(s)) mastered++;
  }
  return { total: items.length, seen, mastered, failed: seen - mastered };
}
