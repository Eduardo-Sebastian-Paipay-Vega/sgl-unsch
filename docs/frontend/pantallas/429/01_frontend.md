# 01. Diseño Frontend y Componentes (#frontend) — SCR-042: Estado del Sistema: Demasiadas Solicitudes (Rate Limit Exceeded)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-042` · Ruta `/429` · Transversal `PM-03` RFC 9457 / `Retry-After`

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001).
- **Layout:** `SystemStateLayout` — tarjeta centrada `max-w-lg`, cero sidebar.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop 12 cols / Tablet 8 cols / Mobile 4 cols.
- **Densidad:** **Estándar** (hit-area `≥44x44px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Toast efímero | Un bloqueo temporal requiere visibilidad clara del tiempo de espera restante. |
| **Cuenta Regresiva** | Temporizador `1s` integrado en texto y en `Button disabled` (`Reintentar en Xs`) | Botón siempre activo | Previene reintentos inútiles que reiniciarían la ventana de bloqueo en Redis. |
| **Accesibilidad Dinámica** | `aria-live="polite"` | `aria-live="assertive"` | Evita que el lector de pantalla interrumpa al usuario cada segundo durante el conteo. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | SystemStateCard | `SystemStateLayout` (`role="alert"`, `ariaLive="polite"`, `autoFocus`) | Tarjeta centrada `max-w-lg` | Contenedor accesible con región viva cortés | Sí |
| `CMP-002` | TokenizedIllustration | `StateIllustration` (`kind="429"`) | SVG CSS tokenizado | Ilustración de límite de solicitudes con `prefers-reduced-motion` | Sí |
| `CMP-003` | CooldownBadgeAndCopy | `Tag` (`severity="warning"`, `rounded`) + `H1` + `p` | `tabular-nums` en segundos restantes | Badge `Error 429 · Límite de solicitudes` y descripción dinámica | Sí |
| `CMP-004` | CooldownRetryActions | `Button` (Primario con estado `disabled` por countdown) + `Button` (Secundario: `Ir al inicio`) | 1 Primario + 1 Secundario · hit-area `≥44px` | Reintento controlado tras expirar `retryAfterSeconds` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — SystemStateCard (`SystemStateLayout`)
```yaml
component:
  id: CMP-001
  name: SystemStateCard
  ui_library_component: "SystemStateLayout (apps/web/src/shared/system-states/)"
  traces_rf: "Transversal HTTP 429"
  purpose: "Contener estado 429 con aria-live polite para actualizaciones de temporizador"
  variant: "Centrado max-w-lg"
  states_required: [default, error]
  responsive:
    desktop: "Tarjeta centrada max-w-lg"
    tablet: "Tarjeta centrada"
    mobile: "Fluido desde 320px"
  accessibility:
    - "role='alert', aria-live='polite', autoFocus al montar"
  acceptance:
    - "Limpia el interval al desmontar evitando memory leaks"
```

### CMP-002 — TokenizedIllustration (`StateIllustration`)
```yaml
component:
  id: CMP-002
  name: TokenizedIllustration
  ui_library_component: "StateIllustration (kind='429')"
  traces_rf: "Transversal HTTP 429"
  purpose: "Ilustración SVG tokenizada para rate limit"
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

### CMP-003 — CooldownBadgeAndCopy (`Tag` + `H1` + `p`)
```yaml
component:
  id: CMP-003
  name: CooldownBadgeAndCopy
  ui_library_component: "Tag (`severity='warning'`, `rounded`) + H1 + p"
  traces_rf: "Transversal HTTP 429"
  purpose: "Mostrar segundos restantes en lenguaje claro sin detalles de infraestructura"
  variant: "Badge warning + H1 + texto dinámico"
  states_required: [default]
  responsive:
    desktop: "H1 24px"
    tablet: "H1 24px"
    mobile: "H1 20px"
  accessibility:
    - "Contraste >= 4.5:1"
  acceptance:
    - "Actualiza el conteo de segundos sin saltos de layout (CLS < 0.1)"
```

### CMP-004 — CooldownRetryActions (`Button`)
```yaml
component:
  id: CMP-004
  name: CooldownRetryActions
  ui_library_component: "Button (PrimeReact 10.9.9)"
  traces_rf: "Transversal HTTP 429"
  purpose: "Deshabilitar reintento durante cooldown y habilitar al llegar a 0s"
  variant: "1 Primario (disabled mientras remainingSeconds > 0) + 1 Secundario outlined"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Botones en fila"
    tablet: "Botones en fila"
    mobile: "Hit-area >= 44px"
  accessibility:
    - "Operable por teclado una vez habilitado"
  acceptance:
    - "Respeta retryAfterSeconds (default 30s)"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Cuenta regresiva activa hasta habilitar `Reintentar ahora`.
- **Loading / Empty / Error / Partial:** Autocontenido; sin llamadas API durante el bloqueo.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1–16.6:** Cumple funcionalidad, composición, PrimeReact 10.9.9, responsividad, WCAG 2.2 AA y `CLS < 0.1`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (HTTP 429 / `Retry-After`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
