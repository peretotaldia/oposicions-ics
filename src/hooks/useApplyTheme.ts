import { useEffect } from 'react';
import { useStudyStore } from '../store/useStudyStore';

/** Aplica la classe `dark` a <html> segons la preferència desada o la del sistema. */
export function useApplyTheme(): void {
  const theme = useStudyStore((s) => s.theme);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    };
    apply();
    if (theme !== 'system') return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}

