import { NAVIGATION_SECTIONS } from '@/shared/components/sidebar/navigation.config';
import { SEARCH_OPERATIONS } from './search-operations';
import type { SearchEntry } from './search-engine';

/**
 * Catálogo del buscador global: cada pantalla del menú lateral (con sus roles) más las operaciones de
 * `search-operations.ts`, que heredan los roles de su pantalla.
 */
export function buildSearchCatalog(): SearchEntry[] {
  const screens: SearchEntry[] = [];
  for (const section of NAVIGATION_SECTIONS) {
    for (const item of section.items) {
      const seccion = section.title || 'Inicio';
      if (item.route) {
        screens.push({
          id: item.id,
          tipo: 'pantalla',
          titulo: item.label,
          descripcion: `Pantalla de ${seccion}.`,
          seccion,
          ruta: item.route,
          roles: item.requiredRoles,
          palabrasClave: []
        });
      }
      for (const child of item.children ?? []) {
        screens.push({
          id: child.id,
          tipo: 'pantalla',
          titulo: child.label,
          descripcion: `${item.label} · ${seccion}.`,
          seccion,
          ruta: child.route,
          roles: child.requiredRoles,
          palabrasClave: [item.label]
        });
      }
    }
  }

  const operations: SearchEntry[] = [];
  for (const op of SEARCH_OPERATIONS) {
    const home = screens.find((s) => s.ruta === op.ruta);
    if (!home) continue; // una operación sin pantalla en el menú no se ofrece a nadie
    operations.push({
      id: op.id,
      tipo: 'operacion',
      titulo: op.titulo,
      descripcion: op.descripcion,
      seccion: home.seccion,
      ruta: op.ruta,
      roles: home.roles,
      palabrasClave: [...op.palabrasClave, home.titulo],
      ...(op.pasos ? { pasos: op.pasos } : {})
    });
  }
  return [...operations, ...screens];
}

export const SEARCH_CATALOG: readonly SearchEntry[] = buildSearchCatalog();
