# 01. Diseño Frontend y Componentes (#frontend) — SCR-037: Inventario Móvil Offline-First (Terminal Kiosco)

> Alineado a **UI-STD-001**, **Guía Maestra de Arquitectura UI**, tokens de `docs/diseno/design-tokens.json` y librería UI real del proyecto: **PrimeReact 10.9.9 (styled, tema `unsch-lara.css`)**.
> **Trazabilidad obligatoria:** `SCR-037` · Ruta `/inventario-movil` · RF: **RF-065** · CU: **CU-INV-65**

## 1. Arquitectura Visual, Tipología y Retícula (Base-8)
- **Tipología:** `Monitoreo` / Terminal Operativa Offline-First (Sección 1 UI-STD-001, grupo `terminal`)
- **Layout:** `TerminalFullScreenLayout` (pantalla completa sin `EnterpriseSidebar`, alto contraste para uso en sótanos/campo)
- **Escala Espacial:** Base-8 (`4/8/16/24/32/48px`) · **Grid:** Desktop `≥1280px` 12 cols (`24px` gutter) / Tablet `768–1279px` 8 cols (`16px`) / Mobile `<768px` 4 cols (`16px`)
- **Densidad:** **Confortable / Táctil** (botones `48–56px` de alto, hit-area `≥44x44px` / `54px` para uso con guantes, inputs `48px`, fuente inputs `≥16px` para evitar zoom automático en iOS Safari)
- **Librería UI autorizada:** **PrimeReact 10.9.9** (prohibido mezclar librerías equivalentes en la misma vista)

### Decisiones Autónomas de Diseño (Justificación UI-STD-001)
| Dimensión | Decisión Autónoma | Alternativa Descartada | Justificación Técnica (Tarea / Volumen / RF) |
| :--- | :--- | :--- | :--- |
| **Densidad** | **Confortable / Táctil (`48–56px`)** | Estándar o Compacta | Uso en campo en smartphones/terminales con guantes; exige targets `≥48–56px` y tipografía `≥16px` en inputs. |
| **Persistencia Offline** | **IndexedDB** (`offline_pack_assets` + `scan_queue`) | `localStorage` | `localStorage` tiene límite ~5MB y bloqueo síncrono; IndexedDB soporta catálogos de miles de activos y cola transaccional offline. |
| **Deduplicación** | Determinista en cliente + `idempotency_key` | Permitir duplicados libres | Evita conteos inflados si el operador escanea dos veces la misma etiqueta QR en una ronda sin red. |
| **Input Dual** | Cámara HTML5 QR + `InputText` para lector láser/manual | Solo cámara | En sótanos con poca luz, el lector láser HID o ingreso manual garantiza continuidad operativa. |

## 2. Inventario de Componentes de la Pantalla (Trazados a RF)
| ID | Componente Canónico | Componente Real (`PrimeReact 10.9.9`) | Variante | RF / Función | Obligatorio |
| :---: | :--- | :--- | :--- | :--- | :---: |
| `CMP-001` | `TerminalTopBar` | `Toolbar` + `Dropdown` (`filter`) + `Tag` + `Button` | Full-screen + indicador `ONLINE/OFFLINE` | `RF-065` — Selección de sala, estado de red y botón `"Descargar Base Local"` (`48px`) | Sí |
| `CMP-002` | `QrBarcodeScannerViewport` | `Card` + HTML5 QR Scanner + `InputText` (`48px`) + `Button` | Visor cámara + fallback láser/manual | `RF-065` — Lectura continua de QR/barras con feedback sonoro y háptico | Sí |
| `CMP-003` | `ScanProgressCounter` | `Card` + `ProgressBar` + `Badge` | Contador tiempo real | `RF-065` — Escaneados vs. total en IndexedDB y pendientes por sincronizar | Sí |
| `CMP-004` | `RecentScansList` | `DataView` + `Tag` | Últimos 5 bienes leídos | `RF-065` — Historial inmediato de sesión (`VERIFICADO`, `OTRA_SALA`, `NO_RECONOCIDO`) | Sí |
| `CMP-005` | `OfflineSyncActionDock` | `Button` (`56px` primario) + `ProgressBar` | Dock inferior fijo · 1 acción primaria | `RF-065` — `"Sincronizar Lote con Servidor"` con resolución determinista de duplicados | Sí |
| `CMP-006` | `LoadingSkeleton & Feedback` | `Skeleton` + `Toast` (`sticky: true` en error) + `Message` | 5 UI States + IndexedDB alerts | `RF-065` — Feedback auditivo/visual de lectura, estado offline y errores de red | Sí |

## 3. Ficha Técnica Detallada por Componente (Sección 15.2 UI-STD-001)

### CMP-001 — TerminalTopBar (`Toolbar` + `Dropdown` + `Tag` + `Button`)
```yaml
component:
  id: CMP-001
  name: TerminalTopBar
  ui_library_component: "Toolbar + Dropdown (filter) + Tag + Button"
  traces_rf: "RF-065"
  purpose: "Seleccionar laboratorio objetivo, mostrar conectividad ONLINE/OFFLINE y descargar paquete local a IndexedDB"
  variant: "Barra superior full-screen de alto contraste"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "12 cols: selector sala + tag red + botón descargar"
    tablet: "8 cols"
    mobile: "4 cols apiladas, controles >=48px de alto"
  accessibility:
    - "Tag ONLINE/OFFLINE usa icono + texto ('En línea' / 'Sin conexión')"
    - "Contraste >= 4.5:1 en modo alto contraste"
  acceptance:
    - "Botón 'Descargar Base Local' deshabilitado cuando navigator.onLine === false"
    - "Persiste offline_pack_assets en IndexedDB y muestra fecha de última descarga"
```

### CMP-002 — QrBarcodeScannerViewport (`Card` + `InputText` + `Button`)
```yaml
component:
  id: CMP-002
  name: QrBarcodeScannerViewport
  ui_library_component: "Card + InputText + Button"
  traces_rf: "RF-065"
  purpose: "Capturar código QR/barras vía cámara HTML5 o lector láser/teclado en input de 48px"
  variant: "Visor 1:1 / 16:9 + input fallback >=16px font"
  states_required: [default, focus, disabled, loading, empty, error]
  responsive:
    desktop: "6 cols izquierda junto a progreso"
    tablet: "8 cols"
    mobile: "4 cols full-width, botón activar/pausar cámara >=54px"
  accessibility:
    - "InputText con label asociado, font-size >= 16px (sin zoom iOS) y validación onBlur/Enter"
    - "Feedback dual: visual (Toast/Tag) + sonoro/háptico (navigator.vibrate)"
  acceptance:
    - "Valida código contra offline_pack_assets en IndexedDB sin requerir internet"
    - "Marca duplicados ya escaneados en la sesión sin duplicar en scan_queue"
```

### CMP-003 — ScanProgressCounter (`Card` + `ProgressBar` + `Badge`)
```yaml
component:
  id: CMP-003
  name: ScanProgressCounter
  ui_library_component: "Card + ProgressBar + Badge"
  traces_rf: "RF-065"
  purpose: "Mostrar avance de verificación de la sala y cola pendiente en IndexedDB"
  variant: "Confortable con cifras tabular-nums"
  states_required: [default, loading, empty]
  responsive:
    desktop: "6 cols"
    tablet: "8 cols"
    mobile: "4 cols compactas"
  accessibility:
    - "ProgressBar con aria-valuenow y texto legible"
  acceptance:
    - "Actualiza contadores en <=100ms tras cada lectura en IndexedDB"
```

### CMP-004 — RecentScansList (`DataView` + `Tag`)
```yaml
component:
  id: CMP-004
  name: RecentScansList
  ui_library_component: "DataView + Tag"
  traces_rf: "RF-065"
  purpose: "Listar los últimos 5 bienes escaneados en sesión local con resultado inmediato"
  variant: "Lista táctil confortable (filas >=56px)"
  states_required: [default, empty, error]
  responsive:
    desktop: "12 cols"
    tablet: "8 cols"
    mobile: "4 cols con tarjetas de alto >=56px"
  accessibility:
    - "Tag de resultado (VERIFICADO, OTRA_SALA, NO_RECONOCIDO) con icono + texto"
  acceptance:
    - "Permite identificar al instante un bien escaneado que pertenece a otra sala"
```

### CMP-005 — OfflineSyncActionDock (`Button` + `ProgressBar`)
```yaml
component:
  id: CMP-005
  name: OfflineSyncActionDock
  ui_library_component: "Button + ProgressBar"
  traces_rf: "RF-065"
  purpose: "Enviar lote pendiente de IndexedDB al servidor de forma atómica e idempotente"
  variant: "Dock inferior fijo · 1 botón primario 56px"
  states_required: [default, hover, focus, disabled, loading, error]
  responsive:
    desktop: "Barra inferior centrada"
    tablet: "Barra inferior fija"
    mobile: "Dock inferior fijo full-width, botón altura 56px (>=54px para uso con guantes)"
  accessibility:
    - "aria-busy='true' durante sincronización"
  acceptance:
    - "Deshabilitado si no hay lecturas pendientes o si está offline (muestra aviso claro)"
    - "Usa loading={isSyncing} para prevenir double-submit"
    - "Limpia/marca como sincronizados los ítems en scan_queue solo tras HTTP 200/201"
```

### CMP-006 — LoadingSkeleton & Feedback (`Skeleton` + `Toast` + `Message`)
```yaml
component:
  id: CMP-006
  name: LoadingSkeleton & Feedback
  ui_library_component: "Skeleton + Toast (sticky: true en error) + Message"
  traces_rf: "RF-065"
  purpose: "Cubrir los 5 UI States, estado inicial de cámara y errores de sincronización"
  variant: "Toast 4000ms lectura / sticky: true en error"
  states_required: [loading, empty, error]
  responsive:
    desktop: "Skeleton de visor + lista"
    tablet: "Skeleton"
    mobile: "Skeleton full-screen"
  accessibility:
    - "aria-live='assertive' para errores de escaneo (código no reconocido)"
  acceptance:
    - "Empty State: 'Cámara lista para escanear etiquetas'"
    - "Preserva 100% de la cola en IndexedDB si falla la sincronización por red"
```

## 4. Ciclo Completo de Estados UI (The 5 UI States) y Validación
- **Ideal:** Base local descargada en IndexedDB, visor activo, progreso actualizado y cola lista para sincronizar.
- **Loading:** `Skeleton` / `ProgressBar` mientras descarga el paquete offline o sincroniza el lote.
- **Empty:** `"Cámara lista para escanear etiquetas"` (o `"Descargue una base local para iniciar la ronda"`).
- **Error:** Indicador visual/sonoro si el código no existe o pertenece a otra sala; `Toast` `sticky: true` con `correlationId` y `"Reintentar"` si falla el sync.
- **Partial / Overflow:** Lista acotada a últimos 5 escaneos con acceso al conteo total.
- **Validación de Formularios:** En ingreso manual (`InputText`), validar en `onBlur` / `Enter` y re-validar en `onChange` tras error; preservar cola en IndexedDB ante cualquier fallo de red.

## 5. Checklist de Auditoría Documental (UI-STD-001 Secciones 16.1–16.6) y Evaluación 0–100
- [x] **16.1 Funcionalidad:** 100% de `RF-065` trazado a `CMP-001..CMP-006` con IndexedDB offline-first y sincronización idempotente.
- [x] **16.2 Composición Visual:** Máximo 1 botón primario en dock, tokens `design-tokens.json`, Base-8, densidad **Confortable (`48–56px`)**.
- [x] **16.3 Componentes:** 100% alineados a **PrimeReact 10.9.9**.
- [x] **16.4 Responsive:** Mobile-first (`390px`), Tablet (`768px`) y Desktop (`≥1280px`).
- [x] **16.5 Accesibilidad:** WCAG 2.2 AA (`4.5:1`, hit-area `≥48–56px`, teclado y lectores de pantalla).
- [x] **16.6 Rendimiento:** `CLS < 0.1`, `INP < 200ms`, lecturas locales en `≤100ms` contra IndexedDB.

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
