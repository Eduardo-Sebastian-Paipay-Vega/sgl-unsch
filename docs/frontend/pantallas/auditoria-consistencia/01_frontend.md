# 01. Diseño Frontend y Componentes (#frontend) — SCR-032: Auditoría Automatizada de Consistencia Operacional

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-032` · Ruta `/auditoria/consistencia` · RF: **RF-052** · CU: **CU-AUD-52**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Listado / Data Grid (Sección 2.3 UI-STD-001) + Monitoreo de Integridad
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Resumen de salud de datos superior + Toolbar de filtros `severidad`/`modulo` + DataTable de inconsistencias con acciones fijas a la derecha)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, `tabular-nums` en conteos y porcentajes)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado / Data Grid + Panel de Salud (`UI-STD-001`) | Reporte estático PDF | `RF-052` requiere filtrar discrepancias por severidad/módulo, inspeccionar cada invariante violada y actuar sobre ella |
| **Disparo de Diagnóstico** | 1 botón primario ("Ejecutar Diagnóstico de Reglas") con `loading` + `ProgressBar` | Ejecución automática al entrar | El análisis cruzado de reglas puede tardar `>5s`; iniciarlo bajo demanda evita bloqueos de carga inicial |
| **Confirmación de Regularización** | `ConfirmDialog` (`dismissableMask={false}`) con detalle de transacción atómica | Botón directo sin confirmación | Cualquier reparación de datos entre módulos es crítica y debe mostrar impacto antes de ejecutarse |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | ConsistencyHeader & RunBar | `BreadCrumb` + `Button` (`loading`) + `Tag` | 1 botón primario ("Ejecutar Diagnóstico de Reglas") + fecha última corrida | `RF-052` — Disparo controlado del análisis de integridad | Sí |
| `CMP-002` | HealthSummaryCard | `Card` + `ProgressBar` + `Badge` + `Tag` | Indicador % de coherencia + conteo `ALTA` / `MEDIA` / `BAJA` | `RF-052` — Visión ejecutiva del estado de consistencia | Sí |
| `CMP-003` | InconsistencyFilterBar | `Dropdown` (`severidad`, `modulo`) + `InputText` + `Button` (Limpiar) | Filtros instantáneos sin perder paginación | `RF-052` — Segmentación por `ALTA|MEDIA|BAJA` y módulo | Sí |
| `CMP-004` | InconsistenciesDataTable | `DataTable` + `Column` + `Paginator` (`scrollable`, `frozen`) + `Tag` + `Button` | StickyHeader, columna de acción fija a la derecha | `RF-052` — Listado de anomalías, regla violada y acción guiada | Sí |
| `CMP-005` | RepairConfirmDialog & Feedback | `ConfirmDialog` + `Skeleton` + `ProgressBar` + `Toast` (`sticky: true` en error) | 5 UI States + confirmación atómica | `RF-052` — Confirmación explícita, Empty State 100% coherencia y manejo de errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — ConsistencyHeader & RunBar (`BreadCrumb` + `Button` + `Tag`)
```yaml
component:
  id: CMP-001
  name: ConsistencyHeader & RunBar
  ui_library_component: "BreadCrumb + Button + Tag"
  traces_rf: "RF-052"
  purpose: "Mostrar ruta, timestamp de última auditoría y botón para ejecutar diagnóstico de reglas"
  variant: "1 acción primaria (Ejecutar Diagnóstico de Reglas) con loading={isRunning}"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Fila de 12 cols con botón primario a la derecha"
    tablet: "8 cols"
    mobile: "1 columna apilada (4 cols), botón ancho completo, hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado, aria-busy durante ejecución"
  acceptance:
    - "Previene double-submit deshabilitando el botón mientras POST /ejecutar está en curso"
```

### CMP-002 — HealthSummaryCard (`Card` + `ProgressBar` + `Badge` + `Tag`)
```yaml
component:
  id: CMP-002
  name: HealthSummaryCard
  ui_library_component: "Card + ProgressBar + Badge + Tag"
  traces_rf: "RF-052"
  purpose: "Visualizar porcentaje global de coherencia y desglose de anomalías por severidad"
  variant: "Tarjeta resumen con ProgressBar y contadores tabular-nums"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "Severidades ALTA, MEDIA, BAJA con icono + texto + Tag (nunca solo color)"
  acceptance:
    - "Refleja exactamente el total de discrepancias activas tras cada corrida"
```

### CMP-003 — InconsistencyFilterBar (`Dropdown` + `InputText` + `Button`)
```yaml
component:
  id: CMP-003
  name: InconsistencyFilterBar
  ui_library_component: "Dropdown + InputText + Button"
  traces_rf: "RF-052"
  purpose: "Filtrar por severidad (TODAS|ALTA|MEDIA|BAJA), módulo (TODOS|IDENTIDAD|ACTIVOS|SOPORTE|ACADEMICO) o texto"
  variant: "Toolbar inline con debounce 300ms en búsqueda"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Fila de 12 cols"
    tablet: "8 cols en 2 filas"
    mobile: "1 columna apilada (4 cols), inputs >= 16px"
  accessibility:
    - "Labels asociados por htmlFor en cada Dropdown e InputText"
  acceptance:
    - "Reinicia a página 1 al cambiar filtros sin perder selección de texto"
```

### CMP-004 — InconsistenciesDataTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: InconsistenciesDataTable
  ui_library_component: "DataTable + Column + Paginator (scrollable, frozen) + Tag + Button"
  traces_rf: "RF-052"
  purpose: "Presentar regla/invariante afectada, entidad, descripción del conflicto y acción de regularización"
  variant: "StickyHeader + Vista Fija + acciones sticky right"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "12 cols con columna de acción frozen alignFrozen=right"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con apilado en tarjetas descriptivas o scroll horizontal fluido"
  accessibility:
    - "Botones de acción con aria-label específico por anomalía (ej. 'Revisar activo ACT-001')"
  acceptance:
    - "Verifica invariantes de modelos-estado.md y permite abrir registro afectado o confirmar reparación"
```

### CMP-005 — RepairConfirmDialog & Feedback (`ConfirmDialog` + `Skeleton` + `ProgressBar` + `Toast`)
```yaml
component:
  id: CMP-005
  name: RepairConfirmDialog & Feedback
  ui_library_component: "ConfirmDialog + Skeleton + ProgressBar + Toast (sticky: true en error)"
  traces_rf: "RF-052"
  purpose: "Confirmar reparaciones atómicas, mostrar progreso del diagnóstico y gestionar los 5 UI States"
  variant: "ConfirmDialog con botones específicos + ProgressBar durante análisis"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Modal centrado 480px"
    tablet: "Modal centrado 480px"
    mobile: "Modal 92vw"
  accessibility:
    - "trapFocus=true, closeOnEsc=true, botones con verbos específicos ('Ejecutar Reparación')"
  acceptance:
    - "Empty State positivo cuando hay 0 anomalías: '100% de coherencia: cero inconsistencias detectadas'"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Resumen de salud + tabla paginada de inconsistencias clasificadas por severidad y módulo.
- **Loading:** `ProgressBar` animada durante `POST /ejecutar`; `Skeleton` en tabla durante carga inicial.
- **Empty:** *"100% de coherencia: cero inconsistencias detectadas"* (cuando el resultado tiene 0 discrepancias) o *"Sin resultados para los filtros aplicados"*.
- **Error:** `ErrorScreen` (`403` si no es `ADMIN`, `500` si falla el motor de diagnóstico) + `Toast` (`sticky: true`).
- **Partial / Overflow:** Descripciones largas de conflicto truncadas con `ellipsis` + `Tooltip`.
- **Validación:** Filtros validados contra dominios cerrados; confirmación activa en `ConfirmDialog` antes de mutaciones atómicas.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-052`, `CU-AUD-52` y acceso exclusivo `ADMIN`.
- [x] **16.2 Composición Visual:** 1 botón primario ("Ejecutar Diagnóstico de Reglas"), tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`ConfirmDialog` con `trapFocus`, severidad con icono + texto).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, `ProgressBar` para análisis largos.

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
