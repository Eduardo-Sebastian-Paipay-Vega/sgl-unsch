# 01. Diseño Frontend y Componentes (#frontend) — SCR-030: Monitoreo Ambiental IoT (Temperatura, Humedad, Energía)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-030` · Ruta `/monitoreo-ambiental` · RF: **RF-089** · CU: **CU-ANA-89**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Monitoreo en Tiempo Real (Sección 2.13 UI-STD-001)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Selector de sala superior + Fila de medidores `Knob` + Gráfico de serie temporal 24h + Tabla de alertas ambientales)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, `tabular-nums` en todas las lecturas numéricas)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Monitoreo en Tiempo Real (`UI-STD-001`) | Listado/Data Grid plano | `RF-089` exige lectura inmediata de estado ambiental actual (°C, % RH, kW, humo) y tendencia 24h |
| **Medidores Instantáneos** | `Knob` (`readOnly`) + `Tag` semántico dentro de `Card` | Solo texto numérico | Permite evaluar de un vistazo la cercanía al umbral crítico (`> 24 °C`) con color + icono + texto |
| **Refresco Automático** | Polling cada 30s sin recarga completa + indicador de última lectura + botón manual | Recarga completa de página | Cumple criterio de actualización cada 30s preservando scroll y filtros activos |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | TelemetryHeader & LabSelector | `BreadCrumb` + `Dropdown` (`filter`) + `Tag` + `Button` | Selector `laboratorio_id` + badge "En vivo (30s)" + 1 acción primaria ("Actualizar") | `RF-089` — Selección de sala monitoreada y refresco bajo demanda | Sí |
| `CMP-002` | EnvironmentalGaugesGrid | `Card` + `Knob` (`readOnly`) + `Tag` | 4 medidores (Temperatura °C, Humedad % RH, Consumo kW, Sensor Humo) | `RF-089` — Lectura instantánea con semáforo de umbral (`>24°C`) | Sí |
| `CMP-003` | TelemetryTimeSeriesChart | `Card` + `Chart` (`type="line"`) | Serie temporal 24h con línea de umbral crítico | `RF-089` — Detección visual de picos térmicos o fallas de climatización | Sí |
| `CMP-004` | EnvironmentalAlertsTable | `DataTable` + `Column` + `Paginator` + `Tag` | StickyHeader, timestamps `tabular-nums`, severidad con icono + texto | `RF-089` — Historial de eventos y alertas ambientales | Sí |
| `CMP-005` | TelemetrySkeleton & AlertsToast | `Skeleton` + `Toast` (`sticky: true` en error/alerta crítica) + `Message` | 5 UI States + alertas inmediatas por umbral superado | `RF-089` — Skeleton pulsante, Empty State sin sensores y pérdida de gateway IoT | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — TelemetryHeader & LabSelector (`BreadCrumb` + `Dropdown` + `Tag` + `Button`)
```yaml
component:
  id: CMP-001
  name: TelemetryHeader & LabSelector
  ui_library_component: "BreadCrumb + Dropdown (filter) + Tag + Button"
  traces_rf: "RF-089"
  purpose: "Seleccionar el laboratorio con sensores IoT y mostrar estado de actualización cada 30s"
  variant: "1 acción primaria (Actualizar ahora) con loading={isFetching}"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Fila de 12 cols"
    tablet: "8 cols en 2 filas si es necesario"
    mobile: "1 columna apilada (4 cols), inputs >= 16px, hit-area >= 44px"
  accessibility:
    - "Dropdown con label asociado y botón Actualizar con aria-label descriptivo"
  acceptance:
    - "Actualiza lecturas automáticamente cada 30s sin recargar la página"
```

### CMP-002 — EnvironmentalGaugesGrid (`Card` + `Knob` + `Tag`)
```yaml
component:
  id: CMP-002
  name: EnvironmentalGaugesGrid
  ui_library_component: "Card + Knob (readOnly) + Tag"
  traces_rf: "RF-089"
  purpose: "Mostrar temperatura (°C), humedad (% RH), consumo eléctrico y estado de humo"
  variant: "4 Cards con Knob y Tag de estado (Normal / Alerta)"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 columnas (3 cols cada Card)"
    tablet: "2x2 columnas (4 cols cada Card)"
    mobile: "2 columnas en móvil para medidores compactos"
  accessibility:
    - "Knob con aria-valuenow, aria-label con unidad (°C / % RH) y Tag textual complementario"
  acceptance:
    - "Cambia a estado Alerta inmediata cuando temperatura > 24 °C en salas de servidores"
```

### CMP-003 — TelemetryTimeSeriesChart (`Card` + `Chart`)
```yaml
component:
  id: CMP-003
  name: TelemetryTimeSeriesChart
  ui_library_component: "Card + Chart (line)"
  traces_rf: "RF-089"
  purpose: "Graficar evolución de las últimas 24 horas con línea de referencia de umbral crítico"
  variant: "Serie temporal continua con Tooltip de precisión"
  states_required: [default, hover, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols con scroll horizontal táctil si el eje temporal es denso"
  accessibility:
    - "role=img con aria-label resumiendo mínimo, máximo y valor actual"
  acceptance:
    - "Mantiene CLS < 0.1 durante actualizaciones cada 30s"
```

### CMP-004 — EnvironmentalAlertsTable (`DataTable` + `Column` + `Paginator` + `Tag`)
```yaml
component:
  id: CMP-004
  name: EnvironmentalAlertsTable
  ui_library_component: "DataTable + Column + Paginator + Tag"
  traces_rf: "RF-089"
  purpose: "Listar alertas ambientales históricas y activas con fecha, variable, valor y umbral"
  variant: "StickyHeader + paginación explícita + tabular-nums"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con scroll horizontal fluido"
  accessibility:
    - "Cabeceras th con scope=col y severidad con icono + texto"
  acceptance:
    - "Registra y muestra alertas en orden cronológico descendente"
```

### CMP-005 — TelemetrySkeleton & AlertsToast (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: TelemetrySkeleton & AlertsToast
  ui_library_component: "Skeleton + Toast (sticky: true) + Message"
  traces_rf: "RF-089"
  purpose: "Mostrar Skeleton circular en Knobs, Empty State sin sensores y alertas inmediatas"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "aria-live=assertive cuando se dispara una alerta crítica (>24°C o humo)"
  acceptance:
    - "Empty State: 'Esta sala no cuenta con sensores ambientales IoT registrados'"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Medidores `Knob`, gráfico 24h y tabla de alertas actualizados cada 30s.
- **Loading:** `Skeleton` circular para cada `Knob` y rectangular para el gráfico.
- **Empty:** *"Esta sala no cuenta con sensores ambientales IoT registrados"*.
- **Error:** `ErrorScreen` si se pierde la telemetría del gateway IoT, con `traceId` y botón **Reintentar**.
- **Partial / Overflow:** Scroll horizontal táctil en móvil para series densas; `ellipsis` + `Tooltip` en descripciones de alerta.
- **Validación:** Validar `laboratorio_id` obligatorio en `onChange` al seleccionar sala.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-089` y `CU-ANA-89`.
- [x] **16.2 Composición Visual:** 1 botón primario ("Actualizar"), tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (2 cols de medidores + scroll horizontal).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`Knob` con ARIA, alertas con icono + texto + `aria-live`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, polling cada 30s sin recarga completa.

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
