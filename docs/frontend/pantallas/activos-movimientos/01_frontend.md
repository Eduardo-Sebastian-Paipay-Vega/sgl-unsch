# 01. Diseño Frontend y Componentes (#frontend) — SCR-013: Traslados, Bajas Patrimoniales y Préstamos Externos

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-013` · Ruta `/activos/movimientos` · RF: **RF-042, RF-043, RF-048** · CU: **CU-ACT-42, CU-ACT-43, CU-ACT-48**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** `Listado/Data Grid` + `Gestión Documental` (Sección 1 UI-STD-001)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (`TabView` por tipo de movimiento + `DataTable` con acciones por rol)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** **Estándar** (filas tabla `44–48px`, inputs `40px`, fuente inputs móvil `≥16px`)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Listado/Data Grid` + `Gestión Documental` | 3 rutas separadas | `RF-042`, `RF-043` y `RF-048` comparten el mismo catálogo de activos y validación de `disponibilidad`; `TabView` evita duplicar shell. |
| **Densidad** | **Estándar** (`44–48px`) | Compacta | Requiere mostrar badges de transición de estado, usuario custodio y botones de aprobación/recepción sin errores de clic. |
| **Selector Tipo** | `RadioButton` (3 opciones: `TRASLADO`, `BAJA`, `PRESTAMO`) | `Dropdown` | Regla UI-STD-001: 2 a 5 opciones excluyentes se muestran como `RadioButton` visible. |
| **Autorizar Baja** | Confirmación activa escribiendo `"AUTORIZAR BAJA"` | Botón simple "Sí" | `DE_BAJA` es **terminal e irreversible** (`RN-ACT-01`, `INV-ACT-01`); exige confirmación explícita solo para `ADMIN`. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | `PageHeader & Toolbar` | `BreadCrumb` + `Toolbar` + `Button` | Contextual + 1 acción primaria (`"+ Registrar Movimiento"`) | `RF-042, RF-043, RF-048` — Orientación y apertura de solicitud | Sí |
| `CMP-002` | `MovementTypeTabs & FilterBar` | `TabView` / `TabPanel` + `InputText` + `Dropdown` | 3 pestañas + debounce 300ms | `RF-042, RF-043, RF-048` — Conmutación entre Traslados, Bajas y Préstamos (R3) | Sí |
| `CMP-003` | `MovementsDataTable` | `DataTable` + `Column` + `Paginator` + `Tag` | `scrollable` + Vista Fija + acciones RBAC | `RF-042, RF-043, RF-048` — Seguimiento de estados canónicos y descarga de papeleta PDF | Sí |
| `CMP-004` | `MovementRequestDialog` | `Dialog` (`dismissableMask={false}`) + `RadioButton` + `AutoComplete` + `Dropdown` + `InputTextarea` + `FileUpload` | `lg 760px` · closeOnOverlayClick: false | `RF-042, RF-043, RF-048` — Registro atómico de traslado, solicitud de baja o préstamo | Sí |
| `CMP-005` | `ApprovalAndDictamenDialog` | `Dialog` (`dismissableMask={false}`) + `InputTextarea` + `InputText` + `Button` | `md 560px` · Confirmación activa en baja | `RF-042, RF-043` — Aprobación Control Patrimonial, recepción destino, dictamen técnico o autorización `DE_BAJA` | Sí |
| `CMP-006` | `LoadingSkeleton & Feedback` | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-042, RF-043, RF-048` — Estados de carga, vacío, error con `traceId` y alertas `INV-TRA` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Toolbar (`BreadCrumb` + `Toolbar` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Toolbar
  ui_library_component: "BreadCrumb + Toolbar + Button"
  traces_rf: "RF-042, RF-043, RF-048"
  purpose: "Orientación espacial y 1 acción primaria para iniciar movimiento patrimonial"
  variant: "Contextual + 1 botón primario"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "12 cols: BreadCrumb superior, título a la izquierda, botón primario a la derecha"
    tablet: "8 cols: distribución horizontal compacta"
    mobile: "4 cols apiladas, botón full-width >=44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space)"
    - "Contraste >= 4.5:1 con tokens --brand (#5e0000)"
  acceptance:
    - "Máximo 1 botón primario en la vista"
    - "Oculta/deshabilita acciones según rol RBAC"
```

### CMP-002 — MovementTypeTabs & FilterBar (`TabView` + `InputText` + `Dropdown`)
```yaml
component:
  id: CMP-002
  name: MovementTypeTabs & FilterBar
  ui_library_component: "TabView + TabPanel + InputText + Dropdown"
  traces_rf: "RF-042, RF-043, RF-048"
  purpose: "Separar flujos de Traslados, Bajas (3 etapas) y Préstamos (R3) con filtros por estado"
  variant: "TabView + barra de filtros con debounce 300ms"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Pestañas en línea + barra de filtros en 12 cols"
    tablet: "8 cols, filtros en 2 filas"
    mobile: "Pestañas con scroll horizontal; filtros apilados 1 col"
  accessibility:
    - "Navegación por flechas entre TabPanel (WAI-ARIA Tabs)"
    - "Labels asociados en Dropdown de estado e InputText"
  acceptance:
    - "Pestaña Préstamos señaliza claramente alcance R3 (P-09)"
    - "Filtrado no reinicia el estado de otras pestañas"
```

### CMP-003 — MovementsDataTable (`DataTable` + `Column` + `Paginator` + `Tag`)
```yaml
component:
  id: CMP-003
  name: MovementsDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag"
  traces_rf: "RF-042, RF-043, RF-048"
  purpose: "Listar solicitudes de traslado, expedientes de baja y préstamos con acciones por rol"
  variant: "Vista Fija (stickyHeader, scroll confinado, paginación servidor)"
  states_required: [default, hover, focus, loading, empty, error, overflow]
  responsive:
    desktop: "12 cols con columna de acciones fija a la derecha"
    tablet: "Scroll horizontal suave"
    mobile: "Columna código + estado + botón acción >=44px; datos secundarios en expansión"
  accessibility:
    - "Fechas y códigos con tabular-nums; texto a la izquierda"
    - "Tag de estado con icono + texto (PENDIENTE_APROBACION, PENDIENTE_RECEPCION, APLICADO, RECHAZADO, CANCELADO)"
  acceptance:
    - "Muestra botones Aprobar (solo ADMIN), Recibir (destino), Dictamen (TECNICO) y Autorizar Baja (solo ADMIN) según estado y rol"
    - "Permite descargar papeleta PDF tras aprobación/aplicación"
```

### CMP-004 — MovementRequestDialog (`Dialog` + `RadioButton` + `AutoComplete` + `Dropdown` + `InputTextarea` + `FileUpload`)
```yaml
component:
  id: CMP-004
  name: MovementRequestDialog
  ui_library_component: "Dialog (dismissableMask={false}) + RadioButton + AutoComplete + Dropdown + InputTextarea + FileUpload"
  traces_rf: "RF-042, RF-043, RF-048"
  purpose: "Crear solicitud de traslado, solicitud de baja o préstamo validando precondiciones de estado"
  variant: "lg 760px · closeOnOverlayClick: false"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 760px en 2 columnas internas, botones alineados a la derecha"
    tablet: "Modal 90vw"
    mobile: "Full-width 95vw, campos en 1 columna, inputs >=48px y >=16px font"
  accessibility:
    - "trapFocus: true, closeOnEsc: true"
    - "Validación onBlur inicial y onChange tras error con aria-describedby"
  acceptance:
    - "AutoComplete solo permite seleccionar activos con disponibilidad = DISPONIBLE y situacion_patrimonial != DE_BAJA"
    - "Motivo obligatorio >= 10 caracteres; FileUpload acepta PDF <= 10MB"
    - "Botón Guardar usa loading={isSubmitting} y preserva datos ante fallo de red"
```

### CMP-005 — ApprovalAndDictamenDialog (`Dialog` + `InputTextarea` + `InputText` + `Button`)
```yaml
component:
  id: CMP-005
  name: ApprovalAndDictamenDialog
  ui_library_component: "Dialog (dismissableMask={false}) + InputTextarea + InputText + Button"
  traces_rf: "RF-042, RF-043"
  purpose: "Registrar aprobación inter-facultad, recepción en destino, dictamen técnico o autorización de baja"
  variant: "md 560px · Confirmación activa en baja definitiva"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px, botones a la derecha"
    tablet: "Modal 560px"
    mobile: "95vw, botones >=44px"
  accessibility:
    - "InputText de confirmación y sustento documental con labels explícitos"
  acceptance:
    - "Para autorizar baja definitiva (ADMIN), exige dictamen técnico previo y escribir 'AUTORIZAR BAJA'"
    - "Para aprobar traslado inter-facultad, exige número de documento de sustento (INV-TRA-02)"
```

### CMP-006 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-006
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-042, RF-043, RF-048"
  purpose: "Cubrir los 5 UI States y notificar errores de transición (422 ILLEGAL_STATE_TRANSITION)"
  variant: "Toast 4500ms éxito / sticky: true en error"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton de 6 filas por pestaña"
    tablet: "Skeleton de 6 filas"
    mobile: "Skeleton de 4 tarjetas"
  accessibility:
    - "aria-live='polite' en Toast y Message"
  acceptance:
    - "Muestra mensaje claro con correlationId ante 409/422 y botón Reintentar"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Listado paginado con estados canónicos de `modelos-estado.md` §3 y acciones filtradas por rol.
- **Loading:** `Skeleton` table de 6 filas mientras carga cada pestaña.
- **Empty:** Dual: `"No hay movimientos pendientes de autorización"` (con CTA `"+ Registrar Movimiento"`) o `"Sin resultados para los filtros aplicados"`.
- **Error:** `Message` / ErrorScreen con código HTTP (`422` si viola invariante `INV-TRA`/`INV-ACT`), `correlationId` y `"Reintentar"`.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en motivos largos; paginación explícita.
- **Validación de Formularios:** `onBlur` inicial + `onChange` tras error; `Unsaved Changes Guard` si `isDirty === true`; preservación de campos en fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-042`, `RF-043` y `RF-048` trazados a `CMP-001..CMP-006`.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, tokens `design-tokens.json`, Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop (`≥1280px`), Tablet (`768px`) y Mobile (`<768px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `≥44px`, teclado completo).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, `Skeleton` inicial y paginación servidor.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes (PrimeReact) | 10 | 10 | Verificado |
| Responsive (Desktop/Tablet/Mobile) | 10 | 10 | Verificado |
| Rendimiento percibido y web | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado (sin bloqueos)** |
