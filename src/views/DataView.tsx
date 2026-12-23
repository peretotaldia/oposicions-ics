import { useRef, useState, type ChangeEvent } from 'react';
import { Database, Download, FileDown, FilePlus2, HardDriveDownload, Settings, ShieldAlert, Trash2, Upload } from 'lucide-react';
import type { ThemeMode } from '../types';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Segmented } from '../components/ui/Segmented';
import { Toggle } from '../components/ui/Toggle';
import { useAllFlashcards, useAllQuestions } from '../store/selectors';
import { useActicSession } from '../store/useActicSession';
import { useTestStore } from '../store/useTestStore';
import { AUTO_MASTER_STREAK, pickData, useStudyStore } from '../store/useStudyStore';
import { toast } from '../store/useToastStore';
import { buildBackup, isBackupFile, parseBackup } from '../lib/backup';
import { parseContentFile } from '../lib/validation';
import { BASE_FLASHCARDS, BASE_QUESTIONS, TOPICS } from '../lib/data';
import { downloadJson, readFileAsText, todayStamp } from '../lib/utils';
import { SyncCard } from '../components/SyncCard';

const TEMPLATE = {
  questions: [
    {
      id: 'Q-E2-900',
      topicId: 'E2',
      block: 'especific',
      question: 'Quin port utilitza per defecte el protocol SSH?',
      options: ['21', '22', '23', '25'],
      correctIndex: 1,
      explanation: 'SSH utilitza per defecte el port TCP 22.',
      reference: 'Específic 2 - Aplicacions en xarxa',
    },
  ],
  flashcards: [{ id: 'F-E2-900', topicId: 'E2', front: 'Port per defecte de SSH', back: 'TCP 22' }],
};

export function DataView() {
  const questions = useAllQuestions();
  const flashcards = useAllFlashcards();
  const customQuestions = useStudyStore((s) => s.customQuestions);
  const customFlashcards = useStudyStore((s) => s.customFlashcards);
  const statsCount = useStudyStore((s) => Object.keys(s.questionStats).length);
  const historyCount = useStudyStore((s) => s.testHistory.length);
  const theme = useStudyStore((s) => s.theme);
  const setTheme = useStudyStore((s) => s.setTheme);
  const autoMaster = useStudyStore((s) => s.autoMaster);
  const setAutoMaster = useStudyStore((s) => s.setAutoMaster);
  const importContent = useStudyStore((s) => s.importContent);
  const removeCustomContent = useStudyStore((s) => s.removeCustomContent);
  const restoreBackup = useStudyStore((s) => s.restoreBackup);
  const clearTests = useStudyStore((s) => s.clearTests);
  const resetAll = useStudyStore((s) => s.resetAll);

  const backupInput = useRef<HTMLInputElement>(null);
  const contentInput = useRef<HTMLInputElement>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const exportBackup = () => {
    downloadJson(`ics-c1-158-copia-${todayStamp()}.json`, buildBackup(pickData(useStudyStore.getState())));
    toast('Còpia de seguretat descarregada.', 'success');
  };

  const onBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const json: unknown = JSON.parse(await readFileAsText(file));
      const data = parseBackup(json);
      if (!data) {
        toast('Aquest fitxer no és una còpia de seguretat d\'aquesta app. Si conté preguntes o flashcards, fes servir «Importar contingut».', 'error');
        return;
      }
      if (!window.confirm('Restaurar la còpia substituirà tot el progrés actual. Vols continuar?')) return;
      restoreBackup(data);
      toast('Còpia restaurada correctament.', 'success');
    } catch {
      toast('No s\'ha pogut llegir el fitxer: JSON no vàlid.', 'error');
    }
  };

  const onContentFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    let added = 0;
    let updated = 0;
    let qCount = 0;
    let fCount = 0;
    const errors: string[] = [];
    for (const file of files) {
      try {
        const json: unknown = JSON.parse(await readFileAsText(file));
        if (isBackupFile(json)) {
          errors.push(`${file.name}: és una còpia de seguretat; fes servir «Restaurar còpia».`);
          continue;
        }
        const parsed = parseContentFile(json);
        errors.push(...parsed.errors.map((err) => `${file.name}: ${err}`));
        if (parsed.questions.length + parsed.flashcards.length > 0) {
          const r = importContent(parsed.questions, parsed.flashcards);
          added += r.added;
          updated += r.updated;
          qCount += parsed.questions.length;
          fCount += parsed.flashcards.length;
        }
      } catch {
        errors.push(`${file.name}: JSON no vàlid.`);
      }
    }
    setImportErrors(errors);
    if (qCount + fCount > 0) {
      toast(
        `Importades ${qCount} preguntes i ${fCount} flashcards (${added} noves, ${updated} actualitzades). L'historial d'errors es manté.`,
        'success',
      );
    } else {
      toast('No s\'ha importat cap element vàlid.', 'error');
    }
  };

  const perTopic = TOPICS.map((t) => ({
    topic: t,
    q: questions.filter((q) => q.topicId === t.id).length,
    f: flashcards.filter((f) => f.topicId === t.id).length,
  }));

  return (
    <div>
      <PageHeader
        title="Dades i còpies de seguretat"
        description="El progrés es desa en aquest navegador i, si connectes GitHub, també al núvol per fer-lo servir des de qualsevol ordinador. Pots exportar còpies i importar paquets de preguntes sense perdre l'historial."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SyncCard />

        <Card title="Còpia de seguretat completa" icon={HardDriveDownload} subtitle="Progrés, errors, notes, flashcards, supòsits, pla, simulador, ACTIC i contingut importat">
          <div className="flex flex-wrap gap-3">
            <Button icon={Download} onClick={exportBackup}>
              Exportar còpia (JSON)
            </Button>
            <Button variant="secondary" icon={Upload} onClick={() => backupInput.current?.click()}>
              Restaurar còpia
            </Button>
            <input ref={backupInput} type="file" accept="application/json,.json" className="hidden" onChange={onBackupFile} />
          </div>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Ara mateix: {statsCount} preguntes amb historial · {historyCount} tests registrats.
          </p>
        </Card>

        <Card title="Importar preguntes o flashcards" icon={FilePlus2} subtitle="Afegeix o actualitza contingut per id. No esborra l'historial d'errors.">
          <div className="flex flex-wrap gap-3">
            <Button icon={Upload} onClick={() => contentInput.current?.click()}>
              Importar fitxers JSON
            </Button>
            <Button variant="ghost" icon={FileDown} onClick={() => downloadJson('plantilla-contingut.json', TEMPLATE)}>
              Descarregar plantilla
            </Button>
            <input ref={contentInput} type="file" accept="application/json,.json" multiple className="hidden" onChange={onContentFiles} />
          </div>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Formats acceptats: una llista de preguntes (mateix esquema que <code>questions.json</code>), una llista de flashcards, o un objecte{' '}
            <code>{'{ "questions": [...], "flashcards": [...] }'}</code>.
          </p>
          {importErrors.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              <div className="mb-1 font-semibold">Elements descartats ({importErrors.length}):</div>
              <ul className="max-h-40 list-disc space-y-0.5 overflow-y-auto pl-4">
                {importErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card
          title="Contingut del banc"
          icon={Database}
          subtitle={`${questions.length} preguntes (${BASE_QUESTIONS.length} inicials + ${customQuestions.length} importades) · ${flashcards.length} flashcards (${BASE_FLASHCARDS.length} + ${customFlashcards.length})`}
          actions={
            customQuestions.length + customFlashcards.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                onClick={() => {
                  if (window.confirm('Eliminar tot el contingut importat? L\'historial de respostes es conserva.')) {
                    removeCustomContent();
                    toast('Contingut importat eliminat.', 'info');
                  }
                }}
              >
                Eliminar importat
              </Button>
            )
          }
          bodyClassName="p-0"
        >
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-white text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-2 font-medium">Tema</th>
                  <th className="px-3 py-2 text-right font-medium">Preguntes</th>
                  <th className="px-5 py-2 text-right font-medium">Flashcards</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                {perTopic.map(({ topic, q, f }) => (
                  <tr key={topic.id}>
                    <td className="max-w-0 truncate px-5 py-2 text-slate-700 dark:text-slate-300" title={topic.title}>
                      <span className="font-semibold">{topic.id}</span> · {topic.title}
                    </td>
                    <td className={`px-3 py-2 text-right ${q === 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{q}</td>
                    <td className={`px-5 py-2 text-right ${f === 0 ? 'text-rose-600 dark:text-rose-400' : ''}`}>{f}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Preferències" icon={Settings}>
          <div className="space-y-5">
            <div>
              <div className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-200">Tema visual</div>
              <Segmented<ThemeMode>
                ariaLabel="Tema visual"
                value={theme}
                onChange={setTheme}
                options={[
                  { value: 'light', label: 'Clar' },
                  { value: 'dark', label: 'Fosc' },
                  { value: 'system', label: 'Sistema' },
                ]}
              />
            </div>
            <Toggle
              checked={autoMaster}
              onChange={setAutoMaster}
              label="Auto-netejar errors"
              description={`Una pregunta fallada passa a «Dominada» en encertar-la ${AUTO_MASTER_STREAK} cops seguits.`}
            />
            <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-400">
                <ShieldAlert className="h-4 w-4" aria-hidden /> Zona perillosa
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (
                      window.confirm(
                        'S\'esborraran els resultats dels tests, les respostes que has marcat i els errors. Es conserven els supòsits, les notes personals, el pla, les flashcards i l\'ACTIC. No es pot desfer. Vols continuar?',
                      )
                    ) {
                      clearTests();
                      const { session, discard } = useTestStore.getState();
                      if (session?.config.exercise !== 'suposits') discard();
                      toast('Tests i respostes esborrats. Comences de zero.', 'success');
                    }
                  }}
                >
                  Esborrar tests i respostes
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={Trash2}
                  onClick={() => {
                    if (
                      window.confirm('Això esborrarà TOT el progrés (errors, notes, pla, supòsits, flashcards, ACTIC i contingut importat). Recomanem exportar abans una còpia. Continuar?') &&
                      window.confirm('Segur? Aquesta acció no es pot desfer.')
                    ) {
                      resetAll();
                      useTestStore.getState().discard();
                      useActicSession.getState().discard();
                      toast('S\'han restablert totes les dades.', 'info');
                    }
                  }}
                >
                  Restablir-ho tot
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
