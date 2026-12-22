import type { StudyTask, TestConfig } from '../types';

/** Dedueix una configuració de test raonable a partir del text d'una sessió del pla. */
export function presetForTask(task: StudyTask): Partial<TestConfig> {
  const label = task.label.toLowerCase();
  const preset: Partial<TestConfig> = { block: 'tots', topicIds: task.topicIds, source: 'tots', mode: 'practica', count: 20 };
  if (label.includes('errors')) preset.source = 'errors';
  if (label.includes('simulacre')) {
    preset.mode = 'examen';
    preset.count = 50;
  }
  const n = label.match(/(\d+)\s*preguntes/);
  if (n) {
    const value = Number(n[1]);
    preset.count = value <= 10 ? 10 : value <= 20 ? 20 : value <= 30 ? 30 : 50;
  }
  return preset;
}
