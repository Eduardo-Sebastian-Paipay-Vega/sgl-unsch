# 01. Diseño Frontend y Componentes (#frontend) — SCR-045: Estado del Sistema: Puerta de Enlace Incorrecta (Bad Gateway)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-045` · Ruta `/502` · Transversal `PM-03` RFC 9457

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001).
- **Layout:** `SystemStateLayout` — tarjeta centrada `max-w-lg`, cero sidebar.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop 12 cols / Tablet 8 cols / Mobile 4 cols.
- **Densidad:** **Estándar** (hit-area `≥44x44px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Página estática de Nginx | Mantiene experiencia unificada con `ErrorScreen` y evita pérdida de contexto visual. |
| **Acciones** | `Reintentar ahora` (primario) + `Volver atrás` (secundario) | Solo ir al inicio | Los 502 suelen ser micro-cortes de reinicio de servicio; reintentar resuelve la mayoría de casos. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | SystemStateCard | `SystemStateLayout` (`role="alert"`, `autoFocus`) | Tarjeta centrada `max-w-lg` | Contenedor accesible autocontenido | Sí |
| `CMP-002` | TokenizedIllustration | `StateIllustration` (`kind="502"`) | SVG CSS tokenizado | Ilustración de puerta de enlace con `prefers-reduced-motion` | Sí |
| `CMP-003` | StatusBadgeAndCopy | `Tag` (`severity="danger"`, `rounded`) + `H1` + `p` | Semántica `H1` | Badge `Error 502 · Puerta de enlace` y mensaje no técnico | Sí |
| `CMP-004` | TraceIdSupportPanel | `<details>` + `font-mono` + `Button` copiar | Condicional si hay `traceId` | Trazabilidad para soporte OTIC | Sí |
| `CMP-005` | GatewayRetryActions | `Button` (Primario: `Reintentar ahora`) + `Button` (Secundario: `Volver atrás`) | 1 Primario + 1 Secundario · hit-area `≥44px` | Reintento inmediato o retorno | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — SystemStateCard (`SystemStateLayout`)
```yaml
component:
  id: CMP-001
  name: SystemStateCard
  ui_library_component: "SystemStateLayout (apps/web/src/shared/system-states/)"
  traces_rf: "Transversal HTTP 502"
  purpose: "Contener estado 502 sin depender de la API caída"
  variant: "Centrado max-w-lg"
  states_required: [default, error]
  responsive:
    desktop: "Tarjeta centrada max-w-lg"
    tablet: "Tarjeta centrada"
    mobile: "Fluido desde 320px"
  accessibility:
    - "role='alert' y autoFocus al montar"
  acceptance:
    - "100% autocontenido"
```

### CMP-002 — TokenizedIllustration (`StateIllustration`)
```yaml
component:
  id: CMP-002
  name: TokenizedIllustration
  ui_library_component: "StateIllustration (kind='502')"
  traces_rf: "Transversal HTTP 502"
  purpose: "Ilustración SVG tokenizada"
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
  ui_library_component: "Tag (`severity='danger'`, `rounded`) + H1 + p"
  traces_rf: "Transversal HTTP 502"
  purpose: "Informar interrupción temporal de comunicación con el servidor"
  variant: "Badge danger + H1 + descripción"
  states_required: [default]
  responsive:
    desktop: "H1 24px"
    tablet: "H1 24px"
    mobile: "H1 20px"
  accessibility:
    - "Contraste >= 4.5:1"
  acceptance:
    - "No expone IPs ni puertos internos"
```

### CMP-004 — TraceIdSupportPanel (`<details>` + `Button`)
```yaml
component:
  id: CMP-004
  name: TraceIdSupportPanel
  ui_library_component: "HTML details + font-mono + Button"
  traces_rf: "Transversal RNF-OBS / HTTP 502"
  purpose: "Mostrar traceId si está presente"
  variant: "Panel colapsable"
  states_required: [default, hover, focus]
  responsive:
    desktop: "Ancho completo"
    tablet: "Ancho completo"
    mobile: "break-all"
  accessibility:
    - "Operable por teclado"
  acceptance:
    - "Copiable al portapapeles"
```

### CMP-005 — GatewayRetryActions (`Button`)
```yaml
component:
  id: CMP-005
  name: GatewayRetryActions
  ui_library_component: "Button (PrimeReact 10.9.9)"
  traces_rf: "Transversal HTTP 502"
  purpose: "Reintentar ahora o volver atrás"
  variant: "1 Primario + 1 Secundario outlined"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Botones en fila"
    tablet: "Botones en fila"
    mobile: "Hit-area >= 44px"
  accessibility:
    - "Operable por teclado"
  acceptance:
    - "Ejecuta onRetry o router.back()"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal / Loading / Empty / Error / Partial:** Autocontenido y sin llamadas API externas.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1–16.6:** Cumple funcionalidad, composición, PrimeReact 10.9.9, responsividad, WCAG 2.2 AA y `CLS = 0`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (HTTP 502) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
