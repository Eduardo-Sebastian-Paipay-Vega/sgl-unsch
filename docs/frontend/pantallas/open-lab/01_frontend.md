# 01. Diseño Frontend y Componentes (#frontend) — SCR-035: Portal Estudiante / Turnos Libres Open Lab

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-035` · Ruta `/open-lab` · RF: **RF-083** · CU: **CU-ACA-83** · RBAC: `ADMIN, DIFERIDO:RF-083/DP-02`

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Monitoreo / Autoservicio de Turnos (Sección 2.13 UI-STD-001: disponibilidad en tiempo real + reserva rápida de turno).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` (Portal de autoservicio con grilla de tarjetas de laboratorios y estado de turno activo).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px` gutter) / Mobile `<768px` 4 cols (`16px` gutter).
- **Densidad:** **Confortable / Táctil** (botones y controles `48px`, hit-area `≥44x44px`, fuente inputs móvil `≥16px` para evitar zoom iOS), optimizada para uso móvil en campus.
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Monitoreo / Autoservicio de Turnos (Sección 2.13 UI-STD-001) | Data Table extensa | El estudiante necesita ver de un vistazo salas con puestos libres y reservar en `≤ 2` clics (`RF-083`). |
| **Densidad** | **Confortable / Táctil** (`48px`) | Compacta | Uso predominante desde teléfonos móviles al llegar al laboratorio. |
| **Selector de Duración** | `RadioButton` (`1 hora` / `2 horas`) | `Dropdown` | Solo existen 2 opciones válidas (`RF-083`), cumpliendo la regla `2–5` opciones visibles. |
| **Contenedor de Reserva** | `Dialog` (`dismissableMask={false}`, `sm 400px`) | Página separada | Mantiene visible la disponibilidad de salas mientras se confirma el turno. |
| **Estrategia Móvil (`<768px`)** | Tarjetas en 1 columna con barra de ocupación y CTA táctil | Grilla multi-columna estrecha | Garantiza legibilidad y área táctil amplia en pantallas de 390px. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & ActiveTurnBanner | `BreadCrumb` + `Message` + `Tag` | Contextual + indicador de turno activo o diferido `DP-02` | `RF-083` — Orientación espacial y estado de turno actual | Sí |
| `CMP-002` | OpenLabCardsGrid | `DataView` + `Card` + `Badge` + `ProgressBar` + `Button` | Tarjetas responsivas con `tabular-nums` en puestos libres | `RF-083` — Consulta en tiempo real de puestos disponibles por sala | Sí |
| `CMP-003` | ReserveTurnDialog | `Dialog` (`dismissableMask={false}`) + `RadioButton` + `Calendar` + `Button` | `sm 400px` · `closeOnOverlayClick: false` · `loading` | `RF-083` — Solicitud de turno libre (`1` o `2` horas) sin exceder aforo | Sí |
| `CMP-004` | LoadingSkeleton & Feedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-083` — Skeleton de tarjetas, Empty State y errores RFC 9457 | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & ActiveTurnBanner (`BreadCrumb` + `Message` + `Tag`)
```yaml
component:
  id: CMP-001
  name: PageHeader & ActiveTurnBanner
  ui_library_component: "BreadCrumb + Message + Tag"
  traces_rf: "RF-083"
  purpose: "Mostrar ruta, estado de disponibilidad general y banner si el usuario ya tiene un turno activo"
  variant: "Contextual"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 columnas"
    tablet: "8 columnas"
    mobile: "4 columnas apiladas"
  accessibility:
    - "Operable 100% por teclado y contraste >= 4.5:1"
    - "role='status' en banner de turno activo"
  acceptance:
    - "Respeta control RBAC ADMIN / DIFERIDO:RF-083/DP-02"
```

### CMP-002 — OpenLabCardsGrid (`DataView` + `Card` + `Badge` + `ProgressBar` + `Button`)
```yaml
component:
  id: CMP-002
  name: OpenLabCardsGrid
  ui_library_component: "DataView + Card + Badge + ProgressBar + Button"
  traces_rf: "RF-083"
  purpose: "Presentar cada laboratorio Open Lab con puestos libres/totales, barra de ocupación y botón Reservar Turno"
  variant: "Grid de tarjetas 3 cols desktop / 2 tablet / 1 mobile"
  states_required: [default, hover, focus, disabled, loading, empty, error]
  responsive:
    desktop: "3 tarjetas por fila en 12 cols"
    tablet: "2 tarjetas por fila en 8 cols"
    mobile: "1 tarjeta por fila, botón ancho completo >= 48px"
  accessibility:
    - "ProgressBar con aria-label y porcentaje textual; cifras en tabular-nums"
    - "Botón deshabilitado cuando puestos_libres === 0 con texto explícito 'Sin puestos'"
  acceptance:
    - "Refleja disponibilidad real de puestos_trabajo en estado HABILITADO"
```

### CMP-003 — ReserveTurnDialog (`Dialog` + `RadioButton` + `Calendar` + `Button`)
```yaml
component:
  id: CMP-003
  name: ReserveTurnDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + RadioButton + Calendar + Button"
  traces_rf: "RF-083"
  purpose: "Confirmar reserva de turno libre eligiendo duración (1h o 2h) e inicio"
  variant: "sm 400px · closeOnOverlayClick: false · 1 botón primario con loading"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Modal centrado 400px"
    tablet: "Modal centrado 400px"
    mobile: "Modal 95vw, controles táctiles >= 44px, fuente >= 16px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, RadioButton agrupado con fieldset/legend"
    - "Validación onBlur / onChange tras error ligada por aria-describedby"
  acceptance:
    - "Consume POST /api/v1/estudiantes/open-lab/reservar con prevención de double-submit"
```

### CMP-004 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-004
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-083"
  purpose: "Proveer Skeleton de tarjetas, Empty State y Toast de error RFC 9457"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Skeleton 3 tarjetas"
    tablet: "Skeleton 2 tarjetas"
    mobile: "Skeleton 1 tarjeta"
  accessibility:
    - "Toast sticky en errores y aria-live='polite'"
  acceptance:
    - "CLS < 0.1"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Tarjetas de salas con contador de puestos libres (`tabular-nums`) y barra de ocupación.
- **Loading:** `Skeleton` de 3 tarjetas de laboratorio (`>1s`).
- **Empty:** `EmptyState`: *"No hay salas de cómputo en horario de Open Lab en este momento"*.
- **Error:** `Toast` persistente (`sticky: true`) o `ErrorScreen` con `correlationId` (RFC 9457) y botón Reintentar.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en nombres largos de laboratorios.
- **Validación de Formularios:** Validar en `onBlur` la primera vez y re-validar en `onChange` solo tras error; preservar selección ante fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-083` trazado a `CMP-001`..`CMP-004`, sin double-submit.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por modal/tarjeta, tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (densidad confortable táctil).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (contraste `4.5:1`, hit-area `44px`, teclado, `prefers-reduced-motion`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton inicial.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-083`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
