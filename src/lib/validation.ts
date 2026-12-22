import type { Block, Flashcard, Question } from '../types';
import { TOPIC_IDS, TOPIC_MAP } from './data';

export interface ParsedContent {
  questions: Question[];
  flashcards: Flashcard[];
  errors: string[];
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function nonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function looksLikeQuestion(v: Record<string, unknown>): boolean {
  return 'options' in v || 'correctIndex' in v || 'question' in v;
}

function looksLikeFlashcard(v: Record<string, unknown>): boolean {
  return 'front' in v || 'back' in v;
}

export function parseQuestion(raw: unknown, idx: number): { ok: true; value: Question } | { ok: false; error: string } {
  const where = `Pregunta #${idx + 1}`;
  if (!isRecord(raw)) return { ok: false, error: `${where}: no és un objecte` };
  const { id, topicId, question, options, correctIndex, explanation, reference, block } = raw;
  if (!nonEmptyString(id)) return { ok: false, error: `${where}: falta "id"` };
  if (!nonEmptyString(topicId) || !TOPIC_IDS.has(topicId))
    return { ok: false, error: `${where} (${id}): "topicId" desconegut (${String(topicId)})` };
  if (!nonEmptyString(question)) return { ok: false, error: `${where} (${id}): falta "question"` };
  if (!Array.isArray(options) || options.length < 2 || !options.every(nonEmptyString))
    return { ok: false, error: `${where} (${id}): "options" ha de ser una llista d'almenys 2 textos` };
  if (typeof correctIndex !== 'number' || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length)
    return { ok: false, error: `${where} (${id}): "correctIndex" fora de rang` };
  const derivedBlock: Block = TOPIC_MAP[topicId].block;
  const finalBlock: Block = block === 'transversal' || block === 'especific' ? block : derivedBlock;
  return {
    ok: true,
    value: {
      id,
      topicId,
      block: finalBlock,
      question,
      options: options as string[],
      correctIndex,
      explanation: typeof explanation === 'string' ? explanation : '',
      reference: typeof reference === 'string' ? reference : undefined,
    },
  };
}

export function parseFlashcard(raw: unknown, idx: number): { ok: true; value: Flashcard } | { ok: false; error: string } {
  const where = `Flashcard #${idx + 1}`;
  if (!isRecord(raw)) return { ok: false, error: `${where}: no és un objecte` };
  const { id, topicId, front, back } = raw;
  if (!nonEmptyString(id)) return { ok: false, error: `${where}: falta "id"` };
  if (!nonEmptyString(topicId) || !TOPIC_IDS.has(topicId))
    return { ok: false, error: `${where} (${id}): "topicId" desconegut (${String(topicId)})` };
  if (!nonEmptyString(front) || !nonEmptyString(back))
    return { ok: false, error: `${where} (${id}): calen "front" i "back"` };
  return { ok: true, value: { id, topicId, front, back } };
}

/**
 * Accepta:
 *  - una llista de preguntes, de flashcards o barrejada
 *  - un objecte { "questions": [...], "flashcards": [...] }
 */
export function parseContentFile(json: unknown): ParsedContent {
  const result: ParsedContent = { questions: [], flashcards: [], errors: [] };
  let qRaw: unknown[] = [];
  let fRaw: unknown[] = [];

  if (Array.isArray(json)) {
    for (const item of json) {
      if (isRecord(item) && looksLikeFlashcard(item) && !looksLikeQuestion(item)) fRaw.push(item);
      else qRaw.push(item);
    }
  } else if (isRecord(json)) {
    if (Array.isArray(json.questions)) qRaw = json.questions;
    if (Array.isArray(json.flashcards)) fRaw = json.flashcards;
    if (!Array.isArray(json.questions) && !Array.isArray(json.flashcards)) {
      result.errors.push('El fitxer no conté cap llista "questions" ni "flashcards".');
    }
  } else {
    result.errors.push('Format no reconegut: s\'esperava una llista JSON o un objecte amb "questions"/"flashcards".');
  }

  qRaw.forEach((raw, i) => {
    const r = parseQuestion(raw, i);
    if (r.ok) result.questions.push(r.value);
    else result.errors.push(r.error);
  });
  fRaw.forEach((raw, i) => {
    const r = parseFlashcard(raw, i);
    if (r.ok) result.flashcards.push(r.value);
    else result.errors.push(r.error);
  });
  return result;
}
