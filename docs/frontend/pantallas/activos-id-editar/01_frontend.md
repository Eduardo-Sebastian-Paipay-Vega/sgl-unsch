# 01. Diseño Frontend y Componentes (#frontend) — SCR-010: Edición de Activo con Concurrencia Optimista

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-010` · Ruta `/activos/[id]/editar` · RF: **RF-009, RF-011, RF-012, RF-013, RF-039** · CU: **CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-SEG-39**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Edición (Formulario estructurado con barra de acciones y control de concurrencia optimista).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Banner de Versión (`If-Match`) + Cards temáticas + Barra de acciones (alineada a la **izquierda** en desktop según `UI-STD-001` §3; fija al pie en móvil).
- **Escala Espacial:** Base-8 (`4px` / `8px` / `16px` / `24px` / `32px` / `48px`).
- **Grid Responsivo:** Desktop `≥1280px` (12 cols, gutter `24px`) · Tablet `768–1279px` (8 cols, gutter `16px`) · Mobile `<768px` (4 cols, gutter `16px`, 1 columna apilada con barra inferior sticky).
- **Densidad:** **Estándar** (inputs `40px`, bloques `44–48px`; en móvil `<768px`, inputs `≥44px` y `font-size ≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`styled`, `unsch-lara.css`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Edición con banner de versión y resolución de conflicto | Sobrescritura silenciosa ("last write wins") | Exigencia de `RF-039` (`If-Match`): previene pérdida silenciosa de datos patrimoniales ante ediciones concurrentes. |
| **Densidad** | **Estándar** (`40px` inputs, `44–48px` bloques) | Compacta (`32px`) o Confortable (`56px+`) | Edición precisa de atributos técnicos y ubicación donde se requiere distinguir claramente campos `Read-Only` vs editables. |
| **Inmutabilidad visual** | `codigo_institucional` en estado `Read-Only` con candado y Tooltip | Ocultar el código o permitir editarlo y fallar en backend | Comunica proactivamente `RN-ACT-08` (código institucional inmutable) evitando frustración al guardar. |
| **Resolución 412** | `Dialog` (`dismissableMask={false}`) comparando versión local vs servidor | Recargar página automáticamente perdiendo cambios | Cumple `UI-STD-001` §4 ("preservar siempre lo escrito ante fallo") y permite copiar/reaplicar cambios sobre la versión nueva. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props Clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | EditHeaderAndVersionBanner | `BreadCrumb` + `Message` + `Tag` | Muestra `Versión v{version}` (`If-Match`) y alerta si `DE_BAJA` bloquea edición | **RF-039** — Transparencia de versión optimista y bloqueo `INV-ACT-01` | Sí |
| `CMP-002` | ImmutableIdentitySection | `Card` + `InputText` + `Tooltip` | `codigo_institucional` e `id` en `readOnly` con icono candado (`pi-lock`) | **RF-009** — Protección visual de identidad inmutable (`RN-ACT-08`) | Sí |
| `CMP-003` | CategoryAndTechEditCard | `Card` + `Dropdown` + `InputText` + `InputNumber` | Edición de `categoria` (12 opciones), `marca`, `modelo`, `numero_serie` y JSONB `especificaciones_tecnicas` | **RF-011, RF-012** — Actualización de taxonomía, serie normalizada y atributos técnicos | Sí |
| `CMP-004` | LocationEditCard | `Card` + `Dropdown` (`filter`) + `InputText` | Edición en cascada de `laboratorio_id`, `puesto_id` y `posicion_fisica` | **RF-013** — Reasignación física de sala/puesto dentro del ámbito RBAC | Sí |
| `CMP-005` | OptimisticSaveBar | `Button` + `Toast` | 1 Primary (`Guardar Cambios`, `loading`, deshabilitado si `!isDirty` o `DE_BAJA`) + `Volver` | **RF-039** — Envío `PATCH` con `If-Match` y prevención de *double-submit* | Sí |
| `CMP-006` | Conflict412ResolutionDialog | `Dialog` + `DataTable` / `Message` + `Button` | `dismissableMask={false}`, `lg 760px`, compara cambios locales vs estado actual en servidor | **RF-039** — Recuperación guiada ante `412 Precondition Failed` sin perder datos | Sí |
| `CMP-007` | EditStatesFeedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | Skeleton Form inicial + `404`/`403` + `Unsaved Changes Guard` | **RF-009..039** — Los 5 UI States y protección de cambios no guardados | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — EditHeaderAndVersionBanner (`BreadCrumb` + `Message` + `Tag`)
```yaml
component:
  id: CMP-001
  name: EditHeaderAndVersionBanner
  ui_library_component: "BreadCrumb + Message + Tag"
  traces_rf: "RF-039"
  purpose: "Informar la versión de concurrencia optimista activa (If-Match) y bloquear edición si DE_BAJA"
  variant: "Header + Tag de versión + Message condicional"
  props:
    version_tag: "Tag value={`Versión v${version}`} severity='info' icon='pi pi-shield'"
    de_baja_msg: "Message severity='error' text='Activo DE_BAJA: edición bloqueada (INV-ACT-01)'"
  states_required: [default, loading, blocked_de_baja]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols apilado"
  accessibility:
    - "H1 semántico 'Editar Activo {codigo_institucional}'"
  acceptance:
    - "Muestra número de versión exacto enviado en cabecera If-Match"
```

### CMP-002 — ImmutableIdentitySection (`Card` + `InputText` + `Tooltip`)
```yaml
component:
  id: CMP-002
  name: ImmutableIdentitySection
  ui_library_component: "Card + InputText + Tooltip"
  traces_rf: "RF-009"
  purpose: "Mostrar codigo_institucional y UUID como solo lectura inmutable"
  variant: "Inputs Read-Only con indicador visual de bloqueo"
  props:
    codigo_institucional: "InputText readOnly disabled className='bg-surface-100'"
    tooltip: "Tooltip target='.lock-code' content='El código institucional es inmutable (RN-ACT-08)'"
  states_required: [read_only]
  responsive:
    desktop: "2 columnas"
    tablet: "2 columnas"
    mobile: "1 columna"
  accessibility:
    - "aria-readonly='true' y explicación accesible vía Tooltip/texto auxiliar"
  acceptance:
    - "No envía codigo_institucional en el payload PATCH"
```

### CMP-003 — CategoryAndTechEditCard (`Card` + `Dropdown` + `InputText` + `InputNumber`)
```yaml
component:
  id: CMP-003
  name: CategoryAndTechEditCard
  ui_library_component: "Card + Dropdown + InputText + InputNumber"
  traces_rf: "RF-011, RF-012"
  purpose: "Editar categoría oficial, marca, modelo, serie y especificaciones técnicas JSONB"
  variant: "Card de formulario con validación onBlur inicial y onChange tras error"
  props:
    categoria: "Dropdown options={categorias} optionLabel='nombre' optionValue='codigo'"
  states_required: [default, hover, focus, error, disabled]
  responsive:
    desktop: "Grid 2-3 columnas"
    tablet: "Grid 2 columnas"
    mobile: "1 columna, inputs >= 44px, font-size >= 16px"
  accessibility:
    - "aria-invalid y aria-describedby en cada campo con error"
  acceptance:
    - "Valida JSON Schema de especificaciones_tecnicas antes de habilitar envío"
```

### CMP-004 — LocationEditCard (`Card` + `Dropdown` + `InputText`)
```yaml
component:
  id: CMP-004
  name: LocationEditCard
  ui_library_component: "Card + Dropdown (filter) + InputText"
  traces_rf: "RF-013"
  purpose: "Actualizar laboratorio, puesto de trabajo y posición física del bien"
  variant: "Selectores en cascada dentro del ámbito RBAC"
  props:
    laboratorio_id: "Dropdown filter optionLabel='nombre_lab' optionValue='id'"
    puesto_id: "Dropdown filter showClear optionLabel='codigo_puesto' optionValue='id'"
  states_required: [default, focus, error, disabled]
  responsive:
    desktop: "Grid 3 columnas"
    tablet: "Grid 2 columnas"
    mobile: "1 columna"
  accessibility:
    - "Labels explícitos y anuncio de cambio de opciones de puesto"
  acceptance:
    - "Si cambia ubicación, invoca PATCH /api/v1/activos/:id/ubicacion con If-Match"
```

### CMP-005 — OptimisticSaveBar (`Button` + `Toast`)
```yaml
component:
  id: CMP-005
  name: OptimisticSaveBar
  ui_library_component: "Button + Toast"
  traces_rf: "RF-039"
  purpose: "Enviar cambios con If-Match y prevenir envíos duplicados o sin cambios"
  variant: "Barra inferior alineada a la izquierda (1 Primary + Volver)"
  props:
    save_btn: "Button label='Guardar Cambios' loading={isSubmitting} disabled={!isDirty || isSubmitting || isDeBaja}"
    back_btn: "Button label='Volver a Ficha' severity='secondary' outlined"
  states_required: [default, disabled, loading]
  responsive:
    desktop: "Alineados a la izquierda"
    tablet: "Alineados a la izquierda"
    mobile: "Barra sticky inferior con hit-area >= 44px"
  accessibility:
    - "loading previene double-submit y anuncia estado ocupado"
  acceptance:
    - "Adjunta cabecera If-Match: <version> en cada PATCH"
```

### CMP-006 — Conflict412ResolutionDialog (`Dialog` + `DataTable` + `Message` + `Button`)
```yaml
component:
  id: CMP-006
  name: Conflict412ResolutionDialog
  ui_library_component: "Dialog + DataTable + Message + Button"
  traces_rf: "RF-039"
  purpose: "Resolver conflicto 412 Precondition Failed mostrando diferencias entre versión local y servidor"
  variant: "Dialog lg (760px) · closeOnOverlayClick: false"
  props:
    dialog: "modal dismissableMask={false} closeOnEscape={true} header='Conflicto de Edición Concurrente (412)'"
    reload_btn: "Button label='Recargar Última Versión' icon='pi pi-refresh'"
  states_required: [visible, loading]
  responsive:
    desktop: "Modal 760px con tabla comparativa (Campo | Tu cambio | Valor actual)"
    tablet: "Modal 90vw"
    mobile: "Modal 95vw con tabla scrollable"
  accessibility:
    - "trapFocus={true} y botones de resolución alineados a la derecha del modal"
  acceptance:
    - "No descarta los valores editados por el usuario hasta que decida recargar o reaplicar"
```

### CMP-007 — EditStatesFeedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: EditStatesFeedback
  ui_library_component: "Skeleton + Toast + Message"
  traces_rf: "RF-009, RF-011, RF-012, RF-013, RF-039"
  purpose: "Cubrir Skeleton Form inicial, errores 403/404/422 y Unsaved Changes Guard"
  variant: "Skeleton + Toast sticky en error"
  states_required: [loading, error_404, error_403, dirty_guard]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "aria-live='polite' en Toast y alertas"
  acceptance:
    - "Activa confirmación de salida cuando isDirty === true"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Formulario precargado con `version` visible y botón Guardar habilitado solo cuando `isDirty === true`.
- **Loading:** `Skeleton` Form replicando las Cards de identidad, categoría/técnica y ubicación (`CLS < 0.1`).
- **Empty:** No aplica para edición (si el ID no existe, muestra `404 ASSET_NOT_FOUND`).
- **Error:**
  - `412 Precondition Failed`: abre `CMP-006` comparando cambios locales vs servidor sin perder lo escrito.
  - `422` / `403` / red: `Toast` `sticky: true` con `traceId` y preservación intacta del formulario.
- **Partial / Overflow:** `Tooltip` en atributos largos y en el candado de inmutabilidad.
- **Validación & Guardias:** `onBlur` inicial y `onChange` solo tras error; `Unsaved Changes Guard` activo si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** `RF-009, RF-011, RF-012, RF-013, RF-039` trazados 100% a `CMP-001..CMP-007`.
- [x] **16.2 Composición Visual:** 1 CTA primario a la izquierda, Base-8, densidad Estándar.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop `≥1280px`, Tablet `768px`, Mobile `<768px` (barra sticky).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`aria-readonly`, `trapFocus`, `aria-describedby`, `44px` táctil).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton Form.

| Dimensión | Peso | Puntaje | Evidencia Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | **20** | 5 RF trazados 1:1, `If-Match`, resolución `412` y `RN-ACT-08` |
| Usabilidad y flujo | 15 | **15** | `Unsaved Changes Guard`, preservación de cambios en `412` |
| Jerarquía y composición | 15 | **15** | Distinción visual Read-Only vs editable, 1 CTA a la izquierda |
| Accesibilidad (WCAG 2.2 AA) | 15 | **15** | `aria-readonly`, `trapFocus` en modal 412 |
| Consistencia de componentes | 10 | **10** | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | **10** | Colapso de grillas + barra sticky móvil |
| Rendimiento percibido | 10 | **10** | Skeleton Form inicial |
| Documentación y mantenibilidad | 5 | **5** | Fichas YAML completas y trazabilidad SQL |
| **Total** | **100** | **100** | **Sin bloqueos críticos** |
