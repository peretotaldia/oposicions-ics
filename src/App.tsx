import { Suspense, lazy, useEffect, type ComponentType } from 'react';
import { start as startCloudSync } from './lib/cloudSync';
import { AppShell } from './components/layout/AppShell';
import { Toaster } from './components/ui/Toaster';
import { useApplyTheme } from './hooks/useApplyTheme';
import { useHashRoute, type Route } from './hooks/useHashRoute';
import { DashboardView } from './views/DashboardView';
import { TestView } from './views/test/TestView';
import { ErrorsView } from './views/ErrorsView';
import { CasesView } from './views/CasesView';
import { FlashcardsView } from './views/FlashcardsView';
import { PlanView } from './views/PlanView';
import { SimulatorView } from './views/SimulatorView';
import { DataView } from './views/DataView';

// Apartat independent: es baixa només quan s'obre
const ActicView = lazy(() => import('./views/actic/ActicView'));

const VIEWS: Record<Route, ComponentType> = {
  dashboard: DashboardView,
  test: TestView,
  cases: CasesView,
  errors: ErrorsView,
  flashcards: FlashcardsView,
  plan: PlanView,
  simulator: SimulatorView,
  data: DataView,
  actic: ActicView,
};

export default function App() {
  useApplyTheme();
  useEffect(() => startCloudSync(), []);
  const route = useHashRoute();
  const View = VIEWS[route];
  return (
    <>
      <AppShell route={route}>
        <Suspense fallback={<p className="text-slate-500 dark:text-slate-400">Carregant…</p>}>
          <View />
        </Suspense>
      </AppShell>
      <Toaster />
    </>
  );
}
