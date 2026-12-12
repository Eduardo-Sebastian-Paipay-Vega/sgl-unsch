# Buscador global del sistema (Fase 1 del asistente, 12-dic-2026)

Barra de búsqueda en el centro del encabezado (`AppTopbar`). Encuentra cualquier pantalla u operación y lleva directo a ella; `Ctrl/⌘ + K` la enfoca desde cualquier pantalla. Es el paso previo al asistente de IA (CHG-0007): la IA reutilizará este mismo catálogo como fuente de "cómo se hace".

## Decisión de diseño

El catálogo vive **en el código** (TypeScript tipado y probado), no en archivos `.md` sueltos ni en la base de datos:

- Los **roles no se duplican**: cada pantalla toma sus roles de `navigation.config.ts` y cada operación hereda los de su pantalla. Si el menú oculta algo a un rol, el buscador tampoco se lo ofrece (prueba en `search.test.tsx`).
- Una prueba falla si una operación apunta a una pantalla que ya no existe en el menú o si el menú gana una pantalla que no se puede buscar.
- Sin base de datos ni red: la búsqueda es local, instantánea y no expone nada que el usuario no pueda ya ver.

| Archivo | Qué es |
| :-- | :-- |
| `apps/web/src/shared/search/search-engine.ts` | Normalización (sin tildes), puntuación y filtro por rol. |
| `apps/web/src/shared/search/search-operations.ts` | **Aquí se agregan operaciones**: título, descripción, `ruta`, `palabrasClave` (sinónimos) y `pasos` opcionales. |
| `apps/web/src/shared/search/search-catalog.ts` | Une las pantallas del menú con las operaciones. |
| `apps/web/src/shared/components/layout/GlobalSearch.tsx` | Combobox accesible (flechas, Enter, Esc). |

## Cómo agregar una operación o pantalla

1. Pantalla nueva: se agrega al menú (`navigation.config.ts`) y ya es buscable.
2. Operación nueva: una entrada en `SEARCH_OPERATIONS` con una `ruta` que exista en el menú y los sinónimos con que la gente la nombra.
3. `pasos` solo donde se conozcan con certeza; describen lo que la pantalla realmente hace. Hoy tienen pasos 26 de las 30 operaciones, escritos leyendo los botones y campos reales de cada pantalla. Sin pasos: indicadores (`op-kpis`), reportes SUNEDU, laboratorios y organización.

## Hacia la IA (siguiente fase)

- Fuente de conocimiento: `SearchEntry.pasos` (cómo hacerlo) + `descripcion` + `palabrasClave`, ya filtrados por rol. Falta completar las 4 operaciones restantes y que un técnico revise todos los pasos (B-9 del plan de cierre) antes de indexarlos: los pasos describen lo que dicen las pantallas, no se probaron uno por uno en producción.
- El asistente no necesita saltarse permisos: reutiliza `searchEntries(catalog, query, rol)`.
- Las decisiones D-IA-05, D-IA-06 y D-IA-08 de CHG-0007 siguen abiertas.

## Límites actuales

- En pantallas menores a 640 px la barra no se muestra (queda el menú lateral); falta una variante móvil.
- El catálogo cubre las pantallas del menú lateral; el portal público y las pantallas sin entrada en el menú no se buscan.
- Los roles son los 4 del menú actual (`CanonicalRoleCode` en el frontend).
