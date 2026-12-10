# 01. Diseño Frontend y Componentes (#frontend) — SCR-017: Bandeja Operativa de Incidencias y Mesa de Ayuda

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-017` · Ruta `/incidencias` · RF: **RF-018, RF-019, RF-021, RF-022, RF-030** · CU: **CU-INC-18, CU-INC-19, CU-INC-21, CU-INC-22, CU-INC-30** · Release: **MVP**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Listado/Data Grid** (bandeja operativa con KPIs superiores y Vista Fija).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Cabecera con KPIs de resumen + Barra de filtros fija + `DataTable` con scroll interno en cuerpo y `Paginator` fijo al pie).
- **Escala Espacial:** Base-8 (`4px / 8px / 16px / 24px / 32px / 48px`) · **Grid:** Desktop `≥1280px` (12 cols, gutter `24px`) / Tablet `768–1279px` (8 cols, gutter `16px`) / Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** Estándar (filas `44–48px`, inputs `40px`, fuente inputs móvil `≥16px` para evitar zoom en iOS Safari).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`, tokens borgoña `#4F000B`, marfil `#FAF7F3`, dorado `#AF8846`, `--brand: #5e0000`, `--ok: #0f9d3a`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado/Data Grid con Vista Fija | Kanban por defecto | Alto volumen de tickets por laboratorio exige escaneo tabular, ordenamiento por SLA/prioridad y paginación explícita (`RF-018`, `RF-030`). |
| **Densidad** | Estándar (`44–48px` fila, `40px` input) | Compacta (`32px`) | Facilita lectura de códigos correlativos (`RF-021`), badges de prioridad/estado y uso táctil en tablets de laboratorio. |
| **Creación Rápida** | `Dialog` modal (`md 560px`, `dismissableMask={false}`) | Página separada `/incidencias/nueva` | Mantiene el contexto de la bandeja y filtros activos (`Click Depth ≤ 2` para `RF-018..022`). |
| **Selección de Activo** | `Dropdown` con `filter` (y virtualización si `>500`) | `InputText` libre de UUID | Evita errores de digitación y muestra `codigo_patrimonial_unsch` + `condicion_tecnica` bloqueando visualmente activos `DE_BAJA`. |
| **Estados y Prioridad** | `Tag` semántico + icono/texto explícito | Solo punto de color | Cumple WCAG 2.2 AA (no depender solo del color) y distingue los 7 estados canónicos de `modelos-estado.md`. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Breadcrumb | `BreadCrumb` + `Button` | 1 botón primario `+ Registrar Incidencia` (RBAC: `RESPONSABLE_LAB`, `TECNICO`) | `RF-018`, `RF-030` — Orientación espacial y acción principal | Sí |
| `CMP-002` | KPI Summary Strip | `Card` + `Badge` / `Skeleton` | 4 tarjetas (`REGISTRADA`, `EN_ATENCION`, `CRITICA`, `RESUELTA` por cerrar) | `RF-022`, `RF-030` — Visibilidad inmediata de carga operativa | Sí |
| `CMP-003` | FilterToolbar | `Toolbar` + `InputText` + `FloatLabel` + `Dropdown` (`filter`, `showClear`) | Búsqueda debounce `300ms` + filtros Estado, Prioridad, Categoría, Laboratorio | `RF-019`, `RF-021`, `RF-022`, `RF-030` — Filtrado persistente sin perder contexto | Sí |
| `CMP-004` | EnterpriseDataTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` (`ariaLabel`) | `scrollable`, `scrollHeight="flex"`, `frozen` derecha en Acciones, `tabular-nums` | `RF-018..022`, `RF-030` — Listado canónico de `tickets_incidencia` | Sí |
| `CMP-005` | RegistroIncidenciaDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `InputText` + `InputTextarea` + `InputSwitch` + `Button` | `md 560px`, `closeOnEsc: true`, `loading` en submit, `Idempotency-Key` | `RF-018`, `RF-019`, `RF-021`, `RF-022` — Registro y triaje de incidencia | Sí |
| `CMP-006` | CancelarIncidenciaDialog | `Dialog` (`dismissableMask={false}`) + `InputTextarea` + `Button` | `sm 400px`, motivo obligatorio (`ck_tickets_cancelacion_motivo`) | `RF-030` — Transición a `CANCELADA` con motivo obligatorio | Sí |
| `CMP-007` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos (`ErrorScreen` con `traceId`) | `RF-018..030` — Resiliencia, carga y manejo de errores HTTP 422/500 | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Breadcrumb (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Breadcrumb
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-018, RF-030"
  purpose: "Mostrar ruta jerárquica (Inicio > Soporte > Incidencias) y único botón primario '+ Registrar Incidencia' habilitado según RBAC."
  variant: "Contextual + 1 acción primaria"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Título + BreadCrumb a la izquierda, 1 Button primario a la derecha (12 cols)"
    tablet: "Distribución horizontal compacta (8 cols)"
    mobile: "Apilado en 1 columna (4 cols), botón ancho completo >= 44px altura"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space)"
    - "Contraste >= 4.5:1; oculta o deshabilita botón crear para ADMIN y RESPONSABLE_FACULTAD según matriz RBAC"
  acceptance:
    - "Máximo 1 botón primario visible en la vista principal"
    - "Solo RESPONSABLE_LAB y TECNICO pueden disparar el modal de creación"
```

### CMP-002 — KPI Summary Strip (`Card` + `Badge`)
```yaml
component:
  id: CMP-002
  name: KPI Summary Strip
  ui_library_component: "Card + Badge"
  traces_rf: "RF-022, RF-030"
  purpose: "Resumir conteos en tiempo real por estado/prioridad (Registradas, En Atención, Críticas, Resueltas pendientes de cierre)."
  variant: "4 KPI Cards con invertTrendColors en Críticas"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 columnas iguales (3 cols c/u en grid de 12)"
    tablet: "2x2 (4 cols c/u en grid de 8)"
    mobile: "Carrusel horizontal o grid 2x2 compacto (2 cols c/u)"
  accessibility:
    - "Cifras con font-variant-numeric: tabular-nums"
    - "Etiquetas descriptivas para lectores de pantalla"
  acceptance:
    - "Clic en una KPI Card aplica el filtro rápido correspondiente en CMP-003/CMP-004"
```

### CMP-003 — FilterToolbar (`Toolbar` + `InputText` + `FloatLabel` + `Dropdown`)
```yaml
component:
  id: CMP-003
  name: FilterToolbar
  ui_library_component: "Toolbar + InputText + FloatLabel + Dropdown (`filter`, `showClear`)"
  traces_rf: "RF-019, RF-021, RF-022, RF-030"
  purpose: "Filtrar tickets por código/título (debounce 300ms), estado canónico, prioridad, categoría de falla y laboratorio."
  variant: "Vista Fija superior + botón Limpiar filtros"
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "Fila única horizontal con 5 controles + botón limpiar"
    tablet: "2 filas flex-wrap sin desbordamiento"
    mobile: "Apilado vertical en Drawer/Panel colapsable con input >= 16px"
  accessibility:
    - "FloatLabel o <label htmlFor> explícito en cada filtro"
    - "Foco visible 2-3px en todos los Dropdown e InputText"
  acceptance:
    - "Cambiar un filtro reinicia paginación a página 1 y preserva filtros en URL query params"
```

### CMP-004 — EnterpriseDataTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: EnterpriseDataTable
  ui_library_component: "DataTable + Column + Paginator (`scrollable`, `frozen`)"
  traces_rf: "RF-018, RF-019, RF-021, RF-022, RF-030"
  purpose: "Listar `tickets_incidencia` con código correlativo, título, activo/laboratorio, categoría, prioridad, estado canónico, fecha (`tabular-nums`) y acciones fijas."
  variant: "StickyHeader + Vista Fija + Paginación explícita (10/25/50)"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Todas las columnas visibles; columna Acciones `frozen alignFrozen='right'`"
    tablet: "Scroll horizontal fluido manteniendo código y acciones visibles"
    mobile: "Columnas condensadas (Código + Título + Tags Estado/Prioridad + Acción Ver)"
  accessibility:
    - "Cabeceras <th> con scope='col' y ordenamiento por teclado"
    - "Icon Buttons (Ver detalle / Cancelar) con ariaLabel descriptivo y hit-area >= 24x24px (44x44px móvil)"
  acceptance:
    - "Alineación izquierda en texto/fechas; Tag con texto + icono en prioridad y estado"
    - "Clic en código o botón Ver navega a /incidencias/[id] (SCR-018)"
```

### CMP-005 — RegistroIncidenciaDialog (`Dialog` + `Dropdown` + `InputText` + `InputTextarea` + `InputSwitch` + `Button`)
```yaml
component:
  id: CMP-005
  name: RegistroIncidenciaDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown + InputText + InputTextarea + InputSwitch + Button"
  traces_rf: "RF-018, RF-019, RF-021, RF-022"
  purpose: "Registrar nueva incidencia: `laboratorio_id`, `activo_id`, `titulo_falla` (5-200 chars), `descripcion` (>=15 chars), `categoria_falla`, `severidad_reportada` y `afecta_practica_en_curso`."
  variant: "md 560px · max-height 88vh · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Modal centrado 560px, campos en grid 2 columnas para selectores"
    tablet: "Modal 90vw"
    mobile: "Full-width drawer/modal con inputs >= 16px y botones >= 44px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, Unsaved Changes Guard si isDirty === true"
    - "Errores ligados con aria-describedby + icono + texto"
  acceptance:
    - "Botón Guardar usa `loading` para prevenir double-submit y envía `Idempotency-Key`"
    - "Muestra código correlativo generado (RF-021) y prioridad calculada (RF-022) en Toast de éxito"
    - "Si backend retorna 422 ASSET_DECOMMISSIONED, muestra Message inline sin perder datos ingresados"
```

### CMP-006 — CancelarIncidenciaDialog (`Dialog` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-006
  name: CancelarIncidenciaDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + InputTextarea + Button"
  traces_rf: "RF-030"
  purpose: "Cancelar una incidencia abierta (`REGISTRADA`, `ASIGNADA`, `EN_DIAGNOSTICO`, `EN_ATENCION`) exigiendo `motivo_cancelacion` obligatorio."
  variant: "sm 400px · botones a la derecha (Cancelar / Confirmar Cancelación)"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 400px centrado"
    tablet: "Modal 400px centrado"
    mobile: "Modal 94vw"
  accessibility:
    - "Botón de confirmación con verbo específico ('Confirmar Cancelación', severity='danger')"
  acceptance:
    - "Bloquea envío si `motivo_cancelacion` está vacío; envía `version` para concurrencia optimista"
```

### CMP-007 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-018, RF-019, RF-021, RF-022, RF-030"
  purpose: "Proveer Skeleton de 8 filas en carga inicial, Empty States duales y Toast persistente en errores."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right; Empty State centrado dentro del contenedor DataTable"
    tablet: "Igual con ancho adaptado"
    mobile: "Toast full-width superior; Empty State apilado"
  accessibility:
    - "role='status' / aria-live='polite' en Toast y Empty State"
  acceptance:
    - "Toast de éxito dura 4500ms; Toast de error usa sticky: true (durationMs: null) con traceId"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** KPIs + DataTable con filas `tickets_incidencia` ordenadas por prioridad/fecha y cifras en `tabular-nums`.
- **Loading:** `Skeleton` de 4 KPI cards + `Skeleton` tabular de 8 filas sin saltos de layout (`CLS < 0.1`).
- **Empty:** Dual: *First-use* ("Sin incidencias registradas en tu ámbito" + CTA `+ Registrar Incidencia` si rol autorizado) vs *No-results* ("Sin resultados para los filtros aplicados" + botón `Limpiar filtros`).
- **Error:** `Message` / `ErrorScreen` con mensaje amigable, `traceId` y botón `Reintentar` ante fallos de red o 5xx.
- **Partial / Overflow:** `text-overflow: ellipsis` + `Tooltip` de PrimeReact en `titulo_falla` largos; paginación explícita en volumen alto.
- **Validación de Formularios:** Validar en `onBlur` la primera vez y re-validar en `onChange` **solo** tras error; preservar lo escrito ante fallo de red/422; activar `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% trazado a `RF-018, RF-019, RF-021, RF-022, RF-030`, `Idempotency-Key` y `loading` anti double-submit.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, retícula Base-8, tokens institucionales UNSCH.
- [x] **16.3 Componentes:** 100% PrimeReact 10.9.9 (`unsch-lara.css`), con estados y variantes documentados.
- [x] **16.4 Responsive:** Estrategia explícita Desktop (`≥1280px`), Tablet (`768px`) y Mobile (`<768px`, inputs `≥16px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (contraste `4.5:1`, hit-area `44px` móvil / `24px` escritorio, teclado, `ariaLabel`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, debounce `300ms`, Skeleton inicial.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-018..022, 030`) |
| Usabilidad y flujo | 15 | 15 | Verificado (`Click Depth ≤ 2`) |
| Jerarquía y composición | 15 | 15 | Verificado (Vista Fija + Base-8) |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado (Teclado + Tags + ARIA) |
| Consistencia de componentes | 10 | 10 | Verificado (100% PrimeReact 10.9.9) |
| Responsive | 10 | 10 | Verificado (12/8/4 cols) |
| Rendimiento percibido | 10 | 10 | Verificado (Skeleton + Debounce) |
| Documentación y mantenibilidad | 5 | 5 | Verificado (Trazabilidad completa) |
| **Total** | **100** | **100** | **Aprobado sin bloqueos críticos** |
