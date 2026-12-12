'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronDown, ChevronRight, LogOut, Menu, Shield } from 'lucide-react';
import { type CanonicalRoleCode } from '@/modules/identity/adapters/identity.adapter';
import { NAVIGATION_SECTIONS } from '@/shared/components/sidebar/navigation.config';
import { StatusBadge } from '@/shared/components/status-badge';
import { ThemeToggle } from '@/shared/components/theme-toggle';
import { GlobalSearch } from '@/shared/components/layout/GlobalSearch';

export interface AppTopbarProps {
  institutionCode: string;
  currentRole: CanonicalRoleCode;
  onRoleChange?: (role: CanonicalRoleCode) => void;
  onOpenMobileMenu: () => void;
  userName?: string;
}

interface CrumbSegment {
  label: string;
  href?: string;
}

const ROLE_DISPLAY_LABEL: Record<CanonicalRoleCode, string> = {
  ADMIN: 'Administrador OTIC',
  RESPONSABLE_FACULTAD: 'Responsable Facultad',
  RESPONSABLE_LAB: 'Responsable Lab',
  TECNICO: 'Técnico'
};

const ROUTE_BREADCRUMB_MAP: Record<string, CrumbSegment[]> = {
  '/inicio': [
    { label: 'Analítica y Operación', href: '/analitica' },
    { label: 'Dashboard Operativo' }
  ],
  '/laboratorios': [
    { label: 'Activos y Espacios' },
    { label: 'Laboratorios' }
  ],
  '/activos': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos' }
  ],
  '/activos/nuevo': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos', href: '/activos' },
    { label: 'Nuevo Activo' }
  ],
  '/activos/importar': [
    { label: 'Activos y Espacios' },
    { label: 'Catálogo de Activos', href: '/activos' },
    { label: 'Importar Activos' }
  ],
  '/activos/movimientos': [
    { label: 'Activos y Espacios' },
    { label: 'Activos TI', href: '/activos' },
    { label: 'Movimientos y Bajas' }
  ],
  '/activos/conciliacion': [
    { label: 'Activos y Espacios' },
    { label: 'Activos TI', href: '/activos' },
    { label: 'Conciliación Patrimonial' }
  ],
  '/insumos': [
    { label: 'Activos y Espacios' },
    { label: 'Insumos' }
  ],
  '/contratos-licencias': [
    { label: 'Activos y Espacios' },
    { label: 'Contratos y Licencias' }
  ],
  '/incidencias': [
    { label: 'Soporte y Operaciones' },
    { label: 'Mesa de Incidencias' }
  ],
  '/mantenimientos': [
    { label: 'Soporte y Operaciones' },
    { label: 'Mantenimientos' }
  ],
  '/sst': [
    { label: 'Soporte y Operaciones' },
    { label: 'Seguridad y SST' }
  ],
  '/prestamos-instrumental': [
    { label: 'Soporte y Operaciones' },
    { label: 'Préstamo Instrumental' }
  ],
  '/metrologia': [
    { label: 'Soporte y Operaciones' },
    { label: 'Metrología y Calibración' }
  ],
  '/almacen-repuestos': [
    { label: 'Soporte y Operaciones' },
    { label: 'Almacén de Repuestos' }
  ],
  '/base-conocimientos': [
    { label: 'Soporte y Operaciones' },
    { label: 'Base de Conocimientos' }
  ],
  '/practicas': [
    { label: 'Gestión Académica' },
    { label: 'Prácticas de Laboratorio' }
  ],
  '/reservas': [
    { label: 'Gestión Académica' },
    { label: 'Reservas Horarias' }
  ],
  '/open-lab': [
    { label: 'Gestión Académica' },
    { label: 'Open Lab Libre' }
  ],
  '/bitacora-investigacion': [
    { label: 'Gestión Académica' },
    { label: 'Bitácora de Investigación' }
  ],
  '/analitica': [
    { label: 'Analítica y Calidad' },
    { label: 'Analítica y KPIs' }
  ],
  '/reportes': [
    { label: 'Analítica y Calidad' },
    { label: 'Reportes SUNEDU' }
  ],
  '/acreditacion': [
    { label: 'Analítica y Calidad' },
    { label: 'Acreditación ICACIT' }
  ],
  '/monitoreo-ambiental': [
    { label: 'Analítica y Calidad' },
    { label: 'Monitoreo Ambiental' }
  ],
  '/organizacion': [
    { label: 'Gobernanza y Sistema' },
    { label: 'Organización' }
  ],
  '/usuarios': [
    { label: 'Gobernanza y Sistema' },
    { label: 'Usuarios y Roles' }
  ],
  '/imagenes-portal': [
    { label: 'Gobernanza y Sistema' },
    { label: 'Imágenes del Portal' }
  ],
  '/auditoria': [
    { label: 'Gobernanza y Sistema' },
    { label: 'Auditoría y Logs' }
  ],
  '/auditoria/consistencia': [
    { label: 'Gobernanza y Sistema' },
    { label: 'Auditoría y Logs', href: '/auditoria' },
    { label: 'Consistencia Operacional' }
  ]
};

function resolveBreadcrumbs(pathname: string): CrumbSegment[] {
  if (ROUTE_BREADCRUMB_MAP[pathname]) {
    return ROUTE_BREADCRUMB_MAP[pathname];
  }

  // Rutas dinámicas conocidas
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
      { label: 'Detalle de Incidencia' }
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

  // Fallback desde navigation.config.ts
  for (const section of NAVIGATION_SECTIONS) {
    for (const item of section.items) {
      if (item.route === pathname) {
        return section.title
          ? [{ label: section.title }, { label: item.label }]
          : [{ label: item.label }];
      }
      if (item.children) {
        const child = item.children.find((c) => c.route === pathname);
        if (child) {
          return section.title
            ? [{ label: section.title }, { label: item.label, href: item.route }, { label: child.label }]
            : [{ label: item.label, href: item.route }, { label: child.label }];
        }
      }
    }
  }

  const clean = pathname.replace(/^\//, '').replace(/-/g, ' ');
  return [{ label: clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : 'Dashboard Operativo' }];
}

export function AppTopbar({
  institutionCode,
  currentRole,
  onRoleChange,
  onOpenMobileMenu,
  userName = 'Usuario UNSCH'
}: AppTopbarProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const crumbs = useMemo(() => resolveBreadcrumbs(pathname), [pathname]);
  const roleLabel = ROLE_DISPLAY_LABEL[currentRole];

  useEffect(() => {
    if (!isMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen]);

  return (
    <header className="h-14 shrink-0 bg-card border-b border-border sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Izquierda: Hamburger móvil + Breadcrumb único */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Abrir menú de navegación"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground truncate">
            <li className="shrink-0">
              <Link
                href="/inicio"
                className="font-semibold text-foreground hover:text-brand-primary transition-colors"
              >
                SGL {institutionCode}
              </Link>
            </li>
            {crumbs.map((seg, idx) => {
              const isLast = idx === crumbs.length - 1;
              return (
                <React.Fragment key={`${seg.label}-${idx}`}>
                  <li aria-hidden="true" className="text-muted-foreground/50 shrink-0">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </li>
                  <li className={isLast ? 'min-w-0 truncate' : 'hidden sm:inline shrink-0'}>
                    {seg.href && !isLast ? (
                      <Link
                        href={seg.href}
                        className="hover:text-brand-primary transition-colors"
                      >
                        {seg.label}
                      </Link>
                    ) : isLast ? (
                      <span
                        aria-current="page"
                        className="font-medium text-foreground truncate"
                      >
                        {seg.label}
                      </span>
                    ) : (
                      <span>{seg.label}</span>
                    )}
                  </li>
                </React.Fragment>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Centro: buscador global de funciones y operaciones (Ctrl/⌘ + K) */}
      <div className="hidden sm:flex flex-1 min-w-0 justify-center">
        <GlobalSearch currentRole={currentRole} />
      </div>

      {/* Derecha: Estado sutil + Tema + Notificaciones + Dropdown de Usuario */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Indicador de estado/conexión sutil */}
        <div
          className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-muted/60 text-xs text-muted-foreground"
          title="Sistema conectado"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>En línea</span>
        </div>

        <ThemeToggle variant="icon" />

        {/* Campana de Notificaciones */}
        <button
          type="button"
          className="relative p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          aria-label="Notificaciones del sistema"
        >
          <Bell className="w-4 h-4" />
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-primary ring-2 ring-card"
            aria-hidden="true"
          />
        </button>

        {/* Dropdown de Usuario */}
        <div className="relative pl-2 border-l border-border" ref={menuRef}>
          <button
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-expanded={isMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2.5 py-1 px-1.5 rounded-lg hover:bg-accent transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center font-semibold text-xs shrink-0">
              {userName
                .split(' ')
                .slice(0, 2)
                .map((p) => p[0])
                .join('')
                .toUpperCase()}
            </div>
            <div className="hidden md:flex items-center gap-2 text-left">
              <span className="text-xs font-semibold text-foreground leading-tight">
                {userName}
              </span>
              <StatusBadge
                variant="brand"
                size="small"
                showDot={false}
                label={roleLabel}
              />
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" aria-hidden="true" />
          </button>

          {isMenuOpen && (
            <div
              role="menu"
              aria-label="Menú de usuario"
              className="absolute right-0 mt-2 w-64 rounded-xl bg-popover border border-border shadow-lg p-2 space-y-2 z-50"
            >
              <div className="px-2.5 py-2 border-b border-border">
                <p className="text-xs font-semibold text-foreground">{userName}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{roleLabel}</p>
              </div>

              {onRoleChange && (
                <div className="px-2.5 py-1.5 space-y-1.5">
                  <label
                    htmlFor="topbar-role-select"
                    className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                  >
                    <Shield className="w-3.5 h-3.5 text-brand-primary" aria-hidden="true" />
                    <span>Cambiar rol activo</span>
                  </label>
                  <select
                    id="topbar-role-select"
                    value={currentRole}
                    onChange={(e) => {
                      onRoleChange(e.target.value as CanonicalRoleCode);
                      setIsMenuOpen(false);
                    }}
                    className="w-full h-8 text-xs px-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-ring/20 focus:border-ring"
                  >
                    <option value="ADMIN">Administrador OTIC (ADMIN)</option>
                    <option value="RESPONSABLE_FACULTAD">Responsable Facultad</option>
                    <option value="RESPONSABLE_LAB">Responsable Lab</option>
                    <option value="TECNICO">Técnico Operativo</option>
                  </select>
                </div>
              )}

              <div className="pt-1 border-t border-border">
                <Link
                  href="/login"
                  role="menuitem"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Cerrar Sesión</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
