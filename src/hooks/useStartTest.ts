import { useCallback } from 'react';
import type { Question, TestConfig } from '../types';
import { buildTest } from '../lib/testBuilder';
import { shuffle } from '../lib/utils';
import { useAllQuestions } from '../store/selectors';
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

/** Retorna funcions per iniciar un test des de qualsevol vista. */
export function useStartTest() {
  const all = useAllQuestions();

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
    const config: TestConfig = { ...useStudyStore.getState().lastTestConfig, ...partial, count: questions.length };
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

  return { startWithConfig, startWithQuestions, openConfigured };
}
