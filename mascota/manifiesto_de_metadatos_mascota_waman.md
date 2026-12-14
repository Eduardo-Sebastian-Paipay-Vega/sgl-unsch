# SGL-UNSCH — Manifiesto Maestro y Metadatos de Mascota: Waman (2D Pixel Art)

**Identificador:** SGL-UNSCH-DES-WAMAN-2026-001  
**Versión:** 1.0.0  
**Mascota:** Waman (Halcón andino estilizado — Agente / Compañero UI)  
**Sistema:** Sistema de Gestión Integral de Laboratorios (`sgl-unsch`, IS-488)  
**Ubicación canónica de este documento:** `docs/design/WAMAN_MASCOT_MANIFEST.md`  
**Carpeta canónica de imágenes:** `apps/web/public/mascot/waman/`  
**Propósito:** Fuente de verdad legible por IA (*machine-friendly*) para que cualquier agente de código o desarrollador integre, posicione, anime, optimice y dispare cada sprite de Waman sin ambigüedades.

---

## 1. Reglas Globales de Integración (Leer primero)

### 1.1. Estructura de Carpetas y Convención de Nombres
Todas las imágenes generadas deben guardarse en `apps/web/public/mascot/waman/` con **fondo transparente** (`.png` o `.webp` sin pérdida). **No importar las imágenes como módulos ES** dentro del bundle JS para evitar impactar el límite de **3 MB comprimidos** de Cloudflare Workers (`sgl-unsch-web-opennext-*`).

```text
apps/web/public/mascot/waman/
├── 01-idle-atento.png
├── 02-saludo-bienvenida.png
├── 03-pensativo-procesando.png
├── 04-explicando-mostrando.png
├── 05-escaneando-qr.png
├── 06-auditoria-lupa.png
├── 07-analizando-terminal.png
├── 08-tecnico-reparando.png
├── 09-inspector-sst.png
├── 10-entregando-kit.png
├── 11-error-404-buscando.png
├── 12-error-401-403-bloqueado.png
├── 13-error-429-esperando.png
├── 14-error-500-servidor.png
├── 15-error-503-mantenimiento.png
├── 16-exito-aprobado.png
├── 17-pulgar-arriba-ok.png
├── 18-certificado-acreditacion.png
└── 19-ciclo-vuelo-sheet.png          # Spritesheet horizontal: 4 frames x 1 fila
```

> **Nota sobre transparencia:** Si un asset aún conserva el fondo marfil `#FAF7F3`, aplicar *chroma-key* / recorte antes de pasar a producción. Mientras tanto, sobre `--surface-ground: #FAF7F3` no generará contraste abrupto.

### 1.2. Renderizado Pixel Art Obligatorio
Para evitar desenfoque al escalar en pantallas HiDPI/Retina, **todo** componente que renderice a Waman debe incluir:

```css
.waman-sprite {
  image-rendering: -moz-crisp-edges;
  image-rendering: -webkit-crisp-edges;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  user-select: none;
  pointer-events: none;
  transform-origin: bottom center;
  will-change: transform;
}
```

* En `next/image`, usar `unoptimized={true}` si la optimización altera la grilla de píxeles, y siempre usar dimensiones múltiplos de `16` o `32` (`64`, `96`, `128`, `160`, `192`, `224`, `256`).
* **Accesibilidad (`prefers-reduced-motion`):** Es obligatorio detener todas las animaciones CSS si el usuario tiene activada la reducción de movimiento:

```css
@media (prefers-reduced-motion: reduce) {
  .waman-sprite,
  .waman-sheet {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}
```

### 1.3. Paleta y Tokens Institucionales Asociados
* `--primary` / `--motion-primary`: `#4F000B` (Borgoña)
* `--primary-hover` / `--motion-secondary`: `#7A1E30` (Granate)
* `--accent` / `--motion-accent`: `#AF8846` (Dorado académico)
* `--surface-ground` / `--motion-surface`: `#FAF7F3` (Marfil)
* `--danger` / `--motion-danger`: `#DC2626` (Peligro / Errores críticos)

### 1.4. Escala de Tamaños Estándar (Tokens)
| Token | Desktop | Mobile | Uso típico |
|---|---|---|---|
| `xs` | `48x48px` | `40x40px` | Badges, toasts, tooltips |
| `sm` | `72x72px` | `56x56px` | Esquina de tarjeta, loader inline |
| `md` | `112x112px` | `88x88px` | EmptyState compacto, login, asistente |
| `lg` | `160x160px` | `128x128px` | EmptyState principal, modales de éxito |
| `xl` | `208x208px` | `152x152px` | Pantallas de error HTTP (`/404`, `/500`, `/503`), Hero |

### 1.5. Tipos de Interpolación Permitidos
* **`steps(n, end)`:** Para spritesheets (`19`) o micro-movimientos con estética 100% retro/terminal.
* **`cubic-bezier(0.37, 0, 0.63, 1)` (`easeInOutSine`):** Respiración suave, flotación, espera.
* **`cubic-bezier(0.34, 1.56, 0.64, 1)` (`easeOutBack`):** Entradas amigables, saludo, pulgar arriba, éxito.
* **`cubic-bezier(0.22, 1, 0.36, 1)` (`easeOutCubic`):** Desplazamientos limpios de aparición/cierre.
* **`linear`:** Solo para traslación continua de vuelo en eje X o rotación de indicadores auxiliares.

---

## 2. Tabla Maestra de Mapeo Rápido (Resumen para IA)

| # | Archivo | ID Canónico | Categoría | Tipo | Rutas / Pantallas Principales | Tamaño | Animación CSS | Interpolación |
|---|---|---|---|---|---|---|---|---|
| **01** | `01-idle-atento.png` | `waman.idle` | Base | Static | `/inicio`, `/estados-sistema`, `EmptyState(zero-inbox)` | `md` | `waman-breathe` | `cubic-bezier(0.37, 0, 0.63, 1)` |
| **02** | `02-saludo-bienvenida.png` | `waman.greeting` | Base | Static | `/login`, `/`, `EmptyState(first-use)` | `md` / `lg` | `waman-wave-pop` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **03** | `03-pensativo-procesando.png` | `waman.thinking` | Base | Static | Loaders async, IA, prevalidación `/activos/importar` | `sm` / `md` | `waman-think-tilt` | `cubic-bezier(0.37, 0, 0.63, 1)` |
| **04** | `04-explicando-mostrando.png` | `waman.explaining` | Base | Static | `/base-conocimientos`, onboarding, tooltips/guías | `md` | `waman-nudge-right` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| **05** | `05-escaneando-qr.png` | `waman.scan_qr` | M2 Assets | Static | `/qr/[codigo]`, `/activos/[id]?tab=qr`, `/inventario-movil` | `md` | `waman-scan-pulse` | `cubic-bezier(0.4, 0, 0.2, 1)` |
| **06** | `06-auditoria-lupa.png` | `waman.audit_search` | M2/M4/M5 | Static | `/activos/conciliacion`, `/auditoria`, `/auditoria/consistencia` | `md` | `waman-inspect-sway` | `cubic-bezier(0.37, 0, 0.63, 1)` |
| **07** | `07-analizando-terminal.png` | `waman.terminal` | M2/M4 | Static | `/laboratorios/[id]/estaciones`, `/analitica`, `/monitoreo-ambiental` | `md` / `lg` | `waman-type-tap` | `steps(2, end)` |
| **08** | `08-tecnico-reparando.png` | `waman.repairing` | M3 Support | Static | `/incidencias`, `/incidencias/[id]`, `/mantenimientos` | `md` | `waman-work-bounce` | `steps(3, end)` |
| **09** | `09-inspector-sst.png` | `waman.sst_guard` | M3 Support | Static | `/sst`, `/insumos` (RESPEL/RAEE) | `md` | `waman-stand-firm` | `cubic-bezier(0.22, 1, 0.36, 1)` |
| **10** | `10-entregando-kit.png` | `waman.deliver_kit` | M3/M6 | Static | `/prestamos-instrumental`, `/practicas?tab=despacho`, `/almacen-repuestos` | `md` | `waman-offer-step` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **11** | `11-error-404-buscando.png` | `waman.error_404` | System | Static | `/404` (`not-found.tsx`), `EmptyState(no-results)` | `xl` / `lg` | `waman-look-around` | `cubic-bezier(0.45, 0, 0.55, 1)` |
| **12** | `12-error-401-403-bloqueado.png` | `waman.error_auth` | System | Static | `/401`, `/403`, bloqueo `423` en `/login` | `xl` / `md` | `waman-shield-lock` | `cubic-bezier(0.36, 0.07, 0.19, 0.97)` |
| **13** | `13-error-429-esperando.png` | `waman.error_429` | System | Static | `/429` (rate limit), colas largas / retry countdown | `xl` | `waman-wait-bob` | `cubic-bezier(0.37, 0, 0.63, 1)` |
| **14** | `14-error-500-servidor.png` | `waman.error_500` | System | Static | `/error/500`, `/502`, `/504`, `/offline`, `ErrorState` | `xl` / `lg` | `waman-dizzy-jitter` | `steps(4, end)` |
| **15** | `15-error-503-mantenimiento.png` | `waman.error_503` | System | Static | `/mantenimiento` (rewrite desde `/503`) | `xl` | `waman-idle-sway` | `cubic-bezier(0.37, 0, 0.63, 1)` |
| **16** | `16-exito-aprobado.png` | `waman.success` | Feedback | Static | Confirmación `/activos/importar`, cierre de ticket, alta exitosa | `lg` / `md` | `waman-celebrate-jump` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **17** | `17-pulgar-arriba-ok.png` | `waman.ok` | Feedback | Static | `Toast(success)`, conformidad `RF-045`, `EmptyState(zero-inbox)` compacto | `xs` / `sm` | `waman-pop-confirm` | `cubic-bezier(0.34, 1.56, 0.64, 1)` |
| **18** | `18-certificado-acreditacion.png` | `waman.accreditation` | M4 Quality | Static | `/acreditacion` (dossier SUNEDU/ICACIT), `/metrologia` | `lg` | `waman-proud-float` | `cubic-bezier(0.37, 0, 0.63, 1)` |
| **19** | `19-ciclo-vuelo-sheet.png` | `waman.flying` | Motion | Spritesheet (4f) | Transiciones largas, pantalla de carga global, `/open-lab`, easter egg | `sm` / `md` | `waman-flap` + `waman-glide` | `steps(4, end)` + `easeInOutSine` |

---

## 3. Fichas Detalladas de Metadatos (01 al 19)

### 01. Reposo Atento (`01-idle-atento.png`)
```yaml
id: "waman.idle"
index: 1
filename: "01-idle-atento.png"
path: "/mascot/waman/01-idle-atento.png"
type: "static_sprite"
category: "base"
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 112, mobile: 88, aspect_ratio: "1:1" }
alt_text: "Waman en postura de reposo atento supervisando el sistema"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M4-01"
      route: "/inicio"
      slot: "header-welcome-banner-right"
      alignment: "bottom-right"
    - code: "SHARED"
      route: "*"
      slot: "EmptyState[variant='zero-inbox']"
      alignment: "center"
    - code: "SYSTEM"
      route: "/estados-sistema"
      slot: "showcase-card"
      alignment: "center"
triggers:
  enter_on: ["component_mount", "idle_timeout_8s", "return_from_action"]
  exit_on: ["hover_widget", "api_loading", "api_error"]
  hover_transition_to: "waman.greeting"
  click_action: "none_or_open_quick_help"
animation:
  name: "waman-breathe"
  property: "transform"
  keyframes: "0%, 100% { transform: translateY(0) scaleY(1); } 50% { transform: translateY(-2px) scaleY(1.02); }"
  duration_ms: 2800
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: null
```

### 02. Saludo de Bienvenida (`02-saludo-bienvenida.png`)
```yaml
id: "waman.greeting"
index: 2
filename: "02-saludo-bienvenida.png"
path: "/mascot/waman/02-saludo-bienvenida.png"
type: "static_sprite"
category: "base"
facing: "front-right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 128, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman saludando con el ala levantada en señal de bienvenida"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-AUT-01"
      route: "/login"
      slot: "auth-card-top-badge"
      alignment: "center"
    - code: "SCR-PUB-01"
      route: "/"
      slot: "hero-companion-slot"
      alignment: "bottom-right"
    - code: "SHARED"
      route: "*"
      slot: "EmptyState[variant='first-use']"
      alignment: "center"
triggers:
  enter_on: ["first_visit", "login_page_mount", "session_started"]
  exit_on: ["after_3500ms_to_idle", "form_submit_start"]
  return_to: "waman.idle"
animation:
  name: "waman-wave-pop"
  property: "transform"
  keyframes: "0% { transform: scale(0.88) rotate(-4deg); } 55% { transform: scale(1.04) rotate(3deg); } 100% { transform: scale(1) rotate(0deg); }"
  duration_ms: 750
  delay_ms: 100
  iteration_count: "1"
  interpolation: "cubic-bezier(0.34, 1.56, 0.64, 1)"
  secondary_loop:
    name: "waman-breathe"
    duration_ms: 2600
    interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: "waman.idle"
```

### 03. Pensativo / Procesando (`03-pensativo-procesando.png`)
```yaml
id: "waman.thinking"
index: 3
filename: "03-pensativo-procesando.png"
path: "/mascot/waman/03-pensativo-procesando.png"
type: "static_sprite"
category: "base"
facing: "right"
anchor: "bottom-center"
size_token: "sm"
dimensions_px: { desktop: 88, mobile: 72, aspect_ratio: "1:1" }
alt_text: "Waman pensando mientras se procesa la solicitud"
aria_hidden: false
aria_live: "polite"
z_index: 20
placement:
  screens:
    - code: "SCR-M2-05"
      route: "/activos/importar"
      slot: "prevalidation-loading-panel"
      alignment: "center"
    - code: "SCR-M4-05"
      route: "/acreditacion"
      slot: "dossier-generating-state"
      alignment: "center"
    - code: "SHARED"
      route: "*"
      slot: "async-processing-overlay"
      alignment: "center"
triggers:
  enter_on: ["request_pending_over_400ms", "import_prevalidating", "report_generating"]
  exit_on: ["request_success", "request_error"]
  success_transition_to: "waman.success"
  error_transition_to: "waman.error_500"
animation:
  name: "waman-think-tilt"
  property: "transform"
  keyframes: "0%, 100% { transform: rotate(0deg) translateY(0); } 50% { transform: rotate(-4deg) translateY(-3px); }"
  duration_ms: 1800
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 04. Explicando / Mostrando (`04-explicando-mostrando.png`)
```yaml
id: "waman.explaining"
index: 4
filename: "04-explicando-mostrando.png"
path: "/mascot/waman/04-explicando-mostrando.png"
type: "static_sprite"
category: "base"
facing: "right"
anchor: "bottom-left"
size_token: "md"
dimensions_px: { desktop: 112, mobile: 88, aspect_ratio: "1:1" }
alt_text: "Waman señalando hacia la derecha para mostrar una guía o recomendación"
aria_hidden: true
z_index: 15
placement:
  screens:
    - code: "SCR-M3-08"
      route: "/base-conocimientos"
      slot: "guide-intro-left"
      alignment: "bottom-left"
    - code: "SCR-M2-02"
      route: "/activos/nuevo"
      slot: "wizard-helper-tip-left"
      alignment: "bottom-left"
    - code: "SHARED"
      route: "*"
      slot: "onboarding-popover-left"
      alignment: "left"
  layout_rule: "Ubicar siempre a la IZQUIERDA del texto o tarjeta que señala. Si debe ir a la derecha, aplicar scaleX(-1)."
triggers:
  enter_on: ["helper_tip_open", "onboarding_step_active", "empty_guide_view"]
  exit_on: ["helper_tip_dismiss"]
animation:
  name: "waman-nudge-right"
  property: "transform"
  keyframes: "0%, 100% { transform: translateX(0); } 40% { transform: translateX(4px); }"
  duration_ms: 2200
  delay_ms: 150
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.22, 1, 0.36, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 05. Escaneando Código QR (`05-escaneando-qr.png`)
```yaml
id: "waman.scan_qr"
index: 5
filename: "05-escaneando-qr.png"
path: "/mascot/waman/05-escaneando-qr.png"
type: "static_sprite"
category: "module_m2_assets"
module: "M2:assets"
rfs: ["RF-010", "RF-047", "RF-059", "RF-065"]
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 120, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman escaneando una etiqueta de código QR de un activo"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-PUB-02"
      route: "/qr/[codigo]"
      slot: "qr-verification-header"
      alignment: "right"
    - code: "SCR-M2-03"
      route: "/activos/[id]?tab=qr"
      slot: "qr-download-helper"
      alignment: "left"
    - code: "SCR-M2-11"
      route: "/inventario-movil"
      slot: "scanner-standby-center"
      alignment: "center"
triggers:
  enter_on: ["qr_page_load", "scanner_camera_idle", "qr_tab_selected"]
  exit_on: ["qr_scan_matched", "qr_not_found"]
  success_transition_to: "waman.ok"
  error_transition_to: "waman.error_404"
animation:
  name: "waman-scan-pulse"
  property: "transform, filter"
  keyframes: "0%, 100% { transform: translateY(0); filter: drop-shadow(0 0 0 rgba(175,136,70,0)); } 50% { transform: translateY(-2px); filter: drop-shadow(0 0 6px rgba(175,136,70,0.45)); }"
  duration_ms: 1900
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.4, 0, 0.2, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 06. Auditoría con Lupa (`06-auditoria-lupa.png`)
```yaml
id: "waman.audit_search"
index: 6
filename: "06-auditoria-lupa.png"
path: "/mascot/waman/06-auditoria-lupa.png"
type: "static_sprite"
category: "module_m2_m4_m5_audit"
module: "M2:assets | M4:analytics | M5:integrity"
rfs: ["RF-037", "RF-049", "RF-052", "RF-069"]
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 120, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman inspeccionando un componente con una lupa para auditoría"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M2-06"
      route: "/activos/conciliacion"
      slot: "reconciliation-empty-or-header"
      alignment: "center"
    - code: "SCR-M5-01"
      route: "/auditoria"
      slot: "audit-banner-right"
      alignment: "bottom-right"
    - code: "SCR-M4-07"
      route: "/auditoria/consistencia"
      slot: "consistency-scan-card"
      alignment: "center"
triggers:
  enter_on: ["audit_view_mount", "reconciliation_running", "consistency_check_start"]
  exit_on: ["audit_clean_complete"]
  success_transition_to: "waman.ok"
animation:
  name: "waman-inspect-sway"
  property: "transform"
  keyframes: "0%, 100% { transform: translateX(0) rotate(0deg); } 50% { transform: translateX(3px) rotate(2deg); }"
  duration_ms: 2400
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 07. Analizando en Terminal (`07-analizando-terminal.png`)
```yaml
id: "waman.terminal"
index: 7
filename: "07-analizando-terminal.png"
path: "/mascot/waman/07-analizando-terminal.png"
type: "static_sprite"
category: "module_m2_m4_telemetry"
module: "M2:assets | M4:analytics"
rfs: ["RF-056", "RF-070", "RF-072", "RF-089"]
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 128, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman analizando métricas y telemetría en una terminal"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M2-10"
      route: "/laboratorios/[id]/estaciones"
      slot: "telemetry-status-header"
      alignment: "bottom-right"
    - code: "SCR-M4-04"
      route: "/analitica"
      slot: "analytics-empty-state"
      alignment: "center"
    - code: "SCR-M4-06"
      route: "/monitoreo-ambiental"
      slot: "iot-waiting-stream"
      alignment: "center"
triggers:
  enter_on: ["telemetry_stream_active", "analytics_loading", "iot_panel_open"]
  exit_on: ["stream_disconnected"]
  error_transition_to: "waman.error_500"
animation:
  name: "waman-type-tap"
  property: "transform"
  keyframes: "0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); }"
  duration_ms: 480
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "steps(2, end)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.thinking"
```

### 08. Técnico Reparando (`08-tecnico-reparando.png`)
```yaml
id: "waman.repairing"
index: 8
filename: "08-tecnico-reparando.png"
path: "/mascot/waman/08-tecnico-reparando.png"
type: "static_sprite"
category: "module_m3_support"
module: "M3:support"
rfs: ["RF-018", "RF-024", "RF-025", "RF-026", "RF-050"]
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 128, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman con llave inglesa reparando un equipo de laboratorio"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M3-01"
      route: "/incidencias"
      slot: "support-banner-right"
      alignment: "bottom-right"
    - code: "SCR-M3-02"
      route: "/incidencias/[id]"
      slot: "status-panel[state='EN_ATENCION|EN_DIAGNOSTICO']"
      alignment: "center"
    - code: "SCR-M3-03"
      route: "/mantenimientos"
      slot: "preventive-plan-header"
      alignment: "bottom-right"
triggers:
  enter_on: ["incident_in_progress", "maintenance_active"]
  exit_on: ["incident_resolved", "incident_closed"]
  success_transition_to: "waman.ok"
animation:
  name: "waman-work-bounce"
  property: "transform"
  keyframes: "0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-2px) rotate(-2deg); }"
  duration_ms: 620
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "steps(3, end)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 09. Inspector SST / Seguridad (`09-inspector-sst.png`)
```yaml
id: "waman.sst_guard"
index: 9
filename: "09-inspector-sst.png"
path: "/mascot/waman/09-inspector-sst.png"
type: "static_sprite"
category: "module_m3_sst"
module: "M3:support | M2:assets"
rfs: ["RF-080", "RF-081", "RF-082"]
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 120, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman con casco de seguridad y checklist supervisando protocolos SST"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M3-04"
      route: "/sst"
      slot: "sst-protocol-header"
      alignment: "bottom-right"
    - code: "SCR-M2-09"
      route: "/insumos"
      slot: "respel-safety-notice-left"
      alignment: "left"
triggers:
  enter_on: ["sst_page_load", "msds_modal_open", "epp_checklist_pending"]
  exit_on: ["epp_checklist_completed"]
  success_transition_to: "waman.ok"
animation:
  name: "waman-stand-firm"
  property: "transform"
  keyframes: "0% { transform: translateY(6px); opacity: 0; } 100% { transform: translateY(0); opacity: 1; }"
  duration_ms: 450
  delay_ms: 0
  iteration_count: "1"
  interpolation: "cubic-bezier(0.22, 1, 0.36, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 10. Entregando Kit / Herramientas (`10-entregando-kit.png`)
```yaml
id: "waman.deliver_kit"
index: 10
filename: "10-entregando-kit.png"
path: "/mascot/waman/10-entregando-kit.png"
type: "static_sprite"
category: "module_m3_m6_loans"
module: "M3:support | M6:academic"
rfs: ["RF-048", "RF-068", "RF-079", "RF-084"]
facing: "right"
anchor: "bottom-center"
size_token: "md"
dimensions_px: { desktop: 120, mobile: 96, aspect_ratio: "1:1" }
alt_text: "Waman entregando una caja con kit de instrumental de laboratorio"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M3-05"
      route: "/prestamos-instrumental"
      slot: "loan-checkout-header"
      alignment: "bottom-right"
    - code: "SCR-M6-01"
      route: "/practicas?tab=despacho"
      slot: "supply-dispatch-empty"
      alignment: "center"
    - code: "SCR-M3-07"
      route: "/almacen-repuestos"
      slot: "dispatch-drawer-top"
      alignment: "center"
triggers:
  enter_on: ["loan_form_open", "dispatch_ready"]
  exit_on: ["loan_signed_and_saved"]
  success_transition_to: "waman.success"
animation:
  name: "waman-offer-step"
  property: "transform"
  keyframes: "0% { transform: translateX(-8px) scale(0.95); } 100% { transform: translateX(0) scale(1); }"
  duration_ms: 520
  delay_ms: 0
  iteration_count: "1"
  interpolation: "cubic-bezier(0.34, 1.56, 0.64, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.idle"
```

### 11. Buscando / 404 Not Found (`11-error-404-buscando.png`)
```yaml
id: "waman.error_404"
index: 11
filename: "11-error-404-buscando.png"
path: "/mascot/waman/11-error-404-buscando.png"
type: "static_sprite"
category: "system_state"
http_codes: [404]
facing: "right"
anchor: "bottom-center"
size_token: "xl"
dimensions_px: { desktop: 208, mobile: 152, aspect_ratio: "1:1" }
alt_text: "Waman buscando con una linterna porque el recurso no fue encontrado"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SYS-404"
      route: "/404"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SHARED"
      route: "*"
      slot: "EmptyState[variant='no-results']"
      alignment: "center"
      override_size_token: "lg"
triggers:
  enter_on: ["http_404", "datatable_zero_filtered_results", "qr_code_unknown"]
  exit_on: ["filters_cleared", "navigate_home"]
animation:
  name: "waman-look-around"
  property: "transform"
  keyframes: "0%, 100% { transform: translateX(0) rotate(0deg); } 25% { transform: translateX(-5px) rotate(-3deg); } 75% { transform: translateX(5px) rotate(3deg); }"
  duration_ms: 3200
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.45, 0, 0.55, 1)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: null
```

### 12. Acceso Restringido / 401 & 403 Forbidden (`12-error-401-403-bloqueado.png`)
```yaml
id: "waman.error_auth"
index: 12
filename: "12-error-401-403-bloqueado.png"
path: "/mascot/waman/12-error-401-403-bloqueado.png"
type: "static_sprite"
category: "system_state"
http_codes: [401, 403, 423]
rfs: ["RF-001", "RF-002"]
facing: "front"
anchor: "bottom-center"
size_token: "xl"
dimensions_px: { desktop: 208, mobile: 152, aspect_ratio: "1:1" }
alt_text: "Waman en postura de guardia resguardando un acceso restringido"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SYS-401"
      route: "/401"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SYS-403"
      route: "/403"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SCR-AUT-01"
      route: "/login"
      slot: "account-locked-banner"
      alignment: "center"
      override_size_token: "md"
triggers:
  enter_on: ["http_401", "http_403", "http_423_account_locked"]
  exit_on: ["navigate_login", "navigate_back"]
animation:
  name: "waman-shield-lock"
  property: "transform"
  keyframes: "0%, 100% { transform: translateX(0); } 20% { transform: translateX(-4px); } 40% { transform: translateX(4px); } 60% { transform: translateX(-2px); } 80% { transform: translateX(2px); }"
  duration_ms: 480
  delay_ms: 0
  iteration_count: "1"
  interpolation: "cubic-bezier(0.36, 0.07, 0.19, 0.97)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: null
```

### 13. Esperando / 429 Too Many Requests (`13-error-429-esperando.png`)
```yaml
id: "waman.error_429"
index: 13
filename: "13-error-429-esperando.png"
path: "/mascot/waman/13-error-429-esperando.png"
type: "static_sprite"
category: "system_state"
http_codes: [429]
rfs: ["RF-001", "RF-047"]
facing: "right"
anchor: "bottom-center"
size_token: "xl"
dimensions_px: { desktop: 208, mobile: 152, aspect_ratio: "1:1" }
alt_text: "Waman esperando pacientemente junto a un reloj de arena"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SYS-429"
      route: "/429"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SCR-PUB-02"
      route: "/qr/[codigo]"
      slot: "rate-limit-cooldown-card"
      alignment: "center"
      override_size_token: "md"
triggers:
  enter_on: ["http_429_rate_limited"]
  exit_on: ["retry_after_countdown_zero"]
animation:
  name: "waman-wait-bob"
  property: "transform"
  keyframes: "0%, 100% { transform: translateY(0); } 50% { transform: translateY(-2px); }"
  duration_ms: 2000
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: null
```

### 14. Error de Servidor / 500 Internal Error (`14-error-500-servidor.png`)
```yaml
id: "waman.error_500"
index: 14
filename: "14-error-500-servidor.png"
path: "/mascot/waman/14-error-500-servidor.png"
type: "static_sprite"
category: "system_state"
http_codes: [400, 500, 502, 504]
facing: "front-right"
anchor: "bottom-center"
size_token: "xl"
dimensions_px: { desktop: 208, mobile: 152, aspect_ratio: "1:1" }
alt_text: "Waman mareado sosteniendo un cable con chispas indicando un fallo técnico"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SYS-500"
      route: "/error/500"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SYS-502"
      route: "/502"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SYS-504"
      route: "/504"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SYS-OFFLINE"
      route: "/offline"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SYS-400"
      route: "/400"
      slot: "system-state-illustration"
      alignment: "center"
    - code: "SHARED"
      route: "*"
      slot: "ErrorState"
      alignment: "center"
      override_size_token: "lg"
triggers:
  enter_on: ["http_500", "http_502", "http_504", "http_400", "window_offline", "error_boundary_catch"]
  exit_on: ["retry_clicked", "window_online"]
animation:
  name: "waman-dizzy-jitter"
  property: "transform"
  keyframes: "0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(-2deg); } 50% { transform: rotate(2deg); } 75% { transform: rotate(-1deg); }"
  duration_ms: 900
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "steps(4, end)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: null
```

### 15. Mantenimiento Programado / 503 (`15-error-503-mantenimiento.png`)
```yaml
id: "waman.error_503"
index: 15
filename: "15-error-503-mantenimiento.png"
path: "/mascot/waman/15-error-503-mantenimiento.png"
type: "static_sprite"
category: "system_state"
http_codes: [503]
facing: "front-right"
anchor: "bottom-center"
size_token: "xl"
dimensions_px: { desktop: 208, mobile: 152, aspect_ratio: "1:1" }
alt_text: "Waman con gorra técnica y cono de advertencia durante mantenimiento programado"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SYS-503"
      route: "/mantenimiento"
      slot: "system-state-illustration"
      alignment: "center"
triggers:
  enter_on: ["http_503_service_unavailable", "maintenance_mode_flag_true"]
  exit_on: ["health_ready_ok"]
animation:
  name: "waman-idle-sway"
  property: "transform"
  keyframes: "0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-2px) rotate(1deg); }"
  duration_ms: 3000
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "eager"
fallback_id: null
```

### 16. ¡Éxito! / Aprobado (`16-exito-aprobado.png`)
```yaml
id: "waman.success"
index: 16
filename: "16-exito-aprobado.png"
path: "/mascot/waman/16-exito-aprobado.png"
type: "static_sprite"
category: "feedback"
facing: "front"
anchor: "bottom-center"
size_token: "lg"
dimensions_px: { desktop: 160, mobile: 128, aspect_ratio: "1:1" }
alt_text: "Waman saltando con las alas abiertas celebrando una operación exitosa"
aria_hidden: true
z_index: 30
placement:
  screens:
    - code: "SCR-M2-05"
      route: "/activos/importar"
      slot: "step-3-import-confirmed"
      alignment: "center"
    - code: "SCR-M2-02"
      route: "/activos/nuevo"
      slot: "asset-created-dialog"
      alignment: "center"
    - code: "SCR-M3-02"
      route: "/incidencias/[id]"
      slot: "incident-closed-dialog"
      alignment: "center"
triggers:
  enter_on: ["import_batch_committed", "major_workflow_completed"]
  exit_on: ["dialog_closed", "after_3000ms_to_ok"]
  return_to: "waman.ok"
animation:
  name: "waman-celebrate-jump"
  property: "transform"
  keyframes: "0% { transform: translateY(8px) scale(0.9); } 45% { transform: translateY(-14px) scale(1.06); } 75% { transform: translateY(0) scale(0.98); } 100% { transform: translateY(-4px) scale(1); }"
  duration_ms: 850
  delay_ms: 0
  iteration_count: "1"
  interpolation: "cubic-bezier(0.34, 1.56, 0.64, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.ok"
```

### 17. Pulgar Arriba (`17-pulgar-arriba-ok.png`)
```yaml
id: "waman.ok"
index: 17
filename: "17-pulgar-arriba-ok.png"
path: "/mascot/waman/17-pulgar-arriba-ok.png"
type: "static_sprite"
category: "feedback"
rfs: ["RF-045"]
facing: "front-right"
anchor: "bottom-center"
size_token: "xs"
dimensions_px: { desktop: 56, mobile: 44, aspect_ratio: "1:1" }
alt_text: "Waman dando pulgar arriba en señal de conformidad"
aria_hidden: true
z_index: 40
placement:
  screens:
    - code: "SHARED"
      route: "*"
      slot: "Toast[severity='success']"
      alignment: "left"
    - code: "SCR-M2-05"
      route: "/activos/importar"
      slot: "step-2-zero-errors-badge"
      alignment: "left"
    - code: "SCR-M3-02"
      route: "/incidencias/[id]"
      slot: "conformity-approved-badge"
      alignment: "left"
triggers:
  enter_on: ["toast_success_show", "prevalidation_zero_errors", "conformity_checked"]
  exit_on: ["toast_auto_hide"]
animation:
  name: "waman-pop-confirm"
  property: "transform"
  keyframes: "0% { transform: scale(0.6) rotate(-8deg); opacity: 0; } 70% { transform: scale(1.08) rotate(2deg); opacity: 1; } 100% { transform: scale(1) rotate(0deg); opacity: 1; }"
  duration_ms: 380
  delay_ms: 0
  iteration_count: "1"
  interpolation: "cubic-bezier(0.34, 1.56, 0.64, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: null
```

### 18. Certificado / Acreditación SUNEDU-ICACIT (`18-certificado-acreditacion.png`)
```yaml
id: "waman.accreditation"
index: 18
filename: "18-certificado-acreditacion.png"
path: "/mascot/waman/18-certificado-acreditacion.png"
type: "static_sprite"
category: "module_m4_quality"
module: "M4:analytics | M3:support"
rfs: ["RF-061", "RF-075", "RF-087", "RF-088"]
facing: "right"
anchor: "bottom-center"
size_token: "lg"
dimensions_px: { desktop: 152, mobile: 112, aspect_ratio: "1:1" }
alt_text: "Waman sosteniendo un diploma con sello dorado de acreditación universitaria"
aria_hidden: true
z_index: 10
placement:
  screens:
    - code: "SCR-M4-05"
      route: "/acreditacion"
      slot: "dossier-ready-hero-right"
      alignment: "bottom-right"
    - code: "SCR-M3-06"
      route: "/metrologia"
      slot: "calibration-certificate-valid"
      alignment: "center"
      override_size_token: "md"
triggers:
  enter_on: ["accreditation_page_load", "dossier_pdf_ready", "calibration_valid"]
  exit_on: ["navigate_away"]
animation:
  name: "waman-proud-float"
  property: "transform"
  keyframes: "0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); }"
  duration_ms: 2800
  delay_ms: 0
  iteration_count: "infinite"
  interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "static"
priority_loading: "lazy"
fallback_id: "waman.success"
```

### 19. Ciclo de Vuelo / En Vuelo (`19-ciclo-vuelo-sheet.png`)
```yaml
id: "waman.flying"
index: 19
filename: "19-ciclo-vuelo-sheet.png"
path: "/mascot/waman/19-ciclo-vuelo-sheet.png"
type: "spritesheet"
category: "motion"
spritesheet:
  layout: "horizontal_strip"
  columns: 4
  rows: 1
  total_frames: 4
  fps: 8
  frame_order:
    - { frame: 0, pose: "wings_down_flap" }
    - { frame: 1, pose: "wings_level_glide" }
    - { frame: 2, pose: "wings_high_flap_up" }
    - { frame: 3, pose: "wings_angled_sweep_down" }
  css_background_size: "400% 100%"
facing: "right"
anchor: "center"
size_token: "md"
dimensions_px: { frame_desktop: 96, frame_mobile: 72, aspect_ratio: "1:1" }
alt_text: "Waman volando mientras el sistema carga o navega"
aria_hidden: true
z_index: 50
placement:
  screens:
    - code: "SHARED"
      route: "*"
      slot: "global-route-loading-screen"
      alignment: "center"
    - code: "SCR-M6-03"
      route: "/open-lab"
      slot: "open-lab-banner-ambient"
      alignment: "top-right"
      override_size_token: "sm"
triggers:
  enter_on: ["full_page_suspense_over_600ms", "workflow_export_polling", "konami_or_logo_5_clicks"]
  exit_on: ["suspense_resolved", "export_ready"]
animation:
  primary_sprite_cycle:
    name: "waman-flap"
    property: "background-position"
    keyframes: "from { background-position: 0% 0%; } to { background-position: -400% 0%; }"
    duration_ms: 500
    iteration_count: "infinite"
    interpolation: "steps(4, end)"
  secondary_motion:
    name: "waman-glide"
    property: "transform"
    keyframes: "0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-6px); }"
    duration_ms: 1200
    iteration_count: "infinite"
    interpolation: "cubic-bezier(0.37, 0, 0.63, 1)"
  reduced_motion: "show_frame_1_static"
priority_loading: "lazy"
fallback_id: "waman.thinking"
```

---

## 4. Keyframes CSS de Referencia (Listos para `globals.css`)

```css
/* Base pixel art */
.waman-sprite {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
  user-select: none;
  pointer-events: none;
  transform-origin: bottom center;
}

.waman-sheet-4f {
  background-repeat: no-repeat;
  background-size: 400% 100%;
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

@keyframes waman-breathe {
  0%, 100% { transform: translateY(0) scaleY(1); }
  50% { transform: translateY(-2px) scaleY(1.02); }
}

@keyframes waman-wave-pop {
  0% { transform: scale(0.88) rotate(-4deg); }
  55% { transform: scale(1.04) rotate(3deg); }
  100% { transform: scale(1) rotate(0deg); }
}

@keyframes waman-think-tilt {
  0%, 100% { transform: rotate(0deg) translateY(0); }
  50% { transform: rotate(-4deg) translateY(-3px); }
}

@keyframes waman-nudge-right {
  0%, 100% { transform: translateX(0); }
  40% { transform: translateX(4px); }
}

@keyframes waman-scan-pulse {
  0%, 100% { transform: translateY(0); filter: drop-shadow(0 0 0 rgba(175, 136, 70, 0)); }
  50% { transform: translateY(-2px); filter: drop-shadow(0 0 6px rgba(175, 136, 70, 0.45)); }
}

@keyframes waman-inspect-sway {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  50% { transform: translateX(3px) rotate(2deg); }
}

@keyframes waman-type-tap {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2px); }
}

@keyframes waman-work-bounce {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-2px) rotate(-2deg); }
}

@keyframes waman-stand-firm {
  0% { transform: translateY(6px); opacity: 0; }
  100% { transform: translateY(0); opacity: 1; }
}

@keyframes waman-offer-step {
  0% { transform: translateX(-8px) scale(0.95); }
  100% { transform: translateX(0) scale(1); }
}

@keyframes waman-look-around {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  25% { transform: translateX(-5px) rotate(-3deg); }
  75% { transform: translateX(5px) rotate(3deg); }
}

@keyframes waman-shield-lock {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-4px); }
  40% { transform: translateX(4px); }
  60% { transform: translateX(-2px); }
  80% { transform: translateX(2px); }
}

@keyframes waman-wait-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2px); }
}

@keyframes waman-dizzy-jitter {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-2deg); }
  50% { transform: rotate(2deg); }
  75% { transform: rotate(-1deg); }
}

@keyframes waman-idle-sway {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-2px) rotate(1deg); }
}

@keyframes waman-celebrate-jump {
  0% { transform: translateY(8px) scale(0.9); }
  45% { transform: translateY(-14px) scale(1.06); }
  75% { transform: translateY(0) scale(0.98); }
  100% { transform: translateY(-4px) scale(1); }
}

@keyframes waman-pop-confirm {
  0% { transform: scale(0.6) rotate(-8deg); opacity: 0; }
  70% { transform: scale(1.08) rotate(2deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}

@keyframes waman-proud-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

@keyframes waman-flap {
  from { background-position: 0% 0%; }
  to { background-position: -400% 0%; }
}

@keyframes waman-glide {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}

@media (prefers-reduced-motion: reduce) {
  .waman-sprite,
  .waman-sheet-4f {
    animation: none !important;
    transition: none !important;
    transform: none !important;
  }
}
```

---

## 5. Instrucciones Directas para Agentes de IA

Cuando implementes a Waman en `apps/web`:

1. **Componente único reutilizable:** Crear `apps/web/src/shared/components/WamanMascot.tsx` que reciba `id` (los 19 IDs canónicos), `size` (`xs | sm | md | lg | xl`), `flipX?: boolean` y `className?: string`.
2. **Registro tipado:** Compilar los metadatos de la Sección 3 en `apps/web/src/shared/components/waman.manifest.ts` usando `as const`.
3. **No sobrecargar pantallas:** Mostrar **como máximo 1 instancia visible** de Waman por viewport (excepto en `/estados-sistema`).
4. **Prioridad de estado en una misma pantalla:** `error (11-15)` > `loading/thinking (03, 19)` > `feedback (16-17)` > `contexto de módulo (05-10, 18)` > `idle/saludo (01-02)`.
5. **Respetar transparencia y peso:** Optimizar cada archivo en `apps/web/public/mascot/waman/` por debajo de `40 KB` (`80 KB` para `19-ciclo-vuelo-sheet.png`). Si un archivo aún no existe en disco durante el desarrollo, ocultarlo limpiamente con `onError` o usar su `fallback_id`.