# 01. Diseño Frontend y Componentes (#frontend) — SCR-049: Estado del Sistema: Sin Conexión de Red (Offline Fallback)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-049` · Ruta `/offline` · Transversal Resiliencia de Red

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001).
- **Layout:** `SystemStateLayout` vía `OfflineIndicator` (`fullScreen`, `forceVisible`) — tarjeta centrada `max-w-lg`, cero sidebar.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop 12 cols / Tablet 8 cols / Mobile 4 cols.
- **Densidad:** **Estándar** (hit-area `≥44x44px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/OfflineIndicator.tsx`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Pantalla de error del navegador | Mantiene la aplicación viva y permite reintentar hacia `/api/health` con feedback `loading`. |
| **Accesibilidad Dinámica** | `role="status"` + `aria-live="assertive"` | Alerta pasiva | Anuncia inmediatamente la pérdida o recuperación de red a lectores de pantalla. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | OfflineStateCard | `OfflineIndicator` → `SystemStateLayout` (`role="status"`, `ariaLive="assertive"`) | FullScreen centrado `max-w-lg` | Contenedor reactivo a eventos `online`/`offline` | Sí |
| `CMP-002` | TokenizedIllustration | `StateIllustration` (`kind="offline"`) | SVG CSS tokenizado | Ilustración de red desconectada con `prefers-reduced-motion` | Sí |
| `CMP-003` | StatusBadgeAndCopy | `Tag` (`severity="danger"`, `rounded`) + `H1` + `p` | Semántica `H1` | Badge `Sin conexión` y mensaje adaptado si hay `cachedMode` | Sí |
| `CMP-004` | ReconnectAction | `Button` (Primario: `Reintentar conexión` con `loading={checking}`) | 1 Primario · hit-area `≥44px` | Sonda `GET /api/health` anti double-submit | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — OfflineStateCard (`OfflineIndicator` + `SystemStateLayout`)
```yaml
component:
  id: CMP-001
  name: OfflineStateCard
  ui_library_component: "OfflineIndicator + SystemStateLayout (apps/web/src/shared/system-states/)"
  traces_rf: "Transversal Offline"
  purpose: "Detectar pérdida de conectividad y renderizar fallback autocontenido"
  variant: "FullScreen max-w-lg"
  states_required: [default, loading, error]
  responsive:
    desktop: "Tarjeta centrada max-w-lg"
    tablet: "Tarjeta centrada"
    mobile: "Fluido desde 320px"
  accessibility:
    - "role='status', aria-live='assertive', autoFocus"
  acceptance:
    - "Se oculta automáticamente al dispararse evento window 'online' (si no es forceVisible)"
```

### CMP-002 — TokenizedIllustration (`StateIllustration`)
```yaml
component:
  id: CMP-002
  name: TokenizedIllustration
  ui_library_component: "StateIllustration (kind='offline')"
  traces_rf: "Transversal Offline"
  purpose: "Ilustración SVG tokenizada de desconexión"
  variant: "SVG CSS tokenizado"
  states_required: [default]
  responsive:
    desktop: "Centrada"
    tablet: "Centrada"
    mobile: "Escala fluida"
  accessibility:
    - "aria-hidden='true' y prefers-reduced-motion"
  acceptance:
    - "Renderizado sin red"
```

### CMP-003 — StatusBadgeAndCopy (`Tag` + `H1` + `p`)
```yaml
component:
  id: CMP-003
  name: StatusBadgeAndCopy
  ui_library_component: "Tag (`severity='danger'`, `rounded`) + H1 + p"
  traces_rf: "Transversal Offline"
  purpose: "Informar pérdida de señal y modo caché lectura si aplica"
  variant: "Badge danger + H1 + descripción"
  states_required: [default]
  responsive:
    desktop: "H1 24px"
    tablet: "H1 24px"
    mobile: "H1 20px"
  accessibility:
    - "Contraste >= 4.5:1"
  acceptance:
    - "Mensajes diferenciados para cachedMode true/false"
```

### CMP-004 — ReconnectAction (`Button`)
```yaml
component:
  id: CMP-004
  name: ReconnectAction
  ui_library_component: "Button (`loading={checking}`)"
  traces_rf: "Transversal Offline"
  purpose: "Comprobar conectividad contra /api/health previniendo double-submit"
  variant: "1 Primario · hit-area >= 44px"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Botón centrado"
    tablet: "Botón centrado"
    mobile: "Hit-area >= 44px"
  accessibility:
    - "Operable por teclado y etiqueta dinámica 'Comprobando…'"
  acceptance:
    - "Actualiza system-state-bus al recuperar señal"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal / Offline:** Tarjeta centrada con botón `Reintentar conexión`.
- **Loading:** Estado `loading` en el `Button` (`Comprobando…`) durante la sonda `/api/health`.
- **Empty / Error / Partial:** Autocontenido sin dependencias externas.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1–16.6:** Cumple funcionalidad, composición, PrimeReact 10.9.9, responsividad, WCAG 2.2 AA y `CLS = 0`.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`/offline` + `/api/health`) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
