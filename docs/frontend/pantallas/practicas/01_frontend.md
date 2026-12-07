# 01. Diseño Frontend y Componentes (#frontend) — SCR-033: Gestión de Prácticas Académicas (Puestos, Asistencia y Despacho)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-033` · Ruta `/practicas` · RF: **RF-054, RF-055, RF-079** · CU: **CU-ACA-54, CU-ACA-55, CU-ACA-79**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Listado / Monitoreo en vivo (Secciones 2.3 y 2.13 UI-STD-001: monitoreo de ocupación de puestos + gestión de asistencia y despacho).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Toolbar de sesión activa + Grid 2 columnas en desktop: Plano de puestos en vivo + Tabla de asistencia/despacho).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px` gutter) / Mobile `<768px` 4 cols (`16px` gutter).
- **Densidad:** **Estándar** (inputs `40px`, filas tabla `44–48px`, hit-area táctil `≥44x44px`, fuente inputs móvil `≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado / Monitoreo en vivo (Secciones 2.3 y 2.13 UI-STD-001) | Formulario único | Combina monitoreo de puestos en tiempo real (`RF-054`), asistencia (`RF-055`) y despacho (`RF-079`). |
| **Densidad** | Estándar (`40–48px`) | Compacta / Confortable | Equilibra tabla de 20–40 estudiantes con tarjetas de puestos clickeables en tablet/móvil. |
| **Selector de Laboratorio/Grupo** | `Dropdown` con `filter` (`5–15` labs / grupos) | `RadioButton` | Supera las 5 opciones y permite búsqueda rápida por código de asignatura. |
| **Contenedor de Acciones** | `Dialog` (`dismissableMask={false}`) para Abrir Sesión / QR / Despacho | Navegación a rutas hijas | Mantiene al responsable viendo el plano de puestos y la lista de asistencia sin perder contexto. |
| **Estrategia Móvil (`<768px`)** | Puestos en grilla 2-col + asistencia manual por toque | Tabla ancha sin colapsar | Permite al responsable pasar asistencia con toques rápidos en sala sin scroll horizontal incómodo. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & SessionBar | `BreadCrumb` + `Toolbar` + `Tag` + `Badge` + `Button` | Contextual + 1 CTA Primario (`Iniciar Sesión` / `Cerrar Sesión`) | `RF-055` — Orientación espacial, estado de sesión (`ABIERTA`/`CERRADA`) y cronómetro de turno | Sí |
| `CMP-002` | LabGroupFilterBar | `Dropdown` (`filter`) + `InputText` + `FloatLabel` | Debounce 300ms + selección de laboratorio y `grupos_practica` | `RF-054`, `RF-055` — Selección de sala, periodo académico y búsqueda de estudiante | Sí |
| `CMP-003` | LiveSeatsGrid | `DataView` + `Card` + `Tag` + `Tooltip` | Grilla responsiva (`HABILITADO`/`OCUPADO`/`INHABILITADO`) | `RF-054` — Mapa de puestos de trabajo y asignación nominal sin colisiones (`uq_grupo_puesto`) | Sí |
| `CMP-004` | AttendanceDataTable | `DataTable` + `Column` + `Paginator` + `Button` | StickyHeader + Vista Fija + `tabular-nums` en horas | `RF-055` — Registro de asistencia (QR o manual) y exportación de consolidado | Sí |
| `CMP-005` | SessionQRDialog | `Dialog` (`dismissableMask={false}`) + `Image` + `Button` | `sm 400px` · `trapFocus: true` | `RF-055` — Proyección de código QR dinámico para auto-registro de asistencia | Sí |
| `CMP-006` | SupplyDispatchDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `InputNumber` + `InputTextarea` | `md 560px` · `closeOnOverlayClick: false` | `RF-079` — Despacho de insumos/kits vinculados a `sesiones_practica` (`kardex_movimientos`) | Sí |
| `CMP-007` | LoadingSkeleton & Feedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-054`, `RF-055`, `RF-079` — Skeleton inicial, Empty State accionable y errores RFC 9457 | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & SessionBar (`BreadCrumb` + `Toolbar` + `Tag` + `Badge` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & SessionBar
  ui_library_component: "BreadCrumb + Toolbar + Tag + Badge + Button"
  traces_rf: "RF-055"
  purpose: "Orientación espacial, estado de sesión (ABIERTA/CERRADA) y acción primaria única de apertura o cierre"
  variant: "Contextual + 1 CTA Primario con isLoading"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Toolbar horizontal en 12 cols con breadcrumb, asignatura, docente y CTA a la derecha"
    tablet: "Wrap controlado en 8 cols manteniendo CTA visible"
    mobile: "Apilado en 1 columna, CTA ancho completo hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space)"
    - "Contraste >= 4.5:1 en Tag de estado y foco visible WCAG 2.2 AA"
    - "aria-live='polite' en actualización de estado de sesión"
  acceptance:
    - "Previene double-submit mediante prop loading en Button al abrir/cerrar sesión"
    - "Bloquea acciones de edición cuando estado === 'CERRADA' (inmutabilidad RN-ACA-04)"
```

### CMP-002 — LabGroupFilterBar (`Dropdown` + `InputText` + `FloatLabel`)
```yaml
component:
  id: CMP-002
  name: LabGroupFilterBar
  ui_library_component: "Dropdown (`filter`) + InputText + FloatLabel"
  traces_rf: "RF-054, RF-055"
  purpose: "Filtrar por laboratorio, periodo académico, grupo de práctica y búsqueda rápida de estudiante"
  variant: "Debounce 300ms + Dropdown con filtro"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Fila horizontal de 4 filtros en 12 cols"
    tablet: "Grid 2x2 en 8 cols"
    mobile: "1 columna apilada, inputs >= 16px y altura >= 44px"
  accessibility:
    - "FloatLabel asociado a cada input y mensajes de error ligados por aria-describedby"
    - "Navegación por teclado en Dropdown (ArrowUp/Down, Enter, Esc)"
  acceptance:
    - "Sincroniza la grilla de puestos y la tabla de asistencia al cambiar de grupo"
```

### CMP-003 — LiveSeatsGrid (`DataView` + `Card` + `Tag` + `Tooltip`)
```yaml
component:
  id: CMP-003
  name: LiveSeatsGrid
  ui_library_component: "DataView + Card + Tag + Tooltip"
  traces_rf: "RF-054"
  purpose: "Visualizar puestos de trabajo (HABILITADO/INHABILITADO/OCUPADO) y asignar estudiante sin colisiones"
  variant: "Grilla interactiva en tiempo real"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Grilla de 4-6 columnas de puestos dentro de panel izquierdo (6 cols)"
    tablet: "Grilla de 3-4 columnas"
    mobile: "Grilla táctil de 2 columnas con hit-area >= 44px"
  accessibility:
    - "Cada tarjeta de puesto es enfocable por teclado con aria-label descriptivo (etiqueta + estado + alumno)"
    - "Estado no comunicado solo por color: incluye Tag textual e icono"
  acceptance:
    - "Impide asignar un puesto INHABILITADO o ya ocupado en el grupo (uq_grupo_puesto)"
```

### CMP-004 — AttendanceDataTable (`DataTable` + `Column` + `Paginator` + `Button`)
```yaml
component:
  id: CMP-004
  name: AttendanceDataTable
  ui_library_component: "DataTable + Column + Paginator + Button"
  traces_rf: "RF-055"
  purpose: "Listar estudiantes matriculados/asistentes con hora de ingreso, puesto y registro manual o por QR"
  variant: "StickyHeader + Vista Fija + Paginación explícita"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Tabla completa con columnas izquierda (texto) y derecha (hora tabular-nums, acciones sticky)"
    tablet: "Scroll horizontal suave con columna de acciones fija"
    mobile: "Lista compacta de tarjetas de estudiante con botón táctil de asistencia (>= 44px)"
  accessibility:
    - "Cabeceras <th> semánticas con scope='col' y ariaLabel en Icon Buttons"
    - "Contraste >= 4.5:1 y foco visible en filas y paginador"
  acceptance:
    - "Registra marcas temporales exactas y exporta consolidado sin perder filtros"
```

### CMP-005 — SessionQRDialog (`Dialog` + `Image` + `Button`)
```yaml
component:
  id: CMP-005
  name: SessionQRDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Image + Button"
  traces_rf: "RF-055"
  purpose: "Proyectar código QR dinámico de la sesión activa para registro de asistencia"
  variant: "sm 400px · trapFocus: true · closeOnEsc: true"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Modal centrado 400px"
    tablet: "Modal centrado 400px"
    mobile: "Modal 92vw con QR escalado legible"
  accessibility:
    - "Atributo alt descriptivo en Image y foco atrapado en el Dialog"
    - "Botón de cierre operable con Esc y teclado"
  acceptance:
    - "Muestra código de sesión y permite regenerar o cerrar sin perder la sesión activa"
```

### CMP-006 — SupplyDispatchDialog (`Dialog` + `Dropdown` + `InputNumber` + `InputTextarea`)
```yaml
component:
  id: CMP-006
  name: SupplyDispatchDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown + InputNumber + InputTextarea"
  traces_rf: "RF-079"
  purpose: "Registrar entrega y recepción de insumos o kits complementarios vinculados a la sesión"
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Modal 560px con formulario en 2 columnas"
    tablet: "Modal 560px"
    mobile: "Modal 95vw, formulario en 1 columna, inputs >= 16px"
  accessibility:
    - "Validación onBlur / onChange tras error ligada con aria-describedby"
    - "Unsaved Changes Guard si isDirty === true al intentar cerrar"
  acceptance:
    - "Envía POST /api/v1/academico/sesiones/{id}/despacho-insumos con loading anti double-submit"
```

### CMP-007 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-054, RF-055, RF-079"
  purpose: "Proveer Skeleton estructural inicial, Empty State accionable y Toast de error RFC 9457"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Skeleton simétrico de grilla + tabla"
    tablet: "Skeleton adaptado a 8 cols"
    mobile: "Skeleton 1 columna"
  accessibility:
    - "role='status' / aria-live='polite' en alertas y Toast persistente en errores"
  acceptance:
    - "CLS < 0.1 durante la transición Skeleton -> contenido real"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Plano de puestos en vivo + tabla de asistencia con `tabular-nums` en horas y totales.
- **Loading:** `Skeleton` estructural simulando tarjetas de puestos y 5 filas de tabla (`>1s`).
- **Empty:** `EmptyState` (`first-use` / `no-results`): *"No hay sesión de práctica activa en este momento"* con CTA para abrir sesión si el rol es `ADMIN` o `RESPONSABLE_LAB`.
- **Error:** `Toast` persistente (`sticky: true`) o `ErrorScreen` con mensaje amigable, `correlationId` (RFC 9457) y botón Reintentar.
- **Partial / Overflow:** `text-overflow: ellipsis` + `Tooltip` en nombres de asignaturas/estudiantes largos; paginación explícita en `DataTable`.
- **Validación de Formularios:** Validar en `onBlur` la primera vez y re-validar en `onChange` solo tras error; preservar lo escrito ante fallo de red; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-054`, `RF-055`, `RF-079` trazados a `CMP-001`..`CMP-007`, sin double-submit y con recuperación de errores.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, tokens de `design-tokens.json` / `IDENTIDAD_VISUAL.md`, retícula Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**, sin mezcla de librerías.
- [x] **16.4 Responsive:** Estrategia explícita Desktop (`≥1280px`), Tablet (`768px`) y Mobile (`390px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (contraste `4.5:1`, hit-area `44px`, teclado, `prefers-reduced-motion`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton inicial y debounce `300ms`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-054, RF-055, RF-079`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
