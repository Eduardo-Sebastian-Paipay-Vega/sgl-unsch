'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from 'react';

export const THEME_STORAGE_KEY = 'sgl-unsch-theme';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  toggleTheme: () => void;
  mounted: boolean;
}

/**
 * Script inline ejecutado en `<head>` antes de la hidratación de React
 * para aplicar `.dark`, `data-theme` y `color-scheme` sin parpadeo (Zero FOUC).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${THEME_STORAGE_KEY}';var t=localStorage.getItem(k)||'system';var m=window.matchMedia('(prefers-color-scheme: dark)').matches;var d=t==='dark'||(t==='system'&&m);var r=document.documentElement;r.classList.toggle('dark',d);r.dataset.theme=d?'dark':'light';r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system',
  resolvedTheme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
  mounted: false
});

function isThemePreference(value: string | null): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function resolveThemeValue(pref: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  return systemDark ? 'dark' : 'light';
}

function applyThemeToDocument(resolved: ResolvedTheme, disableTransitions: boolean): void {
  if (typeof document === 'undefined') return;

  let styleTag: HTMLStyleElement | null = null;
  if (disableTransitions) {
    styleTag = document.createElement('style');
    styleTag.appendChild(
      document.createTextNode(
        '*,*::before,*::after{-webkit-transition:none!important;-moz-transition:none!important;-o-transition:none!important;-ms-transition:none!important;transition:none!important}'
      )
    );
    document.head.appendChild(styleTag);
  }

  const root = document.documentElement;
  const isDark = resolved === 'dark';
  root.classList.toggle('dark', isDark);
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;

  if (styleTag) {
    // Forzar reflow para que la supresión de transiciones aplique antes de limpiar
    void window.getComputedStyle(document.body).opacity;
    window.requestAnimationFrame(() => {
      styleTag?.remove();
    });
  }
}

export interface ThemeProviderProps {
  children: React.ReactNode;
  defaultTheme?: ThemePreference;
  disableTransitionOnChange?: boolean;
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  disableTransitionOnChange = true
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<ThemePreference>(defaultTheme);
  const [systemDark, setSystemDark] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    let initialPref: ThemePreference = defaultTheme;
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (isThemePreference(stored)) {
        initialPref = stored;
      }
    } catch {
      // localStorage bloqueado
    }

    const prefersDark = getSystemPrefersDark();
    setThemeState(initialPref);
    setSystemDark(prefersDark);
    applyThemeToDocument(resolveThemeValue(initialPref, prefersDark), false);
    setMounted(true);
  }, [defaultTheme]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
      setThemeState((currentPref) => {
        if (currentPref === 'system') {
          applyThemeToDocument(event.matches ? 'dark' : 'light', disableTransitionOnChange);
        }
        return currentPref;
      });
    };

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleMediaChange);
    } else {
      mediaQuery.addListener(handleMediaChange);
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const nextPref: ThemePreference = isThemePreference(event.newValue)
        ? event.newValue
        : defaultTheme;
      const nextSystemDark = getSystemPrefersDark();
      setThemeState(nextPref);
      setSystemDark(nextSystemDark);
      applyThemeToDocument(resolveThemeValue(nextPref, nextSystemDark), disableTransitionOnChange);
    };

    window.addEventListener('storage', handleStorage);

    return () => {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleMediaChange);
      } else {
        mediaQuery.removeListener(handleMediaChange);
      }
      window.removeEventListener('storage', handleStorage);
    };
  }, [defaultTheme, disableTransitionOnChange]);

  const resolvedTheme = useMemo<ResolvedTheme>(
    () => resolveThemeValue(theme, systemDark),
    [theme, systemDark]
  );

  const setTheme = useCallback(
    (next: ThemePreference) => {
      const nextSystemDark = getSystemPrefersDark();
      setThemeState(next);
      setSystemDark(nextSystemDark);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignorar si almacenamiento no está disponible
      }
      applyThemeToDocument(resolveThemeValue(next, nextSystemDark), disableTransitionOnChange);
    },
    [disableTransitionOnChange]
  );

  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      mounted
    }),
    [theme, resolvedTheme, setTheme, toggleTheme, mounted]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
