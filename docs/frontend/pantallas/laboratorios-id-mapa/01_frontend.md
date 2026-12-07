# 01. Diseño Frontend y Componentes (#frontend) — SCR-026: Visualizador Interactivo 2D de Mapas de Laboratorio

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-026` · Ruta `/laboratorios/[id]/mapa` · RF: **RF-058** · CU: **CU-ANL-58**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Monitoreo Espacial 2D (Sección 2.13 UI-STD-001) + Edición Controlada de Layout
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Lienzo interactivo 2D a ancho completo (Toolbar de herramientas superior + Viewport SVG pan/zoom + Leyenda flotante + Alternativa accesible en tabla)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (controles `40px`, hit-area en nodos del mapa `≥44x44px` en táctil)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Monitoreo Espacial 2D + Alternativa Tabular | Listado plano sin mapa | `RF-058` exige visualizar distribución física de puestos en el laboratorio a 60 fps (≥60 puestos) |
| **Motor de Lienzo** | SVG interactivo tokenizado + `SelectButton` (Vista Mapa / Vista Tabla) | Canvas opaco sin DOM accesible | SVG permite 60 fps con 60+ nodos, estilos CSS tokenizados y navegación por teclado + `SelectButton` ofrece vista tabular WCAG 2.2 AA |
| **Inspección de Puesto** | `OverlayPanel` de PrimeReact anclado al nodo seleccionado | Modal bloqueante en cada clic | Permite inspeccionar múltiples puestos rápidamente sin perder el contexto espacial del plano |
| **Modo Edición** | `InputSwitch` (solo `ADMIN` / `RESPONSABLE_LAB`) + `Button` Guardar | Edición siempre activa | Evita desplazamientos accidentales de coordenadas al consultar el mapa en operación diaria |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | MapHeader & ModeToolbar | `BreadCrumb` + `SelectButton` + `InputSwitch` + `Button` | Toggle Mapa/Tabla + Switch Modo Edición (RBAC) + 1 botón primario ("Guardar Layout") | `RF-058` — Cambio de vista accesible y activación de edición de coordenadas | Sí |
| `CMP-002` | Interactive2DCanvas | Lienzo SVG 2D + `Button` (`icon`, zoom +/-/reset) + `Card` | Pan & zoom, 60+ puestos a 60 fps, drag & drop en modo edición | `RF-058` — Representación espacial de `coordenada_x_2d`/`coordenada_y_2d` y estado | Sí |
| `CMP-003` | MapLegendCard | `Card` + `Tag` + `Badge` | Leyenda semántica flotante (Operativo, En Falla, Mantenimiento, Inhabilitado) | `RF-058` — Conteo en vivo de puestos por condición y estado | Sí |
| `CMP-004` | WorkstationOverlay | `OverlayPanel` + `Tag` + `Button` | Popover anclado al puesto seleccionado con ficha resumida y enlaces | `RF-058` — Acceso a `/activos/[id]` o reporte de incidencia | Sí |
| `CMP-005` | AccessibleTableFallback & Feedback | `DataTable` + `Column` + `Skeleton` + `Toast` (`sticky: true` en error) | Vista tabular alternativa WCAG + 5 UI States | `RF-058` — Alternativa 100% accesible por teclado y lector de pantalla | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — MapHeader & ModeToolbar (`BreadCrumb` + `SelectButton` + `InputSwitch` + `Button`)
```yaml
component:
  id: CMP-001
  name: MapHeader & ModeToolbar
  ui_library_component: "BreadCrumb + SelectButton + InputSwitch + Button"
  traces_rf: "RF-058"
  purpose: "Navegación contextual, cambio entre Mapa 2D y Tabla Accesible, y control de modo edición"
  variant: "1 botón primario Guardar Layout (visible solo en modo edición)"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Fila única de 12 cols con controles alineados a la derecha"
    tablet: "Wrap ordenado en 2 filas dentro de 8 cols"
    mobile: "Apilado en 1 columna (4 cols), hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space)"
    - "InputSwitch con label asociado y aria-checked"
  acceptance:
    - "Oculta/deshabilita InputSwitch de edición para roles TECNICO y RESPONSABLE_FACULTAD"
    - "Botón Guardar Layout usa loading={isSaving} para evitar double-submit"
```

### CMP-002 — Interactive2DCanvas (Lienzo SVG + `Button` zoom + `Card`)
```yaml
component:
  id: CMP-002
  name: Interactive2DCanvas
  ui_library_component: "SVG Canvas + Button (zoom +, -, reset) + Card"
  traces_rf: "RF-058"
  purpose: "Renderizar puestos de trabajo en coordenadas 2D, coloreados por estado de activo/puesto"
  variant: "Pan & zoom con controles explícitos + pinch-to-zoom móvil"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Viewport de 12 cols, altura min 560px"
    tablet: "8 cols, altura min 480px"
    mobile: "4 cols, gestos pinch-to-zoom y doble tap para centrar"
  accessibility:
    - "Cada puesto SVG tiene role=button, tabindex=0, aria-label='Puesto PC-01: Operativo'"
    - "Controles de zoom con aria-label explícito ('Acercar mapa', 'Alejar mapa', 'Restablecer vista')"
  acceptance:
    - "Mantiene 60 fps con >= 60 puestos simultáneos"
    - "Valida coordenadas dentro de los límites del plano antes de permitir PUT /layout"
```

### CMP-003 — MapLegendCard (`Card` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-003
  name: MapLegendCard
  ui_library_component: "Card + Tag + Badge"
  traces_rf: "RF-058"
  purpose: "Mostrar significado de colores/iconos de estado y conteo total por estado"
  variant: "Leyenda flotante colapsable"
  states_required: [default, loading]
  responsive:
    desktop: "Esquina inferior izquierda del lienzo"
    tablet: "Barra horizontal compacta debajo del lienzo"
    mobile: "Colapsable en acordeón/barra inferior de 4 cols"
  accessibility:
    - "Estados diferenciados por icono + texto + color (nunca solo color, WCAG 2.2 AA)"
  acceptance:
    - "Refleja conteos exactos de puestos OPERATIVO, EN_FALLA, EN_MANTENIMIENTO e INHABILITADO"
```

### CMP-004 — WorkstationOverlay (`OverlayPanel` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: WorkstationOverlay
  ui_library_component: "OverlayPanel + Tag + Button"
  traces_rf: "RF-058"
  purpose: "Mostrar resumen del puesto y activo asignado al hacer clic/tap"
  variant: "Popover contextual no bloqueante"
  states_required: [default, focus, loading, error]
  responsive:
    desktop: "OverlayPanel anclado al nodo"
    tablet: "OverlayPanel con reposicionamiento automático"
    mobile: "Bottom-sheet / Dialog compacto si el ancho < 768px"
  accessibility:
    - "Cierra con Esc, devuelve foco al puesto SVG que lo abrió"
  acceptance:
    - "Muestra código de puesto, código institucional del activo, estado y enlace a /activos/[id]"
```

### CMP-005 — AccessibleTableFallback & Feedback (`DataTable` + `Column` + `Skeleton` + `Toast`)
```yaml
component:
  id: CMP-005
  name: AccessibleTableFallback & Feedback
  ui_library_component: "DataTable + Column + Skeleton + Toast (sticky: true en error)"
  traces_rf: "RF-058"
  purpose: "Proveer alternativa tabular accesible del mapa y gestionar los 5 UI States"
  variant: "Vista Tabla con stickyHeader + Toast persistente en errores"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols con columnas de puesto, coordenadas (X, Y), activo y estado"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con scroll horizontal"
  accessibility:
    - "100% navegable por teclado y lectores de pantalla"
  acceptance:
    - "Sincronizada con los mismos datos de GET /api/v1/laboratorios/{id}/layout"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Plano 2D renderizado con puestos, leyenda de conteos y popover operativo.
- **Loading:** `Skeleton` rectangular simulando el plano de la sala y la barra de herramientas.
- **Empty:** Empty State: *"Esta sala aún no tiene configurado un mapa de distribución física"* (con CTA "Configurar puestos" solo para `ADMIN` / `RESPONSABLE_LAB`).
- **Error:** `ErrorScreen` si falla `GET /api/v1/laboratorios/{id}/layout`, con `traceId` y botón **Reintentar**.
- **Partial / Overflow:** Zoom y pan para salas grandes; `ellipsis` + `Tooltip` en etiquetas de puesto largas.
- **Validación de Edición:** Validar coordenadas `coordenada_x_2d` / `coordenada_y_2d` en rango numérico válido (`onBlur`/`onChange` tras error); `Unsaved Changes Guard` si `isDirty === true` al salir del modo edición.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-058` y `CU-ANL-58`, con control RBAC de edición.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario ("Guardar Layout"), tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`BreadCrumb`, `SelectButton`, `InputSwitch`, `Button`, `Card`, `Tag`, `Badge`, `OverlayPanel`, `DataTable`, `Skeleton`, `Toast`).
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (pinch-to-zoom y alternativa tabular).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (alternativa tabular, nodos SVG enfocables, iconos + texto).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, 60 fps con ≥60 puestos.

| Dimensión | Peso | Puntaje Estimado | Estado Documental |
| :--- | :---: | :---: | :---: |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
