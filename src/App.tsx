import { useEffect, type ComponentType } from 'react';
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

const VIEWS: Record<Route, ComponentType> = {
  dashboard: DashboardView,
  test: TestView,
  cases: CasesView,
  errors: ErrorsView,
  flashcards: FlashcardsView,
  plan: PlanView,
  simulator: SimulatorView,
  data: DataView,
};

export default function App() {
  useApplyTheme();
  useEffect(() => startCloudSync(), []);
  const route = useHashRoute();
  const View = VIEWS[route];
  return (
    <>
      <AppShell route={route}>
        <View />
      </AppShell>
      <Toaster />
    </>
  );
}
