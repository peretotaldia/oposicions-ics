import { useCallback } from 'react';
import type { Question, StudyTask, TestConfig, TestMode } from '../types';
import { CASES, CASE_QUESTIONS } from '../lib/data';
import { presetForTask } from '../lib/planPresets';
import { FULL_EXAM, buildTest } from '../lib/testBuilder';
import { shuffle } from '../lib/utils';
import { useQuestionPool } from '../store/selectors';
import { useStudyStore } from '../store/useStudyStore';
import { useTestStore } from '../store/useTestStore';
import { toast } from '../store/useToastStore';
import { navigate } from './useHashRoute';

function confirmReplaceRunning(): boolean {
  const s = useTestStore.getState().session;
  if (s && !s.finishedAt && s.answers.some((a) => a !== null)) {
    return window.confirm('Tens un test en curs. Vols descartar-lo i començar-ne un de nou?');
  }
  return true;
}

/** Tria supòsits a l'atzar, primer els que no has fet i després els que fa més que vas fer. */
function pickCases(count: number): string[] {
  const attempts = useStudyStore.getState().caseAttempts;
  const lastDone = (id: string) => attempts[id]?.result?.date ?? '';
  return shuffle(CASES.map((c) => c.id))
    .sort((a, b) => lastDone(a).localeCompare(lastDone(b)))
    .slice(0, count);
}

const questionsOf = (caseIds: string[]): Question[] => caseIds.flatMap((id) => CASE_QUESTIONS.filter((q) => q.caseId === id));

/** Retorna funcions per iniciar un test des de qualsevol vista. */
export function useStartTest() {
  const all = useQuestionPool();

  /** Construeix el test a partir de la configuració i el comença. */
  const startWithConfig = useCallback(
    (partial: Partial<TestConfig>): boolean => {
      const config: TestConfig = { ...useStudyStore.getState().lastTestConfig, ...partial };
      const questions = buildTest(all, config, useStudyStore.getState().questionStats);
      if (questions.length === 0) {
        toast(
          config.source === 'errors'
            ? 'No tens preguntes fallades pendents amb aquests filtres. 🎉'
            : config.source === 'noves'
              ? 'Ja has respost totes les preguntes amb aquests filtres. 🎉'
              : 'No hi ha preguntes que compleixin aquests filtres.',
          'info',
        );
        return false;
      }
      if (!confirmReplaceRunning()) return false;
      useStudyStore.getState().setLastTestConfig(config);
      useTestStore.getState().start(config, questions);
      navigate('test');
      return true;
    },
    [all],
  );

  /** Comença un test amb una llista concreta de preguntes. */
  const startWithQuestions = useCallback((questions: Question[], partial: Partial<TestConfig> = {}): boolean => {
    if (questions.length === 0) return false;
    if (!confirmReplaceRunning()) return false;
    const config: TestConfig = { ...useStudyStore.getState().lastTestConfig, ...partial, exercise: undefined, count: questions.length };
    useTestStore.getState().start(config, shuffle(questions));
    navigate('test');
    return true;
  }, []);

  /** Obre la configuració del test amb uns valors suggerits. */
  const openConfigured = useCallback((partial: Partial<TestConfig>) => {
    const s = useTestStore.getState();
    if (s.session && !s.session.finishedAt && !confirmReplaceRunning()) return;
    if (s.session) s.discard();
    s.setPreset(partial);
    navigate('test');
  }, []);

  /** Comença una sessió amb supòsits, sense canviar la configuració habitual dels tests. */
  const startExercise = useCallback((questions: Question[], exercise: 'suposits' | 'prova', mode: TestMode) => {
    if (questions.length === 0 || !confirmReplaceRunning()) return;
    const config: TestConfig = {
      ...useStudyStore.getState().lastTestConfig,
      block: exercise === 'prova' ? 'tots' : 'especific',
      topicIds: [],
      source: 'tots',
      mode,
      exercise,
      count: questions.length,
      minutesPerQuestion: FULL_EXAM.minutesPerQuestion,
    };
    useTestStore.getState().start(config, questions);
    navigate('test');
  }, []);

  /** Comença un o més supòsits concrets. */
  const startCases = useCallback(
    (caseIds: string[], mode: TestMode) => startExercise(questionsOf(caseIds), 'suposits', mode),
    [startExercise],
  );

  /** Simulacre de l'exercici 2, amb tants supòsits com la prova completa. */
  const startCasesExam = useCallback(() => startCases(pickCases(FULL_EXAM.cases), 'examen'), [startCases]);

  /** Prova completa: test i supòsits amb un sol temps per a tots dos exercicis. */
  const startFullExam = useCallback(() => {
    const study = useStudyStore.getState();
    const test = buildTest(
      all,
      { ...study.lastTestConfig, block: 'tots', topicIds: [], source: 'tots', count: FULL_EXAM.questions },
      study.questionStats,
    );
    startExercise([...test, ...questionsOf(pickCases(FULL_EXAM.cases))], 'prova', 'examen');
  }, [all, startExercise]);

  /** Comença una sessió del pla. */
  const startTask = useCallback(
    (task: StudyTask) => {
      if (task.kind === 'prova') startFullExam();
      else if (task.kind === 'suposits') startCases(task.caseIds ?? [], 'practica');
      else openConfigured(presetForTask(task));
    },
    [openConfigured, startCases, startFullExam],
  );

  return { startWithConfig, startWithQuestions, openConfigured, startCases, startCasesExam, startFullExam, startTask };
}
