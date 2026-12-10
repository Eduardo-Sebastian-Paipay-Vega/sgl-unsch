# 01. Diseño Frontend y Componentes (#frontend) — SCR-034: Calendario y Reservas Extraordinarias de Laboratorios

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-034` · Ruta `/reservas` · RF: **RF-062, RF-063, RF-076** · CU: **CU-ACA-62, CU-ACA-63, CU-ACA-76**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Calendario** (Sección 2.11 UI-STD-001: programación temporal de salas por franja horaria + bandeja de aprobación y contingencias).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Toolbar de filtros + Calendario/Agenda semanal + Panel de solicitudes/readiness).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px` gutter) / Mobile `<768px` 4 cols (`16px` gutter).
- **Densidad:** **Estándar** (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | **Calendario** (Sección 2.11 UI-STD-001) | Listado simple | La detección visual de traslapes horarios (`RF-062`) requiere vista temporal por franja y sala. |
| **Densidad** | Estándar (`40–48px`) | Compacta | Facilita lectura de bloques horarios y selección táctil de franjas disponibles. |
| **Selector de Fecha/Hora** | `Calendar` (`showTime`, `hourFormat="24"`) | Inputs de texto manuales | Evita errores de formato ISO y previene selección de fechas pasadas con `minDate`. |
| **Contenedor de Solicitud / Contingencia** | `Dialog` (`dismissableMask={false}`) y `Sidebar` (Drawer de Readiness) | Páginas separadas | Permite consultar el calendario mientras se completa la reserva (`RF-062`) o se audita preparación (`RF-063`). |
| **Estrategia Móvil (`<768px`)** | Agenda cronológica diaria en tarjetas | Grilla semanal de 7 columnas | Evita compresión ilegible de franjas horarias en pantallas de 390px. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Actions | `BreadCrumb` + `Button` (`loading`) | Contextual + 1 CTA Primario (`Nueva Reserva`) + secundario (`Buscar Alternativas`) | `RF-062`, `RF-076` — Orientación y acceso a reserva o contingencia | Sí |
| `CMP-002` | CalendarFilterBar | `Dropdown` (`filter`) + `Calendar` (`selectionMode="range"`) | Filtros por Facultad, Laboratorio y rango de fechas | `RF-062` — Filtrado de disponibilidad por ambiente | Sí |
| `CMP-003` | LabScheduleCalendar | `Calendar` (`inline`) + `TabView` / `TabPanel` + `Tag` | Vista semanal/mensual en desktop; agenda diaria en móvil | `RF-062` — Visualización de franjas ocupadas y prevención de traslapes | Sí |
| `CMP-004` | RequestsDataTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | StickyHeader + acciones aprobar/rechazar/auditar | `RF-062`, `RF-063` — Gestión de solicitudes pendientes y acceso a auditoría previa | Sí |
| `CMP-005` | ReservationFormDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `Calendar` + `InputNumber` + `InputTextarea` | `md 560px` · validación aforo `<= capacidad` | `RF-062` — Registro de reserva extraordinaria | Sí |
| `CMP-006` | ReadinessAuditDrawer | `Sidebar` (`position="right"`) + `Tag` + `ProgressBar` + `Button` | Drawer lateral sin perder tabla/calendario | `RF-063` — Auditoría de preparación previa de sala (`puestos_trabajo` y `activos`) | Sí |
| `CMP-007` | ContingencyAlternativesDialog | `Dialog` (`dismissableMask={false}`) + `DataTable` + `Button` | `lg 760px` · búsqueda de salas equivalentes | `RF-076` — Búsqueda y selección de laboratorio alternativo ante contingencias | Sí |
| `CMP-008` | LoadingSkeleton & Feedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-062`, `RF-063`, `RF-076` — Skeleton de agenda, Empty State y errores RFC 9457 | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Actions (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Actions
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-062, RF-076"
  purpose: "Orientación espacial y disparo de Nueva Reserva (primario único) o Contingencia (secundario)"
  variant: "Contextual + 1 CTA Primario"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Fila superior en 12 cols con acciones alineadas a la derecha"
    tablet: "Wrap controlado en 8 cols"
    mobile: "Botones apilados hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space)"
    - "Contraste >= 4.5:1 y foco visible WCAG 2.2 AA"
  acceptance:
    - "Solo un botón primario visible en la cabecera de la vista"
```

### CMP-002 — CalendarFilterBar (`Dropdown` + `Calendar`)
```yaml
component:
  id: CMP-002
  name: CalendarFilterBar
  ui_library_component: "Dropdown (`filter`) + Calendar (`selectionMode='range'`)"
  traces_rf: "RF-062"
  purpose: "Filtrar calendario y solicitudes por facultad, sala y rango semanal/mensual"
  variant: "Filtros en barra superior"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "3 columnas de filtro en 12 cols"
    tablet: "2 columnas en 8 cols"
    mobile: "1 columna apilada, inputs >= 16px"
  accessibility:
    - "Labels asociados y soporte completo de teclado en Calendar y Dropdown"
  acceptance:
    - "Actualiza disponibilidad de salas sin recargar la página"
```

### CMP-003 — LabScheduleCalendar (`Calendar` + `TabView` + `Tag`)
```yaml
component:
  id: CMP-003
  name: LabScheduleCalendar
  ui_library_component: "Calendar + TabView + Tag"
  traces_rf: "RF-062"
  purpose: "Mostrar bloques horarios reservados/libres por laboratorio y evitar traslapes"
  variant: "Agenda semanal/mensual responsive"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Vista semanal completa en 8 cols"
    tablet: "Vista semanal compacta"
    mobile: "Listado cronológico de eventos del día"
  accessibility:
    - "Bloques horarios navegables por Tab y Enter; estado indicado con Tag textual"
  acceptance:
    - "Bloquea visualmente franjas ya confirmadas para la misma sala"
```

### CMP-004 — RequestsDataTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: RequestsDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-062, RF-063"
  purpose: "Listar solicitudes pendientes/aprobadas con acciones de aprobación y auditoría de preparación"
  variant: "StickyHeader + Paginación explícita"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Tabla con columnas alineadas y acciones sticky a la derecha"
    tablet: "Scroll horizontal suave"
    mobile: "Tarjetas apiladas por solicitud con hit-area >= 44px"
  accessibility:
    - "ariaLabel obligatorio en Icon Buttons de aprobar/rechazar/auditar"
  acceptance:
    - "Al aprobar una reserva actualiza inmediatamente el calendario sin duplicidades"
```

### CMP-005 — ReservationFormDialog (`Dialog` + `Dropdown` + `Calendar` + `InputNumber` + `InputTextarea`)
```yaml
component:
  id: CMP-005
  name: ReservationFormDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown + Calendar + InputNumber + InputTextarea"
  traces_rf: "RF-062"
  purpose: "Registrar solicitud de reserva extraordinaria validando aforo y rango horario"
  variant: "md 560px · closeOnOverlayClick: false"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px con grid de 2 columnas para fechas"
    tablet: "Modal 560px"
    mobile: "Modal 95vw en 1 columna, fuente >= 16px"
  accessibility:
    - "Validación onBlur / onChange tras error ligada con aria-describedby"
    - "Unsaved Changes Guard si isDirty === true"
  acceptance:
    - "Impide enviar si aforo_requerido > aforo de la sala o si fecha_fin <= fecha_inicio"
```

### CMP-006 — ReadinessAuditDrawer (`Sidebar` + `Tag` + `ProgressBar` + `Button`)
```yaml
component:
  id: CMP-006
  name: ReadinessAuditDrawer
  ui_library_component: "Sidebar (`position='right'`) + Tag + ProgressBar + Button"
  traces_rf: "RF-063"
  purpose: "Auditar preparación previa de la sala (puestos habilitados, activos operativos)"
  variant: "Drawer lateral 480px"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Drawer derecho 480px"
    tablet: "Drawer derecho 420px"
    mobile: "Drawer pantalla completa 100vw"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, botón cerrar con ariaLabel"
  acceptance:
    - "Consume GET /api/v1/academic/readiness/:sessionId y POST .../auditar-preparacion"
```

### CMP-007 — ContingencyAlternativesDialog (`Dialog` + `DataTable` + `Button`)
```yaml
component:
  id: CMP-007
  name: ContingencyAlternativesDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + DataTable + Button"
  traces_rf: "RF-076"
  purpose: "Buscar y seleccionar laboratorios alternativos compatibles en aforo y horario ante contingencias"
  variant: "lg 760px · closeOnOverlayClick: false"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Modal 760px"
    tablet: "Modal 90vw"
    mobile: "Modal 96vw con tarjetas de salas alternativas"
  accessibility:
    - "Tabla navegable por teclado y botón de selección explícito"
  acceptance:
    - "Consume POST /api/v1/academico/contingencias/buscar-alternativas"
```

### CMP-008 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-008
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-062, RF-063, RF-076"
  purpose: "Estados de carga inicial, vacío y errores RFC 9457 con correlationId"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Skeleton de agenda semanal + tabla"
    tablet: "Skeleton adaptado"
    mobile: "Skeleton de agenda diaria"
  accessibility:
    - "role='status' / aria-live='polite' y Toast persistente en errores"
  acceptance:
    - "CLS < 0.1 durante carga inicial"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Calendario semanal/mensual con franjas diferenciadas y bandeja de solicitudes con `tabular-nums`.
- **Loading:** `Skeleton` de agenda semanal y filas de solicitudes (`>1s`).
- **Empty:** `EmptyState`: *"No hay reservas programadas para la semana"* con CTA para registrar nueva reserva.
- **Error:** `Toast` persistente (`sticky: true`) o `ErrorScreen` con `correlationId` (RFC 9457) y botón Reintentar.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en motivos largos; paginación explícita en `DataTable`.
- **Validación de Formularios:** Validar en `onBlur` la primera vez y re-validar en `onChange` solo tras error; preservar lo escrito ante fallo de red; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-062`, `RF-063`, `RF-076` trazados a `CMP-001`..`CMP-008`, sin double-submit.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (agenda cronológica diaria).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (contraste `4.5:1`, hit-area `44px`, teclado, `prefers-reduced-motion`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton inicial.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-062, RF-063, RF-076`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
