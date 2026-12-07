# 01. Diseño Frontend y Componentes (#frontend) — SCR-004: Estructura Organizacional (Facultades, Escuelas, Salas y Custodios)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json`, `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-004` · Ruta `/organizacion` · RF: **RF-003, RF-004, RF-005, RF-006** · CU: **CU-ORG-03, CU-ORG-04, CU-ORG-05, CU-ORG-06**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología (`UI-STD-001`):** `Listado/Data Grid` (con navegación por pestañas `?tab=` y modales de `Creación`/`Edición`).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + **Vista Fija** (`BreadCrumb` y `TabView` superiores fijos, `Toolbar` fijo, `DataTable` con scroll vertical únicamente en el cuerpo de filas y `Paginator` fijo al pie).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, gutter `24px`) / Tablet `768–1279px` (8 cols, gutter `16px`) / Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** `Estándar` (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Listado/Data Grid` con `TabView` por nivel jerárquico | 4 pantallas separadas | `RF-003..006` conforman una jerarquía continua (`Facultad → Escuela → Laboratorio → Custodio`); `?tab=` permite deep-linking con `Click Depth ≤ 2` |
| **Densidad** | `Estándar` (`44–48px` por fila, inputs `40px`) | `Compacta` (`32px`) | Volumen medio (decenas de facultades/escuelas/salas); prioriza lectura de códigos y acciones sin errores de clic |
| **Controles de Formulario** | `RadioButton` para `tipo_ambiente` (2 opciones) y `Dropdown` (`filter`) para `facultad_id`/`escuela_id` | `Dropdown` para 2 opciones | Según `UI-STD-001`, `2–5` opciones excluyentes usan `RadioButton` (`LABORATORIO` / `DEPOSITO`); `>15` escuelas usa `Dropdown` con `filter` |
| **Contenedor de Edición** | `Dialog` (`md 560px`, `dismissableMask={false}`) + `ConfirmDialog` | Navegación a página completa | Formularios de 4–7 campos; editar en modal preserva filtros, pestaña y página actual de la tabla |
| **Estrategia Móvil (<768px)** | `Toolbar` apilado + `DataTable` con `scrollable` horizontal y columna acciones `frozen` derecha | Ocultar columnas de código o pabellón | Evita truncar datos patrimoniales críticos (`codigo_sala`, `capacidad_puestos`) manteniendo scroll horizontal fluido |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Tabs | `BreadCrumb` + `TabView` + `TabPanel` + `Button` | 4 tabs sincronizadas con `?tab=` + 1 `Button` primario contextual | `RF-003, RF-004, RF-005, RF-006` — Navegación jerárquica y acción `+ Nuevo ...` | Sí |
| `CMP-002` | FilterToolbar | `Toolbar` + `InputText` + `FloatLabel` + `Dropdown` + `Tag` | Debounce `300ms` · `Dropdown` `filter` `showClear` · chips activos | `RF-003, RF-004, RF-005, RF-006` — Búsqueda y filtrado jerárquico sin perder contexto | Sí |
| `CMP-003` | EnterpriseDataTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | `scrollable`, `scrollHeight="flex"`, `frozen` derecha, `tabular-nums` | `RF-003, RF-004, RF-005, RF-006` — Listado con vista fija, ordenamiento y edición inline/modal | Sí |
| `CMP-004` | OrganizationDialog | `Dialog` + `InputText` + `Dropdown` + `RadioButton` + `InputNumber` + `Calendar` + `Checkbox` + `Button` | `md 560px`, `dismissableMask={false}`, `closeOnEsc: true`, `If-Match` | `RF-003, RF-004, RF-005, RF-006` — Alta/edición controlada con regla `DEPOSITO -> 0` y código inmutable | Sí |
| `CMP-005` | RevokeConfirmDialog | `ConfirmDialog` | Confirmación explícita con nombre de custodio/sala | `RF-006` — Cese de designación vigente de custodio (`DELETE .../responsables/{usuarioId}`) | Sí |
| `CMP-006` | FeedbackStates | `Skeleton` + `Toast` + `Message` + `Tooltip` | `Skeleton` 5×6 + `Toast` `sticky: true` en error + `Tooltip` | `RF-003..006` — Los 5 UI States completos (`Loading`, `Empty`, `Error` con `traceId`, `Overflow`) | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Tabs (`BreadCrumb` + `TabView` + `TabPanel` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeaderAndTabs
  ui_library_component: "BreadCrumb + TabView + TabPanel + Button"
  traces_rf: "RF-003, RF-004, RF-005, RF-006"
  purpose: "Orientación espacial y conmutación entre Facultades, Escuelas, Laboratorios y Custodios"
  variant: "Contextual + 1 botón primario por pestaña activa"
  props:
    BreadCrumb: { model: "[{label:'Identidad'},{label:'Organización'}]", home: "{icon:'pi pi-home', url:'/inicio'}" }
    TabView: { activeIndex: "sync(?tab=)", scrollable: true }
    ButtonPrimary: { label: "+ Nueva Facultad | + Nueva Escuela | + Nuevo Laboratorio | + Designar Custodio", severity: "primary" }
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "BreadCrumb + título <h1> a la izquierda, botón primario a la derecha; TabView horizontal"
    tablet: "TabView horizontal con scroll si excede; botón primario visible"
    mobile: "Título y botón primario apilados (ancho 100%, min-h 44px); TabView scrollable"
  accessibility:
    - "TabView con role='tablist', role='tab', aria-selected y navegación por flechas"
    - "Un único botón primario en la vista principal"
  acceptance:
    - "Sincroniza ?tab= en URL sin recargar la página"
    - "Solo visible para rol ADMIN (RBAC)"
```

### CMP-002 — FilterToolbar (`Toolbar` + `InputText` + `FloatLabel` + `Dropdown` + `Tag`)
```yaml
component:
  id: CMP-002
  name: FilterToolbar
  ui_library_component: "Toolbar + InputText + FloatLabel + Dropdown + Tag"
  traces_rf: "RF-003, RF-004, RF-005, RF-006"
  purpose: "Filtrar registros por texto, facultad y escuela sin perder paginación"
  variant: "Debounce 300ms + filtros en cascada (Facultad -> Escuela)"
  props:
    InputText: { placeholder: "Buscar por código o nombre...", className: "w-full md:w-72" }
    DropdownFacultad: { optionLabel: "nombre", optionValue: "id", filter: true, showClear: true }
    DropdownEscuela: { optionLabel: "nombre", optionValue: "id", filter: true, showClear: true, disabled: "!facultadId" }
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "Toolbar en 1 fila (buscador + 2 dropdowns + botón limpiar)"
    tablet: "Toolbar en 2 filas equilibradas (8 cols)"
    mobile: "Controles apilados al 100% del ancho, inputs >= 44px, font-size >= 16px"
  accessibility:
    - "Labels explícitos asociados a cada Dropdown e InputText"
  acceptance:
    - "Cambiar facultad reinicia el filtro de escuela y resetea página a 1"
```

### CMP-003 — EnterpriseDataTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-003
  name: EnterpriseDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-003, RF-004, RF-005, RF-006"
  purpose: "Listar facultades, escuelas, salas y custodios con vista fija y acciones bloqueadas a la derecha"
  variant: "Vista Fija (scrollable + scrollHeight='flex') + paginación explícita"
  props:
    DataTable: { scrollable: true, scrollHeight: "flex", paginator: true, rows: 15, rowsPerPageOptions: [15, 30, 50], sortMode: "single", stripedRows: true }
    ColumnNumeric: { bodyClassName: "text-right tabular-nums", headerClassName: "text-right" }
    ColumnActions: { frozen: true, alignFrozen: "right" }
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "12 cols, scroll vertical solo en tbody, columna Acciones frozen derecha"
    tablet: "8 cols, scroll horizontal suave si hay >6 columnas, Acciones frozen"
    mobile: "4 cols, scroll horizontal sin truncar códigos, hit-area >= 44px en botones de acción"
  accessibility:
    - "Icon buttons con ariaLabel específico ('Editar laboratorio LAB-101', 'Cesar custodio')"
    - "Ordenamiento operable por teclado en cabeceras"
  acceptance:
    - "Texto/fechas alineados a la izquierda; capacidad_puestos a la derecha con tabular-nums"
    - "Muestra Tag diferenciando LABORATORIO vs DEPOSITO"
```

### CMP-004 — OrganizationDialog (`Dialog` + controles PrimeReact)
```yaml
component:
  id: CMP-004
  name: OrganizationDialog
  ui_library_component: "Dialog + InputText + Dropdown + RadioButton + InputNumber + Calendar + Checkbox + Button"
  traces_rf: "RF-003, RF-004, RF-005, RF-006"
  purpose: "Crear o editar Facultad, Escuela, Laboratorio/Depósito o Designación de Custodio"
  variant: "md 560px · dismissableMask={false} · closeOnEsc={true}"
  props:
    Dialog: { modal: true, dismissableMask: false, closable: true, className: "w-[95vw] max-w-[560px] max-h-[90vh]" }
    RadioTipoAmbiente: { options: ["LABORATORIO", "DEPOSITO"] }
    InputNumberCapacidad: { min: 0, max: 500, disabled: "tipo_ambiente === 'DEPOSITO'", value: "tipo_ambiente === 'DEPOSITO' ? 0 : value" }
    ButtonSave: { label: "Guardar Laboratorio", loading: "isSubmitting", severity: "primary" }
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal centrado 560px, grid interno 2 columnas (ej. código + pabellón)"
    tablet: "Modal centrado 560px"
    mobile: "Modal 95vw, campos apilados en 1 columna, botones alineados a la derecha"
  accessibility:
    - "trapFocus automático de PrimeReact Dialog, cierre con Esc (si no hay cambios sin guardar o tras confirmar)"
    - "aria-describedby en cada campo con error Zod"
  acceptance:
    - "Si tipo_ambiente === 'DEPOSITO', capacidad_puestos se fija en 0 y se deshabilita (RN-ORG-09)"
    - "En edición de laboratorio, codigo_sala queda readOnly/disabled (RN-ORG-05)"
    - "Envía cabecera If-Match con version del registro y previene double-submit"
```

### CMP-005 — RevokeConfirmDialog (`ConfirmDialog`)
```yaml
component:
  id: CMP-005
  name: RevokeConfirmDialog
  ui_library_component: "ConfirmDialog"
  traces_rf: "RF-006"
  purpose: "Confirmar el cese de designación vigente de un custodio"
  variant: "Confirmación destructiva controlada"
  props:
    ConfirmDialog: { acceptLabel: "Cesar Custodio", rejectLabel: "Cancelar", acceptClassName: "p-button-danger" }
  states_required: [default, focus, loading]
  responsive:
    desktop: "Diálogo sm 400px centrado"
    tablet: "Diálogo sm 400px centrado"
    mobile: "92vw centrado, botones >= 44px"
  accessibility:
    - "Foco inicial en botón Cancelar; operable con Esc"
  acceptance:
    - "Nunca usa etiquetas genéricas 'Sí/Aceptar'; ejecuta DELETE /api/v1/laboratorios/{id}/responsables/{usuarioId}"
```

### CMP-006 — FeedbackStates (`Skeleton` + `Toast` + `Message` + `Tooltip`)
```yaml
component:
  id: CMP-006
  name: FeedbackStates
  ui_library_component: "Skeleton + Toast + Message + Tooltip"
  traces_rf: "RF-003, RF-004, RF-005, RF-006"
  purpose: "Mostrar carga inicial, estados vacíos por pestaña y errores HTTP (409 If-Match, 403, 500)"
  variant: "Skeleton 5x6 + Toast sticky: true en errores"
  props:
    Toast: { position: "top-right", life: 4500 }
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton de tabla 5 filas x 6 cols"
    tablet: "Skeleton 5 filas x 5 cols"
    mobile: "Skeleton 5 filas x 3 cols; Toast 92vw"
  accessibility:
    - "aria-live='polite' para Empty State y 'assertive' para errores"
  acceptance:
    - "Ante 409 Conflict (versión desactualizada), informa y ofrece recargar sin perder el diálogo de referencia"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Tabla paginada (`15` filas/pág) con cabecera fija, `tabular-nums` en capacidad/fechas y columna de acciones `frozen` derecha.
- **Loading:** `Skeleton` Table con 5 filas y 6 columnas simuladas al cambiar de pestaña o cargar inicialmente.
- **Empty (`first-use` / `no-results`):**
  - *First-use:* `"Aún no hay [facultades/escuelas/laboratorios/custodios] registrados."` + botón primario contextual.
  - *No-results:* `"No se encontraron registros con los filtros aplicados"` + botón `"Limpiar filtros"`.
- **Error:** `Message` de error con `traceId` y botón `"Reintentar"`; `Toast` persistente (`sticky: true`, `durationMs: null`) en fallos de mutación (`409`, `422`, `500`).
- **Partial / Overflow:** Nombres largos de escuela o documento de designación truncados con `ellipsis` + `Tooltip`; paginación explícita en volumen alto.
- **Validación de Formularios:** Validar en `onBlur` la primera vez (`codigo_oficial` y `codigo_sala` convertidos a mayúsculas `^[A-Z0-9-]{3,10}$`, `nombre` `3–100` chars, `pabellon` máx. `50`, `capacidad_puestos >= 0`) y re-validar en `onChange` solo tras error. Activar `Unsaved Changes Guard` si `isDirty === true` al intentar cerrar el `Dialog`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado 100% a `RF-003..006`, `If-Match`, `RN-ORG-05`, `RN-ORG-09`, anti-double-submit.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, tokens UNSCH, Base-8, Vista Fija.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`BreadCrumb`, `TabView`, `Toolbar`, `DataTable`, `Paginator`, `Dialog`, `ConfirmDialog`, `RadioButton`, `InputNumber`, `Dropdown`, `Calendar`, `Checkbox`, `Skeleton`, `Toast`, `Message`, `Tooltip`).
- [x] **16.4 Responsive:** Desktop (`≥1280px`), Tablet (`768–1279px`), Mobile (`<768px` con scroll horizontal y botones `≥44px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`ariaLabel` en acciones, `trapFocus`, `aria-describedby`, `4.5:1`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, debouncing `300ms`, Skeleton inicial.

| Dimensión | Peso | Puntaje Documentado | Evidencia |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | `RF-003..006`, `RN-ORG-05`, `RN-ORG-09`, `If-Match` |
| Usabilidad y flujo | 15 | 15 | `?tab=` deep-link, filtros en cascada, `ConfirmDialog` |
| Jerarquía y composición | 15 | 15 | Vista fija, acciones `frozen` derecha, 1 primario |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | `trapFocus`, `ariaLabel`, `RadioButton` accesible |
| Consistencia de componentes | 10 | 10 | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | 10 | Scroll horizontal sin truncar, `Dialog` `95vw` |
| Rendimiento percibido | 10 | 10 | Debounce `300ms`, Skeleton `5x6` |
| Documentación y mantenibilidad | 5 | 5 | YAML completo + 5 UI States |
| **Total** | **100** | **100** | **Aprobado sin bloqueos** |
