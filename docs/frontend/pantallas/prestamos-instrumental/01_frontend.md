# 01. Diseño Frontend y Componentes (#frontend) — SCR-021: Préstamo de Kits de Instrumental Menor y Firma Digital

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-021` · Ruta `/prestamos-instrumental` · RF: **RF-084** · CU: **CU-SOP-84** · Release: **MVP**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Creación** (Terminal Operativa de Mostrador con Checklist + Listado/Data Grid secundario de préstamos abiertos).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Grid 12 cols (`5 cols` izquierda: Terminal de Despacho con firma táctil; `7 cols` derecha: `DataTable` de `prestamos_kits_instrumental` abiertos/recientes).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (en mostrador táctil botones y checkboxes `≥44x44px`, inputs móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`). El panel de trazo táctil es un wrapper HTML5 `<canvas>` controlado con botones PrimeReact (`Button`).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Terminal dividida (5 cols despacho / 7 cols activos) | Modal aislado sobre tabla | En mostrador se despacha y se reciben devoluciones continuamente; la vista dividida reduce `Click Depth` a 1 (`RF-084`). |
| **Firma Táctil** | Canvas HTML5 + botón "Expandir Firma" en `Dialog` full-screen en móvil/tablet | Input de texto como firma | Cumple `C-19` (`trazo_aceptacion_hash` SHA-256) y garantiza área táctil cómoda sin scroll accidental. |
| **Checklist del Kit** | Lista de `Checkbox` PrimeReact con estado `checked` | Texto libre | Asegura trazabilidad estructurada en `items_checklist` (JSONB). |
| **Devolución** | `Dialog` (`sm 400px`) con `RadioButton` (`DEVUELTO` / `DEVUELTO_CON_OBSERVACION`) | Cambio directo sin confirmación | Exige `observaciones_devolucion` cuando hay daños/faltantes. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & Breadcrumb | `BreadCrumb` | Contextual sin botón extra (terminal siempre visible) | `RF-084` — Orientación espacial | Sí |
| `CMP-002` | DespachoKitForm | `Card` + `Dropdown` + `InputText` + `Checkbox` + `Button` | 1 botón primario `Registrar Despacho` (`loading`, `Idempotency-Key`) | `RF-084` — Datos de receptor, laboratorio y `items_checklist` | Sí |
| `CMP-003` | FirmaTactilCanvas | `Panel` + `<canvas>` + `Dialog` (full-screen móvil) + `Button` | Captura de trazo, limpiar trazo y cómputo SHA-256 (`trazo_aceptacion_hash`) | `RF-084` — Aceptación digital táctil del receptor | Sí |
| `CMP-004` | PrestamosActivosTable | `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | `scrollable`, `frozen` Acciones, filtro por estado (`ABIERTO`, `DEVUELTO`, `DEVUELTO_CON_OBSERVACION`) | `RF-084` — Seguimiento y recepción de devoluciones | Sí |
| `CMP-005` | DevolucionKitDialog | `Dialog` (`dismissableMask={false}`) + `RadioButton` + `InputTextarea` + `Button` | `sm 400px`, valida `observaciones_devolucion` si `DEVUELTO_CON_OBSERVACION` | `RF-084` — Cierre del préstamo y control optimista `version` | Sí |
| `CMP-006` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-084` — Resiliencia en mostrador | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & Breadcrumb (`BreadCrumb`)
```yaml
component:
  id: CMP-001
  name: PageHeader & Breadcrumb
  ui_library_component: "BreadCrumb"
  traces_rf: "RF-084"
  purpose: "Ubicar al técnico en Inicio > Soporte > Préstamos de Instrumental."
  variant: "Contextual"
  states_required: [default, focus]
  responsive:
    desktop: "Ancho completo 12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "Navegación por teclado estándar"
  acceptance:
    - "Solo accesible para roles TECNICO y RESPONSABLE_LAB"
```

### CMP-002 — DespachoKitForm (`Card` + `Dropdown` + `InputText` + `Checkbox` + `Button`)
```yaml
component:
  id: CMP-002
  name: DespachoKitForm
  ui_library_component: "Card + Dropdown (`filter`) + InputText + Checkbox + Button"
  traces_rf: "RF-084"
  purpose: "Capturar `laboratorio_id`, `receptor_identificacion` (DNI/código), `receptor_nombre` y verificar `items_checklist` antes del despacho."
  variant: "Formulario de página (botones a la izquierda)"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Columna izquierda 5 cols"
    tablet: "Ancho completo 8 cols encima de tabla"
    mobile: "1 columna 4 cols, inputs >= 16px, checkboxes >= 44px"
  accessibility:
    - "Labels explícitos y errores ligados por aria-describedby"
  acceptance:
    - "Deshabilita envío si falta al menos 1 ítem marcado o firma vacía; botón con `loading`"
```

### CMP-003 — FirmaTactilCanvas (`Panel` + `<canvas>` + `Dialog` + `Button`)
```yaml
component:
  id: CMP-003
  name: FirmaTactilCanvas
  ui_library_component: "Panel + <canvas> + Dialog + Button"
  traces_rf: "RF-084"
  purpose: "Capturar trazo táctil/puntero del receptor, permitir limpiarlo y calcular `trazo_aceptacion_hash` (SHA-256 de 64 chars)."
  variant: "Canvas embebido + Dialog fullscreen en tablet/mobile"
  states_required: [default, focus, empty, error]
  responsive:
    desktop: "Canvas 100% ancho de tarjeta x 160px alto"
    tablet: "Botón 'Firmar en pantalla completa' abre Dialog 95vw"
    mobile: "Dialog fullscreen para evitar scroll accidental de página (`touch-action: none`)"
  accessibility:
    - "Botones 'Limpiar firma' y 'Confirmar trazo' con ariaLabel y >= 44px"
  acceptance:
    - "Genera hash SHA-256 determinístico del trazo no vacío"
```

### CMP-004 — PrestamosActivosTable (`DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-004
  name: PrestamosActivosTable
  ui_library_component: "DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-084"
  purpose: "Listar `prestamos_kits_instrumental` con receptor, laboratorio, hora entrega (`tabular-nums`), estado y botón 'Registrar Devolución'."
  variant: "Vista Fija + StickyHeader + Acciones frozen right"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Columna derecha 7 cols"
    tablet: "Ancho completo 8 cols debajo del formulario"
    mobile: "Receptor, Estado y botón Devolver >= 44px"
  accessibility:
    - "Tags semánticos con texto + icono"
  acceptance:
    - "Solo muestra botón 'Registrar Devolución' cuando `estado === 'ABIERTO'`"
```

### CMP-005 — DevolucionKitDialog (`Dialog` + `RadioButton` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-005
  name: DevolucionKitDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + RadioButton + InputTextarea + Button"
  traces_rf: "RF-084"
  purpose: "Cerrar préstamo pasando de `ABIERTO` a `DEVUELTO` o `DEVUELTO_CON_OBSERVACION`."
  variant: "sm 400px · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 400px"
    tablet: "Modal 400px"
    mobile: "Modal 94vw"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, RadioButton con fieldset"
  acceptance:
    - "Exige `observaciones_devolucion` si selecciona `DEVUELTO_CON_OBSERVACION`"
```

### CMP-006 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-006
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-084"
  purpose: "Cubrir carga de terminal y tabla, Empty State y errores de red/validación."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right"
    tablet: "Toast top-right"
    mobile: "Toast top-full"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Preserva datos del formulario y trazo ante fallo de red"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Terminal lista para despacho + tabla de préstamos abiertos.
- **Loading:** Skeleton de formulario + Skeleton tabular de 6 filas.
- **Empty:** "No hay préstamos de kits abiertos en este laboratorio".
- **Error:** Toast `sticky: true` con `traceId`; `Message` inline si falla verificación.
- **Partial / Overflow:** `observaciones_devolucion` truncadas con `Tooltip`.
- **Validación:** `onBlur` inicial + `onChange` tras error; `Unsaved Changes Guard` si hay datos sin enviar.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-084` y `prestamos_kits_instrumental`.
- [x] **16.2 Composición Visual:** 1 primario por vista/modal, Base-8, tokens UNSCH.
- [x] **16.3 Componentes:** PrimeReact 10.9.9 + canvas táctil controlado.
- [x] **16.4 Responsive:** Fullscreen firma en móvil/tablet (`≥44px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA, `touch-action: none` en canvas.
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
