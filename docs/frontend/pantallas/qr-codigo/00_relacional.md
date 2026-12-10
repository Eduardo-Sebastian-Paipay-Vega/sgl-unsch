# 00. Documentación Relacional — SCR-002: Ficha Pública Segura QR y Reporte Guiado de Fallas

> Fuente única de trazabilidad de la pantalla `/qr/[codigo]` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-002` |
| **Nombre funcional** | Ficha Pública Segura QR y Reporte Guiado de Fallas |
| **Ruta URL** | `/qr/[codigo]` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `public` (`FE_PUB`) |
| **Requisitos Funcionales (RF)** | `RF-047`, `RF-059` |
| **Casos de Uso (CU)** | `CU-ACT-47`, `CU-MNT-59` |
| **Actores / Roles RBAC** | `publico` (sin sesión requerida; catálogo cerrado de roles internos en `matriz-rol-operacion.md` no aplica a consulta pública) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

> [!NOTE]
> **Nota de trazabilidad (`P-02` vs `RF-059`):** `SDD-M2-assets.md` §1.4 registra la decisión provisional `P-02` (restringir reporte anónimo si se exige sesión), mientras que `routes-map.json` y `docs/frontend/modulos/m2-assets.md` habilitan `RF-059` (`CU-MNT-59`) en `/qr/[codigo]` para `publico`. La UI soporta el reporte guiado sujeto a las reglas de rate limit y lista cerrada de campos.

## 2. Propósito y Flujo Funcional
- **Objetivo:** Permitir a estudiantes, docentes o cualquier usuario consultar datos públicos no confidenciales de un activo patrimonial escaneando su etiqueta QR y enviar reportes guiados de fallas sin requerir inicio de sesión.
1. Usuario escanea el código QR de un bien con la cámara de su smartphone o accede a `/qr/[codigo]`.
2. Visualiza la ficha pública con proyección cerrada de campos: `codigo_institucional`, `categoria`, `marca`, `modelo`, `condicion_tecnica`, `disponibilidad`, `nombre_lab` y `pabellon`.
3. Si el equipo presenta fallas, presiona el botón **"Reportar Avería o Incidencia"**.
4. Completa el formulario guiado: `tipo_falla`, `descripcion_falla`, `correo_reportante` (opcional `@unsch.edu.pe`) y fotografía opcional (`evidencia_foto`).
5. Envía el reporte con cabecera `Idempotency-Key` y recibe un código de ticket generado en estado `REGISTRADA` (`M3`).

## 3. Relaciones con Base de Datos (PostgreSQL 16 — `001` y `003`) y Endpoints
- **Tablas BD relacionadas:**
  - `activos`: consulta pública por `token_publico_qr` (o `codigo_institucional`). Proyección **estrictamente cerrada** de `{ codigo_institucional, categoria, marca, modelo, condicion_tecnica, disponibilidad, situacion_patrimonial }` — **prohibido** exponer `numero_serie`, `serie_normalizada`, `codigo_patrimonial_sbn`, `responsable_custodio_id`, IP/MAC o costos (`RNF-SEG-05`, `RN-ACT-32..34`).
  - `categorias_activo`: nombre legible de la categoría (`codigo`, `nombre`).
  - `laboratorios`: ubicación pública (`nombre_lab`, `pabellon`, `piso`).
  - `tickets_incidencia`: inserción del reporte guiado (`codigo_ticket`, `activo_id`, `laboratorio_id`, `titulo_falla`, `descripcion`, `estado = 'REGISTRADA'`, `evidencia_fotografica_url`).
  - `auditoria_eventos`: registro de reporte generado y eventos de bloqueo por rate limit.
- **Almacén auxiliar (Redis 7):** `ratelimit:qr:*` para control de cuota por IP.
- **Endpoints API previstos:**
  - `GET /api/v1/public/activos/qr/:token` (alias contractual `GET /api/v1/public/assets/:code`) — Público. **Rate limit:** `60 req/min` por IP (`RN-ACT-34`). Códigos HTTP: `200 OK`, `404 ASSET_NOT_FOUND`, `429 TOO_MANY_REQUESTS` (con `Retry-After`).
  - `POST /api/v1/public/incidents/report` — Público (`RF-059`). Cabeceras: `Idempotency-Key` (UUID v4 obligatorio para evitar duplicados por doble tap móvil). Códigos HTTP: `201 Created` (`{ codigo_ticket, estado: "REGISTRADA" }`), `400 Bad Request`, `422 ASSET_DECOMMISSIONED` (si `situacion_patrimonial = 'DE_BAJA'`, `INV-ACT-01`), `429 TOO_MANY_REQUESTS`.

## 4. Límites Out-of-Scope
- No exponer datos confidenciales (`numero_serie`, `codigo_patrimonial_sbn`, `responsable_custodio_id`, `especificaciones_tecnicas` con IP/MAC, ni valores contables).
- No permitir edición de atributos del activo, traslados, asignación de técnicos ni transición manual de estados desde esta vista pública.
- No incorporar funcionalidades ni campos fuera de `RF-047` y `RF-059`.
