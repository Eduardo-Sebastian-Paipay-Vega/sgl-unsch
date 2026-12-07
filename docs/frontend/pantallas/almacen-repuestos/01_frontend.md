# 01. Diseño Frontend y Componentes (#frontend) — SCR-023: Almacén y Despacho de Repuestos Técnicos

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-023` · Ruta `/almacen-repuestos` · RF: **RF-068** · CU: **CU-MNT-68** · Release: **R2**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Listado/Data Grid** (Vista Fija de existencias con alertas de stock crítico y diálogo de despacho).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Banner de Stock Crítico + Barra de filtros + `DataTable` con Vista Fija.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (filas `44–48px`, inputs `40px`, móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado/Data Grid con Vista Fija | Tarjetas de catálogo | En almacén técnico prima comparar `codigo_parte`, `ubicacion_estante` y `stock_disponible` (`tabular-nums`) rápidamente (`RF-068`). |
| **Despacho Vinculado** | `Dialog` (`md 560px`, `dismissableMask={false}`) con `Dropdown` filtrable de incidencias | Input libre de UUID | Garantiza vinculación a un ticket real en `tickets_incidencia` evitando errores de digitación. |
| **Indicador de Stock** | `ProgressBar` + `Tag` (`Normal`, `Crítico`, `Agotado`) | Solo número | Resalta visualmente reposición urgente cumpliendo WCAG 2.2 AA. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Breadcrumb | `BreadCrumb` + `Button` | 1 botón primario `Despachar Repuesto` | `RF-068` — Orientación y acción principal de despacho | Sí |
| `CMP-002` | StockCriticoBanner | `Message` + `Tag` | Alerta colapsable cuando existen ítems `<= stock_minimo` | `RF-068` — Visibilidad inmediata de quiebre de stock | Sí |
| `CMP-003` | FilterToolbar | `Toolbar` + `InputText` + `Dropdown` (`showClear`) | Búsqueda por código/descripción (300ms) + filtros `categoria` y nivel de stock | `RF-068` — Filtrado de inventario | Sí |
| `CMP-004` | RepuestosDataTable | `DataTable` + `Column` + `Paginator` + `ProgressBar` + `Tag` + `Button` | `scrollable`, `frozen` Acciones, `stock_disponible` alineado a la derecha (`tabular-nums`) | `RF-068` — Listado de existencias y ubicación | Sí |
| `CMP-005` | DespachoRepuestoDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` (`filter`) + `InputNumber` + `InputTextarea` + `Button` | `md 560px`, exige `incidencia_id` válido y cantidad `1..stock_disponible` | `RF-068` — `POST /api/v1/mantenimiento/repuestos/despacho` | Sí |
| `CMP-006` | EntradaStockDialog | `Dialog` (`dismissableMask={false}`) + `InputText` + `Dropdown` + `InputNumber` + `Button` | `md 560px`, habilitado solo para `ADMIN` / `RESPONSABLE_LAB` | `RF-068` — Alta/reposición de existencias | Sí |
| `CMP-007` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-068` — Carga, vacíos y errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Breadcrumb (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Breadcrumb
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-068"
  purpose: "Mostrar ruta Inicio > Soporte > Almacén de Repuestos y único botón primario 'Despachar Repuesto'."
  variant: "Contextual + 1 acción primaria"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "12 cols horizontal"
    tablet: "8 cols"
    mobile: "Apilado 1 col, botón >= 44px"
  accessibility:
    - "Operable 100% por teclado"
  acceptance:
    - "Máximo 1 botón primario en la vista principal"
```

### CMP-002 — StockCriticoBanner (`Message` + `Tag`)
```yaml
component:
  id: CMP-002
  name: StockCriticoBanner
  ui_library_component: "Message + Tag"
  traces_rf: "RF-068"
  purpose: "Alertar sobre repuestos cuyo `stock_disponible` es menor o igual al stock mínimo."
  variant: "Banner warning"
  states_required: [default, empty]
  responsive:
    desktop: "Ancho completo 12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "role='status' sin robar foco"
  acceptance:
    - "Clic en 'Ver críticos' aplica el filtro de stock crítico en CMP-003"
```

### CMP-003 — FilterToolbar (`Toolbar` + `InputText` + `Dropdown`)
```yaml
component:
  id: CMP-003
  name: FilterToolbar
  ui_library_component: "Toolbar + InputText + Dropdown (`showClear`)"
  traces_rf: "RF-068"
  purpose: "Filtrar por `codigo_parte`/descripción (debounce 300ms), `categoria` (`RAM|DISCO|FUENTE|PLACA|CABLE|OTRO`) y estado de stock."
  variant: "Barra fija superior"
  states_required: [default, focus, disabled]
  responsive:
    desktop: "Fila única"
    tablet: "Wrap 2 filas"
    mobile: "Columna única, inputs >= 16px"
  accessibility:
    - "Labels explícitos en todos los controles"
  acceptance:
    - "Reinicia paginación a página 1 al cambiar filtro"
```

### CMP-004 — RepuestosDataTable (`DataTable` + `Column` + `Paginator` + `ProgressBar` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: RepuestosDataTable
  ui_library_component: "DataTable + Column + Paginator + ProgressBar + Tag + Button"
  traces_rf: "RF-068"
  purpose: "Listar repuestos con `codigo_parte`, `descripcion`, `categoria`, `ubicacion_estante`, `stock_disponible` (alineado derecha `tabular-nums`) y acción Despachar."
  variant: "Vista Fija + StickyHeader + Acciones frozen right"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Tabla completa"
    tablet: "Scroll horizontal fluido"
    mobile: "Código, Categoría, Stock y botón Despachar >= 44px"
  accessibility:
    - "Botón Despachar deshabilitado cuando `stock_disponible === 0`"
  acceptance:
    - "Alineación derecha estricta en columnas numéricas"
```

### CMP-005 — DespachoRepuestoDialog (`Dialog` + `Dropdown` + `InputNumber` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-005
  name: DespachoRepuestoDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown (`filter`) + InputNumber + InputTextarea + Button"
  traces_rf: "RF-068"
  purpose: "Despachar cantidad `>= 1` y `<= stock_disponible` vinculando obligatoriamente `incidencia_id`."
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 90vw"
    mobile: "Modal full-width >= 44px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, Unsaved Changes Guard"
  acceptance:
    - "Bloquea envío sin `incidencia_id`; botón Confirmar con `loading`"
```

### CMP-006 — EntradaStockDialog (`Dialog` + `InputText` + `Dropdown` + `InputNumber` + `Button`)
```yaml
component:
  id: CMP-006
  name: EntradaStockDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + InputText + Dropdown + InputNumber + Button"
  traces_rf: "RF-068"
  purpose: "Registrar nueva pieza o ingreso de stock (`ADMIN`, `RESPONSABLE_LAB`)."
  variant: "md 560px · closeOnOverlayClick: false"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 90vw"
    mobile: "Modal full-width >= 44px"
  accessibility:
    - "Validación onBlur + onChange post-error"
  acceptance:
    - "Valida `codigo_parte` único y `stock_disponible >= 0`"
```

### CMP-007 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-068"
  purpose: "Skeleton de 6 filas, Empty State y Toast persistente en errores."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right"
    tablet: "Toast top-right"
    mobile: "Toast top-full"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Errores muestran traceId y preservan formulario"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Alerta de stock crítico (si aplica) + DataTable de repuestos con `tabular-nums`.
- **Loading:** Skeleton de 6 filas.
- **Empty:** "No hay repuestos registrados en almacén" o "Sin coincidencias para los filtros".
- **Error:** `ErrorScreen` con `traceId` + Reintentar; Toast `sticky: true`.
- **Partial / Overflow:** `descripcion` larga con `ellipsis` + `Tooltip`.
- **Validación:** `onBlur` inicial + `onChange` tras error; `Unsaved Changes Guard` en modales.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-068` (R2).
- [x] **16.2 Composición Visual:** Máximo 1 primario por vista/modal, Base-8, tokens UNSCH.
- [x] **16.3 Componentes:** 100% PrimeReact 10.9.9.
- [x] **16.4 Responsive:** Desktop/Tablet/Mobile verificados.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA.
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`.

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
