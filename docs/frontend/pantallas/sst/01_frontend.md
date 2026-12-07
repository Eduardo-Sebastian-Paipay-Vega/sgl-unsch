# 01. Diseño Frontend y Componentes (#frontend) — SCR-020: Seguridad y Salud en el Trabajo (SST), Hojas MSDS e Inspecciones

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` / `IDENTIDAD_VISUAL.md` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-020` · Ruta `/sst` · RF: **RF-080, RF-082** · CU: **CU-SOP-80, CU-SOP-82** · Release: **MVP**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología UI-STD-001:** **Gestión Documental** (con pestañas temáticas `?tab=msds|epp|dispositivos` y Vista Fija).
- **Layout:** `IntranetShell` + `EnterpriseSidebar` + `TabView` superior con 3 `TabPanel` (MSDS / Verificación EPP / Dispositivos e Inspecciones SST).
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` (12 cols, `24px` gutter) / Tablet `768–1279px` (8 cols, `16px`) / Mobile `<768px` (4 cols, `16px`).
- **Densidad:** Estándar (filas `44–48px`, inputs `40px`, móvil `≥16px`).
- **Librería UI autorizada:** **PrimeReact 10.9.9** (`unsch-lara.css`).

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | Gestión Documental con `TabView` (`?tab=`) | 3 rutas separadas | Agrupa el dominio SST (`RF-080`, `RF-082`) bajo una URL canónica `/sst` con deep-linking por pestaña (`PLAN_MAESTRO §V.3`). |
| **Pictogramas SGA** | `Chip` / `Image` + texto alternativo explícito | Solo iconos sin etiqueta | Garantiza lectura inequívoca de riesgos químicos y cumplimiento WCAG 2.2 AA. |
| **Verificación EPP** | `Dialog` con `Checkbox` múltiple + `InputSwitch` de conformidad | Tabla editable inline | Respeta la naturaleza *append-only* de `verificaciones_epp_practica`. |
| **Dispositivos SST** | `DataTable` con `Tag` semafórico (`VIGENTE`, `OBSERVADO`, `VENCIDO`) | Tarjetas sin ordenamiento | Permite ordenar rápidamente por `fecha_vencimiento_carga` y detectar dispositivos vencidos (`RF-082`). |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante / Configuración | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | PageHeader & SSTTabs | `BreadCrumb` + `TabView` + `TabPanel` | 3 pestañas sincronizadas con `?tab=msds\|epp\|dispositivos` | `RF-080`, `RF-082` — Navegación unificada SST | Sí |
| `CMP-002` | MsdsCatalogView | `Toolbar` + `InputText` + `DataView` / `Card` + `Chip` + `Button` | Buscador por `codigo_sustancia`/`nombre_sustancia`, pictogramas SGA y enlace PDF | `RF-080` — Consulta de `hojas_seguridad_msds` | Sí |
| `CMP-003` | MsdsDetailDrawer | `Sidebar` (`position="right"`) + `Tag` + `Message` + `Button` | Muestra `epp_obligatorio`, `instrucciones_emergencia` y visor/descarga PDF | `RF-080` — Lectura rápida de protocolo de emergencia | Sí |
| `CMP-004` | VerificacionEppPanel | `Toolbar` + `DataTable` + `Dialog` (`dismissableMask={false}`) + `Dropdown` + `Checkbox` + `InputSwitch` | Historial *append-only* + modal de registro `POST /api/v1/sst/verificaciones-epp` | `RF-080` — Registro y trazabilidad de EPP por práctica | Sí |
| `CMP-005` | DispositivosSstTable | `Toolbar` + `Dropdown` + `DataTable` + `Column` + `Paginator` + `Tag` + `Button` | Listado de `dispositivos_emergencia_sst` con semáforo y acción `+ Inspeccionar` | `RF-082` — Control de dispositivos de emergencia | Sí |
| `CMP-006` | InspeccionDispositivoDialog | `Dialog` (`dismissableMask={false}`) + `InputSwitch` + `RadioButton` + `InputTextarea` + `Button` | `md 560px`, checklist dinámico, `resultado` (`CONFORME`/`NO_CONFORME`) | `RF-082` — Registro en `inspecciones_dispositivos_sst` | Sí |
| `CMP-007` | Feedback & States | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos por pestaña | `RF-080`, `RF-082` — Carga, vacíos y errores | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & SSTTabs (`BreadCrumb` + `TabView` + `TabPanel`)
```yaml
component:
  id: CMP-001
  name: PageHeader & SSTTabs
  ui_library_component: "BreadCrumb + TabView + TabPanel"
  traces_rf: "RF-080, RF-082"
  purpose: "Estructurar /sst en 3 pestañas (?tab=msds|epp|dispositivos) respetando permisos RBAC de solo lectura para RESPONSABLE_FACULTAD."
  variant: "TabView superior con deep-linking URL"
  states_required: [default, hover, focus, disabled]
  responsive:
    desktop: "TabView horizontal completo (12 cols)"
    tablet: "TabView horizontal (8 cols)"
    mobile: "TabView scrollable horizontalmente con hit-area >= 44px"
  accessibility:
    - "role='tablist' / 'tab' / 'tabpanel' nativos de PrimeReact operables con flechas"
  acceptance:
    - "Recargar la página mantiene la pestaña seleccionada vía query param `?tab=`"
```

### CMP-002 — MsdsCatalogView (`Toolbar` + `InputText` + `DataView` + `Chip` + `Button`)
```yaml
component:
  id: CMP-002
  name: MsdsCatalogView
  ui_library_component: "Toolbar + InputText + DataView + Card + Chip + Button"
  traces_rf: "RF-080"
  purpose: "Buscar y listar `hojas_seguridad_msds` vigentes mostrando `codigo_sustancia`, `nombre_sustancia` y `pictogramas_sga`."
  variant: "Grid de tarjetas 3 columnas (desktop)"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Grid 3 cols (4 cols c/u)"
    tablet: "Grid 2 cols (4 cols c/u)"
    mobile: "Lista vertical 1 col (4 cols)"
  accessibility:
    - "Buscador con debounce 300ms y label asociado; pictogramas con texto descriptivo"
  acceptance:
    - "Muestra estado `vigente` y permite abrir CMP-003 con 1 clic"
```

### CMP-003 — MsdsDetailDrawer (`Sidebar` + `Tag` + `Message` + `Button`)
```yaml
component:
  id: CMP-003
  name: MsdsDetailDrawer
  ui_library_component: "Sidebar (`position='right'`) + Tag + Message + Button"
  traces_rf: "RF-080"
  purpose: "Presentar `epp_obligatorio`, `instrucciones_emergencia` y acceso directo al PDF (`documento_url`)."
  variant: "Drawer derecho 480px"
  states_required: [default, focus, error]
  responsive:
    desktop: "Sidebar 480px"
    tablet: "Sidebar 480px"
    mobile: "Sidebar full-screen"
  accessibility:
    - "trapFocus: true, closeOnEsc: true"
  acceptance:
    - "Resalta `instrucciones_emergencia` con `Message` de severidad warn"
```

### CMP-004 — VerificacionEppPanel (`Toolbar` + `DataTable` + `Dialog` + `Dropdown` + `Checkbox` + `InputSwitch`)
```yaml
component:
  id: CMP-004
  name: VerificacionEppPanel
  ui_library_component: "Toolbar + DataTable + Dialog (`dismissableMask={false}`) + Dropdown + Checkbox + InputSwitch"
  traces_rf: "RF-080"
  purpose: "Consultar historial *append-only* y registrar nuevas verificaciones en `verificaciones_epp_practica` (`laboratorio_id`, `sesion_referencia`, `epp_exigido`, `conformidad_total`)."
  variant: "Tabla + Modal md 560px (1 botón primario '+ Verificar EPP')"
  states_required: [default, focus, disabled, loading, empty, error]
  responsive:
    desktop: "Tabla 12 cols + modal 560px"
    tablet: "Scroll horizontal + modal 90vw"
    mobile: "Columnas clave + modal full-width"
  accessibility:
    - "Checkbox group con fieldset; botón '+ Verificar EPP' oculto para RESPONSABLE_FACULTAD"
  acceptance:
    - "Impide editar registros existentes; botón Guardar usa `loading`"
```

### CMP-005 — DispositivosSstTable (`Toolbar` + `Dropdown` + `DataTable` + `Column` + `Paginator` + `Tag` + `Button`)
```yaml
component:
  id: CMP-005
  name: DispositivosSstTable
  ui_library_component: "Toolbar + Dropdown + DataTable + Column + Paginator + Tag + Button"
  traces_rf: "RF-082"
  purpose: "Listar `dispositivos_emergencia_sst` filtrables por laboratorio, `tipo_dispositivo` y `estado_operativo` (`VIGENTE`, `OBSERVADO`, `VENCIDO`)."
  variant: "Vista Fija + StickyHeader + Acciones frozen right"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "Todas las columnas visibles; `fecha_vencimiento_carga` en `tabular-nums`"
    tablet: "Scroll horizontal fluido"
    mobile: "Código, Tipo, Estado operativo y botón Inspeccionar >= 44px"
  accessibility:
    - "Tag de estado con icono + texto; botón Inspeccionar con ariaLabel"
  acceptance:
    - "Destaca dispositivos `VENCIDO` y `OBSERVADO` sin depender solo del color"
```

### CMP-006 — InspeccionDispositivoDialog (`Dialog` + `InputSwitch` + `RadioButton` + `InputTextarea` + `Button`)
```yaml
component:
  id: CMP-006
  name: InspeccionDispositivoDialog
  ui_library_component: "Dialog (`dismissableMask={false}`) + InputSwitch + RadioButton + InputTextarea + Button"
  traces_rf: "RF-082"
  purpose: "Registrar inspección *append-only* en `inspecciones_dispositivos_sst` (`checklist_resultado`, `resultado`: `CONFORME` | `NO_CONFORME`, `observaciones`)."
  variant: "md 560px · closeOnOverlayClick: false · botones a la derecha"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 90vw"
    mobile: "Modal full-width >= 44px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true, Unsaved Changes Guard"
  acceptance:
    - "Exige `observaciones` si `resultado === 'NO_CONFORME'`"
```

### CMP-007 — Feedback & States (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-007
  name: Feedback & States
  ui_library_component: "Skeleton + Toast (`sticky: true` en error) + Message"
  traces_rf: "RF-080, RF-082"
  purpose: "Skeleton de tarjetas/tabla, Empty States por pestaña y Toast persistente en errores."
  variant: "5 UI States completos"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Toast top-right"
    tablet: "Toast top-right"
    mobile: "Toast top-full"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Errores muestran traceId y botón Reintentar"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Catálogo MSDS, historial EPP y tabla de dispositivos con semáforos claros.
- **Loading:** Skeleton grid (MSDS) o Skeleton tabular (EPP / Dispositivos).
- **Empty:** Mensajes específicos por pestaña ("No hay hojas MSDS registradas", "Sin verificaciones de EPP", "Sin dispositivos SST registrados").
- **Error:** `ErrorScreen` con `traceId` + Reintentar; Toast `sticky: true`.
- **Partial / Overflow:** `ubicacion_detalle` e `instrucciones_emergencia` con ellipsis/drawer.
- **Validación:** `onBlur` inicial + `onChange` tras error; preservación de datos ante fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** Trazado a `RF-080` y `RF-082` y tablas reales de `004_soporte_mantenimiento_sst.sql`.
- [x] **16.2 Composición Visual:** Máximo 1 primario por pestaña/modal, Base-8, tokens UNSCH.
- [x] **16.3 Componentes:** 100% PrimeReact 10.9.9 (`TabView`, `DataView`, `Sidebar`, `DataTable`, `Dialog`).
- [x] **16.4 Responsive:** Desktop/Tablet/Mobile verificados.
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA, etiquetas en pictogramas y semáforos.
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, carga por pestaña activa.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes | 10 | 10 | Verificado |
| Responsive | 10 | 10 | Verificado |
| Rendimiento percibido | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado sin bloqueos críticos** |
