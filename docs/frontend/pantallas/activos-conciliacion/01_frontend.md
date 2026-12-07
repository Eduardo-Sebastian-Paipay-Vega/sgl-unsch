# 01. Diseño Frontend y Componentes (#frontend) — SCR-012: Reconciliación Patrimonial Institucional (Directiva MEF)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-012` · Ruta `/activos/conciliacion` · RF: **RF-069, RF-049** · CU: **CU-INV-69, CU-INV-49**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** `Reportes/Analítica` + `Listado/Data Grid` (Sección 1 UI-STD-001)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Bento KPIs de balance superior + `DataTable` de discrepancias con scroll confinado)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** **Estándar** (filas tabla `44–48px`, inputs `40px`, fuente inputs móvil `≥16px` para evitar zoom iOS Safari)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Reportes/Analítica` + `Listado/Data Grid` | Formulario extenso único | `RF-069` exige comparar métricas contables vs. físicas antes de auditar discrepancias fila por fila. |
| **Densidad** | **Estándar** (`44–48px`) | Compacta / Confortable | Códigos patrimoniales SBN de 12 dígitos (`CHAR(12)`) y montos requieren `tabular-nums` y aire visual sin fatiga. |
| **Confirmación Acta** | Confirmación activa escribiendo `"SUSCRIBIR"` | Simple clic en Guardar | `conciliaciones_patrimoniales` es **inmutable** al pasar a `SUSCRITA` (`RN-PAT-02`); evita cierres accidentales irreversibles. |
| **Filtro de Estado** | `SelectButton` de 5 estados | `Dropdown` oculto | Permite conmutar en 1 clic entre `TODOS`, `CONCILIADO`, `FALTANTE`, `SOBRANTE`, `DESUBICADO` (`Click Depth ≤ 1`). |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | `PageHeader & Toolbar` | `BreadCrumb` + `Toolbar` + `Button` | Contextual + 1 acción primaria (`"Generar Acta MEF"`) | `RF-069` — Orientación y generación/cierre de conciliación | Sí |
| `CMP-002` | `PeriodAndScopeBar` | `Dropdown` (`filter`) + `SelectButton` | Período fiscal + sala + estado | `RF-069, RF-049` — Filtrado por `ejercicio_fiscal`, `laboratorio_id` y discrepancia | Sí |
| `CMP-003` | `PatrimonialBalanceCards` | `Card` + `ProgressBar` + `Tag` | 4 Bento KPIs + `invertTrendColors` | `RF-069` — Total Registrados, Verificados, Faltantes, Sobrantes y estado `BORRADOR/SUSCRITA` | Sí |
| `CMP-004` | `DiscrepanciesDataTable` | `DataTable` + `Column` + `Paginator` + `Tag` | `scrollable` + Vista Fija + `tabular-nums` | `RF-069, RF-049` — Listado paginado de bienes y discrepancias con acciones | Sí |
| `CMP-005` | `PhysicalCountImportDialog` | `Dialog` (`dismissableMask={false}`) + `FileUpload` + `ProgressBar` | `md 560px` | `RF-049, RF-069` — Carga de conteo físico / jornada de inventario | Sí |
| `CMP-006` | `MefActSubscriptionDialog` | `Dialog` (`dismissableMask={false}`) + `InputText` + `Button` | `md 560px` · Confirmación activa | `RF-069` — Revisión de `hash_acta` SHA-256 y suscripción inmutable | Sí |
| `CMP-007` | `LoadingSkeleton & Feedback` | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-069, RF-049` — Carga estructural, aviso de inmutabilidad y errores con `traceId` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Toolbar (`BreadCrumb` + `Toolbar` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Toolbar
  ui_library_component: "BreadCrumb + Toolbar + Button"
  traces_rf: "RF-069"
  purpose: "Orientación jerárquica y 1 acción primaria para generar o suscribir el acta MEF"
  variant: "Contextual + 1 botón primario (severity primary, loading en mutación)"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "BreadCrumb arriba; título a la izquierda y botón primario + exportar secundario a la derecha"
    tablet: "Botón exportar agrupado; botón primario visible a la derecha"
    mobile: "Stack vertical; botones full-width con hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space)"
    - "ariaLabel explícito en botones de exportación PDF/XLSX"
    - "Contraste >= 4.5:1 con tokens --brand (#5e0000) y --ink (#000000)"
  acceptance:
    - "Deshabilita botón de suscripción cuando estado === 'SUSCRITA'"
    - "Muestra spinner (loading={isSubmitting}) para prevenir double-submit"
```

### CMP-002 — PeriodAndScopeBar (`Dropdown` + `SelectButton`)
```yaml
component:
  id: CMP-002
  name: PeriodAndScopeBar
  ui_library_component: "Dropdown (filter) + SelectButton"
  traces_rf: "RF-069, RF-049"
  purpose: "Seleccionar ejercicio_fiscal, filtrar por laboratorio y conmutar tipo de discrepancia"
  variant: "Toolbar de filtros con SelectButton de 5 opciones"
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "12 cols: Dropdown año (2 cols) + Dropdown laboratorio (4 cols) + SelectButton (6 cols)"
    tablet: "8 cols: Dropdowns en fila 1; SelectButton en fila 2"
    mobile: "4 cols apiladas; SelectButton con scroll horizontal táctil sin truncar etiquetas"
  accessibility:
    - "Labels asociados con htmlFor en ambos Dropdown"
    - "aria-label en SelectButton para lectores de pantalla"
  acceptance:
    - "Validación onBlur para ejercicio_fiscal (4 dígitos entre 2000 y 2100)"
    - "Mantiene paginación sincronizada al cambiar de filtro"
```

### CMP-003 — PatrimonialBalanceCards (`Card` + `ProgressBar` + `Tag`)
```yaml
component:
  id: CMP-003
  name: PatrimonialBalanceCards
  ui_library_component: "Card + ProgressBar + Tag"
  traces_rf: "RF-069"
  purpose: "Visualizar balance físico vs. contable y estado del acta (BORRADOR / SUSCRITA)"
  variant: "4 Bento KPIs con invertTrendColors en Faltantes y Sobrantes"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 cards iguales (3 cols cada una, gutter 24px)"
    tablet: "2x2 grid (4 cols cada una, gutter 16px)"
    mobile: "1 columna apilada (4 cols, gutter 16px)"
  accessibility:
    - "Cifras con font-variant-numeric: tabular-nums"
    - "Tag de estado incluye texto + icono, nunca solo color"
  acceptance:
    - "Faltantes > 0 y Sobrantes > 0 aplican invertTrendColors (rojo semántico)"
    - "ProgressBar muestra porcentaje exacto de conciliación"
```

### CMP-004 — DiscrepanciesDataTable (`DataTable` + `Column` + `Paginator` + `Tag`)
```yaml
component:
  id: CMP-004
  name: DiscrepanciesDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag"
  traces_rf: "RF-069, RF-049"
  purpose: "Auditar códigos institucionales/SBN, laboratorio esperado vs. hallado y acciones de regularización"
  variant: "Vista Fija (stickyHeader, scroll confinado al tbody, paginación explícita)"
  states_required: [default, hover, focus, loading, empty, error, overflow]
  responsive:
    desktop: "Tabla completa 12 cols con columna de acciones fija a la derecha"
    tablet: "Scroll horizontal suave manteniendo código y acciones visibles"
    mobile: "Oculta columnas secundarias (marca/modelo) y mantiene código + estado + acción >=44px"
  accessibility:
    - "Códigos SBN e institucionales alineados a la izquierda; cantidades y fechas con tabular-nums"
    - "Tooltip en descripciones truncadas con ellipsis"
  acceptance:
    - "Soporta paginación de servidor y no usa Infinite Scroll"
    - "Permite abrir detalle o iniciar regularización sin perder página actual"
```

### CMP-005 — PhysicalCountImportDialog (`Dialog` + `FileUpload` + `ProgressBar`)
```yaml
component:
  id: CMP-005
  name: PhysicalCountImportDialog
  ui_library_component: "Dialog (dismissableMask={false}) + FileUpload + ProgressBar"
  traces_rf: "RF-049, RF-069"
  purpose: "Importar conteo físico de jornada o archivo CSV/XLSX para cruce automático"
  variant: "md 560px · closeOnOverlayClick: false"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal centrado 560px, botones alineados a la derecha"
    tablet: "Modal centrado 560px"
    mobile: "Full-width 95vw, max-height 90vh"
  accessibility:
    - "trapFocus: true, closeOnEsc: true"
    - "ProgressBar con aria-valuenow durante procesamiento >5s"
  acceptance:
    - "Bloquea carga si el acta ya está SUSCRITA"
    - "Preserva selección ante fallo de red y permite reintentar"
```

### CMP-006 — MefActSubscriptionDialog (`Dialog` + `InputText` + `Button`)
```yaml
component:
  id: CMP-006
  name: MefActSubscriptionDialog
  ui_library_component: "Dialog (dismissableMask={false}) + InputText + Button"
  traces_rf: "RF-069"
  purpose: "Suscribir el acta oficial MEF generando hash_acta SHA-256 inmutable (RN-PAT-02)"
  variant: "md 560px · Confirmación activa escribiendo SUSCRIBIR"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px, botones a la derecha"
    tablet: "Modal 560px"
    mobile: "95vw, botones apilados >=44px"
  accessibility:
    - "InputText con label asociado y mensaje de error por aria-describedby"
  acceptance:
    - "Botón confirmar deshabilitado hasta escribir exactamente 'SUSCRIBIR'"
    - "Muestra hash_acta resultante tras éxito"
```

### CMP-007 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-069, RF-049"
  purpose: "Cubrir los 5 UI States (Ideal, Loading, Empty, Error, Partial/Overflow) y avisos de inmutabilidad"
  variant: "Toast 4500ms éxito / sticky: true en error"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton de 4 KPIs + 8 filas de tabla"
    tablet: "Skeleton 2x2 KPIs + 6 filas"
    mobile: "Skeleton 4 KPIs apilados + 4 filas"
  accessibility:
    - "aria-live='polite' en Toast y Message"
  acceptance:
    - "Error incluye correlationId/traceId y botón Reintentar"
    - "Empty distingue 'Sin datos en período' vs 'Sin discrepancias'"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Balance MEF calculado con `tabular-nums`, discrepancias paginadas y badge `BORRADOR` o `SUSCRITA`.
- **Loading:** `Skeleton` replicando las 4 KPI Cards y la grilla de discrepancias.
- **Empty:** Dual: `"Sin jornadas de conteo cargadas para el ejercicio"` (con CTA) o `"Sin discrepancias en el período seleccionado"`.
- **Error:** `Message` / ErrorScreen con código HTTP, `correlationId` y botón `"Reintentar"`; `Toast` con `sticky: true`.
- **Partial / Overflow:** `text-overflow: ellipsis` + `Tooltip` en nombres largos; paginación explícita en volumen alto.
- **Validación de Formularios:** Validar en `onBlur` la primera vez y re-validar en `onChange` solo tras error; preservar lo escrito ante fallo de red; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-069` y `RF-049` trazados a `CMP-001..CMP-007`, con prevención de double-submit e inmutabilidad `RN-PAT-02`.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario en vista y por modal, tokens de `design-tokens.json`, retícula Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Estrategia explícita Desktop (`≥1280px`), Tablet (`768px`) y Mobile (`<768px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `≥44px`, teclado y foco visible).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, `Skeleton` inicial y paginación de servidor.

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
