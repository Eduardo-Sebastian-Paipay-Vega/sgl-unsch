# 01. Diseño Frontend y Componentes (#frontend) — SCR-039: Estado del Sistema: Sesión Expirada o No Autenticado (Unauthorized)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-039` · Ruta `/401` · Transversal `RF-001` / `PM-03` RFC 9457

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001).
- **Layout:** `SystemStateLayout` (`apps/web/src/shared/system-states/SystemStateLayout.tsx`) — tarjeta centrada `max-w-lg`, cero sidebar.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols / Tablet `768–1279px` 8 cols / Mobile `<768px` 4 cols.
- **Densidad:** **Estándar** (hit-area `≥44x44px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Redirección silenciosa inmediata | Evita desorientación del usuario explicando que su sesión expiró antes de enviarlo a `/login`. |
| **Ilustración** | SVG CSS tokenizado (`StateIllustration kind="401"`) | Icono estático simple | Mantiene coherencia visual institucional y respeta `prefers-reduced-motion`. |
| **Preservación de Contexto** | `Button` primario `Iniciar sesión` con `returnUrl` sanitizado | Enlace fijo a `/login` | Permite retomar el flujo exacto tras re-autenticarse sin riesgo de *open redirect*. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | SystemStateCard | `SystemStateLayout` (`role="alert"`, `autoFocus`) | Tarjeta centrada `max-w-lg` | Contenedor accesible autocontenido | Sí |
| `CMP-002` | TokenizedIllustration | `StateIllustration` (`kind="401"`) | SVG CSS tokenizado | Ilustración de sesión expirada con `prefers-reduced-motion` | Sí |
| `CMP-003` | StatusBadgeAndCopy | `Tag` (`severity="warning"`, `rounded`) + `H1` + `p` | Semántica `H1` clara | Badge `Error 401 · Sesión expirada` y mensaje claro | Sí |
| `CMP-004` | AuthRecoveryActions | `Button` (Primario: `Iniciar sesión`) + `Button` (Secundario: `Ir al inicio`) | 1 Primario + 1 Secundario · hit-area `≥44px` | Redirección segura a `/login?returnUrl=...` o `/` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — SystemStateCard (`SystemStateLayout`)
```yaml
component:
  id: CMP-001
  name: SystemStateCard
  ui_library_component: "SystemStateLayout (apps/web/src/shared/system-states/)"
  traces_rf: "Transversal RF-001 / HTTP 401"
  purpose: "Contener estado 401 de forma autocontenida"
  variant: "Centrado max-w-lg"
  states_required: [default, error]
  responsive:
    desktop: "Tarjeta centrada max-w-lg"
    tablet: "Tarjeta centrada"
    mobile: "Fluido desde 320px"
  accessibility:
    - "role='alert' y autoFocus al montar"
  acceptance:
    - "Sin llamadas API externas"
```

### CMP-002 — TokenizedIllustration (`StateIllustration`)
```yaml
component:
  id: CMP-002
  name: TokenizedIllustration
  ui_library_component: "StateIllustration (kind='401')"
  traces_rf: "Transversal HTTP 401"
  purpose: "Ilustración SVG tokenizada para sesión expirada"
  variant: "SVG CSS tokenizado"
  states_required: [default]
  responsive:
    desktop: "Centrada"
    tablet: "Centrada"
    mobile: "Escala fluida"
  accessibility:
    - "aria-hidden='true' y prefers-reduced-motion"
  acceptance:
    - "Renderizado inmediato"
```

### CMP-003 — StatusBadgeAndCopy (`Tag` + `H1` + `p`)
```yaml
component:
  id: CMP-003
  name: StatusBadgeAndCopy
  ui_library_component: "Tag (`severity='warning'`, `rounded`) + H1 + p"
  traces_rf: "Transversal HTTP 401"
  purpose: "Informar expiración de sesión en lenguaje no técnico"
  variant: "Badge warning + H1 + descripción"
  states_required: [default]
  responsive:
    desktop: "H1 24px"
    tablet: "H1 24px"
    mobile: "H1 20px"
  accessibility:
    - "Contraste >= 4.5:1"
  acceptance:
    - "No expone traceId"
```

### CMP-004 — AuthRecoveryActions (`Button`)
```yaml
component:
  id: CMP-004
  name: AuthRecoveryActions
  ui_library_component: "Button (PrimeReact 10.9.9)"
  traces_rf: "Transversal RF-001 / HTTP 401"
  purpose: "Redirigir a /login preservando returnUrl sanitizado o ir al inicio"
  variant: "1 Primario + 1 Secundario outlined"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Botones en fila"
    tablet: "Botones en fila"
    mobile: "Hit-area >= 44px"
  accessibility:
    - "100% operable por teclado con foco visible"
  acceptance:
    - "Valida returnUrl interno (/...) bloqueando open redirects"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Tarjeta de sesión expirada con CTA a `/login`.
- **Loading / Empty / Error:** Renderizado instantáneo y autocontenido; sin llamadas API.
- **Partial / Overflow:** Ajuste fluido desde `320px`.
- **Validación:** Sanitización estricta de query param `returnUrl`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1–16.6:** Cumple funcionalidad, composición (1 CTA primario), PrimeReact 10.9.9, responsividad (`≥320px`), WCAG 2.2 AA y `CLS = 0`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-001` / HTTP 401) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
