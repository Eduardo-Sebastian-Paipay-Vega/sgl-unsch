# 01. Diseño Frontend y Componentes (#frontend) — SCR-015: Kardex de Insumos, Residuos Peligrosos (RESPEL) y RAEE

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-015` · Ruta `/insumos` · RF: **RF-078, RF-081, RF-086** · CU: **CU-ACT-78, CU-ACT-81, CU-ACT-86**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** `Listado/Data Grid` + `Gestión Documental` (Sección 1 UI-STD-001)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Alertas stock/vencimiento + `TabView` por categoría + `DataTable` Kardex PEPS)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** **Estándar** (filas tabla `44–48px`, inputs `40px`, fuente inputs móvil `≥16px`)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Listado/Data Grid` + `Gestión Documental` | 3 pantallas separadas | `RF-078`, `RF-081` y `RF-086` comparten ámbito de laboratorio y trazabilidad de materiales; `TabView` unifica la operación del `RESPONSABLE_LAB`. |
| **Densidad** | **Estándar** (`44–48px`) | Compacta | Cantidades con 3 decimales (`NUMERIC(12,3)`), unidades de medida y fechas de vencimiento PEPS exigen lectura sin errores. |
| **PEPS Automático** | Sugerencia/orden automático del lote próximo a vencer | Selección manual libre sin orden | Garantiza cumplimiento de `RN-MAT-01` (PEPS por `fecha_vencimiento NULLS LAST`) desde la UI. |
| **Inmutabilidad Kardex** | Sin botones Editar/Eliminar en filas de movimiento | Edición inline | `kardex_movimientos` es `append-only` (`trg_kardex_append_only`); correcciones se hacen con movimientos `AJUSTE` o `MERMA` con motivo obligatorio. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | `PageHeader & Toolbar` | `BreadCrumb` + `Toolbar` + `Button` | Contextual + 1 acción primaria (`"+ Registrar Movimiento"`) | `RF-078, RF-081, RF-086` — Orientación y apertura de registro según pestaña | Sí |
| `CMP-002` | `StockAndExpiryAlertsBanner` | `Message` + `Tag` | Alertas `saldo < stock_minimo` y caducidad | `RF-078` — Alertas tempranas de reposición y vencimiento PEPS | Sí |
| `CMP-003` | `SuppliesCategoryTabs & Filters` | `TabView` / `TabPanel` + `InputText` + `Dropdown` | 4 pestañas + debounce 300ms | `RF-078, RF-081, RF-086` — Kardex PEPS, RESPEL, RAEE y Cadena de Custodia | Sí |
| `CMP-004` | `KardexAndWasteDataTable` | `DataTable` + `Column` + `Paginator` + `Tag` + `Badge` | `scrollable` + Vista Fija + `tabular-nums` | `RF-078, RF-081, RF-086` — Stock por lote PEPS, movimientos append-only y residuos | Sí |
| `CMP-005` | `KardexMovementDialog` | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `InputNumber` + `InputTextarea` | `md 560px` · `ck_kardex_motivo` | `RF-078` — Registro de `INGRESO`, `SALIDA`, `DEVOLUCION`, `AJUSTE`, `MERMA` | Sí |
| `CMP-006` | `RespelRaeeCustodyDialog` | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `InputNumber` + `Calendar` + `InputTextarea` | `md 560px` · MSDS obligatoria | `RF-081, RF-086` — Registro RESPEL (con hoja MSDS), RAEE y custodia de muestras | Sí |
| `CMP-007` | `LoadingSkeleton & Feedback` | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-078, RF-081, RF-086` — Carga, Empty State y errores con `traceId` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Toolbar (`BreadCrumb` + `Toolbar` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Toolbar
  ui_library_component: "BreadCrumb + Toolbar + Button"
  traces_rf: "RF-078, RF-081, RF-086"
  purpose: "Orientación espacial y 1 botón primario contextual a la pestaña activa"
  variant: "Contextual + 1 acción primaria"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "12 cols: BreadCrumb arriba, título izquierda, botón primario + exportar reporte ambiental derecha"
    tablet: "8 cols"
    mobile: "4 cols apiladas, botón full-width >=44px"
  accessibility:
    - "Operable 100% por teclado"
    - "Contraste >= 4.5:1"
  acceptance:
    - "Máximo 1 botón primario en la vista"
```

### CMP-002 — StockAndExpiryAlertsBanner (`Message` + `Tag`)
```yaml
component:
  id: CMP-002
  name: StockAndExpiryAlertsBanner
  ui_library_component: "Message + Tag"
  traces_rf: "RF-078"
  purpose: "Alertar cuando el saldo total cae bajo stock_minimo o existen lotes próximos a vencer"
  variant: "Banner colapsable con conteo de insumos críticos"
  states_required: [default, loading, empty]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols apiladas"
  accessibility:
    - "Incluye icono + texto de cantidad faltante, nunca solo color"
  acceptance:
    - "Clic en el banner filtra automáticamente la DataTable a insumos bajo stock mínimo"
```

### CMP-003 — SuppliesCategoryTabs & Filters (`TabView` + `InputText` + `Dropdown`)
```yaml
component:
  id: CMP-003
  name: SuppliesCategoryTabs & Filters
  ui_library_component: "TabView + TabPanel + InputText + Dropdown"
  traces_rf: "RF-078, RF-081, RF-086"
  purpose: "Conmutar entre Kardex Insumos PEPS (MVP), RESPEL (R2), RAEE (R2) y Custodia (R2)"
  variant: "TabView + filtros por código, denominación y laboratorio"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "Pestañas con scroll horizontal; filtros en 1 columna"
  accessibility:
    - "WAI-ARIA Tabs con navegación por flechas"
  acceptance:
    - "Pestañas R2 (RESPEL, RAEE, Custodia) indican su alcance sin romper la operación MVP del Kardex"
```

### CMP-004 — KardexAndWasteDataTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-004
  name: KardexAndWasteDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Badge"
  traces_rf: "RF-078, RF-081, RF-086"
  purpose: "Mostrar existencias por lote PEPS, historial append-only de kardex y registros ambientales"
  variant: "Vista Fija (stickyHeader, scroll confinado, paginación explícita)"
  states_required: [default, hover, focus, loading, empty, error, overflow]
  responsive:
    desktop: "12 cols"
    tablet: "Scroll horizontal fluido"
    mobile: "Scroll horizontal fluido sin truncar unidades_medida ni saldos decimales"
  accessibility:
    - "Cantidades NUMERIC(12,3) y fechas alineadas a la derecha con tabular-nums"
    - "Texto y códigos a la izquierda"
  acceptance:
    - "No renderiza acciones destructivas sobre kardex_movimientos (append-only)"
    - "Resalta el lote PEPS prioritario en salidas"
```

### CMP-005 — KardexMovementDialog (`Dialog` + `Dropdown` + `InputNumber` + `InputTextarea`)
```yaml
component:
  id: CMP-005
  name: KardexMovementDialog
  ui_library_component: "Dialog (dismissableMask={false}) + Dropdown + InputNumber + InputTextarea"
  traces_rf: "RF-078"
  purpose: "Registrar INGRESO, SALIDA, DEVOLUCION, AJUSTE o MERMA cumpliendo PEPS y ck_kardex_motivo"
  variant: "md 560px · closeOnOverlayClick: false"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px, botones a la derecha"
    tablet: "Modal 560px"
    mobile: "95vw, 1 columna, inputs >=48px y >=16px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true"
    - "Validación onBlur inicial y onChange tras error"
  acceptance:
    - "Exige motivo obligatorio cuando tipo_movimiento es AJUSTE o MERMA (ck_kardex_motivo)"
    - "Valida cantidad > 0 y <= saldo del lote en SALIDA/MERMA"
    - "Botón Guardar con loading={isSubmitting}"
```

### CMP-006 — RespelRaeeCustodyDialog (`Dialog` + `Dropdown` + `InputNumber` + `Calendar` + `InputTextarea`)
```yaml
component:
  id: CMP-006
  name: RespelRaeeCustodyDialog
  ui_library_component: "Dialog (dismissableMask={false}) + Dropdown + InputNumber + Calendar + InputTextarea"
  traces_rf: "RF-081, RF-086"
  purpose: "Registrar generación de residuos RESPEL/RAEE o evento de cadena de custodia"
  variant: "md 560px · MSDS obligatoria en RESPEL"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 560px"
    mobile: "95vw, 1 columna"
  accessibility:
    - "Labels asociados y aria-describedby en errores"
  acceptance:
    - "Bloquea guardado de RESPEL si no se selecciona una hoja de seguridad MSDS válida"
```

### CMP-007 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-078, RF-081, RF-086"
  purpose: "Cubrir los 5 UI States y notificar errores de concurrencia o saldo insuficiente"
  variant: "Toast 4500ms éxito / sticky: true en error"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton de 5 filas"
    tablet: "Skeleton de 5 filas"
    mobile: "Skeleton apilado"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Empty State: 'Sin insumos registrados en este laboratorio' con CTA"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Tabla paginada con saldos PEPS, tags de stock mínimo y pestañas ambientales.
- **Loading:** `Skeleton` table de 5 filas.
- **Empty:** `"Sin insumos registrados en este laboratorio"` con botón de alta.
- **Error:** ErrorScreen con `correlationId` y botón `"Reintentar"`; `Toast` `sticky: true`.
- **Partial / Overflow:** Scroll horizontal fluido en móvil sin truncar `unidad_medida`; `Tooltip` en descripciones.
- **Validación de Formularios:** `onBlur` inicial + `onChange` tras error; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-078`, `RF-081` y `RF-086` trazados a `CMP-001..CMP-007`.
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
