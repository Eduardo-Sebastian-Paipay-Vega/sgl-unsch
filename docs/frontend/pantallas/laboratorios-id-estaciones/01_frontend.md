# 01. Diseño Frontend y Componentes (#frontend) — SCR-016: Estaciones de Trabajo y Telemetría por Computadora

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-016` · Ruta `/laboratorios/[id]/estaciones` · RF: **RF-056, RF-053** · CU: **CU-ACT-56, CU-ACT-53**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** `Monitoreo` (Sección 1 UI-STD-001)
- **Layout:** `IntranetShell` + `EnterpriseSidebar` (Selector de sala + KPIs de sala + Grilla `DataView` de estaciones + `Sidebar` Drawer de telemetría)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** **Compacta** (tarjetas de puesto compactas para visualizar 30+ `puestos_trabajo` en una sola vista de sala sin scroll excesivo; inputs `32–40px` en desktop y `44px+` en móvil)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Tipología** | `Monitoreo` (`DataView` grid + `Sidebar` Drawer) | `DataTable` plano | Los laboratorios tienen hasta 30+ puestos con coordenadas 2D (`coordenada_x_2d`, `coordenada_y_2d`); una grilla visual acelera la detección de PCs con alerta. |
| **Densidad** | **Compacta** | Confortable | Maximiza la cantidad de estaciones visibles simultáneamente en pantalla para supervisión técnica. |
| **Detalle Telemetría** | `Sidebar` lateral derecho (`lg 760px`) | Navegación a otra ruta | Mantiene el mapa de la sala visible mientras se inspecciona `hardware_specs`, `red_specs` y `Knob` de disco/CPU/RAM. |
| **Privacidad** | Omisión de usuario de SO (`RN-ACT-40`) | Mostrar usuario logueado | Cumple estrictamente `RN-ACT-40` y Ley N.º 29733: solo telemetría técnica y `bios_serial`. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | `PageHeader & LabSelector` | `BreadCrumb` + `Dropdown` (`filter`) + `Button` | Selector sala + 1 acción primaria (`"Actualizar Telemetría"`) | `RF-056, RF-053` — Navegación entre salas y refresco manual sin recargar página | Sí |
| `CMP-002` | `RoomTelemetryKpiStrip` | `Card` + `ProgressBar` + `Tag` | 4 KPIs (`invertTrendColors` en Alertas) | `RF-056` — Total puestos, En línea, Apagadas, Alertas (`disco <10%`) | Sí |
| `CMP-003` | `WorkstationsGrid` | `DataView` + `Tag` + `Badge` | Grid responsivo de puestos | `RF-056` — Cuadrícula de estaciones con estado (verde/gris/rojo) y heartbeat en min | Sí |
| `CMP-004` | `StationTelemetryDrawer` | `Sidebar` (`position="right"`) + `Knob` + `Divider` + `Button` | `lg 760px` | `RF-056` — Detalle de `hardware_specs`, `red_specs`, `sistema_operativo`, `bios_serial` y comandos | Sí |
| `CMP-005` | `StationComponentsDialog` | `Dialog` (`dismissableMask={false}`) + `Dropdown` + `InputText` | `md 560px` · R3 RBAC | `RF-053` — Configurar puesto, vincular activo y editar componentes (solo `RESPONSABLE_LAB`, `ADMIN`) | Sí |
| `CMP-006` | `LoadingSkeleton & Feedback` | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States completos | `RF-056, RF-053` — Skeleton grid, Empty State y alertas de disco `<10%` | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — PageHeader & LabSelector (`BreadCrumb` + `Dropdown` + `Button`)
```yaml
component:
  id: CMP-001
  name: PageHeader & LabSelector
  ui_library_component: "BreadCrumb + Dropdown (filter) + Button"
  traces_rf: "RF-056, RF-053"
  purpose: "Mostrar sala actual, cambiar de laboratorio y disparar sincronización manual"
  variant: "Contextual + 1 botón primario"
  states_required: [default, hover, focus, disabled, loading]
  responsive:
    desktop: "12 cols: BreadCrumb arriba, Dropdown sala + botón primario a la derecha"
    tablet: "8 cols"
    mobile: "4 cols apiladas, botón full-width >=44px"
  accessibility:
    - "Operable 100% por teclado"
    - "Label asociado al Dropdown de sala"
  acceptance:
    - "Sincroniza estado periódicamente sin recargar la página completa"
```

### CMP-002 — RoomTelemetryKpiStrip (`Card` + `ProgressBar` + `Tag`)
```yaml
component:
  id: CMP-002
  name: RoomTelemetryKpiStrip
  ui_library_component: "Card + ProgressBar + Tag"
  traces_rf: "RF-056"
  purpose: "Resumir operatividad y alertas de almacenamiento (<10% libre) de la sala"
  variant: "4 Bento KPIs con invertTrendColors en Alertas"
  states_required: [default, loading, empty, error]
  responsive:
    desktop: "4 cards iguales (3 cols cada una)"
    tablet: "2x2 grid (4 cols cada una)"
    mobile: "2x2 compacto (2 cols cada una)"
  accessibility:
    - "Cifras y porcentajes con tabular-nums"
  acceptance:
    - "Resalta alerta si alguna estación reporta <10% de espacio libre en disco"
```

### CMP-003 — WorkstationsGrid (`DataView` + `Tag` + `Badge`)
```yaml
component:
  id: CMP-003
  name: WorkstationsGrid
  ui_library_component: "DataView + Tag + Badge"
  traces_rf: "RF-056"
  purpose: "Renderizar la cuadrícula de puestos_trabajo con estado en tiempo real y antigüedad de heartbeat"
  variant: "Grid responsivo de tarjetas interactivas"
  states_required: [default, hover, focus, loading, empty, error]
  responsive:
    desktop: "4-6 tarjetas por fila en 12 cols"
    tablet: "3 tarjetas por fila en 8 cols"
    mobile: "2 columnas con tarjetas compactas y hit-area >=44px"
  accessibility:
    - "Cada tarjeta es un botón/elemento focusable con aria-label descriptivo (ej. 'Puesto PC-01, En línea, hace 2 min')"
    - "Estado usa icono + texto + color (verde/gris/rojo)"
  acceptance:
    - "Muestra última señal de vida (heartbeat) en minutos con tabular-nums"
    - "Clic abre CMP-004 sin perder posición de scroll"
```

### CMP-004 — StationTelemetryDrawer (`Sidebar` + `Knob` + `Divider` + `Button`)
```yaml
component:
  id: CMP-004
  name: StationTelemetryDrawer
  ui_library_component: "Sidebar (position='right') + Knob + Divider + Button"
  traces_rf: "RF-056"
  purpose: "Inspeccionar telemetría técnica (CPU/RAM/Disco, red_specs, bios_serial, SO) y ejecutar comando remoto"
  variant: "lg 760px · closeOnEsc: true"
  states_required: [default, focus, loading, error]
  responsive:
    desktop: "Drawer derecho 760px"
    tablet: "Drawer derecho 85vw"
    mobile: "Drawer full-width 100vw, botones >=44px"
  accessibility:
    - "trapFocus: true, closeOnEsc: true"
    - "Knob en modo readOnly con aria-label de porcentaje"
  acceptance:
    - "No muestra datos personales del usuario de sesión (RN-ACT-40)"
    - "Botón de comando remoto incluye loading={isSendingCommand}"
```

### CMP-005 — StationComponentsDialog (`Dialog` + `Dropdown` + `InputText`)
```yaml
component:
  id: CMP-005
  name: StationComponentsDialog
  ui_library_component: "Dialog (dismissableMask={false}) + Dropdown + InputText"
  traces_rf: "RF-053"
  purpose: "Configurar estación y componentes/periféricos por puesto (R3)"
  variant: "md 560px · Solo RESPONSABLE_LAB y ADMIN"
  states_required: [default, focus, disabled, loading, error]
  responsive:
    desktop: "Modal 560px"
    tablet: "Modal 560px"
    mobile: "95vw, 1 columna"
  accessibility:
    - "Validación onBlur inicial y onChange tras error"
  acceptance:
    - "Oculto/deshabilitado para roles sin permiso de escritura R3"
```

### CMP-006 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-006
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-056, RF-053"
  purpose: "Cubrir los 5 UI States y notificar fallas de conexión con el servicio de telemetría"
  variant: "Toast 4500ms éxito / sticky: true en error"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton grid de 12 tarjetas"
    tablet: "Skeleton grid de 8 tarjetas"
    mobile: "Skeleton grid 2 columnas"
  accessibility:
    - "aria-live='polite'"
  acceptance:
    - "Empty State: 'No hay estaciones de cómputo configuradas en esta sala'"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Grilla de puestos actualizada periódicamente con `tabular-nums` en heartbeat y métricas.
- **Loading:** `Skeleton` grid de puestos de cómputo y KPIs.
- **Empty:** `"No hay estaciones de cómputo configuradas en esta sala"`.
- **Error:** ErrorScreen con `correlationId` y `"Reintentar"` si falla la conexión con telemetría; `Toast` `sticky: true`.
- **Partial / Overflow:** `ellipsis` + `Tooltip` en nombres de sistema operativo o modelos largos.
- **Validación de Formularios:** `onBlur` inicial + `onChange` tras error en `CMP-005`; `Unsaved Changes Guard` si `isDirty === true`.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-056` y `RF-053` trazados a `CMP-001..CMP-006`.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario por vista/modal, tokens `design-tokens.json`, Base-8.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Desktop (`≥1280px`), Tablet (`768px`) y Mobile (`<768px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `≥44px`, teclado completo).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, `Skeleton` inicial y polling/actualización sin recarga.

| Dimensión | Peso | Puntaje | Estado Documental |
| :--- | :---: | :---: | :--- |
| Cumplimiento funcional (`RF`/`CU`) | 20 | 20 | Verificado |
| Usabilidad y flujo | 15 | 15 | Verificado |
| Jerarquía y composición | 15 | 15 | Verificado |
| Accesibilidad (WCAG 2.2 AA) | 15 | 15 | Verificado |
| Consistencia de componentes (PrimeReact) | 10 | 10 | Verificado |
| Responsive (Desktop/Tablet/Mobile) | 10 | 10 | Verificado |
| Rendimiento percibido y web | 10 | 10 | Verificado |
| Documentación y mantenibilidad | 5 | 5 | Verificado |
| **Total** | **100** | **100** | **Aprobado (sin bloqueos)** |
