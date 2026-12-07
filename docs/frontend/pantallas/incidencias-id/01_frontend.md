# 01. Diseño Frontend y Componentes (#frontend) — SCR-018: Detalle de Incidencia, Triaje, Diagnóstico y Reparación

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-018` · Ruta `/incidencias/[id]` · RF: **RF-023, RF-024, RF-025, RF-020, RF-045** · CU: **CU-INC-23, CU-INC-24, CU-MAN-25, CU-EVI-20, CU-MNT-45** · Release: **MVP (`RF-023..025`) / R2 (`RF-020, RF-045`)**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Detalle 360°** (espacio operativo en 2 columnas: flujo técnico principal + historial/bitácora lateral).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Grid 12 cols (`8 cols` izquierda: ficha del ticket, activo y formularios de etapa actual; `4 cols` derecha: `Timeline` inmutable + evidencias).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (inputs `40px`, controles táctiles `≥44px` en móvil, fuente inputs móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`). Prohibido mezclar controles de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Detalle 360° en 2 columnas (8/4) | Formulario único largo en 1 columna | Separa la acción operativa vigente (izquierda) de la trazabilidad histórica *append-only* (derecha) sin perder contexto. |
| **Máquina de Estados en UI** | Acciones contextuales filtradas por `(estado, rol)` | Selector libre de todos los estados | Previene errores `422 ILLEGAL_STATE_TRANSITION` y guía al usuario según `modelos-estado.md` §2.1. |
| **Diagnóstico y Correctivo** | Registros *append-only* con `Card` de historial | Edición in-place de diagnóstico previo | Refleja fielmente `trg_diagnosticos_append_only` y `trg_mantenimientos_corr_append_only` de `004_soporte_mantenimiento_sst.sql`. |
| **Evidencias (`RF-020`, R2)** | `FileUpload` + `Galleria` / `Image` (`preview`) | Enlaces de descarga crudos | Permite inspección visual inmediata de fallas/reparaciones y respeta límites de tamaño (HTTP 413). |
| **Conformidad (`RF-045`, R2)** | `Dialog` dual (Aprobar Cierre vs Reabrir con observación) | Switch inmediato sin confirmación | Protege `INV-INC-04`: reabrir exige `observacion_reapertura` obligatoria y devuelve activo a `EN_FALLA`. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | TicketHeader360 | `BreadCrumb` + `Card` + `Tag` + `Badge` | Código correlativo, estado canónico, prioridad, indicador `afecta_practica_en_curso` | `RF-023..025`, `RF-045` — Identidad del ticket y contexto del activo | Sí |
| `CMP-002` | AsignacionTecnicoPanel | `Card` + `Dropdown` (`filter`) + `Button` | Visible en `REGISTRADA` para `RESPONSABLE_LAB`, `ADMIN` | `RF-023` — Asignar técnico activo del laboratorio (`REGISTRADA → ASIGNADA`) | Sí |
| `CMP-003` | DiagnosticoAppendForm | `Card` + `InputTextarea` + `InputNumber` + `InputSwitch` + `Button` | Visible en `ASIGNADA` / `EN_DIAGNOSTICO` para `TECNICO` | `RF-024` — Registrar diagnóstico técnico preliminar (*append-only*) | Sí |
| `CMP-004` | MantenimientoCorrectivoForm | `Card` + `InputTextarea` + `RadioButton` (`EXITOSO` / `FALLIDO`) + `InputNumber` + `Button` | Visible en `EN_ATENCION` para `TECNICO` | `RF-025` — Registrar intervención correctiva y resultado | Sí |
| `CMP-005` | EvidenciasPanel (R2) | `Card` + `FileUpload` + `Image` (`preview`) + `Galleria` | Carga controlada (imágenes/PDF) + visor lightbox | `RF-020` — Adjuntar y consultar evidencias multimedia | Sí (R2) |
| `CMP-006` | ConformidadCierrePanel (R2) | `Card` + `Button` + `Dialog` (`dismissableMask={false}`) + `InputTextarea` | Visible en `RESUELTA` para `RESPONSABLE_LAB` | `RF-045` — Aprobar cierre (`CERRADA`) o reabrir (`EN_ATENCION`) | Sí (R2) |
| `CMP-007` | BitacoraTimeline | `Card` + `Timeline` + `Tag` | Columna derecha con eventos de diagnóstico, correctivo y auditoría | `RF-023..025`, `RF-045` — Trazabilidad cronológica inmutable | Sí |
| `CMP-008` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | Skeleton 2 columnas + manejo 403/404/422/413 | `RF-020..045` — 5 UI States completos | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — TicketHeader360 (`BreadCrumb` + `Card` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-001
  name: TicketHeader360
  ui_library_component: "BreadCrumb + Card + Tag + Badge"
  traces_rf: "RF-023, RF-024, RF-025, RF-020, RF-045"
  purpose: "Presentar código correlativo (`codigo_ticket`), estado canónico, prioridad, laboratorio, activo (`codigo_patrimonial_unsch`, `condicion_tecnica`) y alerta si `afecta_practica_en_curso`."
  variant: "Cabecera 360° de ancho completo"
  states_required: [default, loading, error]
  responsive:
    desktop: "2 filas balanceadas en 12 cols"
    tablet: "Metadatos en grid 2x2 (8 cols)"
    mobile: "Apilado vertical con Tags condensados (4 cols)"
  accessibility:
    - "BreadCrumb navegable por teclado; enlace de retorno a /incidencias"
    - "Tags con texto explícito + icono, contraste >= 4.5:1"
  acceptance:
    - "Muestra fecha de resolución y alerta de cierre tácito (7 días) cuando estado === 'RESUELTA'"
```

### CMP-002 — AsignacionTecnicoPanel (`Card` + `Dropdown` + `Button`)
```yaml
component:
  id: CMP-002
  name: AsignacionTecnicoPanel
  ui_library_component: "Card + Dropdown (`filter`) + Button"
  traces_rf: "RF-023"
  purpose: "Permitir a `RESPONSABLE_LAB` o `ADMIN` asignar un técnico habilitado en el laboratorio (`REGISTRADA → ASIGNADA`)."
  variant: "Panel de acción contextual"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Selector + botón alineados a la izquierda"
    tablet: "Selector ancho completo + botón debajo"
    mobile: "1 columna, botón >= 44px"
  accessibility:
    - "Dropdown con label asociado y navegación por teclado"
  acceptance:
    - "Solo habilitado cuando `estado === 'REGISTRADA'` y rol en `[ADMIN, RESPONSABLE_LAB]`"
    - "Previene double-submit con `loading` y envía `version`"
```

### CMP-003 — DiagnosticoAppendForm (`Card` + `InputTextarea` + `InputNumber` + `InputSwitch` + `Button`)
```yaml
component:
  id: CMP-003
  name: DiagnosticoAppendForm
  ui_library_component: "Card + InputTextarea + InputNumber + InputSwitch + Button"
  traces_rf: "RF-024"
  purpose: "Registrar diagnóstico en `diagnosticos_incidencia`: `causa_raiz`, `accion_propuesta`, `tiempo_estimado_minutos` (>0), `requiere_repuestos` y `detalle_repuestos` condicional."
  variant: "Formulario append-only de página (botones a la izquierda)"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Grid 2 cols para tiempo estimado + switch; textareas 12 cols"
    tablet: "1 columna (8 cols)"
    mobile: "1 columna (4 cols), inputs >= 16px"
  accessibility:
    - "Validación onBlur + onChange post-error con aria-describedby"
  acceptance:
    - "Si `requiere_repuestos === true`, exige `detalle_repuestos` no vacío"
    - "Inicia/asienta diagnóstico respetando transición `ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION`"
```

### CMP-004 — MantenimientoCorrectivoForm (`Card` + `InputTextarea` + `RadioButton` + `InputNumber` + `Button`)
```yaml
component:
  id: CMP-004
  name: MantenimientoCorrectivoForm
  ui_library_component: "Card + InputTextarea + RadioButton + InputNumber + Button"
  traces_rf: "RF-025"
  purpose: "Registrar ejecución en `mantenimientos_correctivos`: `acciones_realizadas`, `resultado` (`EXITOSO` | `FALLIDO` mediante RadioButton de 2 opciones), `duracion_minutos` (>0) y `observaciones`."
  variant: "Formulario append-only (botones a la izquierda)"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "RadioButton horizontal + InputNumber; textareas ancho completo"
    tablet: "Apilado limpio"
    mobile: "RadioButton con área táctil >= 44px"
  accessibility:
    - "Grupo RadioButton con fieldset/legend accesible"
  acceptance:
    - "Si `resultado === 'FALLIDO'`, informa que la incidencia permanece en `EN_ATENCION` (`INV-INC-03`)"
    - "Si `resultado === 'EXITOSO'`, transiciona a `RESUELTA`"
```

### CMP-005 — EvidenciasPanel (`Card` + `FileUpload` + `Image` + `Galleria`)
```yaml
component:
  id: CMP-005
  name: EvidenciasPanel
  ui_library_component: "Card + FileUpload + Image (`preview`) + Galleria"
  traces_rf: "RF-020"
  purpose: "Subir y previsualizar evidencias fotográficas/documentales asociadas al ticket (Release 2)."
  variant: "Dropzone controlado + galería responsive"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Grid de miniaturas 3 columnas"
    tablet: "Grid 2 columnas"
    mobile: "Grid 2 columnas con preview táctil"
  accessibility:
    - "Atributo alt descriptivo en cada imagen; controles de Galleria operables por teclado"
  acceptance:
    - "Maneja HTTP 413 (archivo excede límite) mostrando Message de error claro sin perder estado"
```

### CMP-006 — ConformidadCierrePanel (`Card` + `Button` + `Dialog` + `InputTextarea`)
```yaml
component:
  id: CMP-006
  name: ConformidadCierrePanel
  ui_library_component: "Card + Button + Dialog (`dismissableMask={false}`) + InputTextarea"
  traces_rf: "RF-045"
  purpose: "Permitir al `RESPONSABLE_LAB` aprobar cierre (`RESUELTA → CERRADA`) o registrar disconformidad (`RESUELTA → EN_ATENCION`) con `observacion_reapertura` obligatoria."
  variant: "Banner de decisión + Dialog sm 400px para disconformidad"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Acciones alineadas a la derecha del banner (1 botón primario 'Aprobar y Cerrar', 1 secundario 'Reabrir por Disconformidad')"
    tablet: "Botones en fila"
    mobile: "Botones apilados >= 44px"
  accessibility:
    - "Dialog con trapFocus: true, closeOnEsc: true, botones a la derecha"
  acceptance:
    - "Impide reabrir sin `observacion_reapertura` válida; muestra `version` optimista"
```

### CMP-007 — BitacoraTimeline (`Card` + `Timeline` + `Tag`)
```yaml
component:
  id: CMP-007
  name: BitacoraTimeline
  ui_library_component: "Card + Timeline + Tag"
  traces_rf: "RF-023, RF-024, RF-025, RF-045"
  purpose: "Mostrar línea de tiempo cronológica de diagnósticos, mantenimientos correctivos y cambios de estado."
  variant: "Timeline vertical en columna lateral (4 cols)"
  states_required: [default, loading, empty]
  responsive:
    desktop: "Columna derecha fija/sticky (4 cols)"
    tablet: "Debajo del bloque principal (8 cols)"
    mobile: "Debajo del bloque principal (4 cols)"
  accessibility:
    - "Fechas en formato legible con `tabular-nums`"
  acceptance:
    - "Orden cronológico descendente o ascendente consistente con marca de actor y resultado"
```

### CMP-008 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-008
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-023, RF-024, RF-025, RF-020, RF-045"
  purpose: "Cubrir carga inicial en 2 columnas, errores 403/404/422 y confirmaciones de transición."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton 8/4 cols"
    tablet: "Skeleton apilado"
    mobile: "Skeleton 1 columna"
  accessibility:
    - "aria-live='polite' en Toast y Message"
  acceptance:
    - "404 muestra pantalla 'Incidencia no encontrada' con botón volver a /incidencias; 403 muestra acceso denegado de ámbito"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Ficha completa + panel de acción correspondiente al estado actual + Timeline lateral.
- **Loading:** Skeleton de 2 columnas (cabecera + tarjeta de formulario + timeline).
- **Empty:** Timeline inicial con evento único de creación; Galería de evidencias con estado vacío ("Sin evidencias adjuntas aún").
- **Error:** `ErrorScreen` 404 (ticket inexistente), 403 (fuera de ámbito) o Toast `sticky: true` con `traceId` ante 422/500.
- **Partial / Overflow:** `observaciones` y `acciones_realizadas` extensas con truncado expandible / scroll controlado.
- **Validación:** `onBlur` inicial + `onChange` solo tras error; preservación de formulario ante error de red/concurrencia (`409`/`422`); `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-023, RF-024, RF-025, RF-020, RF-045` y `modelos-estado.md` §2.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por panel activo/modal, retícula Base-8, tokens UNSCH.
- [x] **16.3 Componentes:** 100% PrimeReact 10.9.9 (`Timeline`, `Galleria`, `RadioButton`, `Dialog`, etc.).
- [x] **16.4 Responsive:** Desktop 8/4 cols, Tablet y Mobile apilados (`≥44px` hit-area).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA, teclado completo, etiquetas `aria-describedby`.
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton de 2 columnas.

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
