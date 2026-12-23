import { create } from 'zustand';
import type { CaseAttempt, FlashcardStat, QuestionStat } from '../types';
import type { ActicItemStat } from '../types/actic';
import { dropTestsUntil, pickData, sanitizeData, useStudyStore, type StudyData } from '../store/useStudyStore';
import { buildBackup, parseBackup } from './backup';

/**
 * Sincronització del progrés entre ordinadors amb un Gist secret de GitHub.
 *
 * - El token (només amb permís «gist») es desa al localStorage de cada navegador.
 * - Cada canvi local es puja al cap d'uns segons; en obrir l'app o tornar-hi
 *   es baixa la versió del núvol si un altre ordinador l'ha canviat.
 * - Si tots dos costats han canviat, es combinen (no es perd cap resposta).
 */

const CONFIG_KEY = 'ics-c1-158-sync';
const GIST_FILE = 'oposicions-ics-c1-158-progres.json';
const GIST_DESCRIPTION = "Progrés de l'app Oposicions ICS C1-158 (sincronització automàtica, no l'editis)";
const API = 'https://api.github.com';
const PUSH_DELAY_MS = 1500;
const PULL_THROTTLE_MS = 20_000;
const MAX_HISTORY = 100;

export const TOKEN_URL =
  'https://github.com/settings/tokens/new?scopes=gist&description=Oposicions%20ICS%20(sincronitzaci%C3%B3)';

interface SyncConfig {
  token: string;
  login: string;
  gistId: string;
  /** savedAt de la versió del núvol amb què aquest navegador està al dia. */
  syncedAt: string | null;
  /** Darrer canvi local (ISO). */
  localUpdatedAt: string | null;
}

export type SyncStatus = 'off' | 'syncing' | 'ok' | 'pending' | 'error';

interface SyncState {
  status: SyncStatus;
  login: string | null;
  gistId: string | null;
  lastSync: string | null;
  error: string | null;
}

export const useSyncStore = create<SyncState>()(() => ({
  status: 'off',
  login: null,
  gistId: null,
  lastSync: null,
  error: null,
}));

class SyncError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

// ---------------------------------------------------------------- configuració

function loadConfig(): SyncConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Partial<SyncConfig>;
    if (!c.token || !c.gistId) return null;
    return {
      token: c.token,
      login: c.login ?? '',
      gistId: c.gistId,
      syncedAt: c.syncedAt ?? null,
      localUpdatedAt: c.localUpdatedAt ?? null,
    };
  } catch {
    return null;
  }
}

let config: SyncConfig | null = loadConfig();

function saveConfig() {
  if (config) localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  else localStorage.removeItem(CONFIG_KEY);
}

const setState = (patch: Partial<SyncState>) => useSyncStore.setState(patch);

// ---------------------------------------------------------------- API de GitHub

async function api<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw new SyncError('Sense connexió amb GitHub. Es tornarà a provar automàticament.');
  }
  if (res.status === 401) throw new SyncError('El token no és vàlid o ha caducat. Torna a connectar amb un token nou.', 401);
  if (res.status === 403) throw new SyncError('GitHub ha rebutjat la petició. Comprova que el token té el permís «gist».', 403);
  if (!res.ok) throw new SyncError(`GitHub ha respost amb l'error ${res.status}.`, res.status);
  return (await res.json()) as T;
}

interface GistFile {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}
interface Gist {
  id: string;
  files: Record<string, GistFile | null>;
}

interface RemoteVersion {
  savedAt: string;
  data: Partial<StudyData>;
}

async function readFile(file: GistFile | null | undefined): Promise<RemoteVersion | null> {
  if (!file) return null;
  let text = file.content ?? '';
  if (file.truncated && file.raw_url) {
    const res = await fetch(file.raw_url, { cache: 'no-store' });
    if (!res.ok) throw new SyncError("No s'ha pogut llegir el progrés desat a GitHub.");
    text = await res.text();
  }
  try {
    const json = JSON.parse(text) as { savedAt?: string; exportedAt?: string };
    const data = parseBackup(json);
    if (!data) return null;
    return { savedAt: json.savedAt ?? json.exportedAt ?? '', data };
  } catch {
    return null;
  }
}

function serialize(data: StudyData, savedAt: string): string {
  return JSON.stringify({ ...buildBackup(data), savedAt });
}

async function findGist(token: string): Promise<Gist | null> {
  for (let page = 1; page <= 5; page++) {
    const list = await api<Gist[]>(token, `/gists?per_page=100&page=${page}`);
    const found = list.find((g) => g.files && GIST_FILE in g.files);
    if (found) return found;
    if (list.length < 100) break;
  }
  return null;
}

async function createGist(token: string, data: StudyData, savedAt: string): Promise<Gist> {
  return api<Gist>(token, '/gists', {
    method: 'POST',
    body: JSON.stringify({ description: GIST_DESCRIPTION, public: false, files: { [GIST_FILE]: { content: serialize(data, savedAt) } } }),
  });
}

// ---------------------------------------------------------------- combinació

function newer(a: string | null | undefined, b: string | null | undefined): boolean {
  return (a ?? '') > (b ?? '');
}

function mergeRecord<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out: Record<string, T> = { ...b };
  for (const [k, v] of Object.entries(a)) out[k] = k in b ? pick(v, b[k]) : v;
  return out;
}

const pickQuestionStat = (x: QuestionStat, y: QuestionStat): QuestionStat => {
  const base = x.attempts !== y.attempts ? (x.attempts > y.attempts ? x : y) : newer(x.lastAnswered, y.lastAnswered) ? x : y;
  const other = base === x ? y : x;
  return base.note || !other.note ? base : { ...base, note: other.note };
};

const pickFlashcardStat = (x: FlashcardStat, y: FlashcardStat): FlashcardStat =>
  x.reviews !== y.reviews ? (x.reviews > y.reviews ? x : y) : newer(x.lastReviewed, y.lastReviewed) ? x : y;

const pickCase = (x: CaseAttempt, y: CaseAttempt): CaseAttempt => {
  const [last, first] = newer(y.updatedAt, x.updatedAt) ? [y, x] : [x, y];
  return { ...first, ...last, answers: { ...first.answers, ...last.answers } };
};

const pickActicStat = (x: ActicItemStat, y: ActicItemStat): ActicItemStat =>
  x.attempts !== y.attempts ? (x.attempts > y.attempts ? x : y) : newer(y.lastAnswered, x.lastAnswered) ? y : x;

function byDateDesc(a: { date: string }, b: { date: string }): number {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

function unionById<T extends { id: string }>(preferred: T[], other: T[]): T[] {
  const map = new Map(other.map((x) => [x.id, x]));
  for (const x of preferred) map.set(x.id, x);
  return Array.from(map.values());
}

/** Combina dos estats sense perdre respostes, tret de les esborrades. El primer mana en preferències i valors únics. */
export function mergeData(a: StudyData, b: StudyData): StudyData {
  const testsResetAt = newer(a.testsResetAt, b.testsResetAt) ? a.testsResetAt : b.testsResetAt;
  const preferred = dropTestsUntil(a, testsResetAt);
  const other = dropTestsUntil(b, testsResetAt);
  return sanitizeData({
    ...preferred,
    testsResetAt,
    questionStats: mergeRecord(preferred.questionStats, other.questionStats, pickQuestionStat),
    flashcardStats: mergeRecord(preferred.flashcardStats, other.flashcardStats, pickFlashcardStat),
    completedTasks: { ...other.completedTasks, ...preferred.completedTasks },
    caseAttempts: mergeRecord(preferred.caseAttempts, other.caseAttempts, pickCase),
    customQuestions: unionById(preferred.customQuestions, other.customQuestions),
    customFlashcards: unionById(preferred.customFlashcards, other.customFlashcards),
    testHistory: unionById(preferred.testHistory, other.testHistory)
      .sort(byDateDesc)
      .slice(0, MAX_HISTORY),
    actic: {
      level: preferred.actic.level,
      stats: mergeRecord(preferred.actic.stats, other.actic.stats, pickActicStat),
      history: unionById(preferred.actic.history, other.actic.history).sort(byDateDesc).slice(0, MAX_HISTORY),
      steps: { ...other.actic.steps, ...preferred.actic.steps },
    },
  });
}

function hasProgress(d: StudyData): boolean {
  return (
    Object.keys(d.questionStats).length +
      Object.keys(d.flashcardStats).length +
      Object.keys(d.completedTasks).length +
      Object.keys(d.caseAttempts).length +
      Object.keys(d.actic.stats).length +
      Object.keys(d.actic.steps).length +
      d.testHistory.length +
      d.customQuestions.length +
      d.customFlashcards.length >
    0
  );
}

// ---------------------------------------------------------------- motor

let applying = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let queue: Promise<void> = Promise.resolve();
let lastPull = 0;
let listening = false;
let retryable = true;

const localData = () => pickData(useStudyStore.getState());

function applyData(data: Partial<StudyData>) {
  applying = true;
  try {
    useStudyStore.getState().restoreBackup(data);
  } finally {
    applying = false;
  }
}

const isDirty = (c: SyncConfig) => !!c.localUpdatedAt && (!c.syncedAt || newer(c.localUpdatedAt, c.syncedAt));

/** Executa les operacions de xarxa una darrere l'altra. */
function enqueue(task: () => Promise<void>): Promise<void> {
  const run = queue.then(async () => {
    if (!config) return;
    setState({ status: 'syncing', error: null });
    try {
      await task();
      if (config) setState({ status: config && isDirty(config) ? 'pending' : 'ok', lastSync: new Date().toISOString(), error: null });
    } catch (e) {
      const err = e instanceof SyncError ? e : new SyncError('Error inesperat en sincronitzar.');
      retryable = err.status !== 401 && err.status !== 403;
      setState({ status: 'error', error: err.message });
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

async function push(c: SyncConfig) {
  const savedAt = new Date().toISOString();
  const body = JSON.stringify({ files: { [GIST_FILE]: { content: serialize(localData(), savedAt) } } });
  try {
    await api<Gist>(c.token, `/gists/${c.gistId}`, { method: 'PATCH', body });
  } catch (e) {
    // El gist s'ha esborrat: en creem un de nou
    if (e instanceof SyncError && e.status === 404) {
      const gist = await createGist(c.token, localData(), savedAt);
      c.gistId = gist.id;
      setState({ gistId: gist.id });
    } else throw e;
  }
  c.syncedAt = savedAt;
  if (!newer(c.localUpdatedAt, savedAt)) c.localUpdatedAt = savedAt;
  saveConfig();
}

async function pullAndReconcile(c: SyncConfig) {
  let gist: Gist;
  try {
    gist = await api<Gist>(c.token, `/gists/${c.gistId}`);
  } catch (e) {
    if (e instanceof SyncError && e.status === 404) return push(c);
    throw e;
  }
  const remote = await readFile(gist.files[GIST_FILE]);
  if (!remote) return push(c);
  lastPull = Date.now();

  if (remote.savedAt === c.syncedAt) {
    if (isDirty(c)) await push(c);
    return;
  }
  const local = localData();
  const remoteData = sanitizeData(remote.data);
  // Una pestanya antiga (anterior a l'apartat ACTIC) no el puja: no s'ha de perdre el progrés local
  if (!remote.data.actic) remoteData.actic = local.actic;
  if (!c.syncedAt) {
    // Primera sincronització d'aquest navegador: es combina tot
    if (hasProgress(local)) {
      applyData(mergeData(remoteData, local));
      await push(c);
    } else {
      applyData(remoteData);
      c.syncedAt = remote.savedAt;
      c.localUpdatedAt = remote.savedAt;
      saveConfig();
    }
    return;
  }
  if (!isDirty(c)) {
    applyData(remoteData);
    c.syncedAt = remote.savedAt;
    c.localUpdatedAt = remote.savedAt;
    saveConfig();
    return;
  }
  // Tots dos costats han canviat
  const localIsNewer = newer(c.localUpdatedAt, remote.savedAt);
  applyData(localIsNewer ? mergeData(local, remoteData) : mergeData(remoteData, local));
  await push(c);
}

function schedulePush() {
  if (!config) return;
  setState({ status: 'pending' });
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void enqueue(async () => {
      if (config && isDirty(config)) await push(config);
    });
  }, PUSH_DELAY_MS);
}

/** Sincronitza ara (baixa, combina si cal i puja). */
export function syncNow(): Promise<void> {
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
  return enqueue(async () => {
    if (config) await pullAndReconcile(config);
  });
}

function maybePull() {
  if (!config || Date.now() - lastPull < PULL_THROTTLE_MS) return;
  lastPull = Date.now();
  void syncNow();
}

/** Connecta aquest navegador amb el compte de GitHub del token. */
export async function connect(rawToken: string): Promise<void> {
  const token = rawToken.trim();
  if (!token) throw new SyncError('Enganxa el token de GitHub.');
  setState({ status: 'syncing', error: null });
  try {
    const user = await api<{ login: string }>(token, '/user');
    const prev = loadConfig();
    const existing = await findGist(token);
    if (existing) {
      config = {
        token,
        login: user.login,
        gistId: existing.id,
        syncedAt: prev?.gistId === existing.id ? prev.syncedAt : null,
        localUpdatedAt: prev?.localUpdatedAt ?? null,
      };
    } else {
      const now = new Date().toISOString();
      const gist = await createGist(token, localData(), now);
      config = { token, login: user.login, gistId: gist.id, syncedAt: now, localUpdatedAt: now };
    }
    saveConfig();
    setState({ login: config.login, gistId: config.gistId });
  } catch (e) {
    setState({ status: config ? 'error' : 'off', error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
  listen();
  await syncNow();
}

/** Desconnecta aquest navegador (el progrés local i el del núvol es conserven). */
export function disconnect() {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = null;
  config = null;
  saveConfig();
  setState({ status: 'off', login: null, gistId: null, lastSync: null, error: null });
}

export function hasPendingChanges(): boolean {
  return !!config && (pushTimer !== null || isDirty(config));
}

function listen() {
  if (listening) return;
  listening = true;
  {
    useStudyStore.subscribe(() => {
      if (applying) return;
      const now = new Date().toISOString();
      if (config) {
        config.localUpdatedAt = now;
        saveConfig();
        schedulePush();
      }
    });
    window.addEventListener('focus', maybePull);
    window.addEventListener('online', () => void syncNow());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') maybePull();
      else if (config && pushTimer) {
        clearTimeout(pushTimer);
        pushTimer = null;
        void enqueue(async () => {
          if (config && isDirty(config)) await push(config);
        });
      }
    });
    window.addEventListener('beforeunload', (e) => {
      if (hasPendingChanges()) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
    // Reintent periòdic després d'un error de xarxa
    setInterval(() => {
      if (config && retryable && useSyncStore.getState().status === 'error') void syncNow();
    }, 60_000);
  }
}

/** S'executa una vegada en carregar l'app. */
export function start() {
  listen();
  if (config) {
    setState({ login: config.login, gistId: config.gistId, status: isDirty(config) ? 'pending' : 'ok' });
    lastPull = Date.now();
    void syncNow();
  }
}
