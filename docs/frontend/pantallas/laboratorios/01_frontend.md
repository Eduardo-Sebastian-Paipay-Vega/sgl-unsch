# 01. Diseño Frontend y Componentes (#frontend) — SCR-006: Directorio y Catálogo de Laboratorios y Salas Especializadas

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json`, `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-006` · Ruta `/laboratorios` · RF: **RF-005** · CU: **CU-ORG-05**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología (`UI-STD-001`):** `Listado/Data Grid` (conmutable entre vista Tarjetas `DataView` y Tabla `DataTable` para auditoría rápida).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + **Vista Fija** (`BreadCrumb` y `Toolbar` de filtros fijos arriba, área de catálogo con scroll interno y `Paginator` fijo).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, gutter `24px`) / Tablet `768–1279px` (8 cols, gutter `16px`) / Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** `Estándar` (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Listado/Data Grid` dual (`DataView` + `DataTable`) | Solo tabla o solo tarjetas | `TECNICO` y `RESPONSABLE_LAB` prefieren tarjetas visuales con accesos a Mapa/Estaciones; `ADMIN`/`RESPONSABLE_FACULTAD` requieren tabla para comparar aforos |
| **Densidad** | `Estándar` (`40–48px`) | `Compacta` (`32px`) | Equilibrio entre lectura de indicadores (`capacidad_puestos`, `ProgressBar`) y botones táctiles hacia Mapa 2D/Estaciones |
| **Selector de Vista y Tipo** | `SelectButton` (Grilla/Tabla y `TODOS/LABORATORIO/DEPOSITO`) | Dos `Dropdown` adicionales | `SelectButton` para 2–3 opciones visibles reduce clics (`1 clic`) y hace evidente la distinción `LABORATORIO` vs `DEPOSITO` |
| **Contenedor de Detalle** | `Sidebar` (Drawer derecho) para resumen rápido | Modal bloqueante o navegación forzada | Permite inspeccionar custodio principal y resumen de sala sin perder los filtros aplicados |
| **Estrategia Móvil (<768px)** | Fuerza vista Grilla `1 columna` + filtros apilados + `Sidebar` `100vw` | Tabla ancha por defecto en móvil | Las tarjetas de 1 columna muestran pabellón, custodio y accesos directos con hit-area `≥44px` sin scroll lateral incómodo |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & ViewSwitch | `BreadCrumb` + `SelectButton` | Conmutador Grilla (`pi-th-large`) / Tabla (`pi-list`) | `RF-005` — Orientación y conmutación de vista operativa | Sí |
| `CMP-002` | LabFilterToolbar | `Toolbar` + `InputText` + `FloatLabel` + `Dropdown` + `SelectButton` | Debounce `300ms` · `Dropdown` facultad · `SelectButton` tipo | `RF-005` — Filtrado por facultad, `tipo_ambiente` y búsqueda | Sí |
| `CMP-003` | LabCardGrid | `DataView` + `Card` + `Tag` + `ProgressBar` + `Button` + `Paginator` | 3 cols desktop / 2 tablet / 1 móvil · paginación `12/pág` | `RF-005` — Tarjetas con aforo, tipo (`LABORATORIO`/`DEPOSITO`), custodio y accesos a Mapa/Estaciones/Activos | Sí |
| `CMP-004` | LabAuditTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | `scrollable`, `frozen` derecha, `tabular-nums` en puestos | `RF-005` — Vista tabular alternativa para comparación rápida | Sí |
| `CMP-005` | LabSummaryDrawer | `Sidebar` + `Tag` + `ProgressBar` + `Button` | `position="right"` · carga `GET .../summary` | `RF-005` — Detalle de custodio principal, puestos y enlaces a `/mapa`, `/estaciones`, `/activos` | Sí |
| `CMP-006` | FeedbackStates | `Skeleton` + `Message` + `Toast` + `Tooltip` | `Skeleton` 6 tarjetas + `Toast` `sticky: true` en error | `RF-005` — Los 5 UI States completos | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & ViewSwitch (`BreadCrumb` + `SelectButton`)
```yaml
component:
  id: CMP-001
  name: PageHeaderAndViewSwitch
  ui_library_component: "BreadCrumb + SelectButton"
  traces_rf: "RF-005"
  purpose: "Orientación espacial y conmutación entre vista Grilla y vista Tabla"
  variant: "Header con título <h1> y SelectButton de 2 opciones"
  props:
    BreadCrumb: { model: "[{label:'Identidad'},{label:'Laboratorios'}]", home: "{icon:'pi pi-home', url:'/inicio'}" }
    SelectButton: { options: "[{icon:'pi pi-th-large', value:'grid', label:'Grilla'},{icon:'pi pi-list', value:'table', label:'Tabla'}]", allowEmpty: false }
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Título a la izquierda, SelectButton a la derecha"
    tablet: "Título a la izquierda, SelectButton a la derecha"
    mobile: "Título arriba; SelectButton oculto o bloqueado en 'grid' para evitar saturación"
  accessibility:
    - "Un único <h1> 'Directorio de Laboratorios'"
    - "Botones del SelectButton con aria-label explícito"
  acceptance:
    - "Sin botones de creación CRUD (exclusivos de SCR-004 /organizacion)"
```

### CMP-002 — LabFilterToolbar (`Toolbar` + `InputText` + `FloatLabel` + `Dropdown` + `SelectButton`)
```yaml
component:
  id: CMP-002
  name: LabFilterToolbar
  ui_library_component: "Toolbar + InputText + FloatLabel + Dropdown + SelectButton"
  traces_rf: "RF-005"
  purpose: "Filtrar laboratorios dentro del ámbito territorial del usuario"
  variant: "Debounce 300ms + Dropdown Facultad + SelectButton Tipo Ambiente"
  props:
    InputText: { placeholder: "Buscar sala, código o pabellón...", className: "w-full md:w-72" }
    DropdownFacultad: { optionLabel: "nombre", optionValue: "id", filter: true, showClear: true }
    SelectButtonTipo: { options: ["TODOS", "LABORATORIO", "DEPOSITO"], allowEmpty: false }
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "1 fila horizontal 12 cols"
    tablet: "2 filas equilibradas 8 cols"
    mobile: "Apilado 100%, controles >= 44px, font-size >= 16px"
  accessibility:
    - "Labels asociados a InputText y Dropdown"
  acceptance:
    - "Para RESPONSABLE_FACULTAD/LAB/TECNICO solo muestra opciones dentro de su ámbito"
```

### CMP-003 — LabCardGrid (`DataView` + `Card` + `Tag` + `ProgressBar` + `Button` + `Paginator`)
```yaml
component:
  id: CMP-003
  name: LabCardGrid
  ui_library_component: "DataView + Card + Tag + ProgressBar + Button + Paginator"
  traces_rf: "RF-005"
  purpose: "Presentar cada sala con código, pabellón/piso, custodio, ocupación y accesos directos"
  variant: "Grid 3/2/1 cols con paginación explícita (12 por página)"
  props:
    DataView: { layout: "grid", paginator: true, rows: 12 }
    TagTipo: { value: "LABORATORIO | DEPOSITO", severity: "info | secondary" }
    ProgressBar: { value: "porcentaje_puestos_operativos", showValue: true }
    ButtonMapa: { label: "Mapa 2D", icon: "pi pi-map", outlined: true }
    ButtonEstaciones: { label: "Estaciones", icon: "pi pi-desktop", text: true }
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "3 tarjetas por fila (4 cols c/u)"
    tablet: "2 tarjetas por fila (4 cols c/u)"
    mobile: "1 tarjeta por fila, botones con hit-area >= 44x44px"
  accessibility:
    - "En DEPOSITO, oculta ProgressBar de puestos y muestra Tag '0 puestos · Depósito'"
    - "Cifras con tabular-nums"
  acceptance:
    - "Navegación directa a /laboratorios/[id]/mapa, /laboratorios/[id]/estaciones y /activos?laboratorioId=[id]"
```

### CMP-004 — LabAuditTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: LabAuditTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-005"
  purpose: "Comparación tabular de salas, aforos y custodios"
  variant: "Vista Fija + acciones frozen derecha + tabular-nums"
  props:
    DataTable: { scrollable: true, scrollHeight: "flex", paginator: true, rows: 15, stripedRows: true }
    ColumnPuestos: { bodyClassName: "text-right tabular-nums", headerClassName: "text-right" }
    ColumnActions: { frozen: true, alignFrozen: "right" }
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "12 cols con acciones frozen derecha"
    tablet: "8 cols con scroll horizontal suave"
    mobile: "Se prioriza LabCardGrid; si se usa tabla, scroll horizontal sin truncar"
  accessibility:
    - "Icon buttons con ariaLabel específico ('Ver mapa 2D de LAB-101')"
  acceptance:
    - "Distingue visualmente DEPOSITO (0 puestos) de LABORATORIO"
```

### CMP-005 — LabSummaryDrawer (`Sidebar` + `Tag` + `ProgressBar` + `Button`)
```yaml
component:
  id: CMP-005
  name: LabSummaryDrawer
  ui_library_component: "Sidebar + Tag + ProgressBar + Button"
  traces_rf: "RF-005"
  purpose: "Mostrar resumen detallado de la sala seleccionada sin salir del directorio"
  variant: "Drawer derecho (position='right')"
  props:
    Sidebar: { position: "right", className: "w-full sm:w-[420px]" }
    ButtonPrimary: { label: "Ver Mapa 2D", icon: "pi pi-map", severity: "primary" }
  states_required: [default, loading, error]
  responsive:
    desktop: "Ancho 420px"
    tablet: "Ancho 420px"
    mobile: "Ancho 100vw"
  accessibility:
    - "trapFocus automático y cierre con Esc"
  acceptance:
    - "Carga GET /api/v1/laboratorios/{id}/summary con Skeleton interno"
```

### CMP-006 — FeedbackStates (`Skeleton` + `Message` + `Toast` + `Tooltip`)
```yaml
component:
  id: CMP-006
  name: FeedbackStates
  ui_library_component: "Skeleton + Message + Toast + Tooltip"
  traces_rf: "RF-005"
  purpose: "Skeleton de tarjetas/filas, Empty State por ámbito y errores con recuperación"
  variant: "Skeleton 6 tarjetas + Toast sticky: true en error"
  props:
    Toast: { position: "top-right", life: 4500 }
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton 3x2 tarjetas"
    tablet: "Skeleton 2x3 tarjetas"
    mobile: "Skeleton 1x4 tarjetas; Toast 92vw"
  accessibility:
    - "aria-live='polite' en Empty State y 'assertive' en errores"
  acceptance:
    - "Ante ámbito vacío muestra mensaje específico sin botón de creación"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Grilla de 12 tarjetas/pág (o tabla de 15 filas) con distinción clara entre `LABORATORIO` y `DEPOSITO`, custodio principal vigente y accesos directos funcionales.
- **Loading:** `Skeleton` Cards (6 tarjetas placeholder en grilla) o `Skeleton` Table (6 filas) según vista activa.
- **Empty (`first-use` / `no-results`):**
  - *First-use / sin ámbito:* `Message`: `"No tienes laboratorios asignados bajo tu ámbito. Contacta al administrador OTIC si requieres acceso."`
  - *No-results:* `Message`: `"No se encontraron salas con los filtros aplicados"` + botón `"Limpiar filtros"`.
- **Error:** `ErrorScreen` / `Message` con `traceId` y botón `"Reintentar"`; `Toast` `sticky: true` (`durationMs: null`) si falla `GET /summary`.
- **Partial / Overflow:** Nombres de laboratorio, escuela o custodio truncados con `ellipsis` + `Tooltip` de PrimeReact; paginación explícita.
- **Validación de Formularios (`LabFilterToolbar`):** Validar `busqueda` (máx. 100 chars) en `onBlur` inicial y en `onChange` solo tras error; preservar texto ingresado ante fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-005` / `CU-ORG-05`, respeto estricto de ámbito RBAC (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`).
- [x] **16.2 Composición Visual:** Máximo 1 botón primario en Drawer/vista, tokens UNSCH, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`BreadCrumb`, `SelectButton`, `Toolbar`, `InputText`, `FloatLabel`, `Dropdown`, `DataView`, `Card`, `Tag`, `ProgressBar`, `DataTable`, `Paginator`, `Sidebar`, `Skeleton`, `Message`, `Toast`, `Tooltip`, `Button`).
- [x] **16.4 Responsive:** Desktop (`≥1280px`), Tablet (`768–1279px`), Mobile (`<768px`, 1 columna y `Sidebar` `100vw`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `≥44px`, teclado, `trapFocus`, `aria-live`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, debounce `300ms`, carga lazy del resumen en `Sidebar`.

| Dimensión | Peso | Puntaje Documentado | Evidencia |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | `RF-005`, `CU-ORG-05`, filtrado por ámbito RBAC |
| Usabilidad y flujo | 15 | 15 | Vista dual Grilla/Tabla + Drawer sin perder filtros |
| Jerarquía y composición | 15 | 15 | Distinción `LABORATORIO` vs `DEPOSITO`, `tabular-nums` |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | `ariaLabel`, `trapFocus`, contraste UNSCH |
| Consistencia de componentes | 10 | 10 | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | 10 | Grilla 3/2/1 cols + `Sidebar` `100vw` móvil |
| Rendimiento percibido | 10 | 10 | Skeleton 6 cards, debounce `300ms` |
| Documentación y mantenibilidad | 5 | 5 | YAML completo + 5 UI States |
| **Total** | **100** | **100** | **Aprobado sin bloqueos** |
