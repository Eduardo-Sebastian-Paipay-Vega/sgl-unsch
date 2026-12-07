# 01. Diseño Frontend y Componentes (#frontend) — SCR-009: Ficha Integral del Activo (Pestañas Multidimensionales)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-009` · Ruta `/activos/[id]` · RF: **RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074** · CU: **CU-ACT-15, CU-ACT-14, CU-ACT-10, CU-ANL-31, CU-ACT-64, CU-ACT-57, CU-ACT-74**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Detalle 360° (Header resumen con 3 ejes de estado + `TabView` multidimensional sincronizado con `?tab=`).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Banner Superior de Identidad + `TabView` con paneles independientes.
- **Escala Espacial:** Base-8 (`4px` / `8px` / `16px` / `24px` / `32px` / `48px`).
- **Grid Responsivo:** Desktop `≥1280px` (12 cols, gutter `24px`) · Tablet `768–1279px` (8 cols, gutter `16px`) · Mobile `<768px` (4 cols, gutter `16px`, banner apilado y pestañas con scroll horizontal).
- **Densidad:** **Estándar** (bloques `44–48px`, inputs `40px`; tabla de mantenimientos interna en **Compacta** `32–36px`; inputs móviles `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`styled`, `unsch-lara.css`). Prohibido mezclar controles equivalentes de otras librerías.

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Detalle 360° con `TabView` (`?tab=`) | Página única interminable con scroll vertical | Agrupa 7 RF heterogéneos (`RF-015` ficha, `RF-014` estados, `RF-010` QR, `RF-031` historial, `RF-064/057/074` R2/R3) con carga diferida por pestaña (`INP < 200ms`). |
| **Densidad** | **Estándar** en ficha y **Compacta** en tabla de tickets | Todo Compacto o todo Confortable | Facilita lectura técnica de especificaciones/timeline y mantiene densidad alta en el historial tabular de mantenimientos. |
| **Estado 3 Ejes** | 3 `Tag` independientes siempre visibles en Header | Un único badge consolidado | Refleja el modelo canónico de `modelos-estado.md` §1 (`condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`) sin ambigüedad. |
| **Cambio de Estado** | `Dialog` transaccional con `If-Match` desde pestaña Estado | Edición directa sin confirmación | Garantiza `INV-ACT-07` (motivo auditable + versión optimista `If-Match`). |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Props Clave | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | AssetHeader360 | `BreadCrumb` + `Card` + `Tag` + `Button` + `SplitButton` | 1 Primary (`Editar Activo` para `ADMIN`/`RESPONSABLE_LAB`) + 3 `Tag` independientes | **RF-015** — Identificación inmediata, 3 ejes de estado y acciones RBAC | Sí |
| `CMP-002` | AssetTabNavigator | `TabView` + `TabPanel` | `scrollable`, sincronizado con `?tab=resumen|estado|qr|historial|mantenimiento|economica` | **RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074** — Navegación 360° con lazy load | Sí |
| `CMP-003` | GeneralAndTopologyPanel | `Card` + `Divider` + `Tag` + `Message` | Especificaciones JSONB, notas internas RBAC (`ADMIN`/`RESPONSABLE_LAB`), componentes/topología (R2/R3) | **RF-015, RF-064, RF-074** — Resumen técnico, componentes internos y topología de red | Sí |
| `CMP-004` | ThreeAxisStatePanel | `Card` + `Tag` + `Button` + `Dialog` + `Dropdown` + `InputTextarea` | Panel de 3 ejes + `Dialog` (`dismissableMask={false}`) para `PATCH /estado` con `If-Match` | **RF-014** — Gestión controlada de transiciones de estado e invariantes `INV-ACT-01..07` | Sí |
| `CMP-005` | QrLabelViewerCard | `Card` + `Image` + `Button` + `Dialog` | Visor QR alta resolución (`token_publico_qr`), descarga PNG/SVG e impresión institucional | **RF-010** — Visualización e impresión de etiqueta QR oficial | Sí |
| `CMP-006` | AuditTimelinePanel | `Timeline` + `Tag` + `Card` | Línea de tiempo cronológica de traslados, custodios y cambios de estado | **RF-031** — Trazabilidad histórica inmutable del activo | Sí |
| `CMP-007` | MaintenanceAndEconPanel | `DataTable` + `Column` + `Paginator` + `Card` | Tabla de tickets (`tickets_incidencia`) + bloque de pasaporte/depreciación lineal (R2/R3) | **RF-057, RF-031** — Historial de intervenciones y valoración económica/pasaporte | Sí |
| `CMP-008` | DetailStatesFeedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | Skeleton 360° + Error `404`/`403` + Empty por pestaña + alerta `412` | **RF-015..074** — Los 5 UI States completos | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — AssetHeader360 (`BreadCrumb` + `Card` + `Tag` + `Button` + `SplitButton`)
```yaml
component:
  id: CMP-001
  name: AssetHeader360
  ui_library_component: "BreadCrumb + Card + Tag + Button + SplitButton"
  traces_rf: "RF-015"
  purpose: "Mostrar código institucional, ubicación, los 3 ejes de estado y acciones permitidas por rol"
  variant: "Banner superior persistente con 1 CTA primario (Editar Activo)"
  props:
    edit_btn: "Button label='Editar Activo' icon='pi pi-pencil' visible={canEdit}"
    tags: "3 Tag independientes (condicion_tecnica, disponibilidad, situacion_patrimonial)"
  states_required: [default, loading, error]
  responsive:
    desktop: "Header horizontal en 12 cols con acciones a la derecha"
    tablet: "2 filas en 8 cols"
    mobile: "Apilado vertical en 4 cols, botones >= 44px"
  accessibility:
    - "H1 con codigo_institucional y Tags con texto explícito"
  acceptance:
    - "Oculta Editar Activo para TECNICO y RESPONSABLE_FACULTAD"
```

### CMP-002 — AssetTabNavigator (`TabView` + `TabPanel`)
```yaml
component:
  id: CMP-002
  name: AssetTabNavigator
  ui_library_component: "TabView + TabPanel"
  traces_rf: "RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074"
  purpose: "Orquestar las pestañas multidimensionales con carga diferida y sincronización URL ?tab="
  variant: "TabView scrollable"
  props:
    tabview: "scrollable={true} activeIndex={tabIndex} onTabChange={syncQueryParam}"
  states_required: [default, loading]
  responsive:
    desktop: "Pestañas horizontales completas"
    tablet: "Pestañas horizontales"
    mobile: "Pestañas con scroll horizontal fluido"
  accessibility:
    - "Navegación por flechas Left/Right en tablist WAI-ARIA"
  acceptance:
    - "Mantiene pestaña activa al recargar la página mediante ?tab="
```

### CMP-003 — GeneralAndTopologyPanel (`Card` + `Divider` + `Tag` + `Message`)
```yaml
component:
  id: CMP-003
  name: GeneralAndTopologyPanel
  ui_library_component: "Card + Divider + Tag + Message"
  traces_rf: "RF-015, RF-064, RF-074"
  purpose: "Mostrar ficha técnica JSONB, notas restringidas RBAC y componentes/topología (R2/R3)"
  variant: "Grid de 2 Cards (Especificaciones + Componentes/Topología)"
  props:
    notas_internas: "Renderizado condicional solo si rol in ['ADMIN', 'RESPONSABLE_LAB']"
  states_required: [default, empty_components, partial_overflow]
  responsive:
    desktop: "2 columnas (6+6 cols)"
    tablet: "2 columnas (4+4 cols)"
    mobile: "1 columna apilada"
  accessibility:
    - "Listas descriptivas <dl> y Tooltip en valores JSONB extensos"
  acceptance:
    - "Oculta notas internas a TECNICO y RESPONSABLE_FACULTAD (RF-015)"
```

### CMP-004 — ThreeAxisStatePanel (`Card` + `Tag` + `Button` + `Dialog` + `Dropdown` + `InputTextarea`)
```yaml
component:
  id: CMP-004
  name: ThreeAxisStatePanel
  ui_library_component: "Card + Tag + Button + Dialog + Dropdown + InputTextarea"
  traces_rf: "RF-014"
  purpose: "Visualizar los 3 ejes y ejecutar transiciones válidas con If-Match y motivo auditable"
  variant: "3 Cards de eje + Dialog transaccional (dismissableMask={false})"
  props:
    dialog: "modal dismissableMask={false} closeOnEscape={true}"
    submit_btn: "Button label='Confirmar Cambio de Estado' loading={isSubmitting}"
  states_required: [default, disabled_de_baja, loading, error_412, error_422]
  responsive:
    desktop: "3 Cards en fila (4+4+4 cols)"
    tablet: "2+1 Cards en 8 cols"
    mobile: "3 Cards apiladas en 4 cols"
  accessibility:
    - "trapFocus en Dialog; error 422 ILLEGAL_STATE_TRANSITION explicado en Message"
  acceptance:
    - "Envía cabecera If-Match con version actual; deshabilita acciones si DE_BAJA (INV-ACT-01)"
```

### CMP-005 — QrLabelViewerCard (`Card` + `Image` + `Button` + `Dialog`)
```yaml
component:
  id: CMP-005
  name: QrLabelViewerCard
  ui_library_component: "Card + Image + Button + Dialog"
  traces_rf: "RF-010"
  purpose: "Previsualizar, descargar e imprimir etiqueta QR oficial vinculada a token_publico_qr"
  variant: "Card centrada con preview de etiqueta y botones Imprimir / Descargar"
  props:
    image: "Image preview={false} alt='Código QR institucional'"
    print_btn: "Button label='Imprimir Etiqueta' icon='pi pi-print'"
  states_required: [default, loading, error]
  responsive:
    desktop: "Card centrada 6 cols"
    tablet: "Card centrada 6 cols"
    mobile: "Ancho completo"
  accessibility:
    - "Texto alternativo descriptivo con codigo_institucional"
  acceptance:
    - "Genera etiqueta lista para impresión sin exponer datos confidenciales en el QR"
```

### CMP-006 — AuditTimelinePanel (`Timeline` + `Tag` + `Card`)
```yaml
component:
  id: CMP-006
  name: AuditTimelinePanel
  ui_library_component: "Timeline + Tag + Card"
  traces_rf: "RF-031"
  purpose: "Presentar historial cronológico de traslados, custodios y cambios de estado"
  variant: "Timeline vertical alineado a la izquierda"
  props:
    timeline: "value={events} align='left'"
  states_required: [default, loading, empty]
  responsive:
    desktop: "Timeline en 10 cols"
    tablet: "8 cols"
    mobile: "4 cols compacto"
  accessibility:
    - "Fechas en formato ISO/local con tabular-nums"
  acceptance:
    - "Muestra actor, fecha, valores previos y motivo de cada evento (INV-ACT-07)"
```

### CMP-007 — MaintenanceAndEconPanel (`DataTable` + `Column` + `Paginator` + `Card`)
```yaml
component:
  id: CMP-007
  name: MaintenanceAndEconPanel
  ui_library_component: "DataTable + Column + Paginator + Card"
  traces_rf: "RF-057, RF-031"
  purpose: "Listar incidencias/mantenimientos del activo y mostrar valoración económica/pasaporte"
  variant: "DataTable Compacta + KPI Cards económicas con tabular-nums"
  props:
    datatable: "size='small' paginator rows={10}"
    valores_monetarios: "className='tabular-nums text-right'"
  states_required: [default, loading, empty]
  responsive:
    desktop: "Tabla completa + Cards 3 cols"
    tablet: "Scroll horizontal en tabla"
    mobile: "Cards apiladas"
  accessibility:
    - "Cifras monetarias alineadas a la derecha con tabular-nums"
  acceptance:
    - "Muestra Empty State 'Sin incidencias registradas' cuando no hay tickets"
```

### CMP-008 — DetailStatesFeedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-008
  name: DetailStatesFeedback
  ui_library_component: "Skeleton + Toast + Message"
  traces_rf: "RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074"
  purpose: "Gestionar carga Skeleton 360°, 404/403 y Toast persistente ante errores"
  variant: "Skeleton + ErrorScreen + Toast sticky"
  states_required: [loading, empty, error_404, error_403, error_412]
  responsive:
    desktop: "Skeleton replica Header + TabView"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "aria-live='polite' en mensajes de estado"
  acceptance:
    - "Diferencia claramente 404 (no existe) de 403 (fuera de ámbito territorial)"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Ficha completa cargada con los 3 ejes visibles, pestañas operativas y `tabular-nums` en fechas/costos.
- **Loading:** `Skeleton` replicando Banner + barras de pestañas (`CLS < 0.1`) y Skeleton interno al cambiar a pestañas lazy.
- **Empty:** Empty State específico por pestaña (*"Sin incidencias registradas"*, *"Sin eventos de traslado"*).
- **Error:** `404 ASSET_NOT_FOUND` o `403 Forbidden` (fuera de ámbito) con botón de regreso a `/activos`; en `PATCH /estado`, manejo de `412 Precondition Failed` invitando a recargar la versión actual.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en descripciones largas; paginación explícita en tabla de mantenimientos.
- **Validación:** En `CMP-004` (`Dialog` cambio de estado), validar motivo en `onBlur` y `onChange` tras error; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Los 7 RF (`RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074`) trazados 100% a `CMP-001..CMP-008`.
- [x] **16.2 Composición Visual:** 1 CTA primario, Base-8, 3 ejes de estado destacados.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop `≥1280px`, Tablet `768px`, Mobile `<768px` (header apilado, `TabView scrollable`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`tabular-nums`, `tablist` WAI-ARIA, `trapFocus`, contraste `4.5:1`).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, carga diferida por pestaña.

| Dimensión | Peso | Puntaje | Evidencia Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | **20** | 7 RF trazados 1:1, 3 ejes, `If-Match`, QR y notas RBAC |
| Usabilidad y flujo | 15 | **15** | Pestañas `?tab=`, acciones condicionadas por rol |
| Jerarquía y composición | 15 | **15** | Banner 360° + `TabView`, Base-8 |
| Accesibilidad (WCAG 2.2 AA) | 15 | **15** | `tablist` teclado, `tabular-nums`, `Tags` con texto |
| Consistencia de componentes | 10 | **10** | 100% PrimeReact 10.9.9 (`unsch-lara.css`) |
| Responsive | 10 | **10** | Scroll horizontal de tabs y apilamiento móvil |
| Rendimiento percibido | 10 | **10** | Lazy load por pestaña + Skeleton |
| Documentación y mantenibilidad | 5 | **5** | Fichas YAML completas y trazabilidad SQL |
| **Total** | **100** | **100** | **Sin bloqueos críticos** |
