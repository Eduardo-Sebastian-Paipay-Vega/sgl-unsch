'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  X
} from 'lucide-react';
import { useInstitution } from '@/shared/providers/institution-provider';
import { type CanonicalRoleCode } from '@/modules/identity/adapters/identity.adapter';
import {
  NAVIGATION_SECTIONS,
  filterNavSectionsByRole,
  isNavItemActive,
  isSubItemActive,
  type NavItem,
  type NavSection,
  type NavSubItem
} from './navigation.config';

export interface AppSidebarProps {
  currentRole: CanonicalRoleCode;
  /**
   * Solo para vistas aisladas y pruebas: el layout autenticado ya no lo pasa (PD-R02),
   * porque el rol activo lo fija la sesión real (`GET /auth/me`).
   */
  onRoleChange?: (newRole: CanonicalRoleCode) => void;
  /** Cierra la sesión real (`POST /auth/logout`). Sin él, «Cerrar Sesión» solo navega a /login. */
  onLogout?: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
  userName?: string;
}

const SIDEBAR_PREFS_KEY = 'sgl-unsch-sidebar-prefs';
const COLLAPSED_TOOLTIP_ID = 'sidebar-collapsed-tooltip';

const ACTIVE_NAV_SURFACE =
  'bg-brand-tint border border-brand-tint-border text-brand-primary dark:bg-white/[0.08] dark:border-brand-tint-border';
const INACTIVE_NAV_SURFACE =
  'border border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/60';

const ROLE_DISPLAY_LABEL: Record<CanonicalRoleCode, string> = {
  ADMIN: 'Administrador OTIC',
  RESPONSABLE_FACULTAD: 'Responsable Facultad',
  RESPONSABLE_LAB: 'Responsable Lab',
  TECNICO: 'Técnico'
};

type CollapsedOverlay =
  | {
      kind: 'tooltip';
      id: string;
      title: string;
      subtitle?: string;
      count?: string;
      shortcut?: string;
      rect: { top: number; right: number; height: number };
    }
  | {
      kind: 'flyout';
      item: NavItem;
      rect: { top: number; right: number; height: number };
      pinned: boolean;
    };

function clampTooltipCenterY(anchorTop: number, anchorHeight: number): number {
  const centerY = anchorTop + anchorHeight / 2;
  if (typeof window === 'undefined') return centerY;
  return Math.max(24, Math.min(centerY, window.innerHeight - 28));
}

function clampPopoverTop(anchorTop: number, itemCount: number): number {
  if (typeof window === 'undefined') return anchorTop;
  const estimatedHeight = Math.max(48, 52 + itemCount * 36);
  return Math.max(12, Math.min(anchorTop, window.innerHeight - estimatedHeight - 12));
}

export function AppSidebar({
  currentRole,
  onRoleChange,
  onLogout,
  isMobileOpen,
  onMobileClose,
  userName = 'Administrador OTIC'
}: AppSidebarProps) {
  const pathname = usePathname();
  const { config } = useInstitution();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [prefsLoaded, setPrefsLoaded] = useState(false);

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [overlay, setOverlay] = useState<CollapsedOverlay | null>(null);

  const profileRef = useRef<HTMLDivElement>(null);
  const flyoutPopoverRef = useRef<HTMLDivElement>(null);
  const closeOverlayTimerRef = useRef<number | null>(null);

  const visibleSections = useMemo<NavSection[]>(() => {
    return filterNavSectionsByRole(NAVIGATION_SECTIONS, currentRole);
  }, [currentRole]);

  // Cargar preferencias persistidas sin bloquear el primer render SSR
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SIDEBAR_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { isCollapsed?: boolean };
        if (typeof parsed.isCollapsed === 'boolean') {
          setIsCollapsed(parsed.isCollapsed);
        }
      }
    } catch {
      // localStorage no disponible
    } finally {
      setPrefsLoaded(true);
    }
  }, []);

  // Guardar preferencias al cambiar (sanea propiedades heredadas como isUndocked)
  useEffect(() => {
    if (!prefsLoaded) return;
    try {
      window.localStorage.setItem(SIDEBAR_PREFS_KEY, JSON.stringify({ isCollapsed }));
    } catch {
      // Ignorar si almacenamiento no está disponible
    }
  }, [isCollapsed, prefsLoaded]);

  // Sincronizar acordeón: abrir automáticamente el grupo padre de la ruta activa
  useEffect(() => {
    const activeParentIds: string[] = [];
    for (const section of visibleSections) {
      for (const item of section.items) {
        if (item.children?.length && isNavItemActive(item, pathname)) {
          activeParentIds.push(item.id);
        }
      }
    }
    if (activeParentIds.length === 0) return;
    setOpenGroups((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const id of activeParentIds) {
        if (!next[id]) {
          next[id] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [pathname, visibleSections]);

  // Atajo global Ctrl+B / Cmd+B y cierre con Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsCollapsed((prev) => !prev);
        setOverlay(null);
        setIsProfileOpen(false);
        return;
      }

      if (e.key === 'Escape') {
        setOverlay(null);
        setIsProfileOpen(false);
        if (isMobileOpen) {
          onMobileClose();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onMobileClose]);

  // Click fuera para cerrar menú de perfil y flyout fijado
  useEffect(() => {
    const isPinnedFlyout = overlay?.kind === 'flyout' && overlay.pinned;
    if (!isProfileOpen && !isPinnedFlyout) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isProfileOpen && profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (
        isPinnedFlyout &&
        flyoutPopoverRef.current &&
        !flyoutPopoverRef.current.contains(target)
      ) {
        setOverlay(null);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isProfileOpen, overlay]);

  useEffect(() => {
    return () => {
      if (closeOverlayTimerRef.current !== null) {
        window.clearTimeout(closeOverlayTimerRef.current);
      }
    };
  }, []);

  const clearOverlayTimer = useCallback(() => {
    if (closeOverlayTimerRef.current !== null) {
      window.clearTimeout(closeOverlayTimerRef.current);
      closeOverlayTimerRef.current = null;
    }
  }, []);

  const openTooltipFromEl = useCallback(
    (
      el: HTMLElement,
      payload: {
        id: string;
        title: string;
        subtitle?: string;
        count?: string;
        shortcut?: string;
      }
    ) => {
      clearOverlayTimer();
      const rect = el.getBoundingClientRect();
      setOverlay({
        kind: 'tooltip',
        ...payload,
        rect: { top: rect.top, right: rect.right, height: rect.height }
      });
    },
    [clearOverlayTimer]
  );

  const openFlyoutFromEl = useCallback(
    (el: HTMLElement, item: NavItem, pinned: boolean) => {
      clearOverlayTimer();
      const rect = el.getBoundingClientRect();
      setOverlay({
        kind: 'flyout',
        item,
        rect: { top: rect.top, right: rect.right, height: rect.height },
        pinned
      });
    },
    [clearOverlayTimer]
  );

  const scheduleCloseOverlay = useCallback(() => {
    clearOverlayTimer();
    closeOverlayTimerRef.current = window.setTimeout(() => {
      setOverlay((prev) => (prev?.kind === 'flyout' && prev.pinned ? prev : null));
    }, 160);
  }, [clearOverlayTimer]);

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handleNavigate = () => {
    setOverlay(null);
    setIsProfileOpen(false);
    if (isMobileOpen) {
      onMobileClose();
    }
  };

  const handleLogoutClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onLogout) {
      event.preventDefault();
      onLogout();
    }
  };

  const initials =
    userName
      .split(' ')
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || 'AD';

  const renderExpandedNav = (variant: 'desktop' | 'mobile') => {
    const isMobile = variant === 'mobile';

    return (
      <nav
        aria-label="Módulos del sistema"
        className="flex-1 overflow-y-auto overflow-x-hidden sidebar-scroll px-3 py-4 space-y-5"
      >
        {visibleSections.map((section) => (
          <div key={section.id} className="space-y-1">
            {section.title && (
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {section.title}
              </p>
            )}

            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const hasChildren = Boolean(item.children && item.children.length > 0);
                const isActive = isNavItemActive(item, pathname);
                const isGroupOpen = Boolean(openGroups[item.id]);
                const submenuId = `submenu-${variant}-${item.id}`;

                if (hasChildren && item.children) {
                  return (
                    <div key={item.id} className="space-y-0.5">
                      <button
                        type="button"
                        aria-expanded={isGroupOpen}
                        aria-controls={submenuId}
                        onClick={() => toggleGroup(item.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 rounded-lg transition-colors relative ${
                          isMobile ? 'h-11' : 'h-10'
                        } ${
                          isActive
                            ? 'bg-accent/60 text-foreground font-semibold border border-transparent'
                            : `${INACTIVE_NAV_SURFACE} font-medium`
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                          <span className="text-sm truncate">{item.label}</span>
                        </span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] font-mono tabular-nums text-muted-foreground/80">
                            {item.children.length}
                          </span>
                          <ChevronRight
                            data-open={isGroupOpen ? 'true' : 'false'}
                            className="w-4 h-4 sidebar-chevron text-muted-foreground"
                            aria-hidden="true"
                          />
                        </span>
                      </button>

                      <div
                        id={submenuId}
                        data-open={isGroupOpen ? 'true' : 'false'}
                        className="sidebar-submenu"
                      >
                        <div>
                          <div className="ml-5 pl-3 py-0.5 border-l border-border space-y-0.5">
                            {item.children.map((child: NavSubItem) => {
                              const childActive = isSubItemActive(child, item, pathname);
                              return (
                                <Link
                                  key={child.id}
                                  href={child.route}
                                  aria-current={childActive ? 'page' : undefined}
                                  onClick={handleNavigate}
                                  className={`flex items-center gap-2.5 px-2.5 rounded-lg text-[13px] transition-colors ${
                                    isMobile ? 'h-10' : 'h-9'
                                  } ${
                                    childActive
                                      ? `${ACTIVE_NAV_SURFACE} font-medium`
                                      : INACTIVE_NAV_SURFACE
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                      childActive ? 'bg-current' : 'bg-muted-foreground/45'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="truncate">{child.label}</span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                const targetHref = item.route ?? '#';
                return (
                  <Link
                    key={item.id}
                    href={targetHref}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={handleNavigate}
                    className={`flex items-center justify-between gap-2.5 px-3 rounded-lg transition-colors relative ${
                      isMobile ? 'h-11' : 'h-10'
                    } ${
                      isActive
                        ? `${ACTIVE_NAV_SURFACE} font-semibold`
                        : `${INACTIVE_NAV_SURFACE} font-medium`
                    }`}
                  >
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-current"
                        aria-hidden="true"
                      />
                    )}
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                      <span className="text-sm truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 text-[10px] font-semibold shrink-0 tabular-nums">
                        {item.badge.value}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
    );
  };

  const renderProfileMenuContent = () => (
    <>
      <div className="pb-2.5 border-b border-border">
        <p className="text-xs font-semibold text-foreground">{userName}</p>
        <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-tint text-brand-primary border border-brand-tint-border dark:text-rose-300">
          {ROLE_DISPLAY_LABEL[currentRole]}
        </span>
      </div>

      {onRoleChange && (
        <div className="space-y-1.5">
          <label
            htmlFor="rail-role-select"
            className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"
          >
            <Shield className="w-3.5 h-3.5 text-muted-foreground" />
            <span>Rol activo</span>
          </label>
          <select
            id="rail-role-select"
            value={currentRole}
            onChange={(e) => {
              onRoleChange(e.target.value as CanonicalRoleCode);
              setIsProfileOpen(false);
            }}
            className="w-full h-8 text-xs px-2.5 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:border-ring"
          >
            <option value="ADMIN">Administrador OTIC</option>
            <option value="RESPONSABLE_FACULTAD">Responsable Facultad</option>
            <option value="RESPONSABLE_LAB">Responsable Lab</option>
            <option value="TECNICO">Técnico</option>
          </select>
        </div>
      )}

      <Link
        href="/login"
        role="menuitem"
        onClick={(event) => {
          handleNavigate();
          handleLogoutClick(event);
        }}
        className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Cerrar Sesión</span>
      </Link>
    </>
  );

  // Portal para Tooltips y Flyouts del modo colapsado (68px) — nunca recortado por overflow
  const portalOverlay =
    overlay && typeof document !== 'undefined'
      ? createPortal(
          overlay.kind === 'tooltip' ? (
            <div
              id={COLLAPSED_TOOLTIP_ID}
              role="tooltip"
              style={{
                position: 'fixed',
                left: `${overlay.rect.right + 10}px`,
                top: `${clampTooltipCenterY(overlay.rect.top, overlay.rect.height)}px`,
                transform: 'translateY(-50%)',
                zIndex: 70
              }}
              className="pointer-events-none rounded-lg bg-popover border border-border text-popover-foreground shadow-xl px-3 py-1.5 text-xs"
            >
              {overlay.subtitle ? (
                <div className="space-y-0.5 whitespace-nowrap">
                  <p className="font-semibold text-foreground">{overlay.title}</p>
                  <p className="text-[11px] text-muted-foreground">{overlay.subtitle}</p>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 whitespace-nowrap font-medium">
                  <span>{overlay.title}</span>
                  {overlay.count && (
                    <span className="text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                      ({overlay.count})
                    </span>
                  )}
                  {overlay.shortcut && (
                    <kbd className="ml-1 px-1.5 py-0.5 rounded bg-muted text-[10px] font-mono text-muted-foreground">
                      {overlay.shortcut}
                    </kbd>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div
              ref={flyoutPopoverRef}
              onMouseEnter={clearOverlayTimer}
              onMouseLeave={scheduleCloseOverlay}
              style={{
                position: 'fixed',
                left: `${overlay.rect.right + 10}px`,
                top: `${clampPopoverTop(
                  overlay.rect.top,
                  overlay.item.children?.length ?? 0
                )}px`,
                zIndex: 70
              }}
              className="w-56 p-2 rounded-xl bg-popover border border-border text-popover-foreground shadow-2xl space-y-1"
            >
              {overlay.item.children?.length ? (
                <div role="menu" aria-label={overlay.item.label} className="space-y-1">
                  <div className="px-2.5 py-1.5 text-xs font-semibold text-foreground border-b border-border flex items-center justify-between">
                    <span>{overlay.item.label}</span>
                    <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                      ({overlay.item.children.length})
                    </span>
                  </div>
                  <div className="space-y-0.5 pt-0.5">
                    {overlay.item.children.map((child: NavSubItem) => {
                      const isChildSelected = isSubItemActive(child, overlay.item, pathname);
                      return (
                        <Link
                          key={child.id}
                          href={child.route}
                          role="menuitem"
                          aria-current={isChildSelected ? 'page' : undefined}
                          onClick={handleNavigate}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                            isChildSelected
                              ? `${ACTIVE_NAV_SURFACE} font-semibold`
                              : 'border border-transparent text-muted-foreground hover:text-foreground hover:bg-accent'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isChildSelected ? 'bg-current' : 'bg-muted-foreground/50'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{child.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ),
          document.body
        )
      : null;

  const isTooltipActiveFor = (id: string) =>
    overlay?.kind === 'tooltip' && overlay.id === id;

  // Sidebar de escritorio acoplado: 260px expandido / 68px colapsado
  const desktopSidebar = (
    <aside
      data-sidebar-mode={isCollapsed ? 'collapsed' : 'expanded'}
      aria-label="Navegación principal de SGL-UNSCH"
      className={`sidebar-shell hidden md:flex shrink-0 bg-card border-r border-border flex-col sticky top-0 h-screen z-30 select-none ${
        isCollapsed ? 'w-[68px]' : 'w-[260px]'
      }`}
    >
      {/* Header Acoplado */}
      {isCollapsed ? (
        <div className="px-2 py-2.5 shrink-0 border-b border-border flex flex-col items-center justify-center gap-1.5">
          <Link
            href="/inicio"
            aria-label={`${config.name} · SGL ${config.code}`}
            aria-describedby={isTooltipActiveFor('brand') ? COLLAPSED_TOOLTIP_ID : undefined}
            onMouseEnter={(e) =>
              openTooltipFromEl(e.currentTarget, {
                id: 'brand',
                title: `SGL ${config.code}`,
                subtitle: 'Gestión de Laboratorios'
              })
            }
            onMouseLeave={scheduleCloseOverlay}
            onFocus={(e) =>
              openTooltipFromEl(e.currentTarget, {
                id: 'brand',
                title: `SGL ${config.code}`,
                subtitle: 'Gestión de Laboratorios'
              })
            }
            onBlur={scheduleCloseOverlay}
            className="w-10 h-10 rounded-[11px] flex items-center justify-center shadow-sm ring-1 ring-black/5 transition-transform hover:scale-105 shrink-0"
          >
            {/* Marca compacta de UNSCH Labs (versión del logo para la barra suprimida) */}
            <Image src="/brand/unsch-labs-mark.svg" alt="" width={40} height={40} priority />
          </Link>

          <button
            type="button"
            onClick={() => {
              setIsCollapsed(false);
              setOverlay(null);
              setIsProfileOpen(false);
            }}
            aria-label="Expandir barra lateral (Ctrl+B)"
            aria-describedby={isTooltipActiveFor('expand') ? COLLAPSED_TOOLTIP_ID : undefined}
            onMouseEnter={(e) =>
              openTooltipFromEl(e.currentTarget, {
                id: 'expand',
                title: 'Expandir barra lateral',
                shortcut: 'Ctrl+B'
              })
            }
            onMouseLeave={scheduleCloseOverlay}
            onFocus={(e) =>
              openTooltipFromEl(e.currentTarget, {
                id: 'expand',
                title: 'Expandir barra lateral',
                shortcut: 'Ctrl+B'
              })
            }
            onBlur={scheduleCloseOverlay}
            className="w-9 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <PanelLeftOpen className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="h-16 px-3.5 shrink-0 border-b border-border flex items-center justify-between gap-2">
          <Link
            href="/inicio"
            aria-label={`UNSCH Labs · SGL ${config.code}, ir al inicio`}
            className="flex flex-col items-start gap-1 min-w-0"
          >
            {/* Logo UNSCH Labs; en modo oscuro va sobre una píldora blanca para conservar el contraste */}
            <span className="inline-flex dark:bg-white dark:rounded-pill dark:px-2 dark:py-0.5">
              <Image src="/brand/unsch-labs-wordmark.png" alt="" width={127} height={28} priority className="h-7 w-auto" />
            </span>
            <p className="text-[11px] text-muted-foreground leading-tight whitespace-nowrap m-0 pl-0.5">
              Gestión de Laboratorios
            </p>
          </Link>

          <button
            type="button"
            onClick={() => {
              setIsCollapsed(true);
              setOverlay(null);
              setIsProfileOpen(false);
            }}
            aria-label="Colapsar barra lateral (Ctrl+B)"
            title="Colapsar barra lateral (Ctrl+B)"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors shrink-0"
          >
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Cuerpo de Navegación */}
      {isCollapsed ? (
        <nav
          aria-label="Módulos del sistema"
          onScroll={() =>
            setOverlay((prev) => (prev?.kind === 'flyout' && prev.pinned ? prev : null))
          }
          className="flex-1 w-full overflow-y-auto overflow-x-hidden no-scrollbar py-3 flex flex-col items-center gap-2"
        >
          {visibleSections.map((section, sectionIdx) => (
            <React.Fragment key={section.id}>
              {sectionIdx > 0 && (
                <div className="w-7 h-px bg-border my-1 shrink-0" aria-hidden="true" />
              )}
              {section.items.map((item) => {
                const Icon = item.icon;
                const hasChildren = Boolean(item.children && item.children.length > 0);
                const isActive = isNavItemActive(item, pathname);
                const targetHref = item.route || (item.children?.[0]?.route ?? '#');

                if (hasChildren && item.children) {
                  const isFlyoutOpen =
                    overlay?.kind === 'flyout' && overlay.item.id === item.id;
                  const labelWithCount = `${item.label} (${item.children.length})`;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={labelWithCount}
                      aria-haspopup="menu"
                      aria-expanded={isFlyoutOpen}
                      onMouseEnter={(e) => openFlyoutFromEl(e.currentTarget, item, false)}
                      onMouseLeave={scheduleCloseOverlay}
                      onFocus={(e) => openFlyoutFromEl(e.currentTarget, item, false)}
                      onBlur={scheduleCloseOverlay}
                      onClick={(e) => {
                        if (isFlyoutOpen && overlay.pinned) {
                          setOverlay(null);
                        } else {
                          openFlyoutFromEl(e.currentTarget, item, true);
                        }
                      }}
                      className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors relative shrink-0 ${
                        isActive ? ACTIVE_NAV_SURFACE : INACTIVE_NAV_SURFACE
                      }`}
                    >
                      {isActive && (
                        <span
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-current"
                          aria-hidden="true"
                        />
                      )}
                      <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                      <span
                        className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-current opacity-60"
                        aria-hidden="true"
                      />
                    </button>
                  );
                }

                const badgeCount =
                  item.badge?.value !== undefined ? String(item.badge.value) : undefined;
                const labelWithCount = badgeCount
                  ? `${item.label} (${badgeCount})`
                  : item.label;

                return (
                  <Link
                    key={item.id}
                    href={targetHref}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={labelWithCount}
                    aria-describedby={
                      isTooltipActiveFor(item.id) ? COLLAPSED_TOOLTIP_ID : undefined
                    }
                    onMouseEnter={(e) =>
                      openTooltipFromEl(e.currentTarget, {
                        id: item.id,
                        title: item.label,
                        count: badgeCount
                      })
                    }
                    onMouseLeave={scheduleCloseOverlay}
                    onFocus={(e) =>
                      openTooltipFromEl(e.currentTarget, {
                        id: item.id,
                        title: item.label,
                        count: badgeCount
                      })
                    }
                    onBlur={scheduleCloseOverlay}
                    onClick={handleNavigate}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors relative shrink-0 ${
                      isActive ? ACTIVE_NAV_SURFACE : INACTIVE_NAV_SURFACE
                    }`}
                  >
                    {isActive && (
                      <span
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-current"
                        aria-hidden="true"
                      />
                    )}
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                    {item.badge && (
                      <span
                        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-card"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </React.Fragment>
          ))}
        </nav>
      ) : (
        renderExpandedNav('desktop')
      )}

      {/* Footer Acoplado */}
      {isCollapsed ? (
        <div
          className="relative h-16 px-2 border-t border-border w-full flex items-center justify-center shrink-0"
          ref={profileRef}
        >
          <button
            type="button"
            onClick={() => {
              setOverlay(null);
              setIsProfileOpen((prev) => !prev);
            }}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            aria-label={`${userName} · ${ROLE_DISPLAY_LABEL[currentRole]}`}
            aria-describedby={
              isTooltipActiveFor('profile') ? COLLAPSED_TOOLTIP_ID : undefined
            }
            onMouseEnter={(e) => {
              if (!isProfileOpen) {
                openTooltipFromEl(e.currentTarget, {
                  id: 'profile',
                  title: userName,
                  subtitle: ROLE_DISPLAY_LABEL[currentRole]
                });
              }
            }}
            onMouseLeave={scheduleCloseOverlay}
            onFocus={(e) => {
              if (!isProfileOpen) {
                openTooltipFromEl(e.currentTarget, {
                  id: 'profile',
                  title: userName,
                  subtitle: ROLE_DISPLAY_LABEL[currentRole]
                });
              }
            }}
            onBlur={scheduleCloseOverlay}
            className="w-9 h-9 rounded-full ring-1 ring-border hover:ring-brand-accent bg-muted text-foreground flex items-center justify-center text-xs font-semibold transition-all"
          >
            {initials}
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Menú de usuario"
              className="absolute left-full bottom-0 ml-3 w-64 rounded-2xl bg-popover border border-border shadow-2xl p-3 space-y-3 z-50"
            >
              {renderProfileMenuContent()}
            </div>
          )}
        </div>
      ) : (
        <div className="relative h-16 px-3 border-t border-border flex items-center shrink-0" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen((prev) => !prev)}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
            className="w-full flex items-center justify-between gap-2.5 px-2 py-1.5 rounded-xl hover:bg-accent transition-colors text-left"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-full bg-muted text-foreground ring-1 ring-border flex items-center justify-center text-xs font-semibold shrink-0">
                {initials}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-foreground truncate">
                  {userName}
                </span>
                <span className="block text-[11px] text-muted-foreground truncate">
                  {ROLE_DISPLAY_LABEL[currentRole]}
                </span>
              </span>
            </span>
            <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          </button>

          {isProfileOpen && (
            <div
              role="menu"
              aria-label="Menú de usuario"
              className="absolute bottom-full left-3 right-3 mb-2 rounded-2xl bg-popover border border-border shadow-2xl p-3 space-y-3 z-50"
            >
              {renderProfileMenuContent()}
            </div>
          )}
        </div>
      )}
    </aside>
  );

  if (isMobileOpen) {
    return (
      <>
        {desktopSidebar}
        {portalOverlay}
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <aside
            aria-label="Navegación principal móvil"
            className="relative w-[280px] max-w-[85vw] h-full bg-card border-r border-border z-10 flex flex-col justify-between"
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-border shrink-0">
              <Link href="/inicio" onClick={onMobileClose} className="flex items-center gap-2.5">
                <span className="inline-flex dark:bg-white dark:rounded-pill dark:px-2 dark:py-0.5">
                  <Image src="/brand/unsch-labs-wordmark.png" alt={`UNSCH Labs · SGL ${config.code}`} width={118} height={26} className="h-[26px] w-auto" />
                </span>
              </Link>
              <button
                type="button"
                onClick={onMobileClose}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent"
                aria-label="Cerrar menú"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderExpandedNav('mobile')}

            <div className="p-3 border-t border-border space-y-2 shrink-0">
              <div className="flex items-center gap-2.5 px-2 py-1">
                <div className="w-8 h-8 rounded-full bg-muted text-foreground ring-1 ring-border flex items-center justify-center text-xs font-semibold shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{userName}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {ROLE_DISPLAY_LABEL[currentRole]}
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                onClick={(event) => {
                  onMobileClose();
                  handleLogoutClick(event);
                }}
                className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Cerrar Sesión</span>
              </Link>
            </div>
          </aside>
        </div>
      </>
    );
  }

  return (
    <>
      {desktopSidebar}
      {portalOverlay}
    </>
  );
}
