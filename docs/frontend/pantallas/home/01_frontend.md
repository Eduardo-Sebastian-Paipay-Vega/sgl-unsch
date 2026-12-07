# 01. Diseño Frontend y Componentes (#frontend) — SCR-001: Portal Público / Landing Page Institucional

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json`, `docs/design/IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-001` · Ruta `/` · Módulo: `portal-publico` · RF/CU: **Sin RF/CU asignado (portal público de acceso a `/login` y `/qr/[codigo]`)**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología (`UI-STD-001`):** `Dashboard Ejecutivo` (adaptado a superficie pública institucional con Hero + Bento Grid de métricas agregadas y directorio filtrable).
- **Layout:** `LandingShell` (Portal Público institucional sin `EnterpriseSidebar`, `menubar-height: 52px + 1px border`, `stage-width: 1440px`).
- **Tokens de Color (`IDENTIDAD_VISUAL.md` + `design-tokens.json`):** Borgoña institucional `#4F000B` (`--brand: #5e0000`), Marfil `#FAF7F3` (`--bg: #f5f5f5`), Dorado `#AF8846`, Granate de portal `#7A1E30` (`--accent: #a3201f`), Éxito `#0f9d3a` (`--ok`).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, gutter `24px`) / Tablet `768–1279px` (8 cols, gutter `16px`) / Mobile `<768px` (4 cols, gutter `16px`).
- **Densidad:** `Confortable/Táctil` en Hero y CTA (`inputs 48px`, hit-area `≥44px`) y `Estándar` (`40–44px`) en filtros del directorio público; fuente inputs móvil `≥16px` para evitar zoom en iOS Safari.
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Dashboard Ejecutivo` (Bento Grid público + directorio) | `Listado/Data Grid` puro | El visitante anónimo requiere primero contexto institucional y KPIs agregados antes de filtrar salas |
| **Densidad** | `Confortable` en Hero/CTA + `Estándar` en filtros | `Compacta` (`32px`) | Superficie pública con visitantes ocasionales y alto uso móvil; prioriza legibilidad y hit-area `≥44px` |
| **Controles de Filtro** | `Dropdown` (`filter={false}` si ≤15 facultades, `filter` si >15) + `InputText` | `MultiSelect` complejo | En la UNSCH existen ~9–12 facultades; un `Dropdown` simple reduce carga cognitiva y clics (`Click Depth ≤ 2`) |
| **Contenedor Directorio** | `DataView` en modo grid (3 cols desktop) | `DataTable` administrativa | Las tarjetas permiten mostrar pabellón, piso, tipo de ambiente y aforo con jerarquía visual pública sin saturar |
| **Estrategia Móvil (<768px)** | Menú colapsable en `Toolbar` + Bento Grid 1 col + `DataView` en lista | Ocultar directorio o tabla con scroll | Reorganiza por comportamiento sin pérdida de acceso a `/login` ni al buscador de laboratorios |

## 2. Inventario de Componentes de la Pantalla (Trazados a Propósito/RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props clave | Trazabilidad / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | TopNavBar | `Toolbar` + `Button` | `start` (Escudo UNSCH + título), `end` (link `/qr` + único `Button` primario a `/login`) | Navegación pública y acceso directo a `SCR-003` (`/login`) | Sí |
| `CMP-002` | HeroBentoKPIs | `Card` + `Tag` | Grid 12 cols asimétrico · `tabular-nums` en cifras | Presentación institucional y estadísticas agregadas (`facultades`, `laboratorios`, `puestos_trabajo`) | Sí |
| `CMP-003` | PublicLabFilterBar | `InputText` + `FloatLabel` + `Dropdown` | Debounce `300ms` · `showClear` · `maxLength={100}` | Filtrado local/API por `facultad_filtro` y `termino_busqueda` | Sí |
| `CMP-004` | PublicLabDirectory | `DataView` + `Card` + `Tag` + `Paginator` | `layout="grid"` (desktop/tablet), `layout="list"` (mobile) · 9 ítems/pág | Directorio público de `laboratorios` activos (`LABORATORIO` / `DEPOSITO`) | Sí |
| `CMP-005` | FeedbackStates | `Skeleton` + `Message` + `Toast` | `Skeleton` Bento/Cards · `Toast` `sticky: true` en error | Los 5 UI States completos (`Loading`, `Empty`, `Error` con `traceId` y Reintentar) | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — TopNavBar (`Toolbar` + `Button`)
```yaml
component:
  id: CMP-001
  name: TopNavBar
  ui_library_component: "Toolbar + Button"
  traces_rf: "portal-publico (acceso a SCR-003 RF-001 y /qr/[codigo] RF-047)"
  purpose: "Barra institucional superior con identidad UNSCH y acceso al sistema interno"
  variant: "Fixed/sticky 53px, máximo 1 Button primario ('Ingresar a la Plataforma')"
  props:
    Toolbar: { className: "border-b border-black/5 bg-[#FAF7F3]/95 backdrop-blur-sm" }
    ButtonPrimary: { label: "Ingresar a la Plataforma", icon: "pi pi-sign-in", severity: "primary" }
    ButtonSecondary: { label: "Consultar QR", icon: "pi pi-qrcode", text: true, severity: "secondary" }
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "Toolbar horizontal 12 cols con enlaces y CTA primario a la derecha"
    tablet: "Toolbar compacto 8 cols manteniendo CTA primario visible"
    mobile: "Escudo + botón menú hamburguesa + CTA primario accesible con hit-area >= 44x44px"
  accessibility:
    - "Landmark <header> y <nav aria-label='Navegación principal'>"
    - "Foco visible 2px sólido en #AF8846 y contraste >= 4.5:1 (#FAF7F3 sobre #4F000B)"
    - "100% operable por teclado (Tab, Enter, Space)"
  acceptance:
    - "Solo existe 1 botón primario en toda la vista"
    - "Navegación a /login y /qr/[codigo] sin requerir JWT"
```

### CMP-002 — HeroBentoKPIs (`Card` + `Tag`)
```yaml
component:
  id: CMP-002
  name: HeroBentoKPIs
  ui_library_component: "Card + Tag"
  traces_rf: "portal-publico (métricas agregadas de facultades, laboratorios, puestos_trabajo)"
  purpose: "Comunicar capacidad instalada de laboratorios UNSCH mediante Bento Grid"
  variant: "Bento Grid asimétrico (Hero 7 cols + 3 KPI Cards 5 cols) con tabular-nums"
  props:
    Card: { pt: { root: { className: "rounded-2xl shadow-md border border-black/5" } } }
    Tag: { severity: "info", value: "UNSCH · Licenciamiento SUNEDU / ICACIT" }
  states_required: [default, loading, error]
  responsive:
    desktop: "12 cols (Hero 7 cols + KPIs 5 cols)"
    tablet: "8 cols (Hero full-width + 3 KPI Cards en fila)"
    mobile: "4 cols (apilado vertical en 1 columna, gap 16px)"
  accessibility:
    - "Jerarquía semántica estricta: único <h1> en el Hero, <h2> en secciones"
    - "Cifras con font-variant-numeric: tabular-nums"
  acceptance:
    - "CLS < 0.1 gracias a dimensiones reservadas y Skeleton inicial"
```

### CMP-003 — PublicLabFilterBar (`InputText` + `FloatLabel` + `Dropdown`)
```yaml
component:
  id: CMP-003
  name: PublicLabFilterBar
  ui_library_component: "InputText + FloatLabel + Dropdown"
  traces_rf: "portal-publico (filtrado público de laboratorios)"
  purpose: "Filtrar el directorio público por facultad y término de búsqueda"
  variant: "Debounce 300ms en InputText + Dropdown con showClear"
  props:
    InputText: { maxLength: 100, placeholder: "Buscar laboratorio o código de sala..." }
    Dropdown: { optionLabel: "nombre", optionValue: "id", showClear: true, filter: true, placeholder: "Todas las facultades" }
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "Fila horizontal 12 cols (buscador 6 cols, dropdown facultad 4 cols, limpiar 2 cols)"
    tablet: "8 cols (buscador 4 cols, dropdown 4 cols)"
    mobile: "Apilado 100% ancho, altura >= 44px, font-size >= 16px (anti-zoom iOS)"
  accessibility:
    - "FloatLabel / <label htmlFor> asociado explícitamente a cada control"
    - "aria-describedby vinculado a mensaje de validación si supera 100 caracteres"
  acceptance:
    - "Validación onBlur inicial y onChange solo tras error"
    - "El filtrado no provoca saltos de layout ni pérdida de foco"
```

### CMP-004 — PublicLabDirectory (`DataView` + `Card` + `Tag` + `Paginator`)
```yaml
component:
  id: CMP-004
  name: PublicLabDirectory
  ui_library_component: "DataView + Card + Tag + Paginator"
  traces_rf: "portal-publico (listado público de laboratorios)"
  purpose: "Mostrar salas públicas con código, escuela, pabellón, piso y capacidad"
  variant: "Grid 3 columnas en desktop, 2 en tablet, lista 1 columna en móvil con paginación explícita"
  props:
    DataView: { layout: "grid", paginator: true, rows: 9, lazy: false }
    Tag: { value: "LABORATORIO | DEPOSITO", severity: "success | secondary" }
  states_required: [default, hover, loading, empty, error]
  responsive:
    desktop: "3 tarjetas por fila (4 cols c/u, gap 24px)"
    tablet: "2 tarjetas por fila (4 cols c/u, gap 16px)"
    mobile: "layout='list' 1 columna apilada"
  accessibility:
    - "Títulos truncados con text-overflow: ellipsis + Tooltip con nombre completo"
    - "Paginator operable 100% por teclado"
  acceptance:
    - "Nunca expone custodios, IPs, MACs ni costos patrimoniales"
```

### CMP-005 — FeedbackStates (`Skeleton` + `Message` + `Toast`)
```yaml
component:
  id: CMP-005
  name: FeedbackStates
  ui_library_component: "Skeleton + Message + Toast"
  traces_rf: "portal-publico (5 UI States)"
  purpose: "Garantizar Skeleton inicial, Empty State accionable y recuperación ante fallos"
  variant: "Toast sticky: true en error; Message inline para Empty State"
  props:
    Skeleton: { shape: "rectangle", borderRadius: "16px" }
    Toast: { position: "top-right", life: 4500 }
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton replica exactamente el Bento Grid y 6 tarjetas del directorio"
    tablet: "Skeleton 2 columnas"
    mobile: "Skeleton 1 columna; Toast ancho 92vw"
  accessibility:
    - "aria-live='polite' en Empty State y aria-live='assertive' en errores críticos"
  acceptance:
    - "Error muestra mensaje amigable, traceId y botón 'Reintentar'"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Bento Grid con totales reales/stub (`tabular-nums`) y `DataView` paginado de laboratorios activos (`9` por página).
- **Loading:** `Skeleton` estructural replicando las 3 KPI Cards y 6 tarjetas de laboratorio (`CLS < 0.1`).
- **Empty (`first-use` / `no-results`):**
  - *First-use:* `Message` informativo: `"Aún no hay laboratorios publicados en el directorio institucional."`
  - *No-results:* `Message` con botón secundario `"Limpiar filtros"` que restablece `facultad_filtro` y `termino_busqueda`.
- **Error:** Banner/ErrorScreen amigable ante fallo `500/502` con `traceId`, botón `"Reintentar"` y enlace de contacto a soporte OTIC; `Toast` con `sticky: true` (`durationMs: null`).
- **Partial / Overflow:** Nombres largos de laboratorio o escuela truncados con `ellipsis` + `Tooltip` de PrimeReact; paginación explícita en `DataView`.
- **Validación de Formularios (`PublicLabFilterBar`):** Validar `termino_busqueda` (máx. 100 chars) en `onBlur` la primera vez y en `onChange` solo tras error; preservar texto ingresado ante error de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazabilidad completa a `portal-publico` (`/login`, `/qr/[codigo]`), sin exposición de datos sensibles y con recuperación de errores.
- [x] **16.2 Composición Visual:** Único botón primario (`Ingresar a la Plataforma`), tokens de `IDENTIDAD_VISUAL.md` y `design-tokens.json`, retícula Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9** (`Toolbar`, `Card`, `Tag`, `InputText`, `FloatLabel`, `Dropdown`, `DataView`, `Paginator`, `Skeleton`, `Message`, `Toast`, `Tooltip`, `Button`).
- [x] **16.4 Responsive:** Estrategia explícita Desktop (`≥1280px`), Tablet (`768–1279px`) y Mobile (`<768px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (contraste `4.5:1` / `3.0:1`, hit-area `44x44px` táctil, teclado y foco visible).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, Skeleton inicial y carga sin bloqueo de JWT.

| Dimensión | Peso | Puntaje Documentado | Evidencia |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Trazado a `portal-publico`, `/login` y `/qr/[codigo]` |
| Usabilidad y flujo | 15 | 15 | `Click Depth ≤ 2`, filtros con `showClear` |
| Jerarquía y composición | 15 | 15 | Único `<h1>`, único botón primario, Bento Grid |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Landmarks, `aria-live`, `44x44px`, foco visible |
| Consistencia de componentes | 10 | 10 | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | 10 | Reorganización por comportamiento 12/8/4 cols |
| Rendimiento percibido | 10 | 10 | Skeleton exacto, carga `<1.5s` sin JWT |
| Documentación y mantenibilidad | 5 | 5 | YAML completo + 5 UI States |
| **Total** | **100** | **100** | **Aprobado sin bloqueos** |
