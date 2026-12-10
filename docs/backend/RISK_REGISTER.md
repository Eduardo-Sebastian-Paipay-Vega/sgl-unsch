# RISK REGISTER — Registro de Riesgos Backend (`P01`)

- **Fecha:** `2026-11-30`

| ID | Riesgo | Prob. | Imp. | Severidad | Propietario | Mitigación |
|---|---|---|---|---|---|---|
| `RSK-01` | Romper compilación o UI de `apps/web` al corregir enums erróneos en `packages/contracts` (`IncidentStatus`, `AssetTechnicalCondition`, `WorkstationCondition`). | Alta | Alta | **Crítica** | `AG-BE-MOD` | Verificar todas las referencias en `apps/web` antes de editar `packages/contracts`; mantener alias de transición o coordinar ajuste contractual en `PD-03`. |
| `RSK-02` | Colisión de rutas en NestJS (`LATENT-PARAM-SHADOWING`) entre segmentos estáticos (`/importar`, `/traslados`, `/programacion`, `/abrir`) y `:id`. | Media | Alta | **Alta** | `AG-BE-MOD` | Declarar siempre rutas estáticas antes que `:id` y aplicar `ParseUUIDPipe` en parámetros UUID. |
| `RSK-03` | Habilitar por error alguna de las 3 rutas prohibidas (`consistency/repair`, `public/incidents/report`, `workstations/:id/command`). | Baja | Crítica | **Alta** | `AG-BE-MOD` / `AG-QA` | Bloqueo explícito en `TECHNICAL_RFC.md` y test negativo en `P06` verificando `404`/`403` y ausencia en `routes-map.json`. |
| `RSK-04` | Fail-open de `DynamicRbacGuard` en rutas nuevas que olviden `@Roles()`. | Media | Crítica | **Crítica** | `AG-BE-CORE` | Implementar `SessionAuthGuard` global + denegación por defecto cuando falte `@Public()` y `@Roles()`. |
| `RSK-05` | Pérdida de revocaciones de sesión o claves de idempotencia ante reinicio de Redis sin AOF. | Media | Alta | **Alta** | `AG-DBSEC` | Habilitar `--appendonly yes` en `docker-compose.yml` (`PD-05`) y respaldo PG en `idempotencia_operaciones`. |
| `RSK-06` | Desconexión permanente de `RedisService` tras error transitorio por `retryStrategy: () => null`. | Media | Alta | **Alta** | `AG-BE-CORE` | Configurar backoff acotado o reconexión segura manteniendo `/health/ready` en `503` cuando esté caído. |
| `RSK-07` | Desfase entre `database.types.ts` (manual) y `001..005` en tiempo de ejecución. | Media | Alta | **Alta** | `AG-DBSEC` / `AG-QA` | Pruebas de integración contra PostgreSQL 16 real en `P06`. |
| `RSK-08` | Intentar implementar los 42 RFs R2/R3 sin tener creadas las 33 tablas `POR DEFINIR R2/R3`. | Media | Alta | **Alta** | `AG-ARCH` | Separar estrictamente Oleada MVP (47 RFs sobre `001..005`) de Oleada R2/R3 (`PD-01`). |
| `RSK-09` | Condiciones de carrera en saldos PEPS (`insumo_lotes`) o correlativos `INC-YYYY-NNNNNN`. | Baja | Alta | **Alta** | `AG-BE-MOD` | `SELECT ... FOR UPDATE` en lotes PEPS y `nextval('seq_ticket_incidencia')` dentro de `db.transaction()`. |
| `RSK-10` | Fuga de PII (`dni`, `email`, `token_publico_qr`) en logs o ficha QR pública (`RF-047`). | Baja | Crítica | **Alta** | `AG-DBSEC` | Ampliar `redact.paths` en `LoggingModule`, proyectar DTO cerrado en QR público y probar en `P06`. |
| `RSK-11` | `docker-entrypoint-initdb.d` no ejecuta nuevas migraciones si `postgres_data` ya existe ni carga semillas. | Media | Media | **Media** | `AG-DBSEC` | Usar `pnpm db:migrate` como mecanismo oficial y documentar carga explícita de `database/seeds/`. |
| `RSK-12` | Agotamiento de cuota (`429`) en subagentes durante `P04`. | Media | Media | **Media** | Orquestador | El Orquestador ejecuta directamente la oleada afectada siguiendo el contrato del RFC si un subagente falla por cuota. |
