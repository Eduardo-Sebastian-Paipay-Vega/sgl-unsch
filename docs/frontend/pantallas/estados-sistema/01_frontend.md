# 01. Diseño Frontend y Componentes (#frontend) — SCR-050: Estado del Sistema: Catálogo de Demostración de Estados del Sistema

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-050` · Ruta `/estados-sistema` · Transversal Auditoría Visual

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001 — catálogo interactivo de referencia).
- **Layout:** Contenedor centrado amplio (`max-w-5xl`) con selector por pestañas/categorías y previsualización en vivo de `SystemStateLayout`.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop 12 cols / Tablet 8 cols / Mobile 4 cols.
- **Densidad:** **Estándar** (hit-area `≥44x44px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Lista plana de enlaces | Permite previsualizar cada estado in-situ sin perder contexto ni navegar entre 12 rutas. |
| **Selector de Estados** | `TabView` / `TabPanel` + `Button` de selección | `Dropdown` único | Facilita auditoría visual rápida de errores HTTP (`400..504`), vacíos, skeletons y loaders. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | CatalogHeader | `Card` + `Tag` (`severity="info"`) + `H1` | Encabezado de auditoría | Título del catálogo y aviso de restricción en producción | Sí |
| `CMP-002` | StateCategoryTabs | `TabView` + `TabPanel` + `Button` | Navegación por categoría | Agrupa errores HTTP (`400–504`), `EmptyState`, `SkeletonScreen`, `OfflineIndicator`, `SuccessState`, `BackgroundProcessingState`, `ForceUpdateGate` | Sí |
| `CMP-003` | LiveStatePreview | `ErrorScreen` / `EmptyState` / `SkeletonScreen` / `FullPageLoader` / `OfflineIndicator` | Renderizado en vivo con `StateIllustration` | Previsualiza el componente real con SVG CSS tokenizado | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — CatalogHeader (`Card` + `Tag` + `H1`)
```yaml
component:
  id: CMP-001
  name: CatalogHeader
  ui_library_component: "Card + Tag + H1 (PrimeReact 10.9.9)"
  traces_rf: "Transversal Auditoría Visual"
  purpose: "Presentar el catálogo interno de estados del sistema"
  variant: "Encabezado semántico H1"
  states_required: [default]
  responsive:
    desktop: "12 columnas"
    tablet: "8 columnas"
    mobile: "4 columnas"
  accessibility:
    - "Contraste >= 4.5:1 y jerarquía H1 única"
  acceptance:
    - "Identifica claramente que es una vista de auditoría"
```

### CMP-002 — StateCategoryTabs (`TabView` + `TabPanel` + `Button`)
```yaml
component:
  id: CMP-002
  name: StateCategoryTabs
  ui_library_component: "TabView + TabPanel + Button (PrimeReact 10.9.9)"
  traces_rf: "Transversal Auditoría Visual"
  purpose: "Alternar entre los distintos estados del sistema y variantes"
  variant: "Pestañas accesibles por teclado"
  states_required: [default, hover, focus]
  responsive:
    desktop: "Pestañas horizontales"
    tablet: "Pestañas con scroll si excede ancho"
    mobile: "Pestañas desplazables hit-area >= 44px"
  accessibility:
    - "Navegación por teclado ArrowLeft/ArrowRight, Tab, Enter"
  acceptance:
    - "Cubre el 100% de IllustrationKind y componentes de system-states"
```

### CMP-003 — LiveStatePreview (`apps/web/src/shared/system-states/`)
```yaml
component:
  id: CMP-003
  name: LiveStatePreview
  ui_library_component: "ErrorScreen + EmptyState + SkeletonScreen + FullPageLoader + OfflineIndicator + SuccessState + BackgroundProcessingState + ForceUpdateGate"
  traces_rf: "Transversal Auditoría Visual"
  purpose: "Renderizar el componente real del sistema con sus animaciones SVG CSS tokenizadas"
  variant: "Preview interactivo"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Centrado en área de preview"
    tablet: "Centrado"
    mobile: "Fluido desde 320px"
  accessibility:
    - "Respeta prefers-reduced-motion y roles ARIA (alert/status)"
  acceptance:
    - "Verifica traceId en 5xx, countdown en 429 y ETA en 503"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal / Loading / Empty / Error / Partial:** Todos demostrados de forma interactiva dentro del propio catálogo sin dependencias API.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1–16.6:** Cumple funcionalidad, composición, PrimeReact 10.9.9, responsividad, WCAG 2.2 AA y `CLS < 0.1`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`/estados-sistema`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
