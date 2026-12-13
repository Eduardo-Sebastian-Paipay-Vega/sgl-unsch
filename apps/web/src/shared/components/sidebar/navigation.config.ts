import {
  Home,
  Building2,
  Server,
  Users,
  LayoutDashboard,
  Boxes,
  FileSpreadsheet,
  AlertCircle,
  Wrench,
  ShieldAlert,
  HandCoins,
  Scale,
  Warehouse,
  BookOpen,
  CalendarClock,
  GraduationCap,
  Laptop,
  FlaskConical,
  BarChart3,
  FileText,
  Award,
  ThermometerSnowflake,
  ShieldCheck,
  Images,
  type LucideIcon
} from 'lucide-react';
import { type CanonicalRoleCode } from '@/modules/identity/adapters/identity.adapter';

export interface NavBadge {
  type: 'count' | 'dot' | 'status';
  value?: number | string;
  variant: 'info' | 'warning' | 'danger';
}

export interface NavSubItem {
  id: string;
  label: string; // Máx. 22 caracteres
  route: string;
  requiredRoles: CanonicalRoleCode[];
  badge?: NavBadge;
}

export interface NavItem {
  id: string;
  label: string; // Máx. 22 caracteres
  icon: LucideIcon;
  route?: string;
  requiredRoles: CanonicalRoleCode[];
  badge?: NavBadge;
  children?: NavSubItem[];
}

export interface NavSection {
  id: string;
  title: string; // Cabecera 11px uppercase
  items: NavItem[];
}

/**
 * Catálogo canónico de navegación para el sistema interno de SGL-UNSCH.
 * Gobernado por la matriz de roles y rutas oficiales (docs/arquitectura/routes-map.json).
 */
export const NAVIGATION_SECTIONS: NavSection[] = [
  {
    id: 'sec-overview',
    title: '', // Sin cabecera para el anclaje superior
    items: [
      {
        id: 'nav-home',
        label: 'Panel Principal',
        icon: Home,
        route: '/inicio',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      }
    ]
  },
  {
    id: 'sec-core',
    title: 'Activos y Espacios',
    items: [
      {
        id: 'nav-labs',
        label: 'Laboratorios',
        icon: Server,
        route: '/laboratorios',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-assets',
        label: 'Activos TI',
        icon: LayoutDashboard,
        route: '/activos',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO'],
        children: [
          {
            id: 'nav-assets-catalog',
            label: 'Catálogo de Activos',
            route: '/activos',
            requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
          },
          {
            id: 'nav-assets-new',
            label: 'Nuevo Activo',
            route: '/activos/nuevo',
            requiredRoles: ['ADMIN', 'RESPONSABLE_LAB']
          },
          {
            id: 'nav-assets-import',
            label: 'Importar Lote',
            route: '/activos/importar',
            requiredRoles: ['ADMIN', 'RESPONSABLE_LAB']
          },
          {
            id: 'nav-assets-movements',
            label: 'Movimientos y Bajas',
            route: '/activos/movimientos',
            requiredRoles: ['ADMIN', 'RESPONSABLE_LAB']
          },
          {
            id: 'nav-assets-reconciliation',
            label: 'Conciliación',
            route: '/activos/conciliacion',
            requiredRoles: ['ADMIN']
          },
          {
            id: 'nav-assets-mobile',
            label: 'Inventario Móvil',
            route: '/inventario-movil',
            requiredRoles: ['TECNICO', 'RESPONSABLE_LAB']
          }
        ]
      },
      {
        id: 'nav-supplies',
        label: 'Insumos',
        icon: Boxes,
        route: '/insumos',
        requiredRoles: ['RESPONSABLE_LAB', 'ADMIN']
      },
      {
        id: 'nav-contracts',
        label: 'Contratos y Licencias',
        icon: FileSpreadsheet,
        route: '/contratos-licencias',
        requiredRoles: ['ADMIN', 'TECNICO']
      }
    ]
  },
  {
    id: 'sec-support',
    title: 'Soporte y Operaciones',
    items: [
      {
        id: 'nav-incidents',
        label: 'Mesa de Incidencias',
        icon: AlertCircle,
        route: '/incidencias',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
        // El contador es dato real: lo inyecta el layout vía `AppSidebar.badges` (sin mock fijo).
      },
      {
        id: 'nav-maintenance',
        label: 'Mantenimientos',
        icon: Wrench,
        route: '/mantenimientos',
        requiredRoles: ['RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-sst',
        label: 'Seguridad y SST',
        icon: ShieldAlert,
        route: '/sst',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-loans',
        label: 'Préstamo Instrumental',
        icon: HandCoins,
        route: '/prestamos-instrumental',
        requiredRoles: ['TECNICO', 'RESPONSABLE_LAB']
      },
      {
        id: 'nav-metrology',
        label: 'Metrología y Calib.',
        icon: Scale,
        route: '/metrologia',
        requiredRoles: ['ADMIN', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-warehouse',
        label: 'Almacén Repuestos',
        icon: Warehouse,
        route: '/almacen-repuestos',
        requiredRoles: ['ADMIN', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-kb',
        label: 'Base Conocimientos',
        icon: BookOpen,
        route: '/base-conocimientos',
        requiredRoles: ['ADMIN', 'TECNICO']
      }
    ]
  },
  {
    id: 'sec-academic',
    title: 'Gestión Académica',
    items: [
      {
        id: 'nav-practices',
        label: 'Prácticas de Lab',
        icon: GraduationCap,
        route: '/practicas',
        requiredRoles: ['ADMIN', 'RESPONSABLE_LAB']
      },
      {
        id: 'nav-reservations',
        label: 'Reservas Horarias',
        icon: CalendarClock,
        route: '/reservas',
        requiredRoles: ['ADMIN', 'RESPONSABLE_LAB']
      },
      {
        id: 'nav-open-lab',
        label: 'Open Lab Libre',
        icon: Laptop,
        route: '/open-lab',
        requiredRoles: ['ADMIN', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-logbook',
        label: 'Bitácora Investigación',
        icon: FlaskConical,
        route: '/bitacora-investigacion',
        requiredRoles: ['ADMIN', 'RESPONSABLE_LAB']
      }
    ]
  },
  {
    id: 'sec-analytics',
    title: 'Analítica y Calidad',
    items: [
      {
        id: 'nav-analytics',
        label: 'Analítica y KPIs',
        icon: BarChart3,
        route: '/analitica',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-reports',
        label: 'Reportes SUNEDU',
        icon: FileText,
        route: '/reportes',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-accreditation',
        label: 'Acreditación ICACIT',
        icon: Award,
        route: '/acreditacion',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      },
      {
        id: 'nav-environment',
        label: 'Monitoreo Ambiental',
        icon: ThermometerSnowflake,
        route: '/monitoreo-ambiental',
        requiredRoles: ['ADMIN', 'RESPONSABLE_FACULTAD', 'RESPONSABLE_LAB', 'TECNICO']
      }
    ]
  },
  {
    id: 'sec-admin',
    title: 'Gobernanza y Sistema',
    items: [
      {
        id: 'nav-organization',
        label: 'Organización',
        icon: Building2,
        route: '/organizacion',
        requiredRoles: ['ADMIN']
      },
      {
        id: 'nav-users',
        label: 'Usuarios y Roles',
        icon: Users,
        route: '/usuarios',
        requiredRoles: ['ADMIN']
      },
      {
        id: 'nav-portal-images',
        label: 'Imágenes del Portal',
        icon: Images,
        route: '/imagenes-portal',
        requiredRoles: ['ADMIN']
      },
      {
        id: 'nav-audit',
        label: 'Auditoría y Logs',
        icon: ShieldCheck,
        route: '/auditoria',
        requiredRoles: ['ADMIN'],
        children: [
          {
            id: 'nav-audit-logs',
            label: 'Pistas de Auditoría',
            route: '/auditoria',
            requiredRoles: ['ADMIN']
          },
          {
            id: 'nav-audit-consistency',
            label: 'Consistencia',
            route: '/auditoria/consistencia',
            requiredRoles: ['ADMIN']
          }
        ]
      }
    ]
  }
];

/**
 * Algoritmo de filtrado recursivo RBAC para SGL-UNSCH:
 * 1. Oculta ítems cuyos roles requeridos no incluyan el rol activo.
 * 2. Si un ítem padre con hijos se queda sin hijos accesibles, se oculta el padre.
 * 3. Si una sección queda sin ítems visibles, se oculta la sección completa.
 */
export function filterNavSectionsByRole(
  sections: NavSection[],
  currentRole: CanonicalRoleCode
): NavSection[] {
  return sections
    .map((section) => {
      const filteredItems = section.items
        .map((item) => {
          // Si el ítem raíz no está permitido para el rol, omitir
          if (!item.requiredRoles.includes(currentRole)) {
            return null;
          }

          // Si tiene sub-ítems, filtrar los hijos
          if (item.children && item.children.length > 0) {
            const visibleChildren = item.children.filter((child) =>
              child.requiredRoles.includes(currentRole)
            );

            // Regla de limpieza: Si no queda ningún sub-ítem visible, ocultar el padre
            if (visibleChildren.length === 0) {
              return null;
            }

            return {
              ...item,
              children: visibleChildren
            };
          }

          return item;
        })
        .filter((item): item is NavItem => item !== null);

      return filteredItems.length > 0 ? { ...section, items: filteredItems } : null;
    })
    .filter((sec): sec is NavSection => sec !== null);
}

/**
 * Determina si un sub-ítem está activo para la ruta actual.
 * Para `/activos`, cubre también vistas de detalle `/activos/[id]` y `/activos/[id]/editar`
 * siempre que no coincidan con un sub-ítem hermano explícito.
 */
export function isSubItemActive(
  sub: NavSubItem,
  item: NavItem,
  pathname: string
): boolean {
  if (pathname === sub.route) return true;
  if (sub.route === '/activos' && pathname.startsWith('/activos/')) {
    const matchesSibling = item.children?.some(
      (sibling) => sibling.route !== '/activos' && pathname.startsWith(sibling.route)
    );
    return !matchesSibling;
  }
  return false;
}

/**
 * Determina si un ítem raíz está activo (directamente o por alguno de sus sub-ítems).
 */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.children && item.children.length > 0) {
    return item.children.some((child) => isSubItemActive(child, item, pathname));
  }
  if (!item.route) return false;
  if (pathname === item.route) return true;
  if (
    (item.route === '/laboratorios' || item.route === '/incidencias') &&
    pathname.startsWith(`${item.route}/`)
  ) {
    return true;
  }
  return false;
}
