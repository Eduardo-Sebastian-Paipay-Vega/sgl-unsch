# 00. Documentación Relacional — SCR-037: Inventario Móvil Offline-First (Terminal Kiosco)

> Fuente única de trazabilidad de la pantalla `/inventario-movil` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-037` |
| **Nombre funcional** | Inventario Móvil Offline-First (Terminal Kiosco) |
| **Ruta URL** | `/inventario-movil` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `terminal` |
| **Requisitos Funcionales (RF)** | `RF-065` (Release 2) |
| **Casos de Uso (CU)** | `CU-INV-65` |
| **Actores / Roles RBAC** | `TECNICO`, `RESPONSABLE_LAB` |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Terminal web progresiva (PWA) de pantalla completa optimizada para smartphones y lectores láser en sótanos o salas sin cobertura Wi-Fi: descarga el paquete local de bienes de la sala en **IndexedDB**, captura lecturas QR/código de barras offline con feedback visual/sonoro/háptico y sincroniza el lote de forma determinista al recuperar conectividad.
1. `TECNICO` o `RESPONSABLE_LAB` abre `/inventario-movil` y selecciona el `laboratorio_id` objetivo.
2. Con conexión activa, presiona **"Descargar Base Local"** para persistir en IndexedDB el catálogo de `activos` de la sala.
3. En campo (con o sin red), activa el visor de cámara QR/barras o ingresa/escanea con lector láser cada bien.
4. Cada lectura se guarda en la cola local de IndexedDB con marca de tiempo (`timestamp` ISO-8601), `codigo_escaneado` y `laboratorio_id`, resolviendo duplicados de manera determinista (`idempotency_key` por `(jornada_id, codigo_escaneado)`).
5. Al reconectar, presiona **"Sincronizar Lote con Servidor"** para consolidar las verificaciones en `conciliaciones_patrimoniales` / jornada de inventario.

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Tablas PostgreSQL verificadas (`database/migrations/`):**
  - `activos` (`001_initial_schema.sql`, `003_activos.sql`): `id`, `codigo_institucional`, `codigo_patrimonial_sbn`, `categoria`, `marca`, `modelo`, `laboratorio_id`, `puesto_id`, `token_publico_qr`.
  - `laboratorios` (`001_initial_schema.sql`): `id`, `codigo_sala`, `nombre_lab`.
  - `conciliaciones_patrimoniales` (`003_activos.sql`): destino de consolidación del inventario físico.
  - **Almacenamiento Local Cliente (IndexedDB `sgl_unsch_offline_v1`):**
    - Object Store `offline_pack_assets`: catálogo descargado de la sala (`codigo_institucional`, `token_publico_qr`, `marca`, `modelo`, `laboratorio_id`).
    - Object Store `scan_queue`: cola append-only local de lecturas pendientes (`id_local`, `codigo_escaneado`, `laboratorio_id`, `timestamp`, `estado_local`, `sincronizado`).
- **Endpoints API (`docs/arquitectura/routes-map.json` + `m2-assets.md`):**
  - `POST /api/v1/inventario/sincronizar-lote-offline` (`RF-065`, `CU-INV-65`, JWT, `TECNICO`, `RESPONSABLE_LAB`, R2)
  - Previstos `m2-assets.md`: `GET /api/v1/assets/offline-pack/:labId`, `POST /api/v1/assets/reconciliation/sync-batch`.

## 4. Límites Out-of-Scope
- No permitir alta ni baja patrimonial de activos desde esta terminal offline (corresponde a `SCR-008` y `SCR-013`).
- No almacenar credenciales o secretos de sesión en IndexedDB sin cifrado/expiración controlada.
- No incorporar roles fuera de `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`.
