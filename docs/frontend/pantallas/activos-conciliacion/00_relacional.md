# 00. Documentación Relacional — SCR-012: Reconciliación Patrimonial Institucional (Directiva MEF)

> Fuente única de trazabilidad de la pantalla `/activos/conciliacion` en **sgl-unsch**. Toda decisión de `01_frontend.md`, `02_backend.md` y `03_integraciones.md` debe responder estrictamente a esta información.

## 1. Ficha de Identificación y Alcance
| Campo | Valor |
| :--- | :--- |
| **ID Pantalla** | `SCR-012` |
| **Nombre funcional** | Reconciliación Patrimonial Institucional (Directiva MEF) |
| **Ruta URL** | `/activos/conciliacion` |
| **Módulo** | `M2 assets` |
| **Grupo / Superficie** | `internal` |
| **Requisitos Funcionales (RF)** | `RF-069` (MVP), `RF-049` (Release 2) |
| **Casos de Uso (CU)** | `CU-INV-69`, `CU-INV-49` |
| **Actores / Roles RBAC** | `ADMIN` (MVP) · al habilitar `RF-049` en R2, ampliar captura de jornadas a `RESPONSABLE_LAB` |
| **Estado / Etapa Datos** | `SPEC` · `FRONTEND_FIRST_STUB` |

## 2. Propósito y Flujo Funcional
- **Objetivo:** Herramienta de conciliación física vs. contable según la Directiva DGA-MEF: comparar los registros del sistema con el inventario físico anual, detectar sobrantes, faltantes o desubicaciones, y emitir y suscribir el acta oficial inmutable de conciliación.
1. `ADMIN` accede a `/activos/conciliacion` y selecciona o crea un período (`ejercicio_fiscal`) y ámbito (`laboratorio_id` o institucional).
2. Visualiza métricas comparativas: Total Registrados, Verificados Físicamente, Faltantes y Sobrantes/Desubicados.
3. Carga o vincula el conteo físico de la jornada de inventario (`RF-049`, R2) para ejecutar el cruce automático.
4. Revisa la tabla de discrepancias (`CONCILIADO`, `FALTANTE`, `SOBRANTE`, `DESUBICADO`) e inicia regularización.
5. Genera el informe oficial exportable (PDF/XLSX) y suscribe el acta (`estado = 'SUSCRITA'`, con `hash_acta` SHA-256 inmutable por `RN-PAT-02`).

## 3. Relaciones con Base de Datos y Endpoints Previstos
- **Tablas PostgreSQL verificadas (`database/migrations/`):**
  - `conciliaciones_patrimoniales` (`003_activos.sql`): `id`, `ejercicio_fiscal`, `laboratorio_id`, `estado` (`BORRADOR` | `SUSCRITA`), `resultado` (JSONB), `hash_acta` (`CHAR(64)`), `creado_por_id`, `creado_en`, `suscrita_en`. Protegida por `trg_conciliacion_inmutable` (`RN-PAT-02`).
  - `activos` (`001_initial_schema.sql`, `003_activos.sql`): `id`, `codigo_institucional`, `codigo_patrimonial_sbn` (`CHAR(12)`), `laboratorio_id`, `condicion_tecnica`, `disponibilidad`, `situacion_patrimonial`.
  - `laboratorios` (`001_initial_schema.sql`): `id`, `codigo_sala`, `nombre_lab`.
  - `auditoria_eventos` (`001_initial_schema.sql`): registro WORM del cierre y suscripción del acta.
  - *Nota R2 (`RF-049`):* tablas de jornadas de inventario físico pendientes de migración R2.
- **Endpoints API (`docs/arquitectura/routes-map.json` + `m2-assets.md`):**
  - `POST /api/v1/patrimonio/conciliacion-mef` (`RF-069`, `CU-INV-69`, JWT, `ADMIN`, MVP)
  - `POST /api/v1/inventario/jornadas` (`RF-049`, `CU-INV-49`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R2)
  - `POST /api/v1/inventario/jornadas/{id}/escanear` (`RF-049`, `CU-INV-49`, JWT, `RESPONSABLE_LAB`, `ADMIN`, R2)
  - Previstos `m2-assets.md`: `GET /api/v1/assets/reconciliation/summary`, `GET /api/v1/assets/reconciliation/discrepancies`, `POST /api/v1/assets/reconciliation/generate-report`.

## 4. Límites Out-of-Scope
- No permitir editar ni eliminar un acta con `estado = 'SUSCRITA'` (`RN-PAT-02`).
- No crear roles fuera del catálogo cerrado (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`).
- No incorporar flujos de baja definitiva o traslado directo desde esta vista (corresponden a `SCR-013`).
