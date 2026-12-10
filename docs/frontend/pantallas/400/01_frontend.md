# 01. Diseño Frontend y Componentes (#frontend) — SCR-038: Estado del Sistema: Solicitud Inválida (Bad Request)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + SVG CSS tokenizado en `apps/web/src/shared/system-states/`.
> **Trazabilidad obligatoria:** `SCR-038` · Ruta `/400` · Transversal `PM-03` RFC 9457

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** **Estados Vacío/Error/Mantenimiento** (Sección 2.16 UI-STD-001).
- **Layout:** `SystemStateLayout` (`apps/web/src/shared/system-states/SystemStateLayout.tsx`) — tarjeta centrada `max-w-lg`, cero sidebar, autocontenida.
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px` gutter) / Mobile `<768px` 4 cols (`16px` gutter).
- **Densidad:** **Estándar** (hit-area mínima `≥44x44px` en botones).
- **Librería UI autorizada:** **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)** + `apps/web/src/shared/system-states/`.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Estados Vacío/Error/Mantenimiento (Sección 2.16 UI-STD-001) | Modal sobre la vista | Permite recuperación limpia tras fallo de ruta o navegación sin dependencias de estado previo. |
| **Ilustración** | SVG CSS tokenizado (`StateIllustration kind="400"`) | Imágenes raster / Lottie | Cero peso de red externo, soporta modo oscuro y respeta `prefers-reduced-motion`. |
| **Controles de Acción** | `Button` PrimeReact (`Revisar y volver` primario + `Ir al inicio` secundario) | Enlace plano de texto | Garantiza hit-area `≥44px`, foco visible WCAG 2.2 AA y 1 solo CTA primario. |

## 2. Inventario de Componentes de la Pantalla
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9` / `system-states`) | Variante | Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | SystemStateCard | `SystemStateLayout` (`role="alert"`, `autoFocus`) | Tarjeta centrada `max-w-lg` sin sidebar | Contenedor accesible autocontenido con enfoque automático | Sí |
| `CMP-002` | TokenizedIllustration | `StateIllustration` (`kind="400"`) | SVG CSS tokenizado (`apps/web/src/shared/system-states/motion/`) | Ilustración vectorial ligera con soporte `prefers-reduced-motion` | Sí |
| `CMP-003` | StatusBadgeAndCopy | `Tag` (`severity="warning"`, `rounded`) + `H1` + `p` | Semántica `H1` clara | Código `Error 400 · Solicitud inválida` y mensaje no técnico | Sí |
| `CMP-004` | RecoveryActions | `Button` (Primario: `Revisar y volver`) + `Button` (Secundario `outlined`: `Ir al inicio`) | 1 Primario + 1 Secundario · hit-area `≥44px` | Navegación de retorno segura (`router.back()` / `/`) | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — SystemStateCard (`SystemStateLayout`)
```yaml
component:
  id: CMP-001
  name: SystemStateCard
  ui_library_component: "SystemStateLayout (apps/web/src/shared/system-states/)"
  traces_rf: "Transversal RFC 9457 (HTTP 400)"
  purpose: "Contener la vista de error 400 de forma autocontenida sin sidebar ni dependencias API"
  variant: "Centrado vertical/horizontal max-w-lg"
  states_required: [default, error]
  responsive:
    desktop: "Tarjeta centrada max-w-lg con padding 32px"
    tablet: "Tarjeta centrada con padding 24px"
    mobile: "Ancho fluido desde 320px con padding 24px"
  accessibility:
    - "role='alert' y autoFocus al contenedor principal al montar"
    - "Contraste >= 4.5:1 en textos y bordes"
  acceptance:
    - "No genera errores recursivos ni depende de llamadas de red"
```

### CMP-002 — TokenizedIllustration (`StateIllustration`)
```yaml
component:
  id: CMP-002
  name: TokenizedIllustration
  ui_library_component: "StateIllustration (kind='400')"
  traces_rf: "Transversal HTTP 400"
  purpose: "Mostrar ilustración SVG institucional con animación CSS tokenizada"
  variant: "SVG CSS tokenizado"
  states_required: [default]
  responsive:
    desktop: "Escala estándar centrada"
    tablet: "Escala estándar centrada"
    mobile: "Escala adaptativa sin desbordar 320px"
  accessibility:
    - "aria-hidden='true' decorativo; respeta @media (prefers-reduced-motion: reduce)"
  acceptance:
    - "Renderiza instantáneamente sin assets externos"
```

### CMP-003 — StatusBadgeAndCopy (`Tag` + `H1` + `p`)
```yaml
component:
  id: CMP-003
  name: StatusBadgeAndCopy
  ui_library_component: "Tag (`severity='warning'`, `rounded`) + H1 + p"
  traces_rf: "Transversal HTTP 400"
  purpose: "Comunicar estado 400 en lenguaje claro sin exponer detalles técnicos"
  variant: "Badge warning + título + descripción"
  states_required: [default]
  responsive:
    desktop: "Tipografía 24px H1 / 14px cuerpo"
    tablet: "Tipografía 24px H1"
    mobile: "Tipografía 20px H1 con line-height 1.5"
  accessibility:
    - "Jerarquía semántica H1 única y contraste >= 4.5:1"
  acceptance:
    - "No muestra traceId ni stack trace en HTTP 400"
```

### CMP-004 — RecoveryActions (`Button`)
```yaml
component:
  id: CMP-004
  name: RecoveryActions
  ui_library_component: "Button (PrimeReact 10.9.9)"
  traces_rf: "Transversal HTTP 400"
  purpose: "Permitir al usuario volver atrás o ir al inicio"
  variant: "1 Primario (Revisar y volver) + 1 Secundario outlined (Ir al inicio)"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Botones en fila centrados"
    tablet: "Botones en fila centrados"
    mobile: "Botones apilados o en fila con hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado (Tab, Enter, Space) con foco visible"
  acceptance:
    - "Ejecuta router.back() o navega a / sin recarga destructiva"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Renderizado inmediato de la tarjeta de error 400 con acciones de retorno.
- **Loading:** Renderizado instantáneo sin llamada a APIs externas.
- **Empty:** No aplica.
- **Error:** Autocontenido: no genera errores recursivos.
- **Partial / Overflow:** Textos responsivos con ajuste fluido en pantallas desde `320px`.
- **Validación de Formularios:** No aplica (pantalla sin formulario).

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Flujo de recuperación completo para HTTP 400.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario, tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9** y `shared/system-states`.
- [x] **16.4 Responsive:** Adaptado desde `320px` hasta `≥1280px`.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`role="alert"`, `autoFocus`, `prefers-reduced-motion`, hit-area `≥44px`).
- [x] **16.6 Rendimiento:** `CLS = 0`, renderizado estático/inmediato.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado (`PM-03` RFC 9457 / HTTP 400) |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado (`PrimeReact 10.9.9`) |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
