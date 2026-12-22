import type { BackupFile } from '../types';
import type { StudyData } from '../store/useStudyStore';
import { STORE_VERSION } from '../store/useStudyStore';

export const BACKUP_APP_ID = 'ics-c1-158' as const;

export function buildBackup(data: StudyData): BackupFile {
  return {
    app: BACKUP_APP_ID,
    version: STORE_VERSION,
    exportedAt: new Date().toISOString(),
    data: data as unknown as Record<string, unknown>,
  };
}

export function isBackupFile(json: unknown): json is BackupFile {
  return (
    typeof json === 'object' &&
    json !== null &&
    (json as { app?: unknown }).app === BACKUP_APP_ID &&
    typeof (json as { data?: unknown }).data === 'object'
  );
}

export function parseBackup(json: unknown): Partial<StudyData> | null {
  if (!isBackupFile(json)) return null;
  return json.data as Partial<StudyData>;
}
