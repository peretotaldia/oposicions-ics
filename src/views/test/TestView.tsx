import { useTestStore } from '../../store/useTestStore';
import { TestConfigPanel } from './TestConfigPanel';
import { TestRunner } from './TestRunner';
import { TestResults } from './TestResults';

export function TestView() {
  const session = useTestStore((s) => s.session);
  if (!session) return <TestConfigPanel />;
  if (session.finishedAt) return <TestResults session={session} />;
  return <TestRunner session={session} />;
}
