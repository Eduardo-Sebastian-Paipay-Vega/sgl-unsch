# 01. Diseño Frontend y Componentes (#frontend) — SCR-007: Inventario General de Activos TI e Instrumental

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-007` · Ruta `/activos` · RF: **RF-016, RF-017** · CU: **CU-ACT-16, CU-ACT-17**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Listado / Data Grid (Vista Fija Enterprise).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Patrón **Vista Fija** (Header + Barra de Filtros + Cabecera de Tabla + Paginador siempre visibles en el viewport; scroll vertical confinado exclusivamente al cuerpo de filas).
- **Escala Espacial:** Base-8 (`4px` / `8px` / `16px` / `24px` / `32px` / `48px`).
- **Grid Responsivo:** Desktop `≥1280px` (12 cols, gutter `24px`) · Tablet `768–1279px` (8 cols, gutter `16px`) · Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** **Compacta** (filas de tabla `32–36px`, inputs de filtro `32px` en escritorio para maximizar registros visibles por pantalla ante alto volumen `>10,000` activos; en móvil `<768px`, inputs `≥44px` y `font-size ≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`styled`, `unsch-lara.css`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado / Data Grid con Vista Fija | Listado en tarjetas o página con scroll global | Inventario institucional de >10,000 activos (`RF-016`, `RF-017`, `p95 ≤ 2s`); la Vista Fija mantiene filtros, cabecera y paginador anclados mientras el operador audita filas. |
| **Densidad** | **Compacta** (`32–36px` filas, `32px` inputs en desktop) | Estándar (`44–48px`) o Confortable (`56px+`) | Alto volumen tabular de consulta y comparación rápida de 3 ejes de estado por fila; duplica la densidad útil en monitores de escritorio sin perder legibilidad. |
| **Paginación** | Paginación explícita en servidor (`Paginator`) | Infinite Scroll | Exigencia de `UI-STD-001` §3 para tablas administrativas: permite saltar a páginas, auditar totales y mantener URL sincronizada sin degradar memoria DOM. |
| **Contexto de navegación** | Resaltado de última fila abierta (`/resaltar-fila-abierta`) | Pérdida de posición al volver de detalle | Evita que el usuario pierda la referencia visual al regresar desde `/activos/[id]` o `/activos/[id]/editar`. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props Clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeaderAndActions | `BreadCrumb` + `Toolbar` + `Button` + `SplitButton` | 1 CTA Primario (`+ Nuevo Activo` para `ADMIN`/`RESPONSABLE_LAB`) + secundarios (`Importar`, `Exportar`) | **RF-016, RF-017** — Orientación y accesos rápidos según RBAC | Sí |
| `CMP-002` | MulticriteriaFilterBar | `InputText` + `Dropdown` (`filter`) + `MultiSelect` + `Button` | Debounce `300ms` en `q`; filtros por `laboratorio_id`, `categoria`, `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial` + chips activos | **RF-016, RF-017** — Búsqueda multicriterio y filtrado jerárquico sin perder contexto | Sí |
| `CMP-003` | AssetsEnterpriseTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Tooltip` | `scrollable`, `scrollHeight="flex"`, `lazy`, `frozen` en acciones a la derecha, `tabular-nums`, resaltado de fila abierta | **RF-016, RF-017** — Grilla de alto rendimiento con 3 ejes de estado y paginación servidor | Sí |
| `CMP-004` | BulkAndRowActions | `ContextMenu` + `Toolbar` (Bulk Action Bar) + `Button` | Barra contextual al seleccionar `≥1` fila + menú por fila (`Ver Ficha`, `Editar`, `Ver QR`) condicionado por RBAC | **RF-016, RF-017** — Acciones rápidas sobre selección y por fila | Sí |
| `CMP-005` | InventoryStatesFeedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | Skeleton de 10 filas + Empty dual (`no-results` vs `first-use`) + Error con `traceId` y Reintentar | **RF-016, RF-017** — Los 5 UI States completos | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeaderAndActions (`BreadCrumb` + `Toolbar` + `Button` + `SplitButton`)
```yaml
component:
  id: CMP-001
  name: PageHeaderAndActions
  ui_library_component: "BreadCrumb + Toolbar + Button + SplitButton"
  traces_rf: "RF-016, RF-017"
  purpose: "Mostrar ruta jerárquica y acciones globales del inventario filtradas por rol RBAC"
  variant: "1 Primary CTA (+ Nuevo Activo) + acciones secundarias (Importar, Exportar)"
  props:
    primary_btn: "label='Nuevo Activo' icon='pi pi-plus' visible={canCreate}"
    export_btn: "Button severity='secondary' outlined icon='pi pi-download' loading={isExporting}"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "BreadCrumb + Toolbar en una fila (12 cols)"
    tablet: "Wrap controlado en 8 cols"
    mobile: "Botones apilados o agrupados en SplitButton, hit-area >= 44px"
  accessibility:
    - "aria-label en todos los icon-buttons y breadcrumb con aria-current='page'"
  acceptance:
    - "Solo ADMIN y RESPONSABLE_LAB visualizan + Nuevo Activo e Importar"
    - "Exportar previene double-submit con loading={isExporting}"
```

### CMP-002 — MulticriteriaFilterBar (`InputText` + `Dropdown` + `MultiSelect` + `Button`)
```yaml
component:
  id: CMP-002
  name: MulticriteriaFilterBar
  ui_library_component: "InputText + Dropdown (filter) + MultiSelect + Button"
  traces_rf: "RF-016, RF-017"
  purpose: "Filtrar activos por texto libre (código, SBN, marca, modelo, serie) y taxonomía/ejes"
  variant: "Barra fija superior · debounce 300ms · botón Limpiar filtros"
  props:
    search_input: "InputText placeholder='Buscar código, serie, marca o modelo...' className='h-8'"
    lab_dropdown: "Dropdown filter showClear optionLabel='nombre_lab' optionValue='id'"
    categoria_select: "MultiSelect display='chip' maxSelectedLabels={2}"
    ejes_selects: "Dropdown showClear para condicion_tecnica, disponibilidad, situacion_patrimonial"
  states_required: [default, hover, focus, active_filters, disabled]
  responsive:
    desktop: "Fila compacta de filtros en 12 cols con wrap limpio"
    tablet: "Grid de 2 filas en 8 cols"
    mobile: "Panel colapsable (Accordion) con inputs >= 44px y font-size >= 16px"
  accessibility:
    - "Labels asociados a cada control y foco visible 2-3px"
  acceptance:
    - "Al cambiar cualquier filtro, reinicia page=1 manteniendo ordenamiento y actualiza query string"
    - "Permite limpiar todos los filtros con 1 clic"
```

### CMP-003 — AssetsEnterpriseTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Tooltip`)
```yaml
component:
  id: CMP-003
  name: AssetsEnterpriseTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Tooltip"
  traces_rf: "RF-016, RF-017"
  purpose: "Listar activos con Vista Fija, alineación estricta, 3 ejes de estado y paginación servidor"
  variant: "Compacta (32-36px) · scrollable · scrollHeight='flex' · lazy · frozen right actions"
  props:
    datatable: "lazy={true} scrollable={true} scrollHeight='flex' size='small' dataKey='id' selectionMode='checkbox' rowClassName={highlightLastOpenedRow}"
    columns_align: "Texto/Códigos a la izquierda; puesto/fechas con tabular-nums; acciones frozen alignFrozen='right'"
    tags_3_ejes: "Tag para condicion_tecnica, disponibilidad y situacion_patrimonial"
    paginator: "rows={25} rowsPerPageOptions={[25,50,100]} totalRecords={total}"
  states_required: [ideal, loading, empty, error, partial_overflow]
  responsive:
    desktop: "Todas las columnas visibles con scroll vertical confinado al tbody"
    tablet: "Scroll horizontal fluido manteniendo columna de acciones frozen"
    mobile: "Oculta columnas accesorias o muestra vista tarjeta expandible por activo"
  accessibility:
    - "Navegación por teclado en filas y botones de acción con aria-label específico ('Ver ficha de [codigo]')"
  acceptance:
    - "Cabecera y Paginator permanecen siempre visibles en el viewport (Vista Fija)"
    - "Resalta visualmente la última fila abierta al regresar de /activos/[id]"
```

### CMP-004 — BulkAndRowActions (`ContextMenu` + `Toolbar` + `Button`)
```yaml
component:
  id: CMP-004
  name: BulkAndRowActions
  ui_library_component: "ContextMenu + Toolbar + Button"
  traces_rf: "RF-016, RF-017"
  purpose: "Ejecutar acciones por fila (Ver Ficha, Editar, Ver QR) o sobre selección múltiple"
  variant: "Bulk Action Bar condicional (selection.length >= 1) + ContextMenu"
  props:
    row_actions: "Ver ficha (/activos/[id]), Editar (/activos/[id]/editar solo ADMIN/RESPONSABLE_LAB), Imprimir QR"
    bulk_bar: "Muestra contador '{N} seleccionados' y acción 'Exportar seleccionados'"
  states_required: [hidden, visible, disabled]
  responsive:
    desktop: "Columna frozen derecha con Icon Buttons + ContextMenu"
    tablet: "Columna frozen derecha"
    mobile: "Botón de menú contextual con hit-area >= 44px"
  accessibility:
    - "aria-label obligatorio en cada Icon Button; cierre de ContextMenu con Esc"
  acceptance:
    - "Oculta o deshabilita acción Editar para TECNICO y RESPONSABLE_FACULTAD"
```

### CMP-005 — InventoryStatesFeedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: InventoryStatesFeedback
  ui_library_component: "Skeleton + Toast + Message"
  traces_rf: "RF-016, RF-017"
  purpose: "Cubrir estados Loading, Empty dual y Error con recuperación"
  variant: "Skeleton Table 10 filas + Empty dual + Toast sticky en error"
  props:
    toast: "sticky={true} en errores de API/exportación; life={4500} en éxito"
  states_required: [loading, empty_no_results, empty_first_use, error]
  responsive:
    desktop: "Centrado en el contenedor de tabla sin romper Vista Fija"
    tablet: "Centrado en 8 cols"
    mobile: "Ancho completo con botón táctil >= 44px"
  accessibility:
    - "Anuncio aria-live='polite' al cambiar cantidad de resultados o producirse error"
  acceptance:
    - "Distingue Empty 'no-results' (Limpiar filtros) de 'first-use' (+ Nuevo Activo si tiene permiso)"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Grilla con filas de `32–36px`, `tabular-nums` en códigos/fechas, 3 `Tag` de estado independientes y paginador activo.
- **Loading:** `Skeleton` de 10 filas replicando exactamente las columnas de `CMP-003` (`CLS < 0.1`).
- **Empty:** Dual:
  1. `no-results`: *"No se encontraron activos para los filtros aplicados"* + botón **"Limpiar filtros"**.
  2. `first-use`: *"Aún no hay activos registrados en tu ámbito"* + botón **"+ Nuevo Activo"** (visible solo para `ADMIN`/`RESPONSABLE_LAB`).
- **Error:** `Message` / pantalla de error con código HTTP, `traceId` y botón **"Reintentar consulta"**, más `Toast` `sticky: true` si falla una exportación.
- **Partial / Overflow:** Textos largos de `nombre_lab` o `modelo` truncados con `ellipsis` + `Tooltip` de PrimeReact; paginación explícita en servidor (`25 / 50 / 100` filas).
- **Validación de Filtros:** Validar formato de búsqueda/UUID sin bloquear escritura; preservar filtros en URL (`searchParams`) ante errores de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** `RF-016` y `RF-017` trazados a `CMP-001..CMP-005`, paginación servidor `>10,000` activos, 3 ejes de estado.
- [x] **16.2 Composición Visual:** 1 CTA primario (`+ Nuevo Activo`), Base-8, Vista Fija, densidad Compacta justificada.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`DataTable`, `Column`, `Paginator`, `Toolbar`, `Dropdown`, `MultiSelect`, `Tag`, `ContextMenu`, `Skeleton`, `Toast`, `Message`).
- [x] **16.4 Responsive:** Desktop `≥1280px`, Tablet `768px`, Mobile `<768px` (scroll horizontal fluido / tarjetas + filtros en `Accordion`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`aria-label` en icon buttons, `tabular-nums`, teclado completo, contraste `4.5:1`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, debounce `300ms`, `lazy` pagination.

| Dimensión | Peso | Puntaje | Evidencia Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | **20** | `RF-016`, `RF-017`, 3 ejes canónicos, RBAC por rol y ámbito |
| Usabilidad y flujo | 15 | **15** | Vista Fija + `/resaltar-fila-abierta` + Empty dual |
| Jerarquía y composición | 15 | **15** | Densidad Compacta, acciones `frozen` a la derecha, 1 CTA primario |
| Accesibilidad (WCAG 2.2 AA) | 15 | **15** | Icon buttons etiquetados, teclado en grilla y filtros |
| Consistencia de componentes | 10 | **10** | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | **10** | Adaptación explícita Desktop / Tablet / Mobile |
| Rendimiento percibido | 10 | **10** | Debounce `300ms`, `lazy` server-side, Skeleton 10 filas |
| Documentación y mantenibilidad | 5 | **5** | Fichas YAML completas y trazabilidad a `003_activos.sql` |
| **Total** | **100** | **100** | **Sin bloqueos críticos** |
