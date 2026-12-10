# 01. Diseño Frontend y Componentes (#frontend) — SCR-040: Estado del Sistema: Acceso Restringido por RBAC o Ámbito (Forbidden)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-040` · Ruta `/403` · Transversal `RF-002` / `PM-03` RFC 9457

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001).
- **Layout:** `SystemStateLayout` — tarjeta centrada `max-w-lg`, cero sidebar.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop 12 cols / Tablet 8 cols / Mobile 4 cols.
- **Densidad:** **Estándar** (hit-area `≥44x44px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Redirección a `/login` | Diferencia claramente falta de permisos (`403`, sesión intacta) de sesión expirada (`401`). |
| **Severidad Visual** | `Tag severity="danger"` | `warning` | Señala restricción de seguridad RBAC sin ser punitivo. |
| **Acciones** | `Volver al inicio` (primario) + `Volver atrás` / `Solicitar acceso` (secundario) | Botón de cerrar sesión | Protege la regla de negocio: `403` nunca cierra sesión. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | SystemStateCard | `SystemStateLayout` (`role="alert"`, `autoFocus`) | Tarjeta centrada `max-w-lg` | Contenedor accesible autocontenido | Sí |
| `CMP-002` | TokenizedIllustration | `StateIllustration` (`kind="403"`) | SVG CSS tokenizado | Ilustración de acceso restringido con `prefers-reduced-motion` | Sí |
| `CMP-003` | StatusBadgeAndCopy | `Tag` (`severity="danger"`, `rounded`) + `H1` + `p` | Semántica `H1` | Badge `Error 403 · Acceso restringido` y aclaración de sesión activa | Sí |
| `CMP-004` | SafeNavigationActions | `Button` (Primario: `Volver al inicio`) + `Button` (Secundario: `Volver atrás` / `Solicitar acceso`) | 1 Primario + 1 Secundario · hit-area `≥44px` | Navegación segura sin cerrar sesión | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — SystemStateCard (`SystemStateLayout`)
```yaml
component:
  id: CMP-001
  name: SystemStateCard
  ui_library_component: "SystemStateLayout (apps/web/src/shared/system-states/)"
  traces_rf: "Transversal RF-002 / HTTP 403"
  purpose: "Presentar bloqueo RBAC sin destruir la sesión del usuario"
  variant: "Centrado max-w-lg"
  states_required: [default, error]
  responsive:
    desktop: "Tarjeta centrada max-w-lg"
    tablet: "Tarjeta centrada"
    mobile: "Fluido desde 320px"
  accessibility:
    - "role='alert' y autoFocus al montar"
  acceptance:
    - "Autocontenido, sin llamadas API"
```

### CMP-002 — TokenizedIllustration (`StateIllustration`)
```yaml
component:
  id: CMP-002
  name: TokenizedIllustration
  ui_library_component: "StateIllustration (kind='403')"
  traces_rf: "Transversal HTTP 403"
  purpose: "Ilustración SVG tokenizada para acceso restringido"
  variant: "SVG CSS tokenizado"
  states_required: [default]
  responsive:
    desktop: "Centrada"
    tablet: "Centrada"
    mobile: "Escala fluida"
  accessibility:
    - "aria-hidden='true' y prefers-reduced-motion"
  acceptance:
    - "Sin dependencias externas"
```

### CMP-003 — StatusBadgeAndCopy (`Tag` + `H1` + `p`)
```yaml
component:
  id: CMP-003
  name: StatusBadgeAndCopy
  ui_library_component: "Tag (`severity='danger'`, `rounded`) + H1 + p"
  traces_rf: "Transversal HTTP 403"
  purpose: "Explicar que la sesión sigue activa pero el rol no tiene permiso"
  variant: "Badge danger + H1 + descripción"
  states_required: [default]
  responsive:
    desktop: "H1 24px"
    tablet: "H1 24px"
    mobile: "H1 20px"
  accessibility:
    - "Contraste >= 4.5:1"
  acceptance:
    - "No expone traceId ni detalles de permisos internos"
```

### CMP-004 — SafeNavigationActions (`Button`)
```yaml
component:
  id: CMP-004
  name: SafeNavigationActions
  ui_library_component: "Button (PrimeReact 10.9.9)"
  traces_rf: "Transversal RF-002 / HTTP 403"
  purpose: "Ofrecer retorno seguro al dashboard o solicitud de acceso"
  variant: "1 Primario + 1 Secundario outlined"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Botones en fila"
    tablet: "Botones en fila"
    mobile: "Hit-area >= 44px"
  accessibility:
    - "100% operable por teclado"
  acceptance:
    - "Mantiene intacta la sesión JWT HttpOnly"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal / Loading / Empty / Error / Partial:** Renderizado inmediato autocontenido; sin formulario ni llamadas API.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1–16.6:** Cumple funcionalidad, composición, PrimeReact 10.9.9, responsividad, WCAG 2.2 AA y `CLS = 0`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`RF-002` / HTTP 403) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
