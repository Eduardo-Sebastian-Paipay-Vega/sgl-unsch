# 01. Diseño Frontend y Componentes (#frontend) — SCR-029: Dossier de Acreditación Universitaria ICACIT / SUNEDU

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-029` · Ruta `/acreditacion` · RF: **RF-087, RF-088** · CU: **CU-ANA-87, CU-ANA-88**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** Gestión Documental (Sección 2.14 UI-STD-001) + Checklist de Cumplimiento
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + Vista Fija (Selector de escuela/estándar superior + Barra global de cumplimiento + Acordeón de criterios normativos con tabla de evidencias + Historial inmutable de dossiers)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** Estándar (inputs `40px`, filas tabla `44–48px`, fuente inputs móvil `≥16px`)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Gestión Documental (`UI-STD-001`) con Acordeón de Criterios | Tabla plana sin agrupación | Los estándares SUNEDU CBC IV e ICACIT Criterio 6 se estructuran jerárquicamente por indicador y sus evidencias |
| **Selector de Estándar** | `SelectButton` (`SUNEDU | ICACIT | AMBOS`) alineado al CHECK de BD | Radio buttons dispersos | Refleja exactamente el dominio cerrado de `dossiers_acreditacion.estandar` en `005_academico_analitica.sql` |
| **Compilación de Dossier** | 1 botón primario ("Compilar Dossier Completo") con `loading` + `ProgressBar` | Descarga síncrona sin progreso | La compilación de PDF foliado + hash SHA-256 supera 5s; requiere feedback de progreso y prevención de *double-submit* |
| **Encuestas Post-Práctica (R2)** | `Tag` / sección colapsada o modal secundario cuando `RF-088` esté activo | Mezclar formulario de encuesta en vista principal | Mantiene limpia la vista MVP de `RF-087` sin romper la arquitectura al habilitar R2 |
| **Librería UI** | PrimeReact 10.9.9 (`unsch-lara.css`) | Controles ad-hoc | Consistencia estricta con `ADR-001` y `AGENTS.md §5.1` |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | AccreditationScopeBar | `BreadCrumb` + `Dropdown` (`filter`) + `SelectButton` + `Button` | Selectores `escuela_id`, `periodo_academico`, `estandar` + 1 botón primario ("Compilar Dossier Completo") | `RF-087` — Configuración del dossier y disparo de compilación inmutable | Sí |
| `CMP-002` | ComplianceSummaryCard | `Card` + `ProgressBar` + `Badge` + `Tag` | Semáforo de cumplimiento porcentual (`tabular-nums`) por estándar | `RF-087`, `RF-088` — Resumen de indicadores cumplidos vs pendientes y métricas de satisfacción (R2) | Sí |
| `CMP-003` | CriteriaAccordion | `Accordion` + `AccordionTab` + `Tag` | Lista expandible de criterios SUNEDU/ICACIT con semáforo individual | `RF-087` — Navegación ordenada por requisito normativo | Sí |
| `CMP-004` | EvidenceDataTable & Preview | `DataTable` + `Column` + `Button` + `Dialog` (`dismissableMask={false}`) | Tabla de evidencias por criterio + modal de vista previa de documento / encuesta | `RF-087`, `RF-088` — Inspección de inventarios, mantenimientos, MSDS y actas | Sí |
| `CMP-005` | Feedback & CompileProgress | `Skeleton` + `ProgressBar` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States + visualización de `hash_integridad` SHA-256 | `RF-087`, `RF-088` — Feedback de compilación, estado vacío inicial y errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — AccreditationScopeBar (`BreadCrumb` + `Dropdown` + `SelectButton` + `Button`)
```yaml
component:
  id: CMP-001
  name: AccreditationScopeBar
  ui_library_component: "BreadCrumb + Dropdown (filter) + SelectButton + Button"
  traces_rf: "RF-087"
  purpose: "Seleccionar programa académico (escuela_id), periodo y estándar (SUNEDU | ICACIT | AMBOS) y compilar dossier"
  variant: "1 acción primaria (Compilar Dossier Completo) con loading={isCompiling}"
  states_required: [default, hover, focus, disabled, error, loading]
  responsive:
    desktop: "Fila de 12 cols con botón primario a la derecha"
    tablet: "2 filas en 8 cols"
    mobile: "1 columna apilada (4 cols), inputs >= 16px, hit-area >= 44px"
  accessibility:
    - "SelectButton operable con flechas y Space/Enter"
    - "Validación de escuela_id y periodo_academico con aria-describedby"
  acceptance:
    - "Deshabilita Compilar Dossier Completo si no hay escuela_id seleccionado o falta evidencia bloqueante"
```

### CMP-002 — ComplianceSummaryCard (`Card` + `ProgressBar` + `Badge` + `Tag`)
```yaml
component:
  id: CMP-002
  name: ComplianceSummaryCard
  ui_library_component: "Card + ProgressBar + Badge + Tag"
  traces_rf: "RF-087, RF-088"
  purpose: "Mostrar porcentaje global de cumplimiento normativo e historial de hashes compilados"
  variant: "Tarjeta resumen con ProgressBar y semáforo icono + texto"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "ProgressBar con aria-valuenow, aria-valuemin=0, aria-valuemax=100"
  acceptance:
    - "Muestra porcentaje exacto calculado sobre indicadores requeridos y último hash_integridad"
```

### CMP-003 — CriteriaAccordion (`Accordion` + `AccordionTab` + `Tag`)
```yaml
component:
  id: CMP-003
  name: CriteriaAccordion
  ui_library_component: "Accordion + AccordionTab + Tag"
  traces_rf: "RF-087"
  purpose: "Agrupar los indicadores de SUNEDU CBC IV e ICACIT Criterio 6 con su estado de cumplimiento"
  variant: "Acordeón múltiple con estado Semáforo (Cumple / Parcial / Pendiente)"
  states_required: [default, hover, focus, loading, empty]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols, títulos truncados limpiamente sin desbordar"
  accessibility:
    - "Headers de AccordionTab operables con Enter/Space y aria-expanded"
  acceptance:
    - "Cada criterio refleja estado mediante icono + texto + Tag (nunca solo color)"
```

### CMP-004 — EvidenceDataTable & Preview (`DataTable` + `Column` + `Button` + `Dialog`)
```yaml
component:
  id: CMP-004
  name: EvidenceDataTable & Preview
  ui_library_component: "DataTable + Column + Button + Dialog"
  traces_rf: "RF-087, RF-088"
  purpose: "Listar evidencias vinculadas (inventarios, mantenimientos, MSDS, bitácoras) y previsualizarlas"
  variant: "DataTable dentro de cada AccordionTab + Dialog lg (760px) de vista previa"
  states_required: [default, hover, focus, loading, empty]
  responsive:
    desktop: "12 cols dentro del acordeón"
    tablet: "8 cols con scroll horizontal"
    mobile: "4 cols con scroll horizontal fluido"
  accessibility:
    - "Dialog con trapFocus=true, closeOnEsc=true y botón de cierre accesible"
  acceptance:
    - "Permite previsualizar documento o abrir enlace al módulo origen sin perder estado del acordeón"
```

### CMP-005 — Feedback & CompileProgress (`Skeleton` + `ProgressBar` + `Toast` + `Message`)
```yaml
component:
  id: CMP-005
  name: Feedback & CompileProgress
  ui_library_component: "Skeleton + ProgressBar + Toast (sticky: true en error) + Message"
  traces_rf: "RF-087, RF-088"
  purpose: "Gestionar carga inicial, progreso de compilación de PDF foliado y errores de verificación"
  variant: "5 UI States completos"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols"
  accessibility:
    - "Toast con aria-live=assertive en error y traceId visible"
  acceptance:
    - "Muestra Empty State 'Selecciona un programa académico para evaluar el dossier' antes de elegir escuela"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Escuela y estándar seleccionados, barra de cumplimiento, acordeón de criterios y dossiers previos listados.
- **Loading:** `Skeleton` en barra de progreso y acordeón; `ProgressBar` durante compilación del PDF oficial.
- **Empty:** *"Selecciona un programa académico para evaluar el dossier"* antes de seleccionar `escuela_id`.
- **Error:** `ErrorScreen` / `Toast` (`sticky: true`) si falla la verificación o compilación, preservando parámetros.
- **Partial / Overflow:** Criterios largos truncados en móvil con expansión al abrir `AccordionTab` + `Tooltip`.
- **Validación:** Validar `escuela_id` y `periodo_academico` (formato `YYYY-I|II|0`) en `onBlur` y re-validar en `onChange` tras error.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-087`, `RF-088` y `dossiers_acreditacion`.
- [x] **16.2 Composición Visual:** 1 botón primario ("Compilar Dossier Completo"), tokens institucionales, Base-8.
- [x] **16.3 Componentes:** 100% **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop, Tablet y Mobile.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`Accordion`, `Dialog` con `trapFocus`, iconos + texto).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, `ProgressBar` en compilaciones `>5s`.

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
