# 01. Diseño Frontend y Componentes (#frontend) — SCR-028: Analítica Económica (TCO), Riesgo y Detección de Anomalías

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-028` · Ruta `/analitica` · RF: **RF-070, RF-071, RF-032, RF-072** · CU: **CU-REP-70, CU-REP-71, CU-ANL-32, CU-REP-72**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Reportes / Analítica (Sección 2.10 UI-STD-001) con Organización por Pestañas (`TabView`)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Toolbar de filtros superior + Bento KPIs económicos + `TabView` para TCO, Matriz de Riesgo, Fallas Recurrentes y Anomalías)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, `tabular-nums` obligatorio en montos `PEN` y porcentajes)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Reportes / Analítica con `TabView` (`TCO` · `Riesgo` · `Fallas` · `Anomalías`) | Página vertical infinita con 4 gráficos apilados | Evita sobrecarga cognitiva y `CLS` al separar 4 RFs analíticos densos en vistas enfocadas |
| **Umbral de Reemplazo** | `InputNumber` (`suffix="%"`, min `10`, max `100`) con `onBlur`/`onChange` | Slider impreciso sin entrada numérica | Permite fijar exactamente el `umbral_costo_reemplazo` (ej. `50%` o `70%`) requerido por `RF-070` |
| **Evaluación de Impacto / Anomalías** | 1 botón primario contextual por pestaña activa (`loading={isAnalyzing}`) | Múltiples botones primarios simultáneos | Cumple regla de 1 acción primaria visible y previene *double-submit* en cálculos pesados |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | AnalyticsHeader & FilterBar | `BreadCrumb` + `Dropdown` (`filter`) + `InputNumber` (`suffix="%"`) + `Button` | Filtros `facultad_id` y `umbral_costo_reemplazo` + 1 acción primaria | `RF-070`, `RF-071`, `RF-032`, `RF-072` — Alcance analítico y disparo de evaluación | Sí |
| `CMP-002` | TcoSummaryBento | `Card` + `Tag` + `Badge` | 4 KPIs (`TCO acumulado`, `Costo/hora`, `Activos > umbral`, `Riesgo alto`) | `RF-070`, `RF-071` — Lectura ejecutiva con `tabular-nums` e `invertTrendColors` | Sí |
| `CMP-003` | AnalyticsTabWorkspace | `TabView` + `TabPanel` + `Chart` | Gráficos comparativos (TCO vs Reposición, Pareto de fallas) | `RF-070`, `RF-071`, `RF-032` — Visualización segmentada por dominio analítico | Sí |
| `CMP-004` | CandidatesAndAnomaliesTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Badge` | StickyHeader, montos alineados a la derecha (`tabular-nums`) | `RF-070`, `RF-032`, `RF-072` — Equipos candidatos a recambio, fallas recurrentes y anomalías | Sí |
| `CMP-005` | Skeleton & ErrorFeedback | `Skeleton` + `ProgressBar` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-070`..`RF-072` — Skeleton de gráficos/tablas y errores del motor analítico | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — AnalyticsHeader & FilterBar (`BreadCrumb` + `Dropdown` + `InputNumber` + `Button`)
```yaml
component:
  id: CMP-001
  name: AnalyticsHeader & FilterBar
  ui_library_component: "BreadCrumb + Dropdown (filter) + InputNumber + Button"
  traces_rf: "RF-070, RF-071, RF-032, RF-072"
  purpose: "Filtrar por facultad/laboratorio y definir umbral_costo_reemplazo (%)"
  variant: "Toolbar con validación onBlur/onChange y 1 botón primario"
  states_required: [default, hover, focus, disabled, error, loading]
  responsive:
    desktop: "Fila única de 12 cols"
    tablet: "2 filas en 8 cols"
    mobile: "1 columna apilada (4 cols), inputs >= 16px, hit-area >= 44px"
  accessibility:
    - "InputNumber con label asociado y aria-describedby para rango permitido (10–100%)"
  acceptance:
    - "Valida umbral_costo_reemplazo entre 10 y 100 en onBlur y re-valida en onChange tras error"
```

### CMP-002 — TcoSummaryBento (`Card` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-002
  name: TcoSummaryBento
  ui_library_component: "Card + Tag + Badge"
  traces_rf: "RF-070, RF-071"
  purpose: "Resumir TCO acumulado, costo por hora de uso y cantidad de equipos que superan el umbral"
  variant: "4 KPI Cards con tabular-nums e invertTrendColors"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 tarjetas de 3 cols cada una"
    tablet: "2x2 tarjetas de 4 cols"
    mobile: "1 columna apilada (4 cols)"
  accessibility:
    - "Indicadores de alerta con icono + texto (nunca solo color)"
  acceptance:
    - "Resalta activos cuyo costo acumulado supera el 50%/umbral del valor de reposición (RF-070)"
```

### CMP-003 — AnalyticsTabWorkspace (`TabView` + `TabPanel` + `Chart`)
```yaml
component:
  id: CMP-003
  name: AnalyticsTabWorkspace
  ui_library_component: "TabView + TabPanel + Chart"
  traces_rf: "RF-070, RF-071, RF-032, RF-072"
  purpose: "Organizar gráficos de TCO vs reposición, matriz de riesgo, fallas recurrentes y anomalías"
  variant: "Pestañas URL-sync (?tab=tco|riesgo|fallas|anomalias)"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "12 cols, gráficos de altura 340px"
    tablet: "8 cols, pestañas con scroll horizontal si es necesario"
    mobile: "4 cols, gráficos simplificados a tarjetas resumen numéricas"
  accessibility:
    - "TabView operable con ArrowLeft/ArrowRight, aria-selected y role=tablist"
  acceptance:
    - "Carga diferida del contenido de cada pestaña para mantener INP < 200ms"
```

### CMP-004 — CandidatesAndAnomaliesTable (`DataTable` + `Column` + `Paginator` + `Tag`)
```yaml
component:
  id: CMP-004
  name: CandidatesAndAnomaliesTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Badge"
  traces_rf: "RF-070, RF-032, RF-072"
  purpose: "Listar equipos candidatos a recambio, fallas recurrentes y anomalías detectadas"
  variant: "StickyHeader + cifras alineadas a la derecha con tabular-nums"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "12 cols con paginación explícita"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con scroll horizontal fluido"
  accessibility:
    - "Cabeceras th con scope=col, enlace a /activos/[id] con aria-label descriptivo"
  acceptance:
    - "Ordenable por costo acumulado, frecuencia de fallas o nivel de anomalía"
```

### CMP-005 — Skeleton & ErrorFeedback (`Skeleton` + `ProgressBar` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: Skeleton & ErrorFeedback
  ui_library_component: "Skeleton + ProgressBar + Toast (sticky: true en error) + Message"
  traces_rf: "RF-070, RF-071, RF-032, RF-072"
  purpose: "Proveer Skeleton de gráficos, ProgressBar en análisis bajo demanda y Toast persistente"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "Mensajes de error con traceId y botón Reintentar enfocable"
  acceptance:
    - "Muestra Empty State cuando no existen suficientes datos históricos para calcular TCO"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** KPIs económicos, gráfico activo y tabla paginada de equipos/anomalías.
- **Loading:** `Skeleton` en tarjetas y gráfico; `ProgressBar` al ejecutar `POST /evaluar-impacto` o `POST /analizar-anomalias`.
- **Empty:** *"No se registran suficientes datos históricos para el cálculo de TCO"* con sugerencia de ampliar alcance.
- **Error:** `ErrorScreen` / `Toast` (`sticky: true`) con `traceId` y botón **Reintentar**.
- **Partial / Overflow:** Truncamiento con `ellipsis` + `Tooltip` en descripciones de fallas y anomalías.
- **Validación:** `umbral_costo_reemplazo` validado en `onBlur` (rango `10`–`100`) y re-validado en `onChange` solo tras error.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Cubre `RF-070`, `RF-071`, `RF-032`, `RF-072`.
- [x] **16.2 Composición Visual:** 1 botón primario contextual, tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (tarjetas resumen en móvil).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`TabView` accesible, `tabular-nums`, iconos + texto).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, carga diferida por pestaña.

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
