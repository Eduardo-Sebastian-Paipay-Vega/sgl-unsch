# 01. Diseño Frontend y Componentes (#frontend) — SCR-036: Bitácora Experimental de Equipamiento de Alta Gama

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-036` · Ruta `/bitacora-investigacion` · RF: **RF-085** · CU: **CU-ACA-85**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Listado / Gestión Empresarial (Sección 2.3 UI-STD-001: consulta filtrada de bitácora + registro controlado de corridas).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Cabecera + Filtros por equipo/proyecto + Tabla de bitácora).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px` gutter) / Mobile `<768px` 4 cols (`16px` gutter).
- **Densidad:** **Estándar** (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado / Gestión Empresarial (Sección 2.3 UI-STD-001) | Formulario único | El responsable consulta el historial acumulado de horas por equipo antes de registrar una nueva corrida (`RF-085`). |
| **Densidad** | Estándar (`40–48px`) | Compacta | Facilita lectura de códigos VRI-UNSCH, parámetros técnicos y horas en `tabular-nums`. |
| **Selector de Equipo** | `Dropdown` con `filter` (`>15` equipos posibles) | `Select` simple sin búsqueda | Permite buscar rápidamente por código patrimonial o nombre del cromatógrafo/difractómetro/HPC. |
| **Contenedor de Registro** | `Dialog` (`dismissableMask={false}`, `md 560px`) | Ruta dedicada | Mantiene visible el historial de horas del activo mientras se registra la nueva corrida. |
| **Estrategia Móvil (`<768px`)** | Tabla colapsa a tarjetas de sesión experimental | Tabla ancha con scroll forzado | Mejora lectura de observaciones técnicas y parámetros en campo/laboratorio. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & PrimaryCTA | `BreadCrumb` + `Button` (`loading`) | Contextual + 1 CTA Primario (`Registrar Corrida`) | `RF-085` — Orientación y acceso a registro experimental | Sí |
| `CMP-002` | EquipmentFilterBar | `Dropdown` (`filter`) + `InputText` + `FloatLabel` + `Card` | Resumen de horas acumuladas del equipo seleccionado | `RF-085` — Búsqueda de activos de alta gama y filtrado por código VRI | Sí |
| `CMP-003` | ResearchLogDataTable | `DataTable` + `Column` + `Paginator` + `Tag` | StickyHeader + `tabular-nums` en horas y fechas | `RF-085` — Listado cronológico de corridas experimentales y observaciones | Sí |
| `CMP-004` | ExperimentRunDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `InputText` + `InputNumber` + `InputTextarea` | `md 560px` · `closeOnOverlayClick: false` | `RF-085` — Registro de `activo_id`, `codigo_proyecto_vri`, `horas_uso > 0` y `observaciones` | Sí |
| `CMP-005` | LoadingSkeleton & Feedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-085` — Skeleton de 5 filas, Empty State y errores RFC 9457 | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & PrimaryCTA (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & PrimaryCTA
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-085"
  purpose: "Orientación espacial y botón primario único para registrar corrida experimental"
  variant: "Contextual + 1 CTA Primario"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "12 columnas con CTA a la derecha"
    tablet: "8 columnas"
    mobile: "Apilado 1 columna, hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado, contraste >= 4.5:1 y foco visible WCAG 2.2 AA"
  acceptance:
    - "Solo 1 botón primario en la vista"
```

### CMP-002 — EquipmentFilterBar (`Dropdown` + `InputText` + `FloatLabel` + `Card`)
```yaml
component:
  id: CMP-002
  name: EquipmentFilterBar
  ui_library_component: "Dropdown (`filter`) + InputText + FloatLabel + Card"
  traces_rf: "RF-085"
  purpose: "Filtrar por equipo científico de alta gama y proyecto VRI-UNSCH mostrando horas acumuladas"
  variant: "Debounce 300ms + KPI resumido"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Barra horizontal en 12 cols"
    tablet: "Grid 2 columnas en 8 cols"
    mobile: "1 columna apilada, inputs >= 16px"
  accessibility:
    - "FloatLabel asociado y navegación por teclado en Dropdown"
  acceptance:
    - "Actualiza la tabla de bitácora y el total de horas acumuladas al seleccionar equipo"
```

### CMP-003 — ResearchLogDataTable (`DataTable` + `Column` + `Paginator` + `Tag`)
```yaml
component:
  id: CMP-003
  name: ResearchLogDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag"
  traces_rf: "RF-085"
  purpose: "Mostrar corridas experimentales con proyecto VRI, fecha, horas efectivas (tabular-nums) y estado"
  variant: "StickyHeader + Vista Fija + Paginación explícita"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Tabla completa con texto a la izquierda y horas a la derecha"
    tablet: "Scroll horizontal suave"
    mobile: "Tarjetas resumidas de corrida experimental"
  accessibility:
    - "Cabeceras semánticas y contraste >= 4.5:1"
  acceptance:
    - "Muestra datos consistentes para auditoría SUNEDU y cálculo TCO M4"
```

### CMP-004 — ExperimentRunDialog (`Dialog` + `Dropdown` + `InputText` + `InputNumber` + `InputTextarea`)
```yaml
component:
  id: CMP-004
  name: ExperimentRunDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown + InputText + InputNumber + InputTextarea"
  traces_rf: "RF-085"
  purpose: "Registrar nueva corrida experimental validando equipo, código VRI-UNSCH y horas > 0"
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 560px"
    mobile: "Modal 95vw en 1 columna, fuente >= 16px"
  accessibility:
    - "Validación onBlur / onChange tras error ligada por aria-describedby"
    - "Unsaved Changes Guard si isDirty === true"
  acceptance:
    - "Envía POST /api/v1/investigacion/corridas-experimentales con loading anti double-submit"
```

### CMP-005 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-085"
  purpose: "Skeleton inicial de 5 filas, Empty State y Toast de error RFC 9457"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Skeleton Table 5 filas"
    tablet: "Skeleton adaptado"
    mobile: "Skeleton Cards"
  accessibility:
    - "role='status' y Toast persistente en errores"
  acceptance:
    - "CLS < 0.1"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Bitácora con horas en `tabular-nums`, código VRI-UNSCH y estado de calibración.
- **Loading:** `Skeleton` Table con 5 filas (`>1s`).
- **Empty:** `EmptyState`: *"Sin registros de uso experimental para este equipo"* con CTA para registrar primera corrida.
- **Error:** `Toast` persistente (`sticky: true`) o `ErrorScreen` con `correlationId` (RFC 9457) y botón Reintentar.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en observaciones largas; paginación explícita en `DataTable`.
- **Validación de Formularios:** Validar en `onBlur` la primera vez y re-validar en `onChange` solo tras error (`horas_uso > 0`); preservar lo escrito ante fallo de red; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-085` trazado a `CMP-001`..`CMP-005`, sin double-submit.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (colapso a tarjetas).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (contraste `4.5:1`, hit-area `44px`, teclado, `prefers-reduced-motion`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton inicial.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-085`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
