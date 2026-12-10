# 01. Diseño Frontend y Componentes (#frontend) — SCR-025: Dashboard Operativo por Laboratorio en Tiempo Real

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-025` · Ruta `/inicio` · RF: **RF-033, RF-036** · CU: **CU-ANL-33, CU-ANL-36**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Dashboard Ejecutivo (Sección 2.1 UI-STD-001) + Monitoreo Operativo
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Toolbar de ámbito territorial superior + Bento Grid de 4 KPIs ejecutivos + Gráficos de tendencia + Tabla compacta de incidencias y panel lateral de alertas)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px` gutter) / Mobile `<768px` 4 cols (`16px` gutter)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px` para evitar zoom iOS)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Dashboard Ejecutivo (`UI-STD-001`) con Bento Grid de 4 KPIs | Listado/Data Grid genérico | `RF-033` y `RF-036` exigen lectura inmediata de disponibilidad global, `MTBF`/`MTTR` y alertas sin navegar por tablas extensas |
| **Indicador de Disponibilidad** | `Knob` (solo lectura) + `Tag` semántico dentro de `Card` | Barra de texto plano | Comunica instantáneamente el porcentaje de puestos operativos (`puestos operativos / totales`) con color semántico |
| **Tendencia de Incidencias** | `Chart` (PrimeReact / Chart.js) + `invertTrendColors` en KPI de fallas | Tabla numérica sin serie temporal | Permite detectar picos de averías y degradación de `MTTR` en ventanas `HOY | SEMANA | MES | SEMESTRE` |
| **Densidad** | Estándar (`40–48px`) | Compacta (`32px`) | Equilibrio entre lectura ejecutiva de KPIs y accesibilidad táctil en tablets de técnicos de campo |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc / MUI / shadcn | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` (`primereact-guardian`) |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & ScopeBar | `BreadCrumb` + `Dropdown` (`filter`) + `SelectButton` + `Button` | 1 acción primaria ("Actualizar") + selector `ambito_filtro_id` y `rango_fechas` | `RF-033`, `RF-036` — Orientación, filtro territorial RBAC y ventana temporal | Sí |
| `CMP-002` | BentoKpiGrid | `Card` + `Knob` (`readOnly`) + `Tag` + `Badge` | 4 tarjetas Bento (`tabular-nums`, `invertTrendColors` en incidencias/MTTR) | `RF-033`, `RF-036` — Disponibilidad %, Activos operativos, Incidencias abiertas, `MTBF`/`MTTR` | Sí |
| `CMP-003` | ReliabilityTrendChart | `Card` + `Chart` (`type="line"` / `type="bar"`) | Responsive aspect-ratio + Tooltip interactivo | `RF-036` — Evolución de incidencias, tiempos de reparación (`MTTR`) y uso de salas | Sí |
| `CMP-004` | RecentIncidentsTable | `DataTable` + `Column` + `Tag` + `Button` (`text`, `aria-label`) | Compacta (máx. 8 filas recientes) con enlace a `/incidencias/[id]` | `RF-033`, `RF-036` — Visibilidad inmediata de incidencias activas y accesos directos | Sí |
| `CMP-005` | CriticalAlertsPanel & Feedback | `Card` + `Messages` / `Message` + `Skeleton` + `Toast` (`sticky: true` en error) | 5 UI States + indicador de conexión tiempo real (R2) | `RF-033`, `RF-036` — Alertas críticas de mantenimiento, Skeleton Bento y manejo de errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & ScopeBar (`BreadCrumb` + `Dropdown` + `SelectButton` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & ScopeBar
  ui_library_component: "BreadCrumb + Dropdown (filter) + SelectButton + Button"
  traces_rf: "RF-033, RF-036"
  purpose: "Filtrado por ámbito territorial (facultad/laboratorio) y rango temporal (HOY | SEMANA | MES | SEMESTRE)"
  variant: "Contextual + 1 acción primaria (Refrescar datos)"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "BreadCrumb arriba; controles en fila única de 12 cols con gutter 24px"
    tablet: "Controles en 2 filas dentro de 8 cols"
    mobile: "Apilado en 1 columna (4 cols), inputs >= 16px, hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space, Arrow keys en SelectButton)"
    - "aria-label en botón de refresco y label explícito en Dropdown de ámbito"
    - "Contraste >= 4.5:1 (texto) y foco visible 2-3px WCAG 2.2 AA"
  acceptance:
    - "Adapta opciones de ambito_filtro_id según roles y ambitos_usuario del usuario autenticado"
    - "Previene doble disparo en botón Actualizar mediante prop loading={isRefreshing}"
```

### CMP-002 — BentoKpiGrid (`Card` + `Knob` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-002
  name: BentoKpiGrid
  ui_library_component: "Card + Knob (readOnly) + Tag + Badge"
  traces_rf: "RF-033, RF-036"
  purpose: "Mostrar Disponibilidad global (% puestos operativos), Activos operativos, Incidencias abiertas y MTBF/MTTR"
  variant: "4 KPI Cards en Bento Grid con tabular-nums e invertTrendColors en fallas/MTTR"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 columnas iguales (3 cols cada Card en grid de 12)"
    tablet: "2x2 tarjetas (4 cols cada Card en grid de 8)"
    mobile: "1 columna apilada (4 cols), altura uniforme"
  accessibility:
    - "Knob con aria-valuenow, aria-valuemin=0, aria-valuemax=100 y texto alternativo"
    - "Tendencias acompañadas de icono + texto (+/- %), nunca solo color"
  acceptance:
    - "Calcula disponibilidad como puestos operativos / puestos totales (RF-033)"
    - "Muestra MTBF y MTTR formateados en horas con tabular-nums (RF-036)"
```

### CMP-003 — ReliabilityTrendChart (`Card` + `Chart`)
```yaml
component:
  id: CMP-003
  name: ReliabilityTrendChart
  ui_library_component: "Card + Chart (PrimeReact)"
  traces_rf: "RF-036"
  purpose: "Visualizar tendencia de incidencias registradas vs resueltas y evolución de MTTR"
  variant: "Gráfico lineal/barras dual con paleta institucional (#4F000B, #AF8846)"
  states_required: [default, hover, loading, empty, error]
  responsive:
    desktop: "8 de 12 columnas"
    tablet: "8 de 8 columnas (ancho completo)"
    mobile: "4 de 4 columnas con altura mínima 240px y leyenda inferior"
  accessibility:
    - "Contenedor con role=img y aria-label descriptivo + tabla resumen colapsable para lectores de pantalla"
  acceptance:
    - "Actualiza series al cambiar ambito_filtro_id o rango_fechas sin CLS (< 0.1)"
```

### CMP-004 — RecentIncidentsTable (`DataTable` + `Column` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: RecentIncidentsTable
  ui_library_component: "DataTable + Column + Tag + Button"
  traces_rf: "RF-033, RF-036"
  purpose: "Listar últimas incidencias activas con acceso directo a /incidencias/[id]"
  variant: "Compacta con cabecera fija, texto a izquierda, fechas/códigos con tabular-nums"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "8 de 12 columnas debajo del gráfico"
    tablet: "8 de 8 columnas con scroll horizontal controlado"
    mobile: "4 de 4 columnas con scroll horizontal fluido y hit-area >= 44px en acción"
  accessibility:
    - "Cabeceras th con scope=col, botones de acción con aria-label específico por ticket"
  acceptance:
    - "Muestra estado canónico de models-estado.md y prioridad en Tag semántico"
```

### CMP-005 — CriticalAlertsPanel & Feedback (`Card` + `Messages` + `Skeleton` + `Toast`)
```yaml
component:
  id: CMP-005
  name: CriticalAlertsPanel & Feedback
  ui_library_component: "Card + Messages + Skeleton + Toast (sticky: true en error)"
  traces_rf: "RF-033, RF-036"
  purpose: "Mostrar alertas urgentes de mantenimiento, estado de conexión WS (R2) y manejar los 5 UI States"
  variant: "Panel lateral 4 cols + Toast global persistente en fallos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 de 12 columnas junto al gráfico/tabla"
    tablet: "8 de 8 columnas al pie"
    mobile: "4 de 4 columnas"
  accessibility:
    - "Live region aria-live=polite para alertas nuevas y aria-live=assertive en errores"
  acceptance:
    - "Skeleton Bento Grid durante carga inicial (>1s); Toast sticky: true con Reintentar en error"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Dashboard poblado con KPIs `tabular-nums`, gráficos renderizados y tabla de incidencias recientes.
- **Loading:** `Skeleton` con forma exacta de las 4 tarjetas Bento, bloque de gráfico y filas de tabla (`CLS < 0.1`).
- **Empty:** `Message` / Empty State accionable: *"No hay incidencias ni alertas registradas para este ámbito y período"* con botón para ampliar el rango temporal.
- **Error:** `ErrorScreen` o `Toast` persistente (`sticky: true`) con código `traceId` y botón **Reintentar consulta**.
- **Partial / Overflow:** Nombres de laboratorio largos truncados con `text-overflow: ellipsis` + `Tooltip` de PrimeReact.
- **Validación de Filtros:** Validar selección de `ambito_filtro_id` y `rango_fechas` en `onChange` con actualización reactiva; preservar filtros ante fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-033`, `RF-036` y `CU-ANL-33`, `CU-ANL-36`, respetando 4 roles RBAC y alcance territorial.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario ("Actualizar"), tokens institucionales (`#4F000B`, `#FAF7F3`, `#AF8846`), Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`BreadCrumb`, `Dropdown`, `SelectButton`, `Card`, `Knob`, `Tag`, `Chart`, `DataTable`, `Messages`, `Skeleton`, `Toast`).
- [x] **16.4 Responsive:** Estrategia explícita Desktop (`≥1280px`), Tablet (`768px`) y Mobile (`<768px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `44px`, alternativa textual para `Knob` y `Chart`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton Bento Grid inicial.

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
