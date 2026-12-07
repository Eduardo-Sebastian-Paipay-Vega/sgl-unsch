# 01. Diseño Frontend y Componentes (#frontend) — SCR-003: Inicio de Sesión Institucional (Autenticación y RBAC)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json`, `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-003` · Ruta `/login` · RF: **RF-001** · CU: **CU-AUT-01**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología (`UI-STD-001`):** `Acceso/Auth` (Sección 2.1 UI-STD-001).
- **Layout:** `AuthCardLayout` (Tarjeta centrada `max-w-[440px]` sobre fondo borgoña institucional `#4F000B` con acento dorado `#AF8846` y superficie marfil `#FAF7F3`).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, gutter `24px`) / Tablet `768–1279px` (8 cols, gutter `16px`) / Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** `Estándar` (inputs `40px` en escritorio, `44–48px` en móvil, fuente inputs móvil `≥16px` para evitar zoom automático en iOS Safari).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Acceso/Auth` (Tarjeta centrada `440px`) | Split-screen complejo con widgets | `RF-001` exige foco absoluto en credenciales y cero distracciones antes de autenticar |
| **Densidad** | `Estándar` (`40px` desktop / `44–48px` móvil) | `Compacta` (`32px`) | Formulario corto (3 campos); prioriza precisión táctil y lectura clara de errores `401/403/429` |
| **Controles** | `InputText + FloatLabel`, `Password` (`toggleMask`, `feedback={false}`), `Checkbox` | Input HTML nativo sin toggle | `feedback={false}` evita medidor de creación en login; `toggleMask` cumple usabilidad WCAG y gestores de claves |
| **Feedback de Error** | `Message` inline persistente + `Toast` (`sticky: true`) en error de red/bloqueo | Alerta temporal que desaparece en 3s | Ante `401/403/429` (`RN-SEG-03`), el usuario debe leer el motivo sin perder su correo ingresado |
| **Estrategia Móvil (<768px)** | Tarjeta al `92%` del ancho (`max-w-[440px]`), padding `24px`, `font-size: 16px` | Tarjeta fija de `440px` con overflow | Evita scroll horizontal y zoom iOS al abrir el teclado virtual en pantallas de `360–390px` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | AuthCard | `Card` | Centrada `max-w-[440px]`, borde `#AF8846` | `RF-001` — Contenedor institucional con escudo UNSCH y título `<h1>` | Sí |
| `CMP-002` | IdentifierInput | `InputText` + `FloatLabel` | `type="email"`, `autoComplete="username"`, `autoFocus` | `RF-001` — Captura de correo `@unsch.edu.pe` con validación `onBlur` | Sí |
| `CMP-003` | PasswordField | `Password` | `toggleMask`, `feedback={false}`, `autoComplete="current-password"` | `RF-001` — Captura segura de contraseña compatible con gestores | Sí |
| `CMP-004` | RememberSessionToggle | `Checkbox` | Binario opcional (`remember_me`) con `<label>` asociado | `RF-001` — Preferencia de duración de sesión | No |
| `CMP-005` | SubmitAction | `Button` | Único primario (`loading`, `severity="primary"`, `type="submit"`) | `RF-001` — Envía credenciales con bloqueo anti-double-submit | Sí |
| `CMP-006` | FeedbackAlert | `Message` + `Toast` | `Message` inline (`severity="error"|"warn"`) + `Toast` (`sticky: true`) | `RF-001` — Comunica `401`, `403` (inactiva/suspendida), `429` (`RN-SEG-03`) o error de red | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — AuthCard (`Card`)
```yaml
component:
  id: CMP-001
  name: AuthCard
  ui_library_component: "Card"
  traces_rf: "RF-001"
  purpose: "Contenedor institucional centrado con escudo UNSCH y jerarquía de acceso"
  variant: "Centered max-w-[440px]"
  props:
    Card: { className: "w-full max-w-[440px] rounded-2xl shadow-lg border border-[#AF8846]/30 bg-[#FAF7F3]" }
  states_required: [default, loading, error]
  responsive:
    desktop: "Centrado vertical y horizontal en grid de 12 columnas (440px)"
    tablet: "Centrado en grid de 8 columnas (440px)"
    mobile: "Ancho 92vw (max 440px), padding 24px, margen superior seguro para teclado"
  accessibility:
    - "Landmark <main> único con <h1> 'Iniciar Sesión — SGL UNSCH'"
    - "Contraste >= 4.5:1 sobre superficie #FAF7F3"
  acceptance:
    - "Cumple tokens institucionales #4F000B, #AF8846 y #FAF7F3"
```

### CMP-002 — IdentifierInput (`InputText` + `FloatLabel`)
```yaml
component:
  id: CMP-002
  name: IdentifierInput
  ui_library_component: "InputText + FloatLabel"
  traces_rf: "RF-001"
  purpose: "Captura del correo institucional @unsch.edu.pe"
  variant: "Standard 40px desktop / 44px mobile (font-size >= 16px)"
  props:
    InputText: { id: "email", type: "email", autoComplete: "username", autoFocus: true, invalid: "boolean" }
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "Ancho 100% dentro de AuthCard, altura 40px"
    tablet: "Ancho 100%, altura 44px"
    mobile: "Ancho 100%, altura 44px, font-size 16px (previene zoom iOS)"
  accessibility:
    - "FloatLabel con htmlFor='email'"
    - "aria-invalid y aria-describedby='email-error' cuando hay error de formato"
  acceptance:
    - "Normaliza a minúsculas antes de enviar (ck_usuarios_email_minusculas)"
    - "Preserva el valor ingresado ante error 401/403/500"
```

### CMP-003 — PasswordField (`Password`)
```yaml
component:
  id: CMP-003
  name: PasswordField
  ui_library_component: "Password"
  traces_rf: "RF-001"
  purpose: "Captura de contraseña con visor de caracteres accesible"
  variant: "toggleMask + feedback={false}"
  props:
    Password: { inputId: "password", toggleMask: true, feedback: false, autoComplete: "current-password", invalid: "boolean" }
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "Ancho 100%, altura 40px"
    tablet: "Ancho 100%, altura 44px"
    mobile: "Ancho 100%, altura 44px, font-size 16px, botón toggle hit-area >= 44x44px"
  accessibility:
    - "Label asociado a inputId='password' y aria-describedby='password-error'"
    - "Botón toggle operable por teclado con aria-label descriptivo"
  acceptance:
    - "Valida mínimo 8 caracteres, 1 mayúscula y 1 número según esquema Zod"
```

### CMP-004 — RememberSessionToggle (`Checkbox`)
```yaml
component:
  id: CMP-004
  name: RememberSessionToggle
  ui_library_component: "Checkbox"
  traces_rf: "RF-001"
  purpose: "Opción booleana para mantener sesión extendida"
  variant: "Checkbox estándar con etiqueta clickable"
  props:
    Checkbox: { inputId: "remember_me", checked: "boolean" }
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Alineado a la izquierda debajo de contraseña"
    tablet: "Alineado a la izquierda"
    mobile: "Hit-area envolvente >= 44px de alto"
  accessibility:
    - "Operable con Space; <label htmlFor='remember_me'> asociado"
  acceptance:
    - "No almacena tokens en localStorage ni sessionStorage"
```

### CMP-005 — SubmitAction (`Button`)
```yaml
component:
  id: CMP-005
  name: SubmitAction
  ui_library_component: "Button"
  traces_rf: "RF-001"
  purpose: "Disparar POST /api/v1/auth/login previniendo double-submit"
  variant: "Primary (único en la vista) · full-width"
  props:
    Button: { type: "submit", label: "Ingresar al Sistema", loading: "isSubmitting", disabled: "isSubmitting || isLocked", severity: "primary", className: "w-full min-h-[44px]" }
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Ancho 100%, altura 44px"
    tablet: "Ancho 100%, altura 44px"
    mobile: "Ancho 100%, altura 48px"
  accessibility:
    - "Activación con Enter desde cualquier campo del formulario"
    - "aria-busy='true' mientras loading está activo"
  acceptance:
    - "Bloquea envíos concurrentes durante la petición"
    - "Redirige a returnUrl interno validado o /inicio tras 200 OK"
```

### CMP-006 — FeedbackAlert (`Message` + `Toast`)
```yaml
component:
  id: CMP-006
  name: FeedbackAlert
  ui_library_component: "Message + Toast"
  traces_rf: "RF-001"
  purpose: "Informar credenciales inválidas (401), cuenta inactiva/suspendida (403), bloqueo (429) o fallo de red"
  variant: "Message inline persistente + Toast sticky: true en error de red"
  props:
    Message: { severity: "error | warn", className: "w-full" }
    Toast: { position: "top-right", sticky: true }
  states_required: [default, error]
  responsive:
    desktop: "Message dentro de AuthCard; Toast esquina superior derecha"
    tablet: "Message dentro de AuthCard; Toast esquina superior derecha"
    mobile: "Message dentro de AuthCard; Toast centrado 92vw"
  accessibility:
    - "role='alert' / aria-live='assertive' para lectura inmediata por lector de pantalla"
  acceptance:
    - "Muestra traceId en errores 5xx y botón 'Reintentar' en fallos de red"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Formulario centrado listo con foco inicial en `email` y redirección fluida (`<1s`) tras autenticación exitosa.
- **Loading:** `Button` con `loading={true}`, campos `email`, `password` y `remember_me` deshabilitados (`disabled={true}`) durante el POST.
- **Empty:** Estado inicial limpio sin mensajes de error previos (o aviso informativo si llegó por expiración de sesión).
- **Error:**
  - `401`: `Message` inline `"Correo o contraseña incorrectos"` sin limpiar `email`.
  - `403`: `Message` inline `"Tu cuenta está suspendida o inactiva. Contacta al administrador OTIC."`
  - `429` (`RN-SEG-03` tras 5 intentos): `Message` `severity="warn"` con contador regresivo de bloqueo y botón deshabilitado.
  - `500/Red`: `Toast` persistente (`sticky: true`) con `traceId` y acción `"Reintentar"`, preservando lo escrito.
- **Partial / Overflow:** Correos institucionales largos truncados visualmente solo si exceden el ancho del input; `returnUrl` validado como ruta relativa interna (rechaza URLs absolutas externas).
- **Validación de Formularios:** Validar `email` (`@unsch.edu.pe`) y `password` en `onBlur` la primera vez y re-validar en `onChange` **solo** tras error; `Unsaved Changes Guard` no aplica en login.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-001` / `CU-AUT-01`, bloqueo anti-double-submit, bloqueo `RN-SEG-03` y cookies `HttpOnly`.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario, tokens `#4F000B` / `#AF8846` / `#FAF7F3`, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`Card`, `InputText`, `FloatLabel`, `Password`, `Checkbox`, `Button`, `Message`, `Toast`).
- [x] **16.4 Responsive:** Desktop (`≥1280px`), Tablet (`768–1279px`) y Mobile (`<768px`, `92vw`, `font-size ≥ 16px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `≥44px`, teclado `Tab/Enter`, `aria-describedby`, `role="alert"`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, sin dependencias pesadas en ruta de entrada.

| Dimensión | Peso | Puntaje Documentado | Evidencia |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | `RF-001`, `CU-AUT-01`, `RN-SEG-03`, `HttpOnly` |
| Usabilidad y flujo | 15 | 15 | Foco inicial, `toggleMask`, `returnUrl` seguro |
| Jerarquía y composición | 15 | 15 | `AuthCardLayout`, único botón primario |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | `FloatLabel`, `aria-invalid`, `role="alert"` |
| Consistencia de componentes | 10 | 10 | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | 10 | `92vw` móvil, `≥16px` anti-zoom iOS |
| Rendimiento percibido | 10 | 10 | `loading` inmediato en submit, cero CLS |
| Documentación y mantenibilidad | 5 | 5 | YAML completo + 5 UI States |
| **Total** | **100** | **100** | **Aprobado sin bloqueos** |
