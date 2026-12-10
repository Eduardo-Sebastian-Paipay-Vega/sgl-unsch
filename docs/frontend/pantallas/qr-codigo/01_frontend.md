# 01. Diseño Frontend y Componentes (#frontend) — SCR-002: Ficha Pública Segura QR y Reporte Guiado de Fallas

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-002` · Ruta `/qr/[codigo]` · RF: **RF-047, RF-059** · CU: **CU-ACT-47, CU-MNT-59**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Gestión Documental / Pública (Portal Público Mobile-First aislado, sin sidebar interno).
- **Layout:** `LandingShell` (cabecera institucional UNSCH Labs + contenedor centrado max-width `640px` en desktop/tablet y `100%` en móvil `360–480px`).
- **Escala Espacial:** Base-8 (`4px` / `8px` / `16px` / `24px` / `32px` / `48px`).
- **Grid Responsivo:** Desktop `≥1280px` (12 cols, gutter `24px`, tarjeta centrada en cols 4–9) · Tablet `768–1279px` (8 cols, gutter `16px`, cols 2–7) · Mobile `<768px` (4 cols, gutter `16px`, ancho completo sin scroll horizontal desde `360px`).
- **Densidad:** **Confortable / Táctil** (filas/bloques `56px+`, inputs `48px` de altura, botones de acción `≥48px`, tamaño de fuente en inputs móviles `≥16px` para evitar zoom automático en iOS Safari).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`styled`, `unsch-lara.css`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Gestión Documental / Pública (Mobile-First) | Dashboard interno con sidebar | El acceso proviene de escaneo QR en laboratorio sin sesión (`publico`, `RF-047`), requiriendo carga rápida (`TTFB ≤ 500ms`, `≤ 300 KB`) y cero distracciones de navegación interna. |
| **Densidad** | Confortable / Táctil (`48px` inputs/botones, `56px+` bloques) | Compacta (`32px`) o Estándar (`40px`) | Uso predominante con una mano en smartphone al pie del equipo (`RF-047`, `RF-059`); garantiza hit-area WCAG 2.2 AA (`≥44x44px`) y evita zoom en iOS (`font-size ≥16px`). |
| **Flujo de Reporte** | Formulario en `Dialog` modal (`dismissableMask={false}`) bajo demanda | Formulario largo siempre visible en página | Prioriza la lectura inmediata de la ficha pública (`RF-047`) y aísla el flujo transaccional de reporte (`RF-059`) evitando envíos accidentales. |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | HTML nativo / controles ad-hoc | Cumplimiento estricto de `ADR-001` y protocolo `primereact-guardian`. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props Clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PublicAssetBanner | `Card` + `Tag` + `Badge` | Sello institucional UNSCH + estado `condicion_tecnica` / `disponibilidad` | **RF-047** — Verificación de autenticidad y lectura pública segura del bien | Sí |
| `CMP-002` | PublicSpecsList | `Card` + `Divider` | Lista clave-valor cerrada (`codigo_institucional`, `categoria`, `marca`, `modelo`, `laboratorio`, `pabellon`) | **RF-047** — Visualización sin exposición de PII, serie, IP/MAC ni costos | Sí |
| `CMP-003` | ReportIncidentCTA | `Button` | `severity="danger"` / Primary único, `size="large"`, `loading`, `disabled` si `DE_BAJA` | **RF-059** — Disparador principal para abrir el reporte guiado de fallas | Sí |
| `CMP-004` | GuidedIncidentDialog | `Dialog` + `Dropdown` + `InputTextarea` + `InputText` + `FileUpload` + `Button` | `dismissableMask={false}`, `closeOnEscape`, `max-height: 90vh`, `Idempotency-Key` | **RF-059** — Captura guiada de falla, correo opcional y foto ≤5MB con confirmación de ticket | Sí |
| `CMP-005` | RateLimitAndFeedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States + alerta `429 Too Many Requests` con temporizador regresivo (`60 req/min`) | **RF-047, RF-059** — Manejo de carga, QR no encontrado, rate limit y errores de red | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PublicAssetBanner (`Card` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-001
  name: PublicAssetBanner
  ui_library_component: "Card + Tag + Badge"
  traces_rf: "RF-047"
  purpose: "Mostrar cabecera verificada del activo escaneado con su código institucional y ejes públicos de estado"
  variant: "Mobile-first card header con semantic H1 y Tags de estado"
  props:
    card: "className='shadow-md border-round-xl'"
    tag_condicion: "severity: OPERATIVO->success | EN_FALLA->danger | EN_MANTENIMIENTO->warning"
    tag_disponibilidad: "severity: DISPONIBLE->info | PRESTADO->warning | EN_TRASLADO->secondary"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Ancho máximo 640px centrado en grid 12 cols"
    tablet: "Ancho máximo 640px centrado en grid 8 cols"
    mobile: "100% ancho en 4 cols (360px+), tags apilados con gap 8px"
  accessibility:
    - "Título H1 con código institucional y contraste >= 4.5:1 (#000000 sobre #FFFFFF/#F5F5F5)"
    - "Tags con texto explícito además de color (nunca solo color)"
  acceptance:
    - "Renderiza únicamente campos públicos permitidos por RF-047"
    - "Si situacion_patrimonial === 'DE_BAJA', muestra Tag 'DE BAJA' visible"
```

### CMP-002 — PublicSpecsList (`Card` + `Divider`)
```yaml
component:
  id: CMP-002
  name: PublicSpecsList
  ui_library_component: "Card + Divider"
  traces_rf: "RF-047"
  purpose: "Presentar ficha técnica pública (categoría, marca, modelo, laboratorio, pabellón)"
  variant: "Lista descriptiva de 1 columna en móvil y 2 columnas en tablet/desktop"
  props:
    divider: "type='solid' className='my-2'"
  states_required: [default, loading, partial_overflow]
  responsive:
    desktop: "Grid interno 2 columnas con gap 16px"
    tablet: "Grid interno 2 columnas con gap 16px"
    mobile: "1 columna apilada, texto con word-break y ellipsis + Tooltip si excede 2 líneas"
  accessibility:
    - "Uso de lista semántica <dl><dt><dd> para lectores de pantalla"
  acceptance:
    - "No renderiza numero_serie, codigo_patrimonial_sbn, IP, MAC, costos ni nombre de custodio"
```

### CMP-003 — ReportIncidentCTA (`Button`)
```yaml
component:
  id: CMP-003
  name: ReportIncidentCTA
  ui_library_component: "Button"
  traces_rf: "RF-059"
  purpose: "Botón primario único para iniciar el reporte guiado de avería o incidencia"
  variant: "Primary único · altura >= 48px · full-width en mobile"
  props:
    label: "Reportar Avería o Incidencia"
    icon: "pi pi-exclamation-triangle"
    disabled: "true cuando situacion_patrimonial === 'DE_BAJA' o estado loading/error"
    aria-label: "Reportar avería o incidencia para el activo"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Botón ancho automático (min 240px) alineado a la izquierda de la tarjeta"
    tablet: "Botón ancho automático (min 240px)"
    mobile: "Botón w-full sticky bottom-0 o al pie de tarjeta con hit-area >= 48px"
  accessibility:
    - "Operable por teclado (Tab/Enter/Space) con anillo de foco 2-3px"
    - "Hit-area >= 48x48px en móvil"
  acceptance:
    - "Abre CMP-004 al hacer clic y bloquea reportes en activos DE_BAJA (INV-ACT-01)"
```

### CMP-004 — GuidedIncidentDialog (`Dialog` + `Dropdown` + `InputTextarea` + `InputText` + `FileUpload` + `Button`)
```yaml
component:
  id: CMP-004
  name: GuidedIncidentDialog
  ui_library_component: "Dialog + Dropdown + InputTextarea + InputText + FileUpload + Button"
  traces_rf: "RF-059"
  purpose: "Formulario guiado para registrar incidencia en estado REGISTRADA y devolver código de ticket"
  variant: "Dialog md (560px) en desktop / full-width 95vw en móvil · closeOnOverlayClick: false"
  props:
    dialog: "modal dismissableMask={false} closeOnEscape={true} blockScroll={true}"
    tipo_falla: "Dropdown options=['HARDWARE','SOFTWARE','CONECTIVIDAD','ELECTRICO'] (4 opciones, altura 48px)"
    descripcion_falla: "InputTextarea rows={4} autoResize maxLength={500}"
    correo_reportante: "InputText type='email' placeholder='opcional@unsch.edu.pe'"
    evidencia_foto: "FileUpload mode='basic' accept='image/jpeg,image/png' maxFileSize={5242880} customUpload"
    submit_btn: "Button label='Enviar Reporte' loading={isSubmitting} disabled={isSubmitting}"
  states_required: [default, focus, error, loading, success_confirmation]
  responsive:
    desktop: "Modal 560px centrado, botones Cancelar / Enviar Reporte alineados a la derecha"
    tablet: "Modal 560px centrado"
    mobile: "Modal 95vw, inputs >= 48px de alto y font-size >= 16px para prevenir zoom iOS"
  accessibility:
    - "trapFocus={true} y retorno de foco a CMP-003 al cerrar con Esc"
    - "Mensajes de error inline vinculados con aria-describedby y aria-invalid='true'"
  acceptance:
    - "Valida onBlur inicial y onChange tras error (descripcion 10-500 chars, email @unsch.edu.pe si se ingresa)"
    - "Envía cabecera Idempotency-Key y muestra código_ticket generado tras 201 Created"
    - "Preserva datos ingresados ante fallo de red y activa Unsaved Changes Guard si isDirty === true"
```

### CMP-005 — RateLimitAndFeedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: RateLimitAndFeedback
  ui_library_component: "Skeleton + Toast + Message"
  traces_rf: "RF-047, RF-059"
  purpose: "Gestionar estados Skeleton, Empty (404), Rate Limit (429 - 60/min) y errores de red"
  variant: "Skeleton Card + Message inline + Toast (sticky: true en error)"
  props:
    toast: "position='top-center' (móvil) / 'top-right' (desktop), life={4500} en éxito, sticky={true} en error"
    message_429: "Message severity='warn' con contador regresivo hasta Retry-After"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton replica proporciones exactas de CMP-001 + CMP-002 (CLS < 0.1)"
    tablet: "Adaptado a 8 cols"
    mobile: "Full-width sin desbordamiento"
  accessibility:
    - "role='status' / aria-live='polite' en contador 429 y Toast"
  acceptance:
    - "Ante HTTP 429 (superar 60 req/min por IP), bloquea reintentos hasta finalizar cuenta regresiva"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Ficha pública cargada desde `GET /api/v1/public/activos/qr/:token` (o `FRONTEND_FIRST_STUB`) con `Tag` de `condicion_tecnica` y `disponibilidad`, más botón "Reportar Avería o Incidencia".
- **Loading:** `Skeleton` estructural replicando cabecera y filas de especificaciones (`CLS < 0.1`) cuando la respuesta supere `1000ms` (Nielsen).
- **Empty:** Estado ilustrado para `404 ASSET_NOT_FOUND`: *"Código QR o bien patrimonial no encontrado o inactivo"* con recomendación de verificar la etiqueta física.
- **Error:**
  - `429 TOO_MANY_REQUESTS` (`>60 req/min` por IP): `Message` con temporizador regresivo (`Retry-After`) y botón "Reintentar" deshabilitado hasta llegar a `0s`.
  - Error de red / `5xx`: `Toast` persistente (`sticky: true`) con `traceId` y botón "Reintentar", preservando siempre los datos del formulario de reporte si estaba abierto.
- **Partial / Overflow:** Textos largos de `nombre_lab` o `modelo` usan `text-overflow: ellipsis` + `Tooltip` táctil/hover; vista sin paginación al ser ficha de un único activo.
- **Validación de Formularios & Guardias:**
  - Validar en `onBlur` la primera vez y re-validar en `onChange` **solo** después de que el campo haya mostrado error.
  - `Unsaved Changes Guard`: si `isDirty === true` dentro de `CMP-004` e intenta cerrar el modal (Esc o botón Cancelar), solicitar confirmación antes de descartar.
  - Prevención de *double-submit*: `Button` con `loading={isSubmitting}` y `Idempotency-Key` único por intento de envío.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** `RF-047` y `RF-059` trazados 100% a `CMP-001..CMP-005`, con `Idempotency-Key`, bloqueo `DE_BAJA` y manejo de `429` (`60 req/min`).
- [x] **16.2 Composición Visual:** 1 solo botón primario (`CMP-003`), retícula Base-8, tokens `design-tokens.json`.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`Card`, `Tag`, `Badge`, `Divider`, `Button`, `Dialog`, `Dropdown`, `InputTextarea`, `InputText`, `FileUpload`, `Skeleton`, `Toast`, `Message`).
- [x] **16.4 Responsive:** Mobile-first `360–480px` con densidad Confortable (`48px` hit-area, `≥16px` fuente input), Tablet `768px`, Desktop `≥1280px`.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1` / `3.0:1`, `48x48px` táctil, `trapFocus`, `aria-describedby`, teclado completo).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, peso `≤ 300 KB`, `Skeleton` inicial.

| Dimensión | Peso | Puntaje | Evidencia Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | **20** | `RF-047`, `RF-059`, `INV-ACT-01`, rate limit `60/min` y proyección cerrada |
| Usabilidad y flujo | 15 | **15** | Lectura inmediata + reporte guiado en `Dialog` sin fricción móvil |
| Jerarquía y composición | 15 | **15** | Base-8, densidad Confortable, 1 CTA primario |
| Accesibilidad (WCAG 2.2 AA) | 15 | **15** | Hit-area `≥48px`, `font-size ≥16px`, `<dl>`, `trapFocus` |
| Consistencia de componentes | 10 | **10** | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | **10** | Breakpoints `360px` / `768px` / `1280px` sin scroll horizontal |
| Rendimiento percibido | 10 | **10** | Skeleton fiel, `≤300 KB`, `CLS < 0.1` |
| Documentación y mantenibilidad | 5 | **5** | Fichas YAML completas y trazabilidad a `003_activos.sql` |
| **Total** | **100** | **100** | **Sin bloqueos críticos** |
