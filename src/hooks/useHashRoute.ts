import { useSyncExternalStore } from 'react';

export const ROUTES = ['dashboard', 'test', 'cases', 'errors', 'flashcards', 'plan', 'simulator', 'data', 'actic'] as const;
export type Route = (typeof ROUTES)[number];

function parseHash(): Route {
  const raw = window.location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return (ROUTES as readonly string[]).includes(raw) ? (raw as Route) : 'dashboard';
}

function subscribe(callback: () => void): () => void {
  window.addEventListener('hashchange', callback);
  return () => window.removeEventListener('hashchange', callback);
}

export function navigate(route: Route): void {
  if (parseHash() === route && window.location.hash) return;
  window.location.hash = `/${route}`;
  window.scrollTo({ top: 0 });
}

export function useHashRoute(): Route {
  return useSyncExternalStore(subscribe, parseHash, () => 'dashboard');
}
