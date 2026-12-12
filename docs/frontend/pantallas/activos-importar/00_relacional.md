# 00. Documentación Relacional — SCR-011: Carga Masiva Atómica Prevalidada (Wizard en 3 Pasos)

> Fuente única de trazabilidad de la pantalla `/activos/importar` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-011` |
| **Nombre funcional** | Carga Masiva Atómica Prevalidada (Wizard en 3 Pasos) |
| **Ruta URL** | `/activos/importar` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` (`FE_APP`) |
| **Requisitos Funcionales (RF)** | `RF-041` |
| **Casos de Uso (CU)** | `CU-ACT-41` |
| **Actores / Roles RBAC** | `ADMIN`, `RESPONSABLE_LAB` (catálogo cerrado `matriz-rol-operacion.md`) |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Importar lotes masivos de activos patrimoniales mediante archivo Excel (`.xlsx`) o CSV (UTF-8) en 3 pasos estrictos: **Subir archivo** (y descargar plantilla oficial) → **Prevalidar** (hash SHA-256 + validación 100% todo-o-nada sin tocar `activos`) → **Confirmar** (transacción SQL atómica dentro de los 15 minutos de vigencia del lote e idempotente ante doble envío).
1. **Paso 1 (Carga y Destino):** Operador selecciona el `laboratorio_id` destino (según ámbito RBAC), descarga la plantilla oficial (`.xlsx`/`.csv`) y arrastra o selecciona el archivo (`≤15 MB`).
2. **Paso 2 (Prevalidación Todo-o-Nada):** El cliente calcula el hash SHA-256 (64 chars hex) y envía `POST /api/v1/activos/importar/prevalidar`. El servidor valida esquema, categorías, códigos institucionales y series normalizadas **sin escribir en `activos`**:
   - Si hay `≥1` error (`422`), muestra tabla de errores con número de fila, columna y motivo, bloqueando el paso 3.
   - Si el 100% de filas es válido (`200 OK`), guarda en `lotes_importacion` con `estado = 'PREVALIDADO'` y `expira_en = now() + 15 min`, mostrando cuenta regresiva de vigencia.
3. **Paso 3 (Confirmación Atómica e Idempotente):** Operador presiona **"Confirmar Importación Atómica"**. Se envía `POST /api/v1/activos/importar/confirmar` con `Idempotency-Key` y `hash_lote`. Si el lote ya fue confirmado (`RN-ACT-61`), devuelve el mismo resultado (`200 OK`); si expiró (`>15 min`), responde `422 LOTE_EXPIRADO` (RF-041 v2.2, EX-02; antes 410); si es válido (`201 Created`), inserta los activos, genera eventos WORM y habilita descarga de etiquetas QR en PDF consolidado.

## 3. Relaciones con Base de Datos (PostgreSQL 16 — `001` y `003`) y Endpoints
- **Tablas BD relacionadas:**
  - `lotes_importacion`: `id`, `hash_lote` (CHAR 64 UNIQUE), `laboratorio_id` (FK), `usuario_id` (FK), `nombre_archivo`, `total_filas`, `filas_validadas` (JSONB), `estado` (`PREVALIDADO | CONFIRMADO`), `expira_en` (15 min, `RN-ACT-58`), `confirmado_en`, `resultado` (JSONB).
  - `activos`: inserción masiva atómica únicamente al confirmar (`lote_importacion_id` FK).
  - `categorias_activo` & `laboratorios`: validación de referencias durante prevalidación.
  - `auditoria_eventos`: registro WORM del lote importado.
- **Endpoints API previstos:**
  - `GET /api/v1/assets/import/template` — Descarga de plantilla oficial `.xlsx` / `.csv`.
  - `POST /api/v1/activos/importar/prevalidar` (alias `/api/v1/assets/import/validate`) — Cabecera `X-CSRF-Token`. Códigos: `200 OK` (`{ hashLote, totalFilas, expiraEn }`), `413 Payload Too Large`, `422 Unprocessable Entity` (lista de errores por fila/columna).
  - `POST /api/v1/activos/importar/confirmar` (alias `/api/v1/assets/import/execute`) — Cabeceras: `Idempotency-Key` (obligatoria), `X-CSRF-Token`. Códigos: `200 OK` (idempotente), `201 Created`, `409 Conflict`, `422 LOTE_EXPIRADO` (lote expirado `>15 min` o inexistente; RF-041 v2.2 EX-02), `422 Unprocessable Entity`.

## 4. Límites Out-of-Scope
- No permitir importación parcial ("importar solo filas válidas e ignorar errores"); `RF-041` exige atomicidad 100% todo-o-nada (`RN-ACT-56`).
- No permitir confirmar lotes expirados (`>15 min`) sin volver a prevalidar.
- No incorporar funcionalidades ni campos fuera de `RF-041`.
