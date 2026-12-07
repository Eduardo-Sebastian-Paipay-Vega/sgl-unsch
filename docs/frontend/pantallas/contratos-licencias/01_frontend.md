# 01. Diseño Frontend y Componentes (#frontend) — SCR-014: Garantías, Contratos de Soporte y Licencias de Software

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-014` · Ruta `/contratos-licencias` · RF: **RF-066, RF-067** · CU: **CU-ACT-66, CU-ACT-67**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** `Listado/Data Grid` + `Monitoreo` (Sección 1 UI-STD-001)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Banner de alertas de vencimiento + `TabView` + `DataTable` con ocupación de asientos)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** **Estándar** (filas tabla `44–48px`, inputs `40px`, fuente inputs móvil `≥16px`)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Listado/Data Grid` + `Monitoreo` | Tabla plana sin alertas | `RF-066`/`RF-067` requieren visibilidad inmediata de vencimientos críticos (30/60/90 días) antes de consultar el detalle. |
| **Densidad** | **Estándar** (`44–48px`) | Compacta | Incluye `ProgressBar` de asientos utilizados y fechas de vigencia con `tabular-nums`. |
| **Alertas Semánticas** | Tarjetas/Tags por umbral (`≤30d` rojo, `≤60d` amarillo, `≤90d` info) | Texto plano en columna | Cumple criterio de aceptación de alertas visuales tempranas sin depender solo del color (incluye icono y texto de días). |
| **Asignación de Equipos** | `Dialog` con `MultiSelect` filtrado de activos elegibles | Edición inline en celda | Evita saturar la tabla y permite validar el cupo `usados < cantidad_licencias` antes de enviar. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | `PageHeader & Toolbar` | `BreadCrumb` + `Toolbar` + `Button` | Contextual + 1 acción primaria (`"+ Registrar Contrato / Licencia"`) | `RF-066, RF-067` — Orientación y alta de póliza o licencia | Sí |
| `CMP-002` | `ExpirationAlertsBanner` | `Card` + `Message` + `Tag` | 3 umbrales (`30d`, `60d`, `90d`) | `RF-066, RF-067` — Alertas tempranas de vencimiento | Sí |
| `CMP-003` | `ContractsLicensesTabs & Filters` | `TabView` / `TabPanel` + `InputText` + `Dropdown` | 2 pestañas + debounce 300ms | `RF-066, RF-067` — Conmutación Garantías/Contratos vs. Licencias | Sí |
| `CMP-004` | `ContractsLicensesDataTable` | `DataTable` + `Column` + `Paginator` + `ProgressBar` + `Tag` | `scrollable` + Vista Fija | `RF-066, RF-067` — Listado con barra de asientos, vigencia y acción asignar | Sí |
| `CMP-005` | `ContractLicenseFormDialog` | `Dialog` (`dismissableMask={false}`) + `InputText` + `InputNumber` + `Calendar` + `Dropdown` | `md 560px` · closeOnOverlayClick: false | `RF-066, RF-067` — Alta/edición validando `fecha_vencimiento > fecha_inicio` | Sí |
| `CMP-006` | `AssignSeatOrWarrantyDialog` | `Dialog` (`dismissableMask={false}`) + `MultiSelect` (`filter`) + `Tag` | `md 560px` | `RF-066, RF-067` — Vincular activos físicos sin exceder `cantidad_licencias` | Sí |
| `CMP-007` | `LoadingSkeleton & Feedback` | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-066, RF-067` — Estados de carga, vacío y error con `traceId` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Toolbar (`BreadCrumb` + `Toolbar` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Toolbar
  ui_library_component: "BreadCrumb + Toolbar + Button"
  traces_rf: "RF-066, RF-067"
  purpose: "Orientación espacial y 1 acción primaria para registrar contrato/garantía o licencia"
  variant: "Contextual + 1 botón primario"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "12 cols: BreadCrumb arriba, título izquierda, botón primario derecha"
    tablet: "8 cols"
    mobile: "4 cols apiladas, botón full-width >=44px"
  accessibility:
    - "Operable 100% por teclado"
    - "Contraste >= 4.5:1"
  acceptance:
    - "Máximo 1 botón primario en la vista"
```

### CMP-002 — ExpirationAlertsBanner (`Card` + `Message` + `Tag`)
```yaml
component:
  id: CMP-002
  name: ExpirationAlertsBanner
  ui_library_component: "Card + Message + Tag"
  traces_rf: "RF-066, RF-067"
  purpose: "Mostrar conteo de contratos y licencias próximas a vencer en 30, 60 y 90 días"
  variant: "3 Bento Alert Cards clicables para filtrar"
  states_required: [default, loading, empty]
  responsive:
    desktop: "3 cards iguales (4 cols cada una)"
    tablet: "3 cards (o 2+1 en 8 cols)"
    mobile: "1 columna apilada"
  accessibility:
    - "Alerta de 30 días (rojo) y 60 días (amarillo) incluyen icono + texto de días restantes"
  acceptance:
    - "Clic en una alerta filtra automáticamente la DataTable por ese rango de vencimiento"
```

### CMP-003 — ContractsLicensesTabs & Filters (`TabView` + `InputText` + `Dropdown`)
```yaml
component:
  id: CMP-003
  name: ContractsLicensesTabs & Filters
  ui_library_component: "TabView + TabPanel + InputText + Dropdown"
  traces_rf: "RF-066, RF-067"
  purpose: "Separar Garantías/Contratos (RF-066) de Licencias de Software (RF-067)"
  variant: "TabView + filtros por nombre, proveedor y estado de vigencia"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "Filtros apilados 1 columna"
  accessibility:
    - "WAI-ARIA Tabs con navegación por flechas"
  acceptance:
    - "Mantiene estado de filtros independiente por pestaña"
```

### CMP-004 — ContractsLicensesDataTable (`DataTable` + `Column` + `Paginator` + `ProgressBar` + `Tag`)
```yaml
component:
  id: CMP-004
  name: ContractsLicensesDataTable
  ui_library_component: "DataTable + Column + Paginator + ProgressBar + Tag"
  traces_rf: "RF-066, RF-067"
  purpose: "Listar contratos/licencias con barra de ocupación de asientos, fechas y botón de asignación"
  variant: "Vista Fija (stickyHeader, scroll confinado, paginación explícita)"
  states_required: [default, hover, focus, loading, empty, error, overflow]
  responsive:
    desktop: "12 cols con acciones fijas a la derecha"
    tablet: "Scroll horizontal fluido"
    mobile: "ProgressBar muestra porcentaje compacto; columnas accesorias colapsan"
  accessibility:
    - "Fechas y conteo de asientos (ej. 18 / 25) con tabular-nums"
    - "ProgressBar con aria-label de asientos ocupados"
  acceptance:
    - "Colorea Tag según días restantes (<=30 rojo, <=60 amarillo, vigente verde)"
```

### CMP-005 — ContractLicenseFormDialog (`Dialog` + `InputText` + `InputNumber` + `Calendar` + `Dropdown`)
```yaml
component:
  id: CMP-005
  name: ContractLicenseFormDialog
  ui_library_component: "Dialog (dismissableMask={false}) + InputText + InputNumber + Calendar + Dropdown"
  traces_rf: "RF-066, RF-067"
  purpose: "Registrar o editar un contrato de garantía o paquete de licencias"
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
    - "Valida nombre (2-100 chars), proveedor (2-100 chars), cantidad_licencias > 0 y fecha_vencimiento > fecha_inicio"
    - "Botón Guardar con loading={isSubmitting} para prevenir double-submit"
```

### CMP-006 — AssignSeatOrWarrantyDialog (`Dialog` + `MultiSelect` + `Tag`)
```yaml
component:
  id: CMP-006
  name: AssignSeatOrWarrantyDialog
  ui_library_component: "Dialog (dismissableMask={false}) + MultiSelect (filter) + Tag"
  traces_rf: "RF-066, RF-067"
  purpose: "Vincular activos físicos específicos a una póliza de garantía o licencia"
  variant: "md 560px · Control de cupo de asientos"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 560px"
    mobile: "95vw"
  accessibility:
    - "MultiSelect operable por teclado con filtro accesible"
  acceptance:
    - "Bloquea selección adicional si asignados === cantidad_licencias y muestra alerta clara"
```

### CMP-007 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-066, RF-067"
  purpose: "Cubrir los 5 UI States y errores de sincronización"
  variant: "Toast 4500ms éxito / sticky: true en error"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton de 3 alertas + 6 filas"
    tablet: "Skeleton 3 alertas + 6 filas"
    mobile: "Skeleton apilado"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Empty State: 'No se registran licencias ni pólizas configuradas' con CTA"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Alertas de vencimiento calculadas y tabla paginada con barras de ocupación.
- **Loading:** `Skeleton` de 3 tarjetas de alerta y 6 filas de tabla.
- **Empty:** `"No se registran licencias ni pólizas configuradas"` con botón primario de alta.
- **Error:** ErrorScreen con `correlationId` y botón `"Reintentar"`; `Toast` `sticky: true`.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en nombres de software/proveedores extensos.
- **Validación de Formularios:** `onBlur` inicial + `onChange` tras error; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-066` y `RF-067` trazados a `CMP-001..CMP-007`.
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
