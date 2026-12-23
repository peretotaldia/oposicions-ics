import { useEffect, useState, type ReactNode } from 'react';
import {
  Award,
  BriefcaseMedical,
  Calculator,
  CalendarCheck,
  Cloud,
  CloudOff,
  RefreshCw,
  TriangleAlert,
  Database,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  Menu,
  Monitor,
  Moon,
  NotebookPen,
  Sun,
  X,
  type LucideIcon,
} from 'lucide-react';
import { navigate, type Route } from '../../hooks/useHashRoute';
import { useStudyStore } from '../../store/useStudyStore';
import { useFailedQuestions } from '../../store/selectors';
import { useTestStore } from '../../store/useTestStore';
import type { ThemeMode } from '../../types';
import { cn } from '../../lib/utils';
import { useSyncStore } from '../../lib/cloudSync';

interface NavItem {
  route: Route;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { route: 'dashboard', label: 'Tauler', icon: LayoutDashboard },
  { route: 'test', label: 'Tests', icon: ListChecks },
  { route: 'cases', label: 'Supòsits pràctics', icon: BriefcaseMedical },
  { route: 'errors', label: "Document d'errors", icon: NotebookPen },
  { route: 'flashcards', label: 'Flashcards', icon: Layers },
  { route: 'plan', label: 'Pla de 6 mesos', icon: CalendarCheck },
  { route: 'simulator', label: 'Simulador', icon: Calculator },
  { route: 'data', label: 'Dades i còpies', icon: Database },
];

/** Apartat independent de les oposicions. */
const NAV_ACTIC: NavItem[] = [{ route: 'actic', label: "Preparar l'ACTIC", icon: Award }];

const THEMES: { value: ThemeMode; label: string; icon: LucideIcon }[] = [
  { value: 'light', label: 'Clar', icon: Sun },
  { value: 'dark', label: 'Fosc', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
];

function ThemeSwitcher() {
  const theme = useStudyStore((s) => s.theme);
  const setTheme = useStudyStore((s) => s.setTheme);
  return (
    <div role="radiogroup" aria-label="Tema" className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
      {THEMES.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          title={label}
          onClick={() => setTheme(value)}
          className={cn(
            'flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors',
            theme === value
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white',
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden />
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

function SyncBadge({ onNavigate }: { onNavigate?: () => void }) {
  const status = useSyncStore((s) => s.status);
  const label =
    status === 'off'
      ? 'Progrés només en aquest navegador'
      : status === 'error'
        ? 'Error de sincronització'
        : status === 'ok'
          ? 'Progrés desat a GitHub'
          : 'Sincronitzant…';
  const Icon = status === 'off' ? CloudOff : status === 'error' ? TriangleAlert : status === 'ok' ? Cloud : RefreshCw;
  return (
    <a
      href="#/data"
      onClick={(e) => {
        e.preventDefault();
        navigate('data');
        onNavigate?.();
      }}
      title="Sincronització entre ordinadors"
      className={cn(
        'mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-slate-100 dark:hover:bg-slate-800',
        status === 'error'
          ? 'text-rose-700 dark:text-rose-400'
          : status === 'ok'
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-slate-500 dark:text-slate-400',
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0', (status === 'syncing' || status === 'pending') && 'animate-spin')} aria-hidden />
      <span>{label}</span>
    </a>
  );
}

function NavLinks({ current, onNavigate }: { current: Route; onNavigate?: () => void }) {
  const failedCount = useFailedQuestions().length;
  const testRunning = useTestStore((s) => !!s.session && !s.session.finishedAt);
  const renderLink = ({ route, label, icon: Icon }: NavItem) => {
    const active = current === route;
    const badge = route === 'errors' && failedCount > 0 ? failedCount : null;
    return (
      <a
        key={route}
        href={`#/${route}`}
        onClick={(e) => {
          e.preventDefault();
          navigate(route);
          onNavigate?.();
        }}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
          active
            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-white',
        )}
      >
        <Icon className="h-5 w-5 shrink-0" aria-hidden />
        <span className="flex-1">{label}</span>
        {badge !== null && (
          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            {badge}
          </span>
        )}
        {route === 'test' && testRunning && (
          <span className="relative flex h-2 w-2" title="Test en curs">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
          </span>
        )}
      </a>
    );
  };
  return (
    <nav className="flex flex-col gap-1" aria-label="Navegació principal">
      {NAV.map(renderLink)}
      <p className="mt-4 border-t border-slate-200 px-3 pt-4 pb-1 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Certificat digital
      </p>
      {NAV_ACTIC.map(renderLink)}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm dark:bg-indigo-500">
        <GraduationCap className="h-5 w-5" aria-hidden />
      </span>
      <div className="leading-tight">
        <div className="text-sm font-bold text-slate-900 dark:text-white">Oposicions ICS</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">C1-158 · Informàtica</div>
      </div>
    </div>
  );
}

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="min-h-screen">
      {/* Barra lateral (escriptori) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex dark:border-slate-800 dark:bg-slate-900">
        <Brand />
        <div className="mt-8 flex-1 overflow-y-auto">
          <NavLinks current={route} />
        </div>
        <SyncBadge />
        <ThemeSwitcher />
      </aside>

      {/* Capçalera (mòbil i tauleta) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-900/90">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Obrir el menú"
        >
          <Menu className="h-6 w-6" />
        </button>
      </header>

      {/* Calaix lateral (mòbil) */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white px-4 py-5 shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tancar el menú"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex-1 overflow-y-auto">
              <NavLinks current={route} onNavigate={() => setOpen(false)} />
            </div>
            <SyncBadge onNavigate={() => setOpen(false)} />
            <ThemeSwitcher />
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</div>
      </main>
    </div>
  );
}
