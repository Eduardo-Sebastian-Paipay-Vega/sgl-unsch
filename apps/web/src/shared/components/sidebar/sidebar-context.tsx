'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export const SIDEBAR_PREFS_KEY = 'sgl-unsch-sidebar-prefs';
export const SIDEBAR_COOKIE = 'sgl_sidebar_collapsed';

export interface SidebarContextValue {
  isCollapsed: boolean;
  setCollapsed: (value: boolean) => void;
  toggle: () => void;
  openGroupId: string | null;
  setOpenGroupId: (id: string | null) => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error('useSidebar debe usarse dentro de <SidebarProvider>');
  return ctx;
}

function persist(collapsed: boolean) {
  try {
    document.cookie = `${SIDEBAR_COOKIE}=${collapsed ? '1' : '0'}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // cookies no disponibles
  }
  try {
    window.localStorage.setItem(SIDEBAR_PREFS_KEY, JSON.stringify({ isCollapsed: collapsed }));
  } catch {
    // almacenamiento no disponible
  }
}

/**
 * Estado del sidebar. `defaultCollapsed` llega desde la cookie leída en el servidor, de modo que el
 * primer render ya tiene el ancho correcto (sin salto ni warning de hidratación). Sin cookie se cae a
 * `localStorage` (migración) y, en tablet (768–1023 px), a colapsado por defecto.
 */
export function SidebarProvider({
  defaultCollapsed,
  children
}: {
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsedState] = useState<boolean>(defaultCollapsed ?? false);
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    let stored: boolean | undefined = defaultCollapsed;
    if (stored === undefined) {
      try {
        const raw = window.localStorage.getItem(SIDEBAR_PREFS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as { isCollapsed?: unknown };
          if (typeof parsed.isCollapsed === 'boolean') stored = parsed.isCollapsed;
        }
      } catch {
        // ignorar
      }
    }
    if (stored === undefined && typeof window.matchMedia === 'function') {
      stored = window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches ? true : undefined;
    }
    if (stored !== undefined) setIsCollapsedState(stored);
    // Sanea la clave heredada (sin isUndocked) y sincroniza la cookie.
    persist(stored ?? false);
  }, [defaultCollapsed]);

  const setCollapsed = useCallback((value: boolean) => {
    setIsCollapsedState(value);
    persist(value);
  }, []);

  const toggle = useCallback(() => {
    setIsCollapsedState((prev) => {
      persist(!prev);
      return !prev;
    });
  }, []);

  const value = useMemo<SidebarContextValue>(
    () => ({ isCollapsed, setCollapsed, toggle, openGroupId, setOpenGroupId }),
    [isCollapsed, setCollapsed, toggle, openGroupId]
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}
