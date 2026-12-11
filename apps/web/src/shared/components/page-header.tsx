'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, RefreshCw, Search } from 'lucide-react';
import { NAVIGATION_SECTIONS } from '@/shared/components/sidebar/navigation.config';
import { ThemeToggle } from '@/shared/components/theme-toggle';

export interface SegmentedTabOption<T extends string> {
  label: string;
  value: T;
}

export interface SegmentedTabsProps<T extends string> {
  options: SegmentedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  className?: string;
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = 'Ventana temporal',
  className = ''
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex items-center rounded-lg border border-border bg-card p-1 gap-1 ${className}`.trim()}
    >
      {options.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap min-h-[30px] ${
              isSelected
                ? 'bg-accent text-foreground dark:bg-control-hover dark:text-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export interface PageBreadcrumbItem {
  label: string;
  href?: string;
}

const ROUTE_BREADCRUMB_MAP: Record<string, PageBreadcrumbItem[]> = {
  '/inicio': [{ label: 'Analítica y Operación', href: '/analitica' }, { label: 'Dashboard Operativo' }],
  '/laboratorios': [{ label: 'Activos y Espacios' }, { label: 'Laboratorios' }],
  '/activos': [{ label: 'Activos y Espacios' }, { label: 'Catálogo de Activos' }],
  '/activos/nuevo': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos', href: '/activos' },
    { label: 'Nuevo Activo' }
  ],
  '/activos/importar': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos', href: '/activos' },
    { label: 'Importar' }
  ],
  '/activos/movimientos': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos', href: '/activos' },
    { label: 'Movimientos y Bajas' }
  ],
  '/activos/conciliacion': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos', href: '/activos' },
    { label: 'Conciliación Patrimonial' }
  ],
  '/insumos': [{ label: 'Activos y Espacios' }, { label: 'Insumos' }],
  '/contratos-licencias': [{ label: 'Activos y Espacios' }, { label: 'Contratos y Licencias' }],
  '/incidencias': [{ label: 'Soporte y Operaciones' }, { label: 'Mesa de Incidencias' }],
  '/mantenimientos': [{ label: 'Soporte y Operaciones' }, { label: 'Mantenimientos' }],
  '/sst': [{ label: 'Soporte y Operaciones' }, { label: 'Seguridad y SST' }],
  '/prestamos-instrumental': [{ label: 'Soporte y Operaciones' }, { label: 'Préstamo Instrumental' }],
  '/metrologia': [{ label: 'Soporte y Operaciones' }, { label: 'Metrología y Calibración' }],
  '/almacen-repuestos': [{ label: 'Soporte y Operaciones' }, { label: 'Almacén de Repuestos' }],
  '/base-conocimientos': [{ label: 'Soporte y Operaciones' }, { label: 'Base de Conocimientos' }],
  '/practicas': [{ label: 'Gestión Académica' }, { label: 'Prácticas de Laboratorio' }],
  '/reservas': [{ label: 'Gestión Académica' }, { label: 'Reservas Horarias' }],
  '/open-lab': [{ label: 'Gestión Académica' }, { label: 'Open Lab Libre' }],
  '/bitacora-investigacion': [{ label: 'Gestión Académica' }, { label: 'Bitácora de Investigación' }],
  '/analitica': [{ label: 'Analítica y Calidad' }, { label: 'Analítica y KPIs' }],
  '/reportes': [{ label: 'Analítica y Calidad' }, { label: 'Reportes SUNEDU' }],
  '/acreditacion': [{ label: 'Analítica y Calidad' }, { label: 'Acreditación ICACIT' }],
  '/monitoreo-ambiental': [{ label: 'Analítica y Calidad' }, { label: 'Monitoreo Ambiental' }],
  '/organizacion': [{ label: 'Gobernanza' }, { label: 'Organización' }],
  '/usuarios': [{ label: 'Gobernanza' }, { label: 'Usuarios y Roles' }],
  '/imagenes-portal': [{ label: 'Gobernanza' }, { label: 'Imágenes del Portal' }],
  '/auditoria': [{ label: 'Gobernanza' }, { label: 'Auditoría y Logs' }],
  '/auditoria/consistencia': [
    { label: 'Gobernanza' },
    { label: 'Auditoría y Logs', href: '/auditoria' },
    { label: 'Consistencia Operacional' }
  ]
};

export function resolveCrumbs(pathname: string): PageBreadcrumbItem[] {
  if (ROUTE_BREADCRUMB_MAP[pathname]) return ROUTE_BREADCRUMB_MAP[pathname];

  if (/^\/activos\/[^/]+\/editar$/.test(pathname)) {
    return [
      { label: 'Activos y Espacios' },
      { label: 'Catálogo de Activos', href: '/activos' },
      { label: 'Editar Activo' }
    ];
  }
  if (/^\/activos\/[^/]+$/.test(pathname)) {
    return [
      { label: 'Activos y Espacios' },
      { label: 'Catálogo de Activos', href: '/activos' },
      { label: 'Ficha 360°' }
    ];
  }
  if (/^\/incidencias\/[^/]+$/.test(pathname)) {
    return [
      { label: 'Soporte y Operaciones' },
      { label: 'Mesa de Incidencias', href: '/incidencias' },
      { label: 'Detalle 360°' }
    ];
  }
  if (/^\/laboratorios\/[^/]+\/estaciones$/.test(pathname)) {
    return [
      { label: 'Activos y Espacios' },
      { label: 'Laboratorios', href: '/laboratorios' },
      { label: 'Estaciones de Trabajo' }
    ];
  }
  if (/^\/laboratorios\/[^/]+\/mapa$/.test(pathname)) {
    return [
      { label: 'Activos y Espacios' },
      { label: 'Laboratorios', href: '/laboratorios' },
      { label: 'Mapa 2D' }
    ];
  }

  for (const sec of NAVIGATION_SECTIONS) {
    for (const item of sec.items) {
      if (item.route === pathname) {
        return sec.title ? [{ label: sec.title }, { label: item.label }] : [{ label: item.label }];
      }
      const child = item.children?.find((c) => c.route === pathname);
      if (child) {
        return sec.title
          ? [{ label: sec.title }, { label: item.label, href: item.route }, { label: child.label }]
          : [{ label: item.label, href: item.route }, { label: child.label }];
      }
    }
  }

  const clean = pathname.replace(/^\//, '').replace(/-/g, ' ');
  return [{ label: clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Dashboard Operativo' }];
}

export interface PageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  crumbs?: PageBreadcrumbItem[];
  onNavigate?: (href: string) => void;
  badges?: React.ReactNode;
  lastUpdatedLabel?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  refreshDisabled?: boolean;
  isLive?: boolean;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  actions?: React.ReactNode;
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  children?: React.ReactNode;
  testId?: string;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  crumbs: customCrumbs,
  onNavigate,
  badges,
  lastUpdatedLabel,
  onRefresh,
  isRefreshing = false,
  refreshDisabled = false,
  isLive = false,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Buscar laboratorio, ticket o activo...',
  actions,
  toolbarLeft,
  toolbarRight,
  children,
  testId,
  className = ''
}: PageHeaderProps) {
  const pathname = usePathname() ?? '/inicio';
  const resolvedCrumbs = useMemo(() => resolveCrumbs(pathname), [pathname]);
  const crumbs = customCrumbs && customCrumbs.length > 0 ? customCrumbs : resolvedCrumbs;
  const hasToolbar = Boolean(toolbarLeft || toolbarRight);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  return (
    <header
      data-testid={testId}
      className={`flex flex-col gap-4 border-b border-border pb-5 ${className}`.trim()}
    >
      {/* Fila Superior */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        {/* Izquierda: Breadcrumb discreto + Live/Badges + H1 (Outfit) + Descripción */}
        <div className="min-w-0 space-y-1.5">
          <div className="min-h-[22px] flex flex-wrap items-center gap-2.5">
            <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link
                    href="/inicio"
                    onClick={(e) => handleLinkClick(e, '/inicio')}
                    className="hover:text-foreground transition-colors"
                  >
                    UNSCH
                  </Link>
                </li>
                {crumbs.map((seg, i) => {
                  const isLast = i === crumbs.length - 1;
                  return (
                    <React.Fragment key={`${seg.label}-${i}`}>
                      <li aria-hidden="true" className="text-muted-foreground/60">
                        /
                      </li>
                      <li className={isLast ? 'text-foreground font-medium' : ''}>
                        {seg.href && !isLast ? (
                          <Link
                            href={seg.href}
                            onClick={(e) => handleLinkClick(e, seg.href!)}
                            className="hover:text-foreground transition-colors"
                          >
                            {seg.label}
                          </Link>
                        ) : (
                          seg.label
                        )}
                      </li>
                    </React.Fragment>
                  );
                })}
              </ol>
            </nav>

            {isLive && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-[11px] font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
                <span>Live</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground text-balance">
              {title}
            </h1>
            {badges}
          </div>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>

        {/* Derecha: Búsqueda opcional + Tema + Notificaciones + Actualizar + Acciones */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onSearchChange && (
            <div className="relative">
              <Search
                className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchValue ?? ''}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                aria-label="Búsqueda rápida"
                className="w-56 lg:w-64 h-9 pl-9 pr-3 rounded-lg bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring transition-colors"
              />
            </div>
          )}

          <ThemeToggle variant="icon" />

          <button
            type="button"
            aria-label="Notificaciones del sistema"
            title="Notificaciones"
            className="relative w-9 h-9 rounded-lg bg-card border border-border hover:bg-accent text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span
              className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-rose-500"
              aria-hidden="true"
            />
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing || refreshDisabled}
              aria-label="Actualizar indicadores"
              title={
                lastUpdatedLabel
                  ? `Última actualización: ${lastUpdatedLabel}`
                  : 'Actualizar datos'
              }
              className="w-9 h-9 rounded-lg bg-card border border-border hover:bg-accent text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-foreground' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}

          {actions && (
            <>
              <span className="hidden sm:block h-5 w-px bg-border mx-0.5" aria-hidden="true" />
              <div className="flex flex-wrap items-center gap-2 [&_.p-button]:min-h-[44px] sm:[&_.p-button]:min-h-[36px] sm:[&_.p-button]:h-9 sm:[&_.p-button]:py-1.5 sm:[&_.p-button]:text-xs">
                {actions}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Fila Inferior: Barra de Filtros y Controles */}
      {hasToolbar && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">{toolbarLeft}</div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">{toolbarRight}</div>
        </div>
      )}

      {children}
    </header>
  );
}
