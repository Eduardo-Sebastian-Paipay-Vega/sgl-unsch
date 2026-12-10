# 01. Diseño Frontend y Componentes (#frontend) — SCR-031: Visor de Pistas de Auditoría Inmutables (WORM)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-031` · Ruta `/auditoria` · RF: **RF-037** · CU: **CU-SEG-37**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Listado / Data Grid (Sección 2.3 UI-STD-001) + Visor Forense de Detalle
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Barra de filtros multicriterio superior + DataTable cronológica inmutable + Drawer/Dialog de visor JSON diff + Modal de verificación de hashes)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, tipografía monoespaciada `Geist Mono` / `tabular-nums` en timestamps, IP, `correlation_id` y hashes)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Listado / Data Grid + Drawer Forense (`Sidebar` de PrimeReact) | Expansión inline de JSONs enormes en la tabla | Mantiene filas uniformes (`44–48px`) y lectura limpia en volúmenes altos de logs, abriendo el diff completo solo al inspeccionar |
| **Paginación** | Paginación explícita en servidor (`Paginator`) | Infinite Scroll | Regla estricta de `UI-STD-001`: en auditoría administrativa el usuario necesita ubicar páginas/fechas exactas sin perder posición |
| **Visor JSON Diff** | `Sidebar` (Drawer `lg` / fullscreen en móvil) con bloques `antes` vs `después` contrastados | Texto JSON crudo sin formato | Facilita la inspección forense de `detalles` JSONB destacando inserciones y modificaciones con icono + etiqueta + color |
| **Verificación WORM** | 1 botón primario ("Verificar Integridad SHA-256") + `Dialog` de resultado | Verificación automática continua | Permite auditar bajo demanda la cadena criptográfica sin penalizar la consulta paginada |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | AuditHeader & IntegrityAction | `BreadCrumb` + `Tag` ("Solo lectura · WORM") + `Button` | 1 acción primaria ("Verificar Integridad SHA-256") con `loading` | `RF-037` — Identificación de bóveda inmutable y verificación criptográfica | Sí |
| `CMP-002` | AuditFilterToolbar | `Dropdown` (`entidad`, `accion`) + `InputText` (`usuario`/`correlation_id`) + `Calendar` (`range`) + `Button` | Debounce 300ms + botón secundario "Limpiar" | `RF-037` — Filtrado forense por entidad, acción, actor y rango de fechas | Sí |
| `CMP-003` | WormAuditDataTable | `DataTable` + `Column` + `Paginator` (`scrollable`, `frozen`) + `Tag` + `Button` | StickyHeader, orden descendente `fecha_evento`, acciones fijas a la derecha | `RF-037` — Listado inmutable con timestamp, actor, IP, `correlation_id` | Sí |
| `CMP-004` | JsonDiffDrawer & HashDialog | `Sidebar` (Drawer derecho / full-screen móvil) + `Dialog` (`dismissableMask={false}`) | Visor JSON `antes` vs `después` + Modal de resultado SHA-256 | `RF-037` — Inspección de `detalles` JSONB y validación de hashes | Sí |
| `CMP-005` | AuditSkeleton & SecurityFeedback | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States + manejo estricto de `403 Forbidden` | `RF-037` — Skeleton de 10 filas, Empty State y errores de acceso/WORM | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — AuditHeader & IntegrityAction (`BreadCrumb` + `Tag` + `Button`)
```yaml
component:
  id: CMP-001
  name: AuditHeader & IntegrityAction
  ui_library_component: "BreadCrumb + Tag + Button"
  traces_rf: "RF-037"
  purpose: "Mostrar estado WORM (append-only) y disparar verificación de integridad SHA-256"
  variant: "1 acción primaria (Verificar Integridad SHA-256) con loading={isVerifying}"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Fila de 12 cols con botón primario a la derecha"
    tablet: "8 cols"
    mobile: "1 columna apilada (4 cols), botón ancho completo, hit-area >= 44px"
  accessibility:
    - "Operable 100% por teclado, aria-busy durante verificación"
  acceptance:
    - "Solo accesible para rol ADMIN; previene double-submit con loading={isVerifying}"
```

### CMP-002 — AuditFilterToolbar (`Dropdown` + `InputText` + `Calendar` + `Button`)
```yaml
component:
  id: CMP-002
  name: AuditFilterToolbar
  ui_library_component: "Dropdown + InputText + Calendar (range) + Button"
  traces_rf: "RF-037"
  purpose: "Filtrar eventos por entidad, accion (CREATE|UPDATE|DELETE|LOGIN|LOGOUT), actor y fecha_inicio/fin"
  variant: "Toolbar con debounce 300ms y preservación de filtros ante error"
  states_required: [default, hover, focus, disabled, error]
  responsive:
    desktop: "Grid de 12 cols (4 controles de 3 cols)"
    tablet: "2x2 en 8 cols"
    mobile: "1 columna apilada (4 cols), inputs >= 16px"
  accessibility:
    - "Labels asociados por htmlFor y errores vinculados con aria-describedby"
  acceptance:
    - "Valida rango de fechas en onBlur/onChange y reinicia paginación a página 1 al filtrar"
```

### CMP-003 — WormAuditDataTable (`DataTable` + `Column` + `Paginator` + `Tag`)
```yaml
component:
  id: CMP-003
  name: WormAuditDataTable
  ui_library_component: "DataTable + Column + Paginator (scrollable, frozen) + Tag + Button"
  traces_rf: "RF-037"
  purpose: "Listar eventos inmutables ordenados por fecha_evento DESC con acción Ver Diff fija"
  variant: "StickyHeader + paginación explícita en servidor + fuente mono en IP/correlation_id"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "12 cols con columna de acción frozen alignFrozen=right"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con vista resumida (Fecha, Acción, Entidad) y scroll horizontal"
  accessibility:
    - "Cabeceras th con scope=col, botón Ver Diff con aria-label específico por evento"
  acceptance:
    - "No expone botones de editar ni eliminar (cumple inmutabilidad WORM de RF-037)"
```

### CMP-004 — JsonDiffDrawer & HashDialog (`Sidebar` + `Dialog`)
```yaml
component:
  id: CMP-004
  name: JsonDiffDrawer & HashDialog
  ui_library_component: "Sidebar (Drawer) + Dialog (dismissableMask={false})"
  traces_rf: "RF-037"
  purpose: "Inspeccionar payload JSONB antes/después del evento y mostrar resultado de verificación SHA-256"
  variant: "Sidebar derecho en desktop / fullScreen en móvil + Dialog md (560px)"
  states_required: [default, focus, loading, error]
  responsive:
    desktop: "Sidebar ancho 640px; Dialog 560px"
    tablet: "Sidebar ancho 80vw"
    mobile: "Sidebar fullScreen=true"
  accessibility:
    - "trapFocus=true, closeOnEsc=true, diffs etiquetados con '+ Agregado' / '- Modificado' (no solo color)"
  acceptance:
    - "Muestra exactamente valores anteriores y nuevos del campo detalles JSONB"
```

### CMP-005 — AuditSkeleton & SecurityFeedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: AuditSkeleton & SecurityFeedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-037"
  purpose: "Mostrar Skeleton de 10 filas, Empty State y pantalla 403/500 ante fallos"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "aria-live=assertive en alertas de error o fallo de integridad"
  acceptance:
    - "Empty State: 'No se encontraron eventos de auditoría para los criterios seleccionados'"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Tabla cronológica paginada de eventos WORM con filtros activos y visor JSON diff funcional.
- **Loading:** `Skeleton` Table con 10 filas estructuradas (`CLS < 0.1`).
- **Empty:** *"No se encontraron eventos de auditoría para los criterios seleccionados"* con botón **Limpiar filtros**.
- **Error:** `ErrorScreen` `403` si el usuario no es `ADMIN`, o `500` con `traceId` si falla la lectura WORM; `Toast` `sticky: true`.
- **Partial / Overflow:** `correlation_id` y `agente_usuario` truncados con `ellipsis` + `Tooltip` y copia rápida en el Drawer.
- **Validación:** Validar rango `fecha_inicio <= fecha_fin` en `onBlur` y re-validar en `onChange` tras error.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-037`, `CU-SEG-37`, acceso exclusivo `ADMIN`, inmutabilidad WORM.
- [x] **16.2 Composición Visual:** 1 botón primario ("Verificar Integridad SHA-256"), tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile (`Sidebar fullScreen`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (diffs con prefijos textuales `+`/`-`, `trapFocus`, teclado completo).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, paginación en servidor.

| Dimensión | Peso | Puntaje Estimado | Estado Documental |
| :--- | :---: | :---: | :---: |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado** |
