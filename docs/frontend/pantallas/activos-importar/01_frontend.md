# 01. Diseño Frontend y Componentes (#frontend) — SCR-011: Carga Masiva Atómica Prevalidada (Wizard en 3 Pasos)

> **Nota (11-dic-2026):** donde esta especificación dice `410 GONE` para un lote vencido, rige RF-041 v2.2 (EX-02, conflicto C-07 cerrado): la API responde `422` con el código `LOTE_EXPIRADO` (también si el hash no existe). La pantalla trata ambos igual y sigue aceptando `410`.

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-011` · Ruta `/activos/importar` · RF: **RF-041** · CU: **CU-ACT-41**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Proceso / Wizard** (Asistente en 3 pasos secuenciales: Cargar → Prevalidar → Confirmar y Descargar QR).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + `Steps` horizontal superior + Panel de paso activo + Barra de navegación del Wizard.
- **Escala Espacial:** Base-8 (`4px` / `8px` / `16px` / `24px` / `32px` / `48px`).
- **Grid Responsivo:** Desktop `≥1280px` (12 cols, gutter `24px`) · Tablet `768–1279px` (8 cols, gutter `16px`) · Mobile `<768px` (4 cols, gutter `16px`, `Steps` compacto y selección de archivo nativa).
- **Densidad:** **Estándar** en controles del Wizard (inputs `40px`, botones `44px`) y **Compacta** (`32–36px`) en la grilla de previsualización/errores para inspeccionar múltiples filas sin fatiga.
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`styled`, `unsch-lara.css`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Proceso / Wizard en 3 pasos (`Steps`) | Formulario plano único con botón "Subir" | Refleja exactamente la arquitectura de 2 fases en backend (`PREVALIDADO` -> `CONFIRMADO`, `RN-ACT-57..61`) y evita ejecuciones accidentales antes de revisar errores. |
| **Densidad** | Estándar en pasos + **Compacta** en grilla de errores | Confortable en toda la vista | Un lote puede contener cientos de filas; la densidad Compacta permite auditar fila y columna de error rápidamente (`RF-041`). |
| **Feedback de proceso** | `ProgressBar` determinada/indeterminada + temporizador 15 min | Solo Spinner genérico | `UI-STD-001` §4 exige `ProgressBar` para procesos `>5–10s` (cálculo SHA-256 + carga masiva) y `RN-ACT-58` exige visibilidad del vencimiento a 15 min. |
| **Guardia de salida** | `Unsaved Changes Guard` en Paso 2 `PREVALIDADO` | Salida libre sin aviso | Previene pérdida de un lote ya prevalidado antes de confirmar la transacción. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props Clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | WizardStepperHeader | `BreadCrumb` + `Steps` | 3 pasos (`1. Archivo y Destino`, `2. Prevalidación`, `3. Confirmación`), `readOnly={true}` | **RF-041** — Orientación secuencial del proceso atómico | Sí |
| `CMP-002` | TemplateAndUploadStep | `Card` + `Dropdown` (`filter`) + `FileUpload` + `Button` | Selector `laboratorio_id`, descarga de plantilla `.xlsx`/`.csv`, Dropzone máx `15MB` | **RF-041** — Descarga de plantilla oficial y carga del archivo fuente | Sí |
| `CMP-003` | HashAndValidationProgress | `ProgressBar` + `Message` + `Tag` | Progreso de lectura/SHA-256 en cliente y cuenta regresiva `15:00` de vigencia del lote | **RF-041** — Verificación de integridad SHA-256 y control de expiración (`RN-ACT-58`) | Sí |
| `CMP-004` | PrevalidationResultGrid | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | Grilla Compacta filtrable (`Solo errores` / `Todas`), muestra fila, columna y mensaje; descarga reporte CSV de errores | **RF-041** — Inspección precisa de errores todo-o-nada (`RN-ACT-56`) | Sí |
| `CMP-005` | AtomicConfirmAndQrResult | `Button` + `Card` + `Message` | 1 Primary (`Confirmar Importación Atómica`, `loading`, `Idempotency-Key`, deshabilitado si `errores > 0` o expirado) + descarga PDF QR | **RF-041** — Ejecución transaccional idempotente y entrega de etiquetas QR | Sí |
| `CMP-006` | ImportStatesFeedback | `Toast` (`sticky: true` en error) + `Message` | Manejo explícito de `413 Payload Too Large`, `410 GONE` (lote expirado) y `422` | **RF-041** — Los 5 UI States y recuperación guiada | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — WizardStepperHeader (`BreadCrumb` + `Steps`)
```yaml
component:
  id: CMP-001
  name: WizardStepperHeader
  ui_library_component: "BreadCrumb + Steps"
  traces_rf: "RF-041"
  purpose: "Mostrar progreso entre los 3 pasos de importación atómica"
  variant: "Steps horizontal de 3 ítems con readOnly={true} (navegación controlada por botones)"
  props:
    steps: "model={['Cargar Archivo','Prevalidación','Confirmar Lote']} activeIndex={step} readOnly={true}"
  states_required: [step_1, step_2, step_3]
  responsive:
    desktop: "Steps horizontal completo en 12 cols"
    tablet: "8 cols"
    mobile: "Indicador compacto 'Paso X de 3' + etiquetas cortas"
  accessibility:
    - "aria-current='step' en paso activo"
  acceptance:
    - "Impide saltar al Paso 3 sin haber superado el 100% de prevalidación en Paso 2"
```

### CMP-002 — TemplateAndUploadStep (`Card` + `Dropdown` + `FileUpload` + `Button`)
```yaml
component:
  id: CMP-002
  name: TemplateAndUploadStep
  ui_library_component: "Card + Dropdown (filter) + FileUpload + Button"
  traces_rf: "RF-041"
  purpose: "Seleccionar laboratorio destino, descargar plantilla oficial y cargar archivo .xlsx/.csv"
  variant: "Dropzone drag-and-drop + botón descarga de plantilla"
  props:
    lab_dropdown: "Dropdown filter optionLabel='nombre_lab' optionValue='id' (requerido)"
    file_upload: "FileUpload accept='.xlsx,.csv' maxFileSize={15728640} customUpload"
    template_btn: "Button label='Descargar Plantilla (.xlsx)' severity='secondary' outlined icon='pi pi-file-excel'"
  states_required: [default, drag_over, file_ready, error_size_type]
  responsive:
    desktop: "Card centrada 10 cols"
    tablet: "8 cols"
    mobile: "Selector nativo de archivo, botones >= 44px"
  accessibility:
    - "Dropzone operable por teclado (Enter/Space abre selector de archivos)"
  acceptance:
    - "Rechaza archivos >15MB o extensiones distintas a .xlsx/.csv antes de enviar al servidor"
```

### CMP-003 — HashAndValidationProgress (`ProgressBar` + `Message` + `Tag`)
```yaml
component:
  id: CMP-003
  name: HashAndValidationProgress
  ui_library_component: "ProgressBar + Message + Tag"
  traces_rf: "RF-041"
  purpose: "Mostrar progreso de hash SHA-256 / prevalidación y cuenta regresiva de 15 min del lote"
  variant: "ProgressBar + Tag de hash SHA-256 + contador regresivo"
  props:
    progressbar: "ProgressBar mode={isHashing ? 'indeterminate' : 'determinate'} value={progress}"
    ttl_message: "Message severity={secondsLeft < 120 ? 'warn' : 'info'}"
  states_required: [processing, valid_countdown, expired_410]
  responsive:
    desktop: "Barra horizontal en 12 cols"
    tablet: "8 cols"
    mobile: "4 cols apilado"
  accessibility:
    - "role='progressbar' con aria-valuenow y aria-live='polite' al expirar"
  acceptance:
    - "Muestra hash_lote (64 chars hex) y bloquea confirmación si el contador llega a 00:00 (410 GONE)"
```

### CMP-004 — PrevalidationResultGrid (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: PrevalidationResultGrid
  ui_library_component: "DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-041"
  purpose: "Visualizar resumen de filas prevalidables y detalle exacto de errores (fila, columna, motivo)"
  variant: "DataTable Compacta (32-36px) con filtro 'Solo errores' y exportación de reporte"
  props:
    datatable: "size='small' paginator rows={25} scrollable scrollHeight='380px'"
    fila_col: "Column field='fila' header='Fila' bodyClassName='tabular-nums text-right'"
  states_required: [all_valid, with_errors, loading]
  responsive:
    desktop: "Tabla completa 12 cols"
    tablet: "Scroll horizontal fluido"
    mobile: "Columnas esenciales (Fila, Columna, Error)"
  accessibility:
    - "Errores nunca indicados solo por color: Tag con texto 'ERROR' / 'VÁLIDO'"
  acceptance:
    - "Muestra exactamente número de fila y nombre de columna por cada error devuelto en 422"
```

### CMP-005 — AtomicConfirmAndQrResult (`Button` + `Card` + `Message`)
```yaml
component:
  id: CMP-005
  name: AtomicConfirmAndQrResult
  ui_library_component: "Button + Card + Message"
  traces_rf: "RF-041"
  purpose: "Confirmar inserción atómica con Idempotency-Key y ofrecer descarga masiva de QR en PDF"
  variant: "1 Primary CTA (Confirmar Importación Atómica) + Card de éxito"
  props:
    confirm_btn: "Button label='Confirmar Importación Atómica' loading={isConfirming} disabled={hasErrors || isExpired || isConfirming}"
    pdf_btn: "Button label='Descargar Etiquetas QR (PDF)' icon='pi pi-qrcode'"
  states_required: [disabled_errors, ready, loading, confirmed_success]
  responsive:
    desktop: "Botones de Wizard alineados adecuadamente"
    tablet: "8 cols"
    mobile: "Botones full-width >= 44px"
  accessibility:
    - "loading previene double-submit; Idempotency-Key garantiza idempotencia ante reintento"
  acceptance:
    - "Si se reintenta con el mismo lote ya CONFIRMADO, muestra el resultado previo sin duplicar (RN-ACT-61)"
```

### CMP-006 — ImportStatesFeedback (`Toast` + `Message`)
```yaml
component:
  id: CMP-006
  name: ImportStatesFeedback
  ui_library_component: "Toast + Message"
  traces_rf: "RF-041"
  purpose: "Informar errores 413, 410 GONE (expirado >15 min), 422 y fallos de red"
  variant: "Toast sticky en error + Message accionable con botón 'Reiniciar Paso 1'"
  states_required: [error_413, error_410, error_network]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "aria-live='assertive' en expiración de lote"
  acceptance:
    - "Ante 410 GONE ofrece botón directo para volver al Paso 1 y re-prevalidar"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Paso activo claro, plantilla descargable, prevalidación 100% verde con `hash_lote` y confirmación exitosa con resumen de activos creados.
- **Loading:** `ProgressBar` activa durante el cálculo SHA-256 en cliente, prevalidación y ejecución transaccional en servidor (`>5s`).
- **Empty:** Paso 1 inicial esperando archivo con instrucciones claras de formato (`.xlsx` / `.csv` UTF-8, máx `15MB`).
- **Error:**
  - `422`: grilla de errores por fila/columna manteniendo el Paso 3 bloqueado (`todo-o-nada`).
  - `422 LOTE_EXPIRADO`: lote expirado tras `15 min` con botón para volver a Paso 1.
  - `413` / Red: `Toast` `sticky: true` con `traceId`.
- **Partial / Overflow:** Paginación explícita (`25` filas por página) en la grilla de previsualización.
- **Validación & Guardias:** Validar `laboratorio_id` y archivo en `onChange`/selección; `Unsaved Changes Guard` activo si hay un lote `PREVALIDADO` pendiente de confirmar.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** `RF-041` trazado 100% a `CMP-001..CMP-006` (plantilla, SHA-256, prevalidación todo-o-nada, TTL 15 min, `Idempotency-Key`, PDF QR).
- [x] **16.2 Composición Visual:** 1 CTA primario por paso, Base-8, densidad Estándar/Compacta.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`Steps`, `FileUpload`, `ProgressBar`, `DataTable`, `Tag`, `Button`, `Toast`, `Message`).
- [x] **16.4 Responsive:** Desktop `≥1280px`, Tablet `768px`, Mobile `<768px`.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`role='progressbar'`, `aria-current='step'`, teclado en dropzone, errores con texto + tag).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, `ProgressBar` para procesos largos.

| Dimensión | Peso | Puntaje | Evidencia Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | **20** | `RF-041` completo: SHA-256, todo-o-nada, 15 min, idempotencia |
| Usabilidad y flujo | 15 | **15** | Wizard 3 pasos + descarga de errores + `Unsaved Changes Guard` |
| Jerarquía y composición | 15 | **15** | `Steps` + grilla Compacta de errores, 1 CTA por paso |
| Accesibilidad (WCAG 2.2 AA) | 15 | **15** | Dropzone teclado, `progressbar`, tags con texto |
| Consistencia de componentes | 10 | **10** | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | **10** | Adaptación de Steps, FileUpload nativo y tabla en móvil |
| Rendimiento percibido | 10 | **10** | `ProgressBar` determinada/indeterminada |
| Documentación y mantenibilidad | 5 | **5** | Fichas YAML completas y trazabilidad a `lotes_importacion` |
| **Total** | **100** | **100** | **Sin bloqueos críticos** |
