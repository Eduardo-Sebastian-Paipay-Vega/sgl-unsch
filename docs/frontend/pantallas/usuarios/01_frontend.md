# 01. Diseño Frontend y Componentes (#frontend) — SCR-005: Gestión de Usuarios, Roles y Ámbitos Territoriales

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json`, `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-005` · Ruta `/usuarios` · RF: **RF-051, RF-002** · CU: **CU-SEG-51, CU-AUT-02**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología (`UI-STD-001`):** `Administración Usuarios/RBAC` (Sección 2.15 UI-STD-001).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + **Vista Fija** (`BreadCrumb` y `Toolbar` superiores fijos, `DataTable` central con scroll vertical en cuerpo de filas y `Paginator` fijo al pie).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, gutter `24px`) / Tablet `768–1279px` (8 cols, gutter `16px`) / Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** `Estándar` (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Administración Usuarios/RBAC` | `Listado/Data Grid` genérico | Requiere reglas específicas de RBAC cerrado (`RN-SEG-24`), ámbitos condicionales y bloqueo de auto-desactivación |
| **Densidad** | `Estándar` (`44–48px` por fila, inputs `40px`) | `Compacta` (`32px`) | Permite mostrar chips de rol, estado de cuenta y ámbito territorial sin apelmazar acciones críticas de seguridad |
| **Selector de Rol** | `RadioButton` (4 opciones cerradas) en modal + `Dropdown` en filtro | `Dropdown` libre en modal | 4 roles cerrados cumplen la regla `2–5 opciones -> RadioButton`, haciendo visible la descripción y ámbito de cada rol |
| **Selector de Ámbito** | `MultiSelect` (`filter`) condicional según rol (`facultades` vs `laboratorios`) | `Dropdown` simple o texto libre | `RESPONSABLE_FACULTAD` puede tener varias facultades y `RESPONSABLE_LAB`/`TECNICO` varias salas (`ambitos_usuario`) |
| **Estrategia Móvil (<768px)** | `Sidebar` (Drawer lateral PrimeReact) para detalle de ámbitos + `DataTable` con scroll horizontal | Mostrar 10+ chips inline en móvil | Mantiene filas limpias en `390px` sin perder visibilidad completa del ámbito territorial asignado |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Breadcrumb | `BreadCrumb` + `Button` | Contextual + único `Button` primario (`+ Nuevo Usuario`) | `RF-051, RF-002` — Orientación y alta de operadores | Sí |
| `CMP-002` | UserFilterToolbar | `Toolbar` + `InputText` + `FloatLabel` + `Dropdown` | Debounce `300ms` + filtro por `rol` y `estado_cuenta` | `RF-051, RF-002` — Búsqueda por nombre/correo/DNI y filtros RBAC | Sí |
| `CMP-003` | UsersDataTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Chip` + `Button` | `scrollable`, `scrollHeight="flex"`, `frozen` derecha | `RF-051, RF-002` — Padrón de usuarios, rol, estado (`ACTIVO`/`SUSPENDIDO`/`INACTIVO`) y ámbitos | Sí |
| `CMP-004` | UserRbacDialog | `Dialog` + `InputText` + `RadioButton` + `MultiSelect` + `Button` | `md 560px`, `dismissableMask={false}`, `If-Match` | `RF-051, RF-002` — Alta/edición con catálogo cerrado de 4 roles y ámbito condicional | Sí |
| `CMP-005` | ScopeDetailDrawer | `Sidebar` (Drawer) + `Chip` + `Tag` | `position="right"` · vista detalle de ámbitos en móvil/tablet | `RF-002` — Inspección de facultades/laboratorios asignados sin saturar la tabla | Sí |
| `CMP-006` | SecurityConfirmDialog | `ConfirmDialog` | Confirmación específica para cambio de estado o reset de clave | `RF-051` — Suspender/inactivar cuenta o resetear contraseña | Sí |
| `CMP-007` | FeedbackStates | `Skeleton` + `Toast` + `Message` + `Tooltip` | `Skeleton` 6 filas + `Toast` `sticky: true` en error | `RF-051, RF-002` — Los 5 UI States completos | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Breadcrumb (`BreadCrumb` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeaderAndBreadcrumb
  ui_library_component: "BreadCrumb + Button"
  traces_rf: "RF-051, RF-002"
  purpose: "Ubicación en módulo Identidad y acceso al alta de usuario"
  variant: "Contextual + 1 acción primaria"
  props:
    BreadCrumb: { model: "[{label:'Identidad'},{label:'Usuarios y RBAC'}]", home: "{icon:'pi pi-home', url:'/inicio'}" }
    ButtonPrimary: { label: "+ Nuevo Usuario", icon: "pi pi-user-plus", severity: "primary" }
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Título <h1> a la izquierda, botón primario a la derecha"
    tablet: "Título y botón en la misma línea"
    mobile: "Apilado en 1 columna, botón ancho 100%, min-h 44px"
  accessibility:
    - "Un único <h1> y un único botón primario en la pantalla"
  acceptance:
    - "Visible y ejecutable exclusivamente para rol ADMIN"
```

### CMP-002 — UserFilterToolbar (`Toolbar` + `InputText` + `FloatLabel` + `Dropdown`)
```yaml
component:
  id: CMP-002
  name: UserFilterToolbar
  ui_library_component: "Toolbar + InputText + FloatLabel + Dropdown"
  traces_rf: "RF-051, RF-002"
  purpose: "Filtrar usuarios por texto (nombre, email, DNI), rol RBAC y estado de cuenta"
  variant: "Debounce 300ms + Dropdowns con showClear"
  props:
    InputText: { placeholder: "Buscar por nombre, correo o DNI...", className: "w-full md:w-80" }
    DropdownRol: { options: ["ADMIN", "RESPONSABLE_FACULTAD", "RESPONSABLE_LAB", "TECNICO"], showClear: true }
    DropdownEstado: { options: ["ACTIVO", "SUSPENDIDO", "INACTIVO"], showClear: true }
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "1 fila horizontal con buscador + 2 dropdowns + botón Limpiar"
    tablet: "2 filas equilibradas"
    mobile: "Apilado 100%, altura >= 44px, font-size >= 16px"
  accessibility:
    - "FloatLabel / <label> asociado a cada filtro"
  acceptance:
    - "El filtro de rol solo lista los 4 roles canónicos (RN-SEG-24)"
```

### CMP-003 — UsersDataTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Chip` + `Button`)
```yaml
component:
  id: CMP-003
  name: UsersDataTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Chip + Button"
  traces_rf: "RF-051, RF-002"
  purpose: "Listar operadores con su rol, ámbito resumido, último acceso y acciones de seguridad"
  variant: "Vista Fija + acciones frozen derecha + tabular-nums en DNI/fechas"
  props:
    DataTable: { scrollable: true, scrollHeight: "flex", paginator: true, rows: 15, rowsPerPageOptions: [15, 30, 50], stripedRows: true }
    TagEstado: { severity: "ACTIVO->success | SUSPENDIDO->warning | INACTIVO->danger" }
    ColumnActions: { frozen: true, alignFrozen: "right" }
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Todas las columnas visibles; chips de ámbito máx. 2 + '+N más'"
    tablet: "Scroll horizontal suave; acciones frozen"
    mobile: "Oculta columnas secundarias (DNI/último acceso), abre ScopeDetailDrawer al tocar ámbitos, scroll horizontal fluido"
  accessibility:
    - "Botón de desactivar/suspender deshabilitado con Tooltip explicativo si row.id === currentUser.id"
    - "Icon buttons con ariaLabel específico ('Editar usuario Ana Quispe', 'Resetear contraseña de Ana Quispe')"
  acceptance:
    - "Impide auto-eliminación o auto-desactivación del ADMIN en sesión"
    - "Fechas de ultimo_acceso y DNI con tabular-nums alineados correctamente"
```

### CMP-004 — UserRbacDialog (`Dialog` + `InputText` + `RadioButton` + `MultiSelect` + `Button`)
```yaml
component:
  id: CMP-004
  name: UserRbacDialog
  ui_library_component: "Dialog + InputText + RadioButton + MultiSelect + Button"
  traces_rf: "RF-051, RF-002"
  purpose: "Crear o editar usuario, asignar uno de los 4 roles y su ámbito territorial"
  variant: "md 560px · dismissableMask={false} · selector de ámbito condicional"
  props:
    Dialog: { modal: true, dismissableMask: false, className: "w-[95vw] max-w-[560px] max-h-[90vh]" }
    RadioRol: { options: ["ADMIN", "RESPONSABLE_FACULTAD", "RESPONSABLE_LAB", "TECNICO"] }
    MultiSelectAmbito: { filter: true, display: "chip", maxSelectedLabels: 3, placeholder: "Seleccionar facultades o laboratorios" }
    ButtonSave: { label: "Guardar Usuario", loading: "isSubmitting", severity: "primary" }
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px con grid 2 cols para nombres/apellidos y correo/DNI"
    tablet: "Modal 560px"
    mobile: "95vw, 1 columna, font-size >= 16px, botones alineados a la derecha"
  accessibility:
    - "trapFocus: true, closeOnEsc: true (con Unsaved Changes Guard si isDirty)"
    - "aria-describedby en errores de DNI (8 dígitos), email (@unsch.edu.pe) y ámbito requerido"
  acceptance:
    - "Si rol === 'ADMIN', oculta/deshabilita MultiSelect y muestra aviso 'Ámbito global automático'"
    - "Si rol === 'RESPONSABLE_FACULTAD', MultiSelect carga facultades; si es RESPONSABLE_LAB o TECNICO, carga laboratorios (ck_ambito_un_nivel)"
    - "Envía If-Match en edición"
```

### CMP-005 — ScopeDetailDrawer (`Sidebar` + `Chip` + `Tag`)
```yaml
component:
  id: CMP-005
  name: ScopeDetailDrawer
  ui_library_component: "Sidebar + Chip + Tag"
  traces_rf: "RF-002"
  purpose: "Visualizar lista completa de facultades o laboratorios asignados sin truncar la tabla"
  variant: "Drawer derecho (position='right')"
  props:
    Sidebar: { position: "right", className: "w-full sm:w-96" }
  states_required: [default, empty]
  responsive:
    desktop: "Se abre al hacer clic en '+N más' de la columna Ámbitos"
    tablet: "Ancho 384px"
    mobile: "Ancho 100vw"
  accessibility:
    - "Cierre con Esc y retorno de foco al botón disparador"
  acceptance:
    - "Muestra rol, estado y listado íntegro de ámbitos asignados"
```

### CMP-006 — SecurityConfirmDialog (`ConfirmDialog`)
```yaml
component:
  id: CMP-006
  name: SecurityConfirmDialog
  ui_library_component: "ConfirmDialog"
  traces_rf: "RF-051"
  purpose: "Confirmar suspensión/inactivación de cuenta o envío de reseteo de contraseña"
  variant: "Confirmación explícita con verbo específico"
  props:
    ConfirmDialog: { acceptLabel: "Suspender Cuenta | Resetear Contraseña", rejectLabel: "Cancelar" }
  states_required: [default, focus, loading]
  responsive:
    desktop: "sm 400px centrado"
    tablet: "sm 400px centrado"
    mobile: "92vw centrado, botones >= 44px"
  accessibility:
    - "Foco inicial en Cancelar; operable con Esc"
  acceptance:
    - "Ejecuta PATCH /api/v1/usuarios/{id}/estado o reset-password y audita en M5"
```

### CMP-007 — FeedbackStates (`Skeleton` + `Toast` + `Message` + `Tooltip`)
```yaml
component:
  id: CMP-007
  name: FeedbackStates
  ui_library_component: "Skeleton + Toast + Message + Tooltip"
  traces_rf: "RF-051, RF-002"
  purpose: "Skeleton inicial, Empty State y errores persistentes (DNI/email duplicado 409, error red)"
  variant: "Skeleton 6 filas + Toast sticky: true en error"
  props:
    Toast: { position: "top-right", life: 4500 }
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton 6 filas x 6 cols"
    tablet: "Skeleton 6 filas x 4 cols"
    mobile: "Skeleton 6 filas x 3 cols; Toast 92vw"
  accessibility:
    - "aria-live='polite' en Empty State y 'assertive' en errores"
  acceptance:
    - "Ante 409 (email o DNI duplicado), preserva el formulario abierto y marca el campo exacto"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** `DataTable` con 15 usuarios por página, badges de estado (`ACTIVO`, `SUSPENDIDO`, `INACTIVO`), chips de rol y ámbito territorial.
- **Loading:** `Skeleton` Table con 6 filas simuladas durante carga inicial o filtrado remoto.
- **Empty (`first-use` / `no-results`):**
  - *First-use:* `"Aún no hay operadores adicionales registrados"` + botón `"+ Nuevo Usuario"`.
  - *No-results:* `"No se encontraron usuarios registrados con los filtros aplicados"` + botón `"Limpiar filtros"`.
- **Error:** `ErrorState` con `traceId` y botón `"Reintentar"` si falla la carga; `Toast` `sticky: true` (`durationMs: null`) en errores de mutación.
- **Partial / Overflow:** Más de 2 ámbitos en tabla se resumen con chip `"+N más"` clickable que abre `ScopeDetailDrawer` (`Sidebar`); textos largos con `ellipsis` + `Tooltip`.
- **Validación de Formularios:** Validar en `onBlur` la primera vez (`email` `@unsch.edu.pe` en minúsculas, `dni` opcional o 8 dígitos numéricos, `nombre_completo` `2–120` chars, al menos 1 ámbito si rol ≠ `ADMIN`) y re-validar en `onChange` solo tras error. Preservar lo escrito ante error de red y activar `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado 100% a `RF-051` y `RF-002`, catálogo cerrado de 4 roles, protección anti-auto-desactivación.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario, tokens UNSCH, Base-8, Vista Fija.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`BreadCrumb`, `Toolbar`, `DataTable`, `Paginator`, `Dialog`, `Sidebar`, `ConfirmDialog`, `RadioButton`, `MultiSelect`, `Dropdown`, `InputText`, `Tag`, `Chip`, `Skeleton`, `Toast`, `Message`, `Tooltip`).
- [x] **16.4 Responsive:** Desktop (`≥1280px`), Tablet (`768–1279px`), Mobile (`<768px` con Drawer de ámbitos y scroll horizontal).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`ariaLabel`, `trapFocus`, `aria-describedby`, `4.5:1`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, debouncing `300ms`, Skeleton 6 filas.

| Dimensión | Peso | Puntaje Documentado | Evidencia |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | `RF-051`, `RF-002`, `RN-SEG-24`, `ck_ambito_un_nivel` |
| Usabilidad y flujo | 15 | 15 | Ámbito condicional, Drawer móvil, `ConfirmDialog` |
| Jerarquía y composición | 15 | 15 | Vista fija, acciones `frozen` derecha, 1 primario |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | `RadioButton`, `trapFocus`, `ariaLabel` |
| Consistencia de componentes | 10 | 10 | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | 10 | `Sidebar` drawer en móvil + scroll horizontal |
| Rendimiento percibido | 10 | 10 | Debounce `300ms`, Skeleton `6` filas |
| Documentación y mantenibilidad | 5 | 5 | YAML completo + 5 UI States |
| **Total** | **100** | **100** | **Aprobado sin bloqueos** |
