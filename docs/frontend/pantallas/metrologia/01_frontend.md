# 01. Diseño Frontend y Componentes (#frontend) — SCR-022: Protocolos de Calibración y Metrología ISO/IEC 17025

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-022` · Ruta `/metrologia` · RF: **RF-061, RF-075** · CU: **CU-MNT-61, CU-MNT-75** · Release: **R2**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Monitoreo** / **Listado/Data Grid** (semáforos de vigencia metrológica + tabla de Vista Fija).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + KPIs de vigencia metrológica + Barra de filtros + `DataTable` con Vista Fija.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (filas `44–48px`, inputs `40px`, móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Monitoreo + Listado/Data Grid | Formulario aislado | Permite detectar instrumentos con calibración vencida o próxima a vencer en un vistazo (`RF-061`, `RF-075`). |
| **Separación de Flujos** | `Dialog` para Registrar Calibración (`RF-061`) y `Dialog` para Certificado (`RF-075`) | Un único formulario sobrecargado | Respeta los dos endpoints independientes de `routes-map.json` manteniendo formularios concisos (`<8` campos). |
| **Semáforo de Vigencia** | `Tag` con texto + icono (`Vigente`, `Por vencer`, `Vencido`) | Solo badge de color | Cumple WCAG 2.2 AA y facilita auditorías ICACIT. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Breadcrumb | `BreadCrumb` + `Button` | 1 botón primario `+ Registrar Calibración` | `RF-061`, `RF-075` — Orientación y acción principal | Sí |
| `CMP-002` | MetrologiaKpiStrip | `Card` + `Badge` | 3 KPIs (`Vigentes`, `Próximos a vencer`, `Vencidos` con `invertTrendColors`) | `RF-061` — Monitoreo de vigencia | Sí |
| `CMP-003` | FilterToolbar | `Toolbar` + `InputText` + `Dropdown` (`filter`, `showClear`) | Búsqueda por código/instrumento + filtros Laboratorio y Vigencia | `RF-061`, `RF-075` — Filtrado persistente | Sí |
| `CMP-004` | InstrumentosMetrologiaTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | `scrollable`, `frozen` Acciones, fechas en `tabular-nums`, acciones Calibrar / Certificado | `RF-061`, `RF-075` — Padrón metrológico | Sí |
| `CMP-005` | RegistrarCalibracionDialog | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `Calendar` + `InputNumber` + `InputTextarea` + `Button` | `md 560px`, error/incertidumbre, `fecha_calibracion`, `fecha_proxima_calibracion` | `RF-061` — Registro técnico de calibración | Sí |
| `CMP-006` | CertificadoMetrologicoDialog | `Dialog` (`dismissableMask={false}`) + `InputText` + `Calendar` + `FileUpload` + `Button` | `md 560px`, `numero_certificado`, entidad acreditada (INACAL) y PDF | `RF-075` — Adjuntar certificado ISO/IEC 17025 | Sí |
| `CMP-007` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-061`, `RF-075` — Carga, vacíos y errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Breadcrumb (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Breadcrumb
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-061, RF-075"
  purpose: "Mostrar ruta Inicio > Soporte > Metrología y botón primario '+ Registrar Calibración'."
  variant: "Contextual + 1 acción primaria"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "12 cols horizontal"
    tablet: "8 cols"
    mobile: "Apilado 1 col, botón >= 44px"
  accessibility:
    - "Operable 100% por teclado"
  acceptance:
    - "Máximo 1 botón primario en la vista"
```

### CMP-002 — MetrologiaKpiStrip (`Card` + `Badge`)
```yaml
component:
  id: CMP-002
  name: MetrologiaKpiStrip
  ui_library_component: "Card + Badge"
  traces_rf: "RF-061"
  purpose: "Mostrar conteo de instrumentos Vigentes, Próximos a vencer (<=60/30d) y Vencidos."
  variant: "3 KPI Cards con invertTrendColors en Vencidos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "3 columnas iguales (4 cols c/u)"
    tablet: "3 columnas o 2+1 (8 cols)"
    mobile: "Apilado 1 col o 2+1"
  accessibility:
    - "Cifras en tabular-nums"
  acceptance:
    - "Clic en tarjeta filtra la tabla por estado de vigencia"
```

### CMP-003 — FilterToolbar (`Toolbar` + `InputText` + `Dropdown`)
```yaml
component:
  id: CMP-003
  name: FilterToolbar
  ui_library_component: "Toolbar + InputText + Dropdown (`filter`, `showClear`)"
  traces_rf: "RF-061, RF-075"
  purpose: "Filtrar por texto (debounce 300ms), laboratorio y estado de vigencia."
  variant: "Barra fija superior"
  states_required: [default, focus, disabled]
  responsive:
    desktop: "Fila única"
    tablet: "Wrap 2 filas"
    mobile: "Columna única, inputs >= 16px"
  accessibility:
    - "Labels asociados en todos los filtros"
  acceptance:
    - "Reinicia paginación a página 1 al cambiar filtro"
```

### CMP-004 — InstrumentosMetrologiaTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: InstrumentosMetrologiaTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-061, RF-075"
  purpose: "Listar instrumentos con `codigo_patrimonial_unsch`, última calibración, próxima calibración (`tabular-nums`), semáforo y acciones."
  variant: "Vista Fija + StickyHeader + Acciones frozen right"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Tabla completa"
    tablet: "Scroll horizontal fluido"
    mobile: "Instrumento, Semáforo y Acciones >= 44px"
  accessibility:
    - "Icon Buttons con ariaLabel ('Registrar calibración', 'Adjuntar certificado')"
  acceptance:
    - "Permite descargar último certificado PDF si existe"
```

### CMP-005 — RegistrarCalibracionDialog (`Dialog` + `Dropdown` + `Calendar` + `InputNumber` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-005
  name: RegistrarCalibracionDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + Dropdown + Calendar + InputNumber + InputTextarea + Button"
  traces_rf: "RF-061"
  purpose: "Registrar evento de calibración (`POST /api/v1/instrumentos/{id}/calibraciones`) con incertidumbre expandida y fechas."
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 90vw"
    mobile: "Modal full-width >= 44px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, Unsaved Changes Guard"
  acceptance:
    - "Valida `fecha_proxima_calibracion > fecha_calibracion`; botón Guardar con `loading`"
```

### CMP-006 — CertificadoMetrologicoDialog (`Dialog` + `InputText` + `Calendar` + `FileUpload` + `Button`)
```yaml
component:
  id: CMP-006
  name: CertificadoMetrologicoDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + InputText + Calendar + FileUpload + Button"
  traces_rf: "RF-075"
  purpose: "Registrar certificado metrológico (`POST /api/v1/metrologia/certificados`) con `numero_certificado` (3-50 chars), `laboratorio_calibrador` y archivo PDF."
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 90vw"
    mobile: "Modal full-width >= 44px"
  accessibility:
    - "FileUpload operable por teclado con validación de tipo PDF"
  acceptance:
    - "Exige PDF válido y `numero_certificado` único"
```

### CMP-007 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-061, RF-075"
  purpose: "Skeleton de KPIs y 5 filas, Empty State y Toast persistente en errores."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right"
    tablet: "Toast top-right"
    mobile: "Toast top-full"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Muestra traceId en errores 5xx"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** KPIs + DataTable de instrumentos sujetos a metrología.
- **Loading:** Skeleton de 3 KPIs + 5 filas de tabla.
- **Empty:** "No hay instrumentos con requerimiento metrológico en este ámbito".
- **Error:** `ErrorScreen` con `traceId` + Reintentar; Toast `sticky: true`.
- **Partial / Overflow:** Nombres de entidad calibradora truncados con `Tooltip`.
- **Validación:** `onBlur` inicial + `onChange` tras error; preservación de datos ante fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-061, RF-075` (R2).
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
