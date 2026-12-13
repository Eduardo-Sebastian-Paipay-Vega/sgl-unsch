'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { ChevronRight, ChevronsUpDown, LogOut, Shield, X } from 'lucide-react';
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
import { SidebarProvider, useSidebar } from './sidebar-context';
import { SidebarBrandToggle } from './SidebarBrandToggle';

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
  /** Alterna el Drawer móvil (Ctrl/⌘+B en pantallas < 768 px). */
  onMobileToggle?: () => void;
  userName?: string;
  /** Estado inicial leído de la cookie en el servidor (evita salto de ancho al recargar). */
  defaultCollapsed?: boolean;
  /** Contadores reales por id de ítem (p. ej. `{ 'nav-incidents': 3 }`). Se ocultan si valen 0. */
  badges?: Record<string, number>;
}

const COLLAPSED_TOOLTIP_ID = 'sidebar-collapsed-tooltip';

const ACTIVE_NAV_SURFACE =
  'bg-brand-tint border border-brand-tint-border text-brand-primary dark:bg-white/[0.08] dark:border-brand-tint-border';
const INACTIVE_NAV_SURFACE =
  'border border-transparent text-muted-foreground hover:text-foreground hover:bg-accent/60';
const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card';

const ROLE_DISPLAY_LABEL: Record<CanonicalRoleCode, string> = {
  ADMIN: 'Administrador OTIC',
  RESPONSABLE_FACULTAD: 'Responsable Facultad',
  RESPONSABLE_LAB: 'Responsable Lab',
  TECNICO: 'Técnico'
};

const TOOLTIP_DELAY_MS = 120;
const TOOLTIP_SKIP_MS = 300;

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
      count?: string;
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

function formatBadge(value: number): string {
  return value > 99 ? '99+' : String(value);
}

export function AppSidebar(props: AppSidebarProps) {
  return (
    <SidebarProvider defaultCollapsed={props.defaultCollapsed}>
      <MotionConfig reducedMotion="user">
        <AppSidebarInner {...props} />
      </MotionConfig>
    </SidebarProvider>
  );
}

function AppSidebarInner({
  currentRole,
  onRoleChange,
  onLogout,
  isMobileOpen,
  onMobileClose,
  onMobileToggle,
  userName,
  badges
}: AppSidebarProps) {
  const pathname = usePathname();
  const { config } = useInstitution();
  const { isCollapsed, setCollapsed, toggle, openGroupId, setOpenGroupId } = useSidebar();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [overlay, setOverlay] = useState<CollapsedOverlay | null>(null);
  const [shortcutLabel, setShortcutLabel] = useState('Ctrl+B');

  const profileRef = useRef<HTMLDivElement>(null);
  const flyoutPopoverRef = useRef<HTMLDivElement>(null);
  const closeOverlayTimerRef = useRef<number | null>(null);
  const openTooltipTimerRef = useRef<number | null>(null);
  const lastTooltipClosedAtRef = useRef(0);
  const previousPathRef = useRef(pathname);

  const roleLabel = ROLE_DISPLAY_LABEL[currentRole];
  const displayName = userName?.trim() ? userName : roleLabel;
  const showRoleLine = displayName !== roleLabel;

  const visibleSections = useMemo<NavSection[]>(
    () => filterNavSectionsByRole(NAVIGATION_SECTIONS, currentRole),
    [currentRole]
  );

  const countFor = useCallback(
    (item: NavItem): number | undefined => {
      const real = badges?.[item.id];
      const raw = real ?? (item.badge?.value !== undefined ? Number(item.badge.value) : undefined);
      return raw !== undefined && Number.isFinite(raw) && raw > 0 ? raw : undefined;
    },
    [badges]
  );

  useEffect(() => {
    if (typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform)) {
      setShortcutLabel('⌘B');
    }
  }, []);

  // Acordeón: abre el grupo padre de la ruta activa (un solo grupo abierto a la vez)
  useEffect(() => {
    for (const section of visibleSections) {
      for (const item of section.items) {
        if (item.children?.length && isNavItemActive(item, pathname)) {
          setOpenGroupId(item.id);
          return;
        }
      }
    }
  }, [pathname, visibleSections, setOpenGroupId]);

  // Cierra el Drawer móvil al cambiar de ruta
  useEffect(() => {
    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      if (isMobileOpen) onMobileClose();
    }
  }, [pathname, isMobileOpen, onMobileClose]);

  // Atajo global Ctrl+B / ⌘+B y cierre con Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        const target = e.target as HTMLElement | null;
        if (target?.closest?.('[contenteditable="true"], .ProseMirror')) return;
        e.preventDefault();
        setOverlay(null);
        setIsProfileOpen(false);
        const isMobileViewport =
          typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches;
        if (isMobileViewport && onMobileToggle) {
          onMobileToggle();
        } else {
          toggle();
        }
        return;
      }

      if (e.key === 'Escape') {
        setOverlay(null);
        setIsProfileOpen(false);
        if (isMobileOpen) onMobileClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onMobileClose, onMobileToggle, toggle]);

  // Click fuera para cerrar menú de perfil y flyout fijado
  useEffect(() => {
    const isPinnedFlyout = overlay?.kind === 'flyout' && overlay.pinned;
    if (!isProfileOpen && !isPinnedFlyout) return;

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isProfileOpen && profileRef.current && !profileRef.current.contains(target)) {
        setIsProfileOpen(false);
      }
      if (isPinnedFlyout && flyoutPopoverRef.current && !flyoutPopoverRef.current.contains(target)) {
        setOverlay(null);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isProfileOpen, overlay]);

  useEffect(() => {
    return () => {
      if (closeOverlayTimerRef.current !== null) window.clearTimeout(closeOverlayTimerRef.current);
      if (openTooltipTimerRef.current !== null) window.clearTimeout(openTooltipTimerRef.current);
    };
  }, []);

  const clearOverlayTimer = useCallback(() => {
    if (closeOverlayTimerRef.current !== null) {
      window.clearTimeout(closeOverlayTimerRef.current);
      closeOverlayTimerRef.current = null;
    }
  }, []);

  const clearOpenTimer = useCallback(() => {
    if (openTooltipTimerRef.current !== null) {
      window.clearTimeout(openTooltipTimerRef.current);
      openTooltipTimerRef.current = null;
    }
  }, []);

  /**
   * Tooltip con `delayDuration=120` y `skipDelayDuration=300`: el primero espera; si se acaba de cerrar
   * otro (o el foco es de teclado), aparece al instante al recorrer los ítems.
   */
  const openTooltipFromEl = useCallback(
    (
      el: HTMLElement,
      payload: { id: string; title: string; subtitle?: string; count?: string; shortcut?: string },
      immediate = false
    ) => {
      clearOverlayTimer();
      clearOpenTimer();
      const rect = el.getBoundingClientRect();
      const show = () =>
        setOverlay({
          kind: 'tooltip',
          ...payload,
          rect: { top: rect.top, right: rect.right, height: rect.height }
        });
      const skip = Date.now() - lastTooltipClosedAtRef.current < TOOLTIP_SKIP_MS;
      if (immediate || skip) {
        show();
      } else {
        openTooltipTimerRef.current = window.setTimeout(show, TOOLTIP_DELAY_MS);
      }
    },
    [clearOverlayTimer, clearOpenTimer]
  );

  const openFlyoutFromEl = useCallback(
    (el: HTMLElement, item: NavItem, pinned: boolean) => {
      clearOverlayTimer();
      clearOpenTimer();
      const rect = el.getBoundingClientRect();
      setOverlay({
        kind: 'flyout',
        item,
        count: String(item.children?.length ?? 0),
        rect: { top: rect.top, right: rect.right, height: rect.height },
        pinned
      });
    },
    [clearOverlayTimer, clearOpenTimer]
  );

  const scheduleCloseOverlay = useCallback(() => {
    clearOverlayTimer();
    clearOpenTimer();
    closeOverlayTimerRef.current = window.setTimeout(() => {
      setOverlay((prev) => {
        if (prev?.kind === 'flyout' && prev.pinned) return prev;
        if (prev?.kind === 'tooltip') lastTooltipClosedAtRef.current = Date.now();
        return null;
      });
    }, 160);
  }, [clearOverlayTimer, clearOpenTimer]);

  const closeOverlayNow = useCallback(() => {
    clearOverlayTimer();
    clearOpenTimer();
    setOverlay(null);
  }, [clearOverlayTimer, clearOpenTimer]);

  const handleNavigate = () => {
    closeOverlayNow();
    setIsProfileOpen(false);
    if (isMobileOpen) onMobileClose();
  };

  const handleLogoutClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (onLogout) {
      event.preventDefault();
      onLogout();
    }
  };

  const initials =
    displayName
      .split(' ')
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || 'AD';

  const isTooltipActiveFor = (id: string) => overlay?.kind === 'tooltip' && overlay.id === id;

  /**
   * Árbol de navegación único. El mismo DOM sirve expandido y colapsado: solo cambian las clases
   * (`data-sidebar-mode` en el `<aside>`), por lo que las etiquetas se desvanecen sin saltos de línea.
   */
  const renderNav = (variant: 'desktop' | 'mobile', collapsed: boolean) => {
    const isMobile = variant === 'mobile';
    const rowHeight = isMobile ? 'h-11' : 'h-10';

    return (
      <LayoutGroup id={`sidebar-${variant}`}>
        <nav
          aria-label="Módulos del sistema"
          onScroll={() => setOverlay((prev) => (prev?.kind === 'flyout' && prev.pinned ? prev : null))}
          className={`sidebar-nav-mask flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 ${
            collapsed ? 'no-scrollbar' : 'sidebar-scroll'
          }`}
        >
          {visibleSections.map((section, sectionIdx) => (
            <div key={section.id} className={sectionIdx > 0 ? 'mt-3' : ''}>
              {section.title && (
                <p className="sidebar-section-title px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap overflow-hidden">
                  {section.title}
                </p>
              )}
              {sectionIdx > 0 && <div className="sidebar-section-divider h-px bg-border mx-2" aria-hidden="true" />}

              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const hasChildren = Boolean(item.children && item.children.length > 0);
                  const isActive = isNavItemActive(item, pathname);
                  const count = countFor(item);
                  const variantAmber = (item.badge?.variant ?? 'warning') === 'warning';
                  const submenuId = `submenu-${variant}-${item.id}`;

                  const indicator = isActive && !hasChildren && (
                    <motion.span
                      layoutId="sidebar-active-indicator"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-current"
                      aria-hidden="true"
                    />
                  );

                  const miniBadge =
                    count !== undefined ? (
                      <span
                        aria-hidden="true"
                        className={`sidebar-mini-badge absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-semibold leading-4 text-center tabular-nums ring-2 ring-card ${
                          variantAmber ? 'bg-amber-500 text-white' : 'bg-muted-foreground text-card'
                        }`}
                      >
                        {formatBadge(count)}
                      </span>
                    ) : null;

                  const rowBase = `relative w-full flex items-center ${rowHeight} pl-[13px] pr-2 rounded-lg transition-colors motion-reduce:transition-none ${FOCUS_RING}`;

                  if (hasChildren && item.children) {
                    const isGroupOpen = openGroupId === item.id;
                    const isFlyoutOpen = overlay?.kind === 'flyout' && overlay.item.id === item.id;
                    const childCount = item.children.length;

                    return (
                      <div key={item.id}>
                        <button
                          type="button"
                          aria-label={collapsed ? `${item.label} (${childCount})` : undefined}
                          aria-expanded={collapsed ? isFlyoutOpen : isGroupOpen}
                          aria-controls={collapsed ? undefined : submenuId}
                          aria-haspopup={collapsed ? 'menu' : undefined}
                          onMouseEnter={collapsed ? (e) => openFlyoutFromEl(e.currentTarget, item, false) : undefined}
                          onMouseLeave={collapsed ? scheduleCloseOverlay : undefined}
                          onFocus={collapsed ? (e) => openFlyoutFromEl(e.currentTarget, item, false) : undefined}
                          onBlur={collapsed ? scheduleCloseOverlay : undefined}
                          onClick={(e) => {
                            if (collapsed) {
                              if (isFlyoutOpen && overlay?.kind === 'flyout' && overlay.pinned) {
                                setOverlay(null);
                              } else {
                                openFlyoutFromEl(e.currentTarget, item, true);
                              }
                            } else {
                              setOpenGroupId(isGroupOpen ? null : item.id);
                            }
                          }}
                          className={`${rowBase} ${
                            isActive
                              ? collapsed
                                ? ACTIVE_NAV_SURFACE
                                : 'bg-accent/60 text-foreground font-semibold border border-transparent'
                              : `${INACTIVE_NAV_SURFACE} font-medium`
                          }`}
                        >
                          {isActive && collapsed && (
                            <motion.span
                              layoutId="sidebar-active-indicator"
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-current"
                              aria-hidden="true"
                            />
                          )}
                          <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                          <span className="sidebar-label ml-2.5 flex-1 min-w-0 flex items-center justify-between gap-2">
                            <span className="text-sm truncate">{item.label}</span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-mono tabular-nums text-muted-foreground/80">
                                {childCount}
                              </span>
                              <ChevronRight
                                data-open={isGroupOpen ? 'true' : 'false'}
                                className="w-4 h-4 sidebar-chevron text-muted-foreground"
                                aria-hidden="true"
                              />
                            </span>
                          </span>
                          {collapsed && (
                            <span
                              className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-current opacity-60"
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        <div
                          id={submenuId}
                          data-open={isGroupOpen && !collapsed ? 'true' : 'false'}
                          className="sidebar-submenu"
                          inert={!isGroupOpen || collapsed}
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
                                    className={`flex items-center gap-2.5 px-2.5 rounded-lg text-[13px] transition-colors motion-reduce:transition-none ${FOCUS_RING} ${
                                      isMobile ? 'h-10' : 'h-9'
                                    } ${childActive ? `${ACTIVE_NAV_SURFACE} font-medium` : INACTIVE_NAV_SURFACE}`}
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

                  const targetHref = item.route || (item.children?.[0]?.route ?? '#');
                  const tooltipPayload = {
                    id: item.id,
                    title: item.label,
                    count: count !== undefined ? formatBadge(count) : undefined
                  };

                  return (
                    <Link
                      key={item.id}
                      href={targetHref}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={
                        collapsed ? (count !== undefined ? `${item.label} (${formatBadge(count)})` : item.label) : undefined
                      }
                      aria-describedby={collapsed && isTooltipActiveFor(item.id) ? COLLAPSED_TOOLTIP_ID : undefined}
                      onMouseEnter={collapsed ? (e) => openTooltipFromEl(e.currentTarget, tooltipPayload) : undefined}
                      onMouseLeave={collapsed ? scheduleCloseOverlay : undefined}
                      onFocus={collapsed ? (e) => openTooltipFromEl(e.currentTarget, tooltipPayload, true) : undefined}
                      onBlur={collapsed ? scheduleCloseOverlay : undefined}
                      onClick={handleNavigate}
                      className={`${rowBase} ${
                        isActive ? `${ACTIVE_NAV_SURFACE} font-semibold` : `${INACTIVE_NAV_SURFACE} font-medium`
                      }`}
                    >
                      {indicator}
                      <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                      <span className="sidebar-label ml-2.5 flex-1 min-w-0 flex items-center justify-between gap-2">
                        <span className="text-sm truncate">{item.label}</span>
                        {count !== undefined && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 tabular-nums ${
                              variantAmber
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {formatBadge(count)}
                          </span>
                        )}
                      </span>
                      {collapsed && miniBadge}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </LayoutGroup>
    );
  };

  const renderProfileMenuContent = () => (
    <>
      <div className="pb-2.5 border-b border-border">
        <p className="text-xs font-semibold text-foreground">{displayName}</p>
        <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-brand-tint text-brand-primary border border-brand-tint-border dark:text-rose-300">
          {roleLabel}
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
        className={`flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors ${FOCUS_RING}`}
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
                top: `${clampPopoverTop(overlay.rect.top, overlay.item.children?.length ?? 0)}px`,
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
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${FOCUS_RING} ${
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

  const profileButtonTooltip = {
    id: 'profile',
    title: displayName,
    subtitle: showRoleLine ? roleLabel : undefined
  };

  // Sidebar de escritorio acoplado: 260px expandido / 72px colapsado
  const desktopSidebar = (
    <aside
      data-sidebar-mode={isCollapsed ? 'collapsed' : 'expanded'}
      aria-label="Navegación principal de SGL-UNSCH"
      className={`sidebar-shell hidden md:flex shrink-0 bg-card border-r border-border flex-col sticky top-0 h-screen z-30 select-none ${
        isCollapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
    >
      <SidebarBrandToggle
        collapsed={isCollapsed}
        institutionCode={config.code}
        onExpand={() => {
          setCollapsed(false);
          closeOverlayNow();
          setIsProfileOpen(false);
        }}
        onCollapse={() => {
          setCollapsed(true);
          closeOverlayNow();
          setIsProfileOpen(false);
        }}
        onTooltipOpen={(el, immediate) =>
          openTooltipFromEl(el, { id: 'brand', title: 'Expandir menú', shortcut: shortcutLabel }, immediate)
        }
        onTooltipClose={scheduleCloseOverlay}
        tooltipId={COLLAPSED_TOOLTIP_ID}
        tooltipActive={isTooltipActiveFor('brand')}
      />

      {renderNav('desktop', isCollapsed)}

      {/* Footer de perfil: un único bloque para ambos modos */}
      <div className="relative h-16 px-3 border-t border-border flex items-center shrink-0" ref={profileRef}>
        <button
          type="button"
          onClick={() => {
            closeOverlayNow();
            setIsProfileOpen((prev) => !prev);
          }}
          aria-expanded={isProfileOpen}
          aria-haspopup="menu"
          aria-label={
            isCollapsed ? (showRoleLine ? `${displayName} · ${roleLabel}` : displayName) : undefined
          }
          aria-describedby={isCollapsed && isTooltipActiveFor('profile') ? COLLAPSED_TOOLTIP_ID : undefined}
          onMouseEnter={(e) => {
            if (isCollapsed && !isProfileOpen) openTooltipFromEl(e.currentTarget, profileButtonTooltip);
          }}
          onFocus={(e) => {
            if (isCollapsed && !isProfileOpen) openTooltipFromEl(e.currentTarget, profileButtonTooltip, true);
          }}
          onMouseLeave={isCollapsed ? scheduleCloseOverlay : undefined}
          onBlur={isCollapsed ? scheduleCloseOverlay : undefined}
          className={`w-full flex items-center pl-[2px] pr-2 py-1.5 rounded-xl hover:bg-accent transition-colors text-left ${FOCUS_RING}`}
        >
          <span className="relative w-9 h-9 rounded-full bg-muted text-foreground ring-1 ring-border flex items-center justify-center text-xs font-semibold shrink-0">
            {initials}
            <span
              className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-card"
              role="img"
              aria-label="En línea"
            />
          </span>
          <span className="sidebar-label ml-2.5 flex-1 min-w-0 flex items-center justify-between gap-2">
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-foreground truncate">{displayName}</span>
              {showRoleLine && (
                <span className="block text-[11px] text-muted-foreground truncate">{roleLabel}</span>
              )}
            </span>
            <ChevronsUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
          </span>
        </button>

        {isProfileOpen && (
          <div
            role="menu"
            aria-label="Menú de usuario"
            className={`absolute rounded-2xl bg-popover border border-border shadow-2xl p-3 space-y-3 z-50 ${
              isCollapsed ? 'left-full bottom-0 ml-3 w-64' : 'bottom-full left-3 right-3 mb-2'
            }`}
          >
            {renderProfileMenuContent()}
          </div>
        )}
      </div>
    </aside>
  );

  if (isMobileOpen) {
    return (
      <>
        {desktopSidebar}
        {portalOverlay}
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onMobileClose} aria-hidden="true" />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Navegación principal móvil"
            className="relative w-[280px] max-w-[85vw] h-full bg-card border-r border-border z-10 flex flex-col"
          >
            <div className="h-14 px-4 flex items-center justify-between border-b border-border shrink-0">
              <Link href="/inicio" onClick={onMobileClose} className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/brand/unsch-labs-mark.svg" alt="" width={32} height={32} className="w-8 h-8 rounded-[9px]" />
                <span className="text-sm font-bold text-foreground">UNSCH Labs</span>
                <span className="sr-only">SGL {config.code}</span>
              </Link>
              <button
                type="button"
                onClick={onMobileClose}
                className={`p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent ${FOCUS_RING}`}
                aria-label="Cerrar menú"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderNav('mobile', false)}

            <div className="p-3 border-t border-border space-y-2 shrink-0">
              <div className="flex items-center gap-2.5 px-2 py-1">
                <div className="w-8 h-8 rounded-full bg-muted text-foreground ring-1 ring-border flex items-center justify-center text-xs font-semibold shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">{displayName}</p>
                  {showRoleLine && <p className="text-[11px] text-muted-foreground truncate">{roleLabel}</p>}
                </div>
              </div>
              <Link
                href="/login"
                onClick={(event) => {
                  onMobileClose();
                  handleLogoutClick(event);
                }}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 ${FOCUS_RING}`}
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
