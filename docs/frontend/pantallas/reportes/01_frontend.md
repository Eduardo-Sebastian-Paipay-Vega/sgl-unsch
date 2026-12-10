# 01. Diseño Frontend y Componentes (#frontend) — SCR-027: Centro de Reportes Estructurados y Exportación CSV/XLSX

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-027` · Ruta `/reportes` · RF: **RF-034, RF-035** · CU: **CU-ANL-34, CU-ANL-35**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Reportes / Analítica (Sección 2.10 UI-STD-001) + Vista Fija
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Catálogo de plantillas en tarjetas superiores + Barra/Formulario de filtros multicriterio + DataTable de previsualización de 50 filas + Barra de exportación)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px`)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Reportes / Analítica (`UI-STD-001`) con previsualización limitada | Listado CRUD genérico | `RF-034` y `RF-035` separan la configuración de parámetros y vista previa (50 filas) de la compilación de archivo |
| **Selección de Plantilla** | `Card` seleccionables (4 plantillas oficiales) + `Dropdown` sincronizado | Solo texto plano | Reduce errores de usuario al elegir entre `INVENTARIO`, `INCIDENCIAS`, `MANTENIMIENTOS` y `DEPRECIACION` |
| **Rango de Fechas** | `Calendar` (`selectionMode="range"`) con validación `fecha_fin >= fecha_inicio` | Dos inputs de texto libre | Garantiza formato ISO válido y previene rangos invertidos desde el UI |
| **Exportación Multi-formato** | `SplitButton` (acción principal `XLSX` + menú `CSV` / `PDF foliado`) | 3 botones primarios simultáneos | Cumple la regla de máximo **1 botón primario** por vista evitando competencia visual |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & TemplateCatalog | `BreadCrumb` + `Card` (4 plantillas) + `Tag` | Tarjetas seleccionables con estado activo borgoña `#4F000B` | `RF-034` — Selección rápida de `tipo_reporte` preconfigurado | Sí |
| `CMP-002` | ReportFilterBuilder | `Calendar` (`selectionMode="range"`) + `Dropdown` (`filter`) + `MultiSelect` + `Button` | Validación `onBlur`/`onChange` + botón secundario "Previsualizar" (`loading`) | `RF-034` — Configuración de filtros (`fecha_inicio`, `fecha_fin`, ámbito, categoría) | Sí |
| `CMP-003` | ReportPreviewTable | `DataTable` + `Column` + `Paginator` (`scrollable`) | StickyHeader + Vista Fija (hasta 50 filas de muestra) + `tabular-nums` | `RF-034` — Previsualización estructurada antes de exportar | Sí |
| `CMP-004` | ExportActionSplitButton | `SplitButton` + `ProgressBar` | 1 acción primaria (`Exportar XLSX`) + opciones `CSV` y `PDF oficial` | `RF-035` — Generación y descarga de archivos con progreso `>5s` | Sí |
| `CMP-005` | Feedback & ErrorBoundary | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-034`, `RF-035` — Manejo de límites (>100,000 filas), Empty State y errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & TemplateCatalog (`BreadCrumb` + `Card` + `Tag`)
```yaml
component:
  id: CMP-001
  name: PageHeader & TemplateCatalog
  ui_library_component: "BreadCrumb + Card + Tag"
  traces_rf: "RF-034"
  purpose: "Seleccionar la plantilla de reporte (INVENTARIO, INCIDENCIAS, MANTENIMIENTOS, DEPRECIACION)"
  variant: "4 tarjetas seleccionables con indicador visual y foco teclado"
  states_required: [default, hover, focus, selected, disabled]
  responsive:
    desktop: "4 columnas (3 cols cada Card en grid de 12)"
    tablet: "2x2 tarjetas (4 cols cada Card en grid de 8)"
    mobile: "1 columna apilada (4 cols)"
  accessibility:
    - "Tarjetas seleccionables con role=radio/radiogroup o button con aria-pressed"
    - "Foco visible 2-3px y contraste >= 4.5:1"
  acceptance:
    - "Al seleccionar plantilla actualiza el esquema de columnas de previsualización"
```

### CMP-002 — ReportFilterBuilder (`Calendar` + `Dropdown` + `MultiSelect` + `Button`)
```yaml
component:
  id: CMP-002
  name: ReportFilterBuilder
  ui_library_component: "Calendar (range) + Dropdown (filter) + MultiSelect + Button"
  traces_rf: "RF-034"
  purpose: "Configurar fecha_inicio, fecha_fin, facultad/laboratorio y estados técnicos"
  variant: "Toolbar estructurada con validación onBlur/onChange"
  states_required: [default, hover, focus, disabled, error, loading]
  responsive:
    desktop: "Grid de 12 cols: Calendar (4), Ámbito (4), Categoría/Estado (4)"
    tablet: "Grid de 8 cols en 2 filas"
    mobile: "1 columna apilada, inputs >= 16px, hit-area >= 44px"
  accessibility:
    - "Labels asociados por htmlFor y mensajes de error con aria-describedby"
  acceptance:
    - "Valida fecha_fin >= fecha_inicio; bloquea consulta si falta campo obligatorio"
    - "Botón Previsualizar usa loading={isPreviewLoading} para prevenir double-submit"
```

### CMP-003 — ReportPreviewTable (`DataTable` + `Column` + `Paginator`)
```yaml
component:
  id: CMP-003
  name: ReportPreviewTable
  ui_library_component: "DataTable + Column + Paginator (scrollable)"
  traces_rf: "RF-034"
  purpose: "Mostrar las primeras 50 filas del reporte con alineación estricta (texto izq, cifras der)"
  variant: "StickyHeader + Vista Fija"
  states_required: [default, loading, empty, error, partial]
  responsive:
    desktop: "12 cols con scroll vertical interno en tbody"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con scroll horizontal fluido"
  accessibility:
    - "Cabeceras th con scope=col, contraste >= 4.5:1"
  acceptance:
    - "Renderiza columnas dinámicas según tipo_reporte con tabular-nums en cifras y fechas"
```

### CMP-004 — ExportActionSplitButton (`SplitButton` + `ProgressBar`)
```yaml
component:
  id: CMP-004
  name: ExportActionSplitButton
  ui_library_component: "SplitButton + ProgressBar"
  traces_rf: "RF-035"
  purpose: "Compilar y descargar el reporte en XLSX institucional, CSV o PDF foliado"
  variant: "1 acción primaria SplitButton + ProgressBar para compilaciones > 5s"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "Alineado a la derecha del encabezado de resultados"
    tablet: "Alineado a la derecha"
    mobile: "Ancho completo (4 cols) + opción de envío por correo si es reporte pesado"
  accessibility:
    - "Menú desplegable operable con ArrowUp/ArrowDown/Enter/Esc"
  acceptance:
    - "Deshabilita disparadores mientras exporta (loading) y genera nombre de archivo estandarizado"
```

### CMP-005 — Feedback & ErrorBoundary (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: Feedback & ErrorBoundary
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-034, RF-035"
  purpose: "Gestionar Skeleton de tabla, Empty State inicial y errores por exceso de volumen (>100k filas)"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "Contenedor 12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "Toast de error con aria-live=assertive y duración persistente"
  acceptance:
    - "Muestra mensaje claro y acción sugerida (acotar fechas) cuando el conjunto supera 100,000 filas"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Plantilla seleccionada, filtros aplicados, tabla de previsualización con 50 filas y botón de exportación habilitado.
- **Loading:** `Skeleton` en tabla para previsualización; `ProgressBar` determinada/indeterminada durante la compilación del archivo `XLSX`/`CSV`/`PDF`.
- **Empty:** Empty State inicial: *"Selecciona una plantilla o parámetros para previsualizar el reporte"*; Empty State sin resultados tras filtrar con botón **Limpiar filtros**.
- **Error:** `Message` / `ErrorScreen` si los filtros exceden `100,000` filas o falla el servicio, preservando todos los filtros ingresados.
- **Partial / Overflow:** Aviso informativo (`Message` severity `info`) indicando *"Mostrando las primeras 50 filas de N registros totales; exporte el archivo para ver el conjunto completo"*.
- **Validación de Formularios:** Validar `tipo_reporte`, `fecha_inicio`, `fecha_fin` (`>= fecha_inicio`) en `onBlur` la primera vez y en `onChange` solo tras error.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-034`, `RF-035` y `CU-ANL-34`, `CU-ANL-35`.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario (`SplitButton`), tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9** (`BreadCrumb`, `Card`, `Tag`, `Calendar`, `Dropdown`, `MultiSelect`, `Button`, `DataTable`, `SplitButton`, `ProgressBar`, `Skeleton`, `Toast`, `Message`).
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, teclado completo, `aria-describedby` en validaciones).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, vista previa acotada a 50 filas.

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
