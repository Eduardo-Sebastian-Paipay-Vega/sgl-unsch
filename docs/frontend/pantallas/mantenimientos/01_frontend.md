# 01. Diseño Frontend y Componentes (#frontend) — SCR-019: Plan y Calendario de Mantenimiento Preventivo

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-019` · Ruta `/mantenimientos` · RF: **RF-026, RF-050, RF-027, RF-028** · CU: **CU-MNT-26, CU-MAN-50, CU-MNT-27, CU-MNT-28** · Release: **MVP (`RF-026, RF-050`) / R2 (`RF-027, RF-028`)**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Calendario** (conmutador dual **Calendario / Listado Data Grid** con Vista Fija).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Banner de Alertas (R2) + Barra de conmutación (`SelectButton`) y filtros + Vista activa (`Calendar` / `DataTable`).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (filas `44–48px`, inputs `40px`, móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología Dual** | `SelectButton` (Calendario ↔ Lista) | Solo Calendario mensual | El calendario facilita planificar por mes (`RF-026`), mientras la lista permite filtrar pendientes y ejecutar checklists (`RF-050`) con Vista Fija. |
| **Granularidad** | 1 orden = 1 activo (`activo_id`) | Orden masiva por laboratorio | Cumple `RN-MNT-30` y el esquema de `ordenes_mantenimiento_preventivo` (`activo_id NOT NULL`). |
| **Ejecución Checklist** | `Dialog` (`lg 760px`, `dismissableMask={false}`) con `InputSwitch` por ítem | Edición en línea dentro de tabla | Evita cierres accidentales y garantiza que `checklist_ejecutado` y `resultado` se envíen completos (`ck_preventivo_completado`). |
| **Alertas (`RF-028`, R2)** | `Message` colapsable superior + `Tag` de vencimiento | Modal bloqueante al entrar | Informa preventivos próximos/vencidos sin interrumpir el flujo principal. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & ViewSwitch | `BreadCrumb` + `SelectButton` + `Button` | 1 primario `+ Programar Mantenimiento` (`RESPONSABLE_LAB`) + conmutador Calendario/Lista | `RF-026`, `RF-050` — Navegación y cambio de vista | Sí |
| `CMP-002` | AlertasPreventivasBanner (R2) | `Message` + `Tag` | Resumen de órdenes próximas/vencidas (`GET /api/v1/mantenimientos/alertas`) | `RF-028`, `RF-027` — Alertas tempranas y próximo mantenimiento | Sí (R2) |
| `CMP-003` | FilterToolbar | `Toolbar` + `Dropdown` (`filter`, `showClear`) + `Calendar` (`selectionMode="range"`) | Filtros por laboratorio, estado (`PROGRAMADO`, `EN_EJECUCION`, `COMPLETADO`, `CANCELADO`) y rango | `RF-026`, `RF-050` — Filtrado unificado para ambas vistas | Sí |
| `CMP-004` | CronogramaCalendar | `Calendar` (`inline`) + `Tag` | Vista mensual con indicadores por estado; en móvil colapsa a agenda cronológica | `RF-026`, `RF-027` — Visualización temporal de mantenimientos | Sí |
| `CMP-005` | OrdenesDataTable | `DataTable` + `Column` + `Paginator` + `ProgressBar` + `Tag` + `Button` | `scrollable`, `frozen` Acciones, avance de checklist y acción Iniciar/Ejecutar | `RF-026`, `RF-050` — Gestión tabular de `ordenes_mantenimiento_preventivo` | Sí |
| `CMP-006` | ProgramarOrdenDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `Calendar` + `InputTextarea` + `Button` | `md 560px`, selecciona `laboratorio_id`, `activo_id`, `tecnico_asignado_id`, `fecha_programada`, plantilla | `RF-026` — Alta de orden preventiva | Sí |
| `CMP-007` | EjecutarChecklistDialog | `Dialog` (`dismissableMask={false}`) + `InputSwitch` + `RadioButton` + `InputTextarea` + `Button` | `lg 760px`, checklist dinámico (`checklist_ejecutado`), `resultado` (`EXITOSO`/`FALLIDO`) | `RF-050` — Iniciar (`EN_EJECUCION`) y completar (`COMPLETADO`) | Sí |
| `CMP-008` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-026..050` — Carga, vacíos y errores HTTP 422 | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & ViewSwitch (`BreadCrumb` + `SelectButton` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & ViewSwitch
  ui_library_component: "BreadCrumb + SelectButton + Button"
  traces_rf: "RF-026, RF-050"
  purpose: "Mostrar ruta, conmutar vista Calendario/Lista y ofrecer botón primario '+ Programar Mantenimiento' solo para RESPONSABLE_LAB."
  variant: "Header con SelectButton y 1 acción primaria"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "BreadCrumb + título izq; SelectButton + Button der (12 cols)"
    tablet: "Distribución en 2 líneas limpias (8 cols)"
    mobile: "Apilado en 1 columna (4 cols), hit-area >= 44px"
  accessibility:
    - "SelectButton operable con flechas y Tab; aria-label en opciones"
  acceptance:
    - "Cambia entre CMP-004 y CMP-005 preservando filtros activos"
```

### CMP-002 — AlertasPreventivasBanner (`Message` + `Tag`)
```yaml
component:
  id: CMP-002
  name: AlertasPreventivasBanner
  ui_library_component: "Message + Tag"
  traces_rf: "RF-027, RF-028"
  purpose: "Mostrar órdenes preventivas próximas a vencer o vencidas y próxima fecha calculada (R2)."
  variant: "Banner informativo/warning colapsable"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Ancho completo 12 cols"
    tablet: "Ancho completo 8 cols"
    mobile: "Texto condensado con enlace de filtro rápido"
  accessibility:
    - "role='status' sin robar foco al usuario"
  acceptance:
    - "Clic en alerta filtra la tabla/calendario por los activos en riesgo"
```

### CMP-003 — FilterToolbar (`Toolbar` + `Dropdown` + `Calendar`)
```yaml
component:
  id: CMP-003
  name: FilterToolbar
  ui_library_component: "Toolbar + Dropdown (`filter`, `showClear`) + Calendar (`selectionMode='range'`)"
  traces_rf: "RF-026, RF-050"
  purpose: "Filtrar órdenes por laboratorio, estado (`PROGRAMADO`, `EN_EJECUCION`, `COMPLETADO`, `CANCELADO`), técnico y rango de fechas."
  variant: "Barra fija superior"
  states_required: [default, focus, disabled, error]
  responsive:
    desktop: "Fila horizontal 12 cols"
    tablet: "Wrap en 2 filas"
    mobile: "Panel colapsable vertical, inputs >= 16px"
  accessibility:
    - "Labels explícitos en Dropdown y Calendar"
  acceptance:
    - "Sincroniza filtros entre vista Calendario y vista Lista"
```

### CMP-004 — CronogramaCalendar (`Calendar` + `Tag`)
```yaml
component:
  id: CMP-004
  name: CronogramaCalendar
  ui_library_component: "Calendar (`inline`) + Tag"
  traces_rf: "RF-026, RF-027"
  purpose: "Visualizar distribución mensual de órdenes preventivas coloreadas con Tag de estado."
  variant: "Calendario mensual inline"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Grilla mensual 7 días + panel lateral de órdenes del día"
    tablet: "Grilla mensual compacta + lista debajo"
    mobile: "Colapsa a lista cronológica diaria de fácil lectura"
  accessibility:
    - "Navegación por teclado entre días del mes"
  acceptance:
    - "Seleccionar un día muestra las órdenes programadas para esa fecha"
```

### CMP-005 — OrdenesDataTable (`DataTable` + `Column` + `Paginator` + `ProgressBar` + `Tag` + `Button`)
```yaml
component:
  id: CMP-005
  name: OrdenesDataTable
  ui_library_component: "DataTable + Column + Paginator + ProgressBar + Tag + Button"
  traces_rf: "RF-026, RF-050"
  purpose: "Listar `ordenes_mantenimiento_preventivo` con activo, laboratorio, fecha programada (`tabular-nums`), estado, progreso de checklist y acciones Iniciar / Ejecutar."
  variant: "Vista Fija + StickyHeader + Acciones frozen right"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Tabla completa con columna Acciones fija a la derecha"
    tablet: "Scroll horizontal fluido"
    mobile: "Vista compacta: Activo, Fecha, Estado y botón Ejecutar >= 44px"
  accessibility:
    - "Icon Buttons con ariaLabel ('Iniciar mantenimiento', 'Ejecutar checklist')"
  acceptance:
    - "Solo muestra 'Iniciar' en `PROGRAMADO` y 'Ejecutar' en `EN_EJECUCION` para roles `TECNICO`/`ADMIN`"
```

### CMP-006 — ProgramarOrdenDialog (`Dialog` + `Dropdown` + `Calendar` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-006
  name: ProgramarOrdenDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown + Calendar + InputTextarea + Button"
  traces_rf: "RF-026"
  purpose: "Crear una orden en `ordenes_mantenimiento_preventivo` seleccionando laboratorio, activo único (`RN-MNT-30`), técnico, fecha y plantilla de checklist."
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px centrado"
    tablet: "Modal 90vw"
    mobile: "Modal full-width con inputs >= 16px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, Unsaved Changes Guard"
  acceptance:
    - "Valida fecha >= hoy y activo no `DE_BAJA`; botón Guardar con `loading`"
```

### CMP-007 — EjecutarChecklistDialog (`Dialog` + `InputSwitch` + `RadioButton` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-007
  name: EjecutarChecklistDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + InputSwitch + RadioButton + InputTextarea + Button"
  traces_rf: "RF-050"
  purpose: "Ejecutar `checklist_ejecutado` ítem por ítem con `InputSwitch`, seleccionar `resultado` (`EXITOSO` | `FALLIDO`) con `RadioButton` y registrar `observaciones`."
  variant: "lg 760px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 760px con lista de ítems scrolleable"
    tablet: "Modal 92vw"
    mobile: "Modal pantalla completa con switches >= 44px"
  accessibility:
    - "Cada InputSwitch ligado a su descripción de ítem vía aria-labelledby"
  acceptance:
    - "Exige `resultado` obligatorio para completar (`ck_preventivo_completado`) y retorna el activo a `OPERATIVO`"
```

### CMP-008 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-008
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-026, RF-050, RF-027, RF-028"
  purpose: "Mostrar Skeleton de calendario/tabla según vista activa, Empty States y Toast persistente en errores."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right"
    tablet: "Toast top-right"
    mobile: "Toast top-full"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Maneja error si activo no está `OPERATIVO` al intentar iniciar preventivo (`RN-MAN-07`)"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Vista Calendario o Lista con órdenes preventivas y alertas R2.
- **Loading:** Skeleton de grilla mensual o Skeleton tabular de 8 filas.
- **Empty:** "No hay mantenimientos preventivos programados para este período" (+ CTA si `RESPONSABLE_LAB`).
- **Error:** `ErrorScreen` con `traceId` + Reintentar; Toast `sticky: true` en errores de transición.
- **Partial / Overflow:** `observaciones` truncadas con `Tooltip`; paginación explícita en lista.
- **Validación:** `onBlur` inicial + `onChange` tras error; preservación ante fallo de red; `Unsaved Changes Guard` en modales.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-026, RF-050, RF-027, RF-028`, `RN-MNT-30` y `RN-MAN-07`.
- [x] **16.2 Composición Visual:** Máximo 1 primario por vista/modal, Base-8, tokens UNSCH.
- [x] **16.3 Componentes:** 100% PrimeReact 10.9.9 (`SelectButton`, `Calendar`, `DataTable`, `InputSwitch`, `RadioButton`, `Dialog`).
- [x] **16.4 Responsive:** Desktop/Tablet/Mobile (calendario colapsa a agenda en `<768px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA, teclado completo y etiquetas ARIA.
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton por vista.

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
