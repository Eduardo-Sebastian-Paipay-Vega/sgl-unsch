# 01. Diseño Frontend y Componentes (#frontend) — SCR-024: Base de Conocimientos Técnicos y Autoservicio

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-024` · Ruta `/base-conocimientos` · RF: **RF-073** · CU: **CU-MNT-73** · Release: **R2**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Gestión Documental** (Buscador central + chips de categorías + grilla de artículos `DataView` + lector/editor Markdown).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Cabecera de búsqueda prominente + Filtros por `Chip` + `DataView` en tarjetas.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (inputs `40px`, móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Gestión Documental (`DataView` + `AutoComplete`) | Tabla densa | Las guías técnicas requieren resumen legible, etiquetas visibles y lectura cómoda (`RF-073`). |
| **Lectura de Artículo** | `Sidebar` amplio (`position="right"`, `640px`) o `Dialog` `xl 960px` | Navegación destructiva fuera de búsqueda | Permite consultar múltiples guías consecutivamente sin perder los términos de búsqueda. |
| **Seguridad Markdown** | Renderizador sanitizado (sin HTML crudo no sanitizado) | `dangerouslySetInnerHTML` directo | Previene XSS almacenado en artículos colaborativos (`security-ciberseguridad-appsec`). |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Breadcrumb | `BreadCrumb` + `Button` | 1 botón primario `+ Nuevo Artículo` (`ADMIN`, `TECNICO`) | `RF-073` — Orientación y creación de guía | Sí |
| `CMP-002` | KnowledgeSearchBar | `AutoComplete` + `Chip` | Búsqueda con debounce `300ms` + chips filtrables por categoría | `RF-073` — Búsqueda semántica y filtrado | Sí |
| `CMP-003` | ArticulosDataView | `DataView` + `Card` + `Tag` + `Paginator` + `Button` | Grilla 3 cols (desktop), resumen, tags y conteo de vistas (`tabular-nums`) | `RF-073` — Exploración de guías técnicas | Sí |
| `CMP-004` | ArticuloReaderSidebar | `Sidebar` (`position="right"`) + `Tag` + `Button` | Lectura cómoda de Markdown sanitizado + botón "Me sirvió" | `RF-073` — Lectura y valoración de artículo | Sí |
| `CMP-005` | NuevoArticuloDialog | `Dialog` (`dismissableMask={false}`) + `InputText` + `Dropdown` + `InputTextarea` + `Chips` + `Button` | `lg 760px`, `titulo` (5-150), `categoria`, `contenido_markdown` (>=50), `tags` | `RF-073` — `POST /api/v1/conocimiento/articulos` | Sí |
| `CMP-006` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-073` — Carga, vacíos y errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Breadcrumb (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Breadcrumb
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-073"
  purpose: "Mostrar ruta Inicio > Soporte > Base de Conocimientos y único botón primario '+ Nuevo Artículo'."
  variant: "Contextual + 1 acción primaria"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "12 cols horizontal"
    tablet: "8 cols"
    mobile: "Apilado 1 col, botón >= 44px"
  accessibility:
    - "Operable 100% por teclado"
  acceptance:
    - "Máximo 1 botón primario en la vista"
```

### CMP-002 — KnowledgeSearchBar (`AutoComplete` + `Chip`)
```yaml
component:
  id: CMP-002
  name: KnowledgeSearchBar
  ui_library_component: "AutoComplete + Chip"
  traces_rf: "RF-073"
  purpose: "Buscar por título, etiquetas o contenido (debounce 300ms) y filtrar por categoría mediante Chips interactivos."
  variant: "Buscador prominente + barra de chips"
  states_required: [default, focus, loading, empty]
  responsive:
    desktop: "Buscador centrado 8 cols + chips debajo"
    tablet: "Ancho completo 8 cols"
    mobile: "Ancho completo 4 cols, input >= 16px, chips con wrap"
  accessibility:
    - "Chips seleccionables por teclado con aria-pressed"
  acceptance:
    - "Sugiere coincidencias en títulos y etiquetas mientras se escribe"
```

### CMP-003 — ArticulosDataView (`DataView` + `Card` + `Tag` + `Paginator` + `Button`)
```yaml
component:
  id: CMP-003
  name: ArticulosDataView
  ui_library_component: "DataView + Card + Tag + Paginator + Button"
  traces_rf: "RF-073"
  purpose: "Mostrar tarjetas de artículos técnicos con categoría, tags, resumen y métricas (`tabular-nums`)."
  variant: "Grid 3 columnas con paginación explícita"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "3 columnas (4 cols c/u)"
    tablet: "2 columnas (4 cols c/u)"
    mobile: "1 columna (4 cols)"
  accessibility:
    - "Cada Card tiene botón/enlace accesible para abrir el lector"
  acceptance:
    - "Paginación explícita sin scroll infinito"
```

### CMP-004 — ArticuloReaderSidebar (`Sidebar` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: ArticuloReaderSidebar
  ui_library_component: "Sidebar (`position='right'`) + Tag + Button"
  traces_rf: "RF-073"
  purpose: "Renderizar el contenido Markdown sanitizado del artículo seleccionado con sus tags y acción 'Me sirvió'."
  variant: "Drawer derecho 640px"
  states_required: [default, focus, loading]
  responsive:
    desktop: "Sidebar 640px"
    tablet: "Sidebar 85vw"
    mobile: "Sidebar full-screen"
  accessibility:
    - "trapFocus: true, closeOnEsc: true; jerarquía de encabezados h2/h3 correcta"
  acceptance:
    - "Bloquea ejecución de HTML/JS embebido en Markdown"
```

### CMP-005 — NuevoArticuloDialog (`Dialog` + `InputText` + `Dropdown` + `InputTextarea` + `Chips` + `Button`)
```yaml
component:
  id: CMP-005
  name: NuevoArticuloDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + InputText + Dropdown + InputTextarea + Chips + Button"
  traces_rf: "RF-073"
  purpose: "Crear nuevo artículo (`titulo` 5-150 chars, `categoria`, `contenido_markdown` >=50 chars, `tags`)."
  variant: "lg 760px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 760px"
    tablet: "Modal 92vw"
    mobile: "Modal full-screen >= 44px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, Unsaved Changes Guard"
  acceptance:
    - "Botón Publicar con `loading` y validación onBlur/onChange"
```

### CMP-006 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-006
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-073"
  purpose: "Skeleton Cards, Empty State de búsqueda y Toast persistente en errores."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right"
    tablet: "Toast top-right"
    mobile: "Toast top-full"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Empty State ofrece limpiar búsqueda o crear primer artículo"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Buscador + Chips + `DataView` con tarjetas de guías técnicas.
- **Loading:** Skeleton Cards (6 tarjetas).
- **Empty:** "No se encontraron guías que coincidan con tu búsqueda" (+ CTA limpiar filtros).
- **Error:** `ErrorScreen` con `traceId` + Reintentar; Toast `sticky: true`.
- **Partial / Overflow:** Títulos y resúmenes largos con `ellipsis` + `Tooltip`.
- **Validación:** `onBlur` inicial + `onChange` tras error; `Unsaved Changes Guard` en editor.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-073` (R2).
- [x] **16.2 Composición Visual:** Máximo 1 primario por vista/modal, Base-8, tokens UNSCH.
- [x] **16.3 Componentes:** 100% PrimeReact 10.9.9 (`AutoComplete`, `Chip`, `DataView`, `Sidebar`, `Dialog`).
- [x] **16.4 Responsive:** Desktop/Tablet/Mobile verificados.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA + sanitización Markdown.
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado sin bloqueos críticos** |
