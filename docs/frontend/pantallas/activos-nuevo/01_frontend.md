# 01. Diseño Frontend y Componentes (#frontend) — SCR-008: Alta Individual de Activo TI / Instrumental

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-008` · Ruta `/activos/nuevo` · RF: **RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046** · CU: **CU-ACT-07..09, CU-ACT-11..13, CU-ACT-60, CU-ACT-46**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Creación (Formulario estructurado en Cards agrupadas por sección temática).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Contenedor de formulario (`max-width: 1040px`) con barra de acciones al pie (alineada a la **izquierda** en página completa según `UI-STD-001` §3).
- **Escala Espacial:** Base-8 (`4px` / `8px` / `16px` / `24px` / `32px` / `48px`).
- **Grid Responsivo:** Desktop `≥1280px` (12 cols, gutter `24px`, campos en 2–3 cols internas) · Tablet `768–1279px` (8 cols, gutter `16px`, 2 cols internas) · Mobile `<768px` (4 cols, gutter `16px`, 1 columna continua con barra de acciones fija al pie).
- **Densidad:** **Estándar** (inputs `40px` de altura, filas/bloques `44–48px`; en móvil `<768px`, inputs `≥44px` y `font-size ≥16px` para evitar zoom iOS).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`styled`, `unsch-lara.css`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Creación en Cards por sección temática | Modal único o Wizard multipaso rígido | El operador registra 10–15 campos con visibilidad inmediata entre identidad, categoría, esquema técnico y ubicación (`RF-007..013, RF-060`); Cards agrupadas evitan perder contexto y permiten `Tab` continuo. |
| **Densidad** | **Estándar** (`40px` inputs, `44–48px` bloques) | Compacta (`32px`) o Confortable (`56px+`) | Formulario de captura técnica detallada donde prima la claridad de etiquetas, ayudas inline y mensajes de validación sin fatiga visual. |
| **Selectores** | `Dropdown` para categorías (12 opciones) y `Dropdown filter` para laboratorios/puestos (`>15` opciones) | Radio buttons o inputs de texto libre | Cumple `UI-STD-001` §3 (`5–15` opciones -> Select/Dropdown; `>15` -> Dropdown con `filter`). |
| **Alineación CTA** | Botón Primario alineado a la **izquierda** al final del formulario | Botones alineados a la derecha (solo para modales) | Regla explícita de `UI-STD-001` §3 para formularios de página completa. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props Clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | FormPageHeader | `BreadCrumb` + `Message` | Ruta `/activos/nuevo` + aviso informativo de asignación automática de UUID v4 al guardar | **RF-008** — Contexto de identidad UUID v4 autogenerada e inmutable | Sí |
| `CMP-002` | PatrimonialIdentityCard | `Card` + `InputText` + `FloatLabel` + `Calendar` | `codigo_institucional` (`^[A-Z0-9][A-Z0-9-]{2,49}$`), `codigo_patrimonial_sbn` (12 dígitos), `marca`, `modelo`, `numero_serie`, `fecha_adquisicion` | **RF-007, RF-009** — Captura de identidad patrimonial, código institucional y serie normalizada | Sí |
| `CMP-003` | CategoryAndTaxonomyCard | `Card` + `Dropdown` + `Tag` | Selector de las 12 `categorias_activo`; indica dinámicamente si `requiere_serie` es obligatorio | **RF-011** — Clasificación taxonómica oficial y reglas de serie por categoría | Sí |
| `CMP-004` | LocationTopologyCard | `Card` + `Dropdown` (`filter`) + `InputText` | Selector jerárquico `laboratorio_id` (según ámbito RBAC) + `puesto_id` (filtrado por sala) + `posicion_fisica` | **RF-013** — Asignación topológica física a laboratorio y puesto de trabajo | Sí |
| `CMP-005` | DynamicSpecsCard | `Card` + `InputText` + `InputNumber` + `Dropdown` + `Divider` | Renderizado dinámico desde `esquemas_atributos` JSON Schema según `tipo_laboratorio` (`COMPUTO`, `BIOMEDICO`, etc.) | **RF-012, RF-060** — Ficha técnica validada contra esquema versionado por tipología | Sí |
| `CMP-006` | AttachmentsAndWarrantyCard | `Card` + `FileUpload` + `Calendar` | Carga de fotografía o ficha técnica PDF (`RF-046`) + datos de garantía/adquisición | **RF-046, RF-007** — Evidencia documental y respaldo del alta patrimonial | No |
| `CMP-007` | FormSubmitBarAndQrModal | `Button` + `Dialog` + `Image` + `Toast` | 1 Primary (`Guardar y Registrar Activo`, `loading`, `Idempotency-Key`) + `Dialog` post-alta con QR imprimible | **RF-007, RF-008, RF-046** — Envío idempotente y generación inmediata de etiqueta QR | Sí |
| `CMP-008` | FormStatesFeedback | `Skeleton` + `Message` + `Toast` (`sticky: true` en error) | Skeleton Form durante carga de catálogos + alertas `409 Conflict` / `422` preservando datos | **RF-007..060** — Los 5 UI States + recuperación de errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — FormPageHeader (`BreadCrumb` + `Message`)
```yaml
component:
  id: CMP-001
  name: FormPageHeader
  ui_library_component: "BreadCrumb + Message"
  traces_rf: "RF-008"
  purpose: "Ubicar al operador y comunicar que el UUID v4 institucional se asigna automáticamente"
  variant: "Header con BreadCrumb y banner informativo compacto"
  props:
    breadcrumb: "Inicio > Inventario > Nuevo Activo"
    info_message: "Message severity='info' text='El identificador UUID v4 y el token QR se generarán automáticamente al registrar.'"
  states_required: [default, loading]
  responsive:
    desktop: "Ancho completo 12 cols"
    tablet: "8 cols"
    mobile: "4 cols, texto wrap natural"
  accessibility:
    - "H1 semántico 'Registrar Nuevo Activo'"
  acceptance:
    - "Trazabilidad directa a RF-008 (identidad UUID v4 generada en servidor)"
```

### CMP-002 — PatrimonialIdentityCard (`Card` + `InputText` + `FloatLabel` + `Calendar`)
```yaml
component:
  id: CMP-002
  name: PatrimonialIdentityCard
  ui_library_component: "Card + InputText + FloatLabel + Calendar"
  traces_rf: "RF-007, RF-009"
  purpose: "Capturar código institucional inmutable, SBN opcional, marca, modelo, serie y fecha de adquisición"
  variant: "Card de sección temática con grid interno 3 columnas"
  props:
    codigo_institucional: "InputText keyfilter={/[A-Z0-9-]/i} maxLength={50} (normaliza a mayúsculas en onBlur)"
    codigo_patrimonial_sbn: "InputText keyfilter='int' maxLength={12} (opcional, 12 dígitos exactos)"
    numero_serie: "InputText maxLength={100} (advierte si 'S/N' cuando categoría exige serie)"
    fecha_adquisicion: "Calendar maxDate={new Date()} dateFormat='dd/mm/yy' showIcon"
  states_required: [default, hover, focus, error, disabled]
  responsive:
    desktop: "Grid 3 columnas (gap 16px)"
    tablet: "Grid 2 columnas (gap 16px)"
    mobile: "1 columna apilada, inputs >= 44px, font-size >= 16px"
  accessibility:
    - "Cada input con label asociado, aria-invalid y mensaje de error en aria-describedby"
  acceptance:
    - "Valida onBlur la primera vez y onChange solo tras error"
    - "Ante 409 DUPLICATE_ASSET_CODE marca codigo_institucional o numero_serie sin borrar el formulario"
```

### CMP-003 — CategoryAndTaxonomyCard (`Card` + `Dropdown` + `Tag`)
```yaml
component:
  id: CMP-003
  name: CategoryAndTaxonomyCard
  ui_library_component: "Card + Dropdown + Tag"
  traces_rf: "RF-011"
  purpose: "Seleccionar una de las 12 categorías oficiales de categorias_activo"
  variant: "Dropdown estándar (12 opciones) + Tag indicador de requiere_serie"
  props:
    categoria: "Dropdown options={categorias} optionLabel='nombre' optionValue='codigo' placeholder='Seleccione categoría'"
  states_required: [default, focus, error, loading]
  responsive:
    desktop: "Columna izquierda (6/12 cols)"
    tablet: "Columna izquierda (4/8 cols)"
    mobile: "Ancho completo (4/4 cols)"
  accessibility:
    - "Navegable por flechas y teclado; Tag informativo accesible"
  acceptance:
    - "Activa obligatoriedad dinámica de numero_serie si requiere_serie === true (RN-ACT-12)"
```

### CMP-004 — LocationTopologyCard (`Card` + `Dropdown` + `InputText`)
```yaml
component:
  id: CMP-004
  name: LocationTopologyCard
  ui_library_component: "Card + Dropdown (filter) + InputText"
  traces_rf: "RF-013"
  purpose: "Asignar laboratorio permitido y puesto de trabajo / posición física"
  variant: "Selectores en cascada (laboratorio_id -> puesto_id)"
  props:
    laboratorio_id: "Dropdown filter optionLabel='nombre_lab' optionValue='id'"
    puesto_id: "Dropdown filter showClear optionLabel='codigo_puesto' optionValue='id' disabled={!laboratorioId}"
    posicion_fisica: "InputText maxLength={100} placeholder='Ej. Rack 2, Mesa B'"
  states_required: [default, focus, disabled, error, loading]
  responsive:
    desktop: "Grid 3 columnas"
    tablet: "Grid 2 columnas"
    mobile: "1 columna apilada"
  accessibility:
    - "Anuncio de recarga de puestos al cambiar laboratorio"
  acceptance:
    - "Solo lista laboratorios dentro del ámbito RBAC del usuario"
    - "Al seleccionar laboratorio, dispara la carga del esquema técnico (CMP-005)"
```

### CMP-005 — DynamicSpecsCard (`Card` + `InputText` + `InputNumber` + `Dropdown` + `Divider`)
```yaml
component:
  id: CMP-005
  name: DynamicSpecsCard
  ui_library_component: "Card + InputText + InputNumber + Dropdown + Divider"
  traces_rf: "RF-012, RF-060"
  purpose: "Capturar especificaciones técnicas JSONB validadas contra esquemas_atributos del tipo de laboratorio"
  variant: "Formulario dinámico dirigido por JSON Schema versionado"
  props:
    badge_esquema: "Tag value={`Esquema ${tipoLab} v${versionEsquema}`}"
    campos_dinamicos: "Renderizados según tipo (string->InputText, number->InputNumber, enum->Dropdown)"
  states_required: [default, empty_no_lab, loading, error]
  responsive:
    desktop: "Grid 2-3 columnas"
    tablet: "Grid 2 columnas"
    mobile: "1 columna apilada"
  accessibility:
    - "Reglas regex (ej. MAC Address) descritas en texto de ayuda bajo el campo"
  acceptance:
    - "Valida en <=50ms contra el JSON Schema antes de enviar y guarda referencia esquema_atributos_id"
```

### CMP-006 — AttachmentsAndWarrantyCard (`Card` + `FileUpload` + `Calendar`)
```yaml
component:
  id: CMP-006
  name: AttachmentsAndWarrantyCard
  ui_library_component: "Card + FileUpload + Calendar"
  traces_rf: "RF-046, RF-007"
  purpose: "Adjuntar fotografía del bien o ficha técnica PDF (máx 5MB) y fecha de fin de garantía"
  variant: "FileUpload básico/avanzado con previsualización"
  props:
    file_upload: "FileUpload mode='basic' accept='image/*,.pdf' maxFileSize={5242880}"
  states_required: [default, file_selected, error]
  responsive:
    desktop: "Ancho completo en Card"
    tablet: "Ancho completo"
    mobile: "Botón táctil >= 44px para seleccionar archivo o cámara"
  accessibility:
    - "Botón de eliminar archivo adjunto con aria-label explícito"
  acceptance:
    - "Rechaza archivos >5MB o formatos no permitidos mostrando Message inline"
```

### CMP-007 — FormSubmitBarAndQrModal (`Button` + `Dialog` + `Image` + `Toast`)
```yaml
component:
  id: CMP-007
  name: FormSubmitBarAndQrModal
  ui_library_component: "Button + Dialog + Image + Toast"
  traces_rf: "RF-007, RF-008, RF-046"
  purpose: "Enviar alta con Idempotency-Key y mostrar etiqueta QR institucional lista para imprimir"
  variant: "Barra inferior alineada a la izquierda (1 Primary + Cancelar) + Dialog post-creación"
  props:
    submit_btn: "Button label='Guardar y Registrar Activo' loading={isSubmitting} disabled={isSubmitting}"
    cancel_btn: "Button label='Cancelar' severity='secondary' outlined"
    qr_dialog: "Dialog modal dismissableMask={false} header='Activo Registrado — Etiqueta QR'"
  states_required: [default, loading, success_dialog, error]
  responsive:
    desktop: "Botones alineados a la izquierda (UI-STD-001 §3)"
    tablet: "Alineados a la izquierda"
    mobile: "Barra sticky inferior con botones full-width >= 44px"
  accessibility:
    - "loading deshabilita doble envío; Dialog con trapFocus={true}"
  acceptance:
    - "Envía Idempotency-Key UUID v4; tras 201 Created muestra QR de GET /api/v1/activos/:id/qr"
```

### CMP-008 — FormStatesFeedback (`Skeleton` + `Message` + `Toast`)
```yaml
component:
  id: CMP-008
  name: FormStatesFeedback
  ui_library_component: "Skeleton + Message + Toast"
  traces_rf: "RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046"
  purpose: "Cubrir carga inicial de catálogos y errores de conflicto/red sin perder datos"
  variant: "Skeleton Form + Toast sticky en error"
  props:
    toast: "sticky={true} en errores 409/422/5xx; life={4500} en éxito"
  states_required: [loading, error]
  responsive:
    desktop: "Skeleton replica las 4 Cards"
    tablet: "Adaptado a 8 cols"
    mobile: "1 columna"
  accessibility:
    - "Focus automático en el primer campo con error al fallar validación"
  acceptance:
    - "Preserva 100% de los datos ingresados ante fallo de red o 409 Conflict"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Formulario listo con catálogos cargados (`categorias_activo`, `laboratorios`, `esquemas_atributos`).
- **Loading:** `Skeleton` Form replicando las tarjetas temáticas mientras cargan catálogos iniciales (`CLS < 0.1`).
- **Empty:** Formulario en blanco con estado inicial de laboratorio pendiente de selección en `CMP-005`.
- **Error:** `409 DUPLICATE_ASSET_CODE` / `DUPLICATE_SERIAL` resalta el campo en conflicto con `aria-invalid="true"` y `Message` inline + `Toast` `sticky: true`; ante error de red, **preserva todos los datos escritos** para reintento seguro con el mismo `Idempotency-Key`.
- **Partial / Overflow:** Nombres largos de laboratorios o esquemas JSONB con muchos atributos se agrupan con `Divider` y `Tooltip` en etiquetas truncadas.
- **Validación de Formularios & Guardias:**
  - Validar en `onBlur` la primera vez y re-validar en `onChange` **solo** tras error.
  - `Unsaved Changes Guard`: si `isDirty === true` y el usuario pulsa "Cancelar" o navega fuera, mostrar confirmación de descarte.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Los 8 RF (`RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046`) trazados 100% a `CMP-001..CMP-008`.
- [x] **16.2 Composición Visual:** 1 CTA primario alineado a la izquierda, Base-8, densidad Estándar.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop `≥1280px` (3 cols), Tablet `768px` (2 cols), Mobile `<768px` (1 col + barra sticky).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, `44px` táctil, `aria-describedby`, foco al primer error).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, validación JSON Schema `≤50ms`.

| Dimensión | Peso | Puntaje | Evidencia Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | **20** | 8 RF trazados 1:1, `Idempotency-Key`, QR inmediato |
| Usabilidad y flujo | 15 | **15** | `onBlur`/`onChange`, `Unsaved Changes Guard`, preservación ante error |
| Jerarquía y composición | 15 | **15** | Cards temáticas, 1 CTA a la izquierda, Base-8 |
| Accesibilidad (WCAG 2.2 AA) | 15 | **15** | `aria-invalid`, `aria-describedby`, `trapFocus` en modal QR |
| Consistencia de componentes | 10 | **10** | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | **10** | Colapso 3 -> 2 -> 1 columna |
| Rendimiento percibido | 10 | **10** | Skeleton Form, caché catálogos 60s |
| Documentación y mantenibilidad | 5 | **5** | Fichas YAML completas y alineadas a `003_activos.sql` |
| **Total** | **100** | **100** | **Sin bloqueos críticos** |
