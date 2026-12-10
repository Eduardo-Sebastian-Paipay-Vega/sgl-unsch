# ADR-003: Persistencia — Kysely + `pg` sobre migraciones SQL versionadas

**Estado:** ACEPTADO PROVISIONALMENTE el 24-nov-2026, por instrucción del líder del proyecto de avanzar hasta el cierre de F3. Se ratifica con la revisión de F3.
**Fecha:** 24 de noviembre de 2026
**Decisores:** Líder de proyecto y arquitectura (aprueba) · Agente (redacta)
**Paquete de trabajo:** F2-05 de [`PLAN_IMPLEMENTACION_SGL-UNSCH.md`](../../plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md)
**Depende de:** [ADR-002](ADR-002-estilo-arquitectonico.md) (una sola base PostgreSQL 16; la herramienta de acceso a datos se decide aquí)

---

## 1. Contexto

- `AGENTS.md` §3 fija que el esquema vive en **migraciones SQL** (`database/migrations/`) y semillas (`database/seeds/`), **sin ORM de modelos**.
- `scripts/run-migrations.mjs` ya aplica las migraciones con `pg`, bajo un *advisory lock* y con la tabla `schema_migrations` (commit e9c729c). El CI lo prueba contra PostgreSQL 16 real.
- Las fichas exigen operaciones que dependen de SQL preciso:
  - auditoría en la misma transacción que la mutación (RF-037, RN-SEG-20);
  - traslados todo-o-nada (RF-042);
  - bloqueo optimista por versión (`If-Match`, C-14);
  - restricciones `UNIQUE` parciales y `CHECK` de estados ([`modelos-estado.md`](../../requirements/modelos-estado.md)).
- RF-037 cita «interceptores automáticos de TypeORM / Prisma» (hallazgo FICHA-ORM-REFERENCE del mapa de rutas). Esa mención describe una técnica, no obliga a un ORM.

## 2. Alternativas

| | A. Kysely + `pg` (elegida) | B. Prisma | C. TypeORM |
|---|---|---|---|
| Fuente del esquema | Las migraciones SQL existentes | `schema.prisma`; las migraciones SQL quedarían duplicadas o se generarían | Entidades con decoradores; mismo problema |
| Control del SQL | Total: el SQL se escribe con un constructor tipado y `sql` literal | Parcial; lo avanzado pasa a `$queryRaw` sin tipos | Parcial; QueryBuilder con tipos débiles |
| Transacciones | `db.transaction().execute(...)` explícitas | Interactivas con límites de tiempo | Explícitas |
| Encaje con `AGENTS.md` | Sí: no hay modelos ORM | Contradice «sin ORM de modelos» | Contradice «sin ORM de modelos» |
| Peso en tiempo de ejecución | Una librería pequeña sin motor binario | Motor de consultas aparte | Grande; metadatos por reflexión |

## 3. Decisión

1. **Acceso a datos:** Kysely 0.27 con el dialecto PostgreSQL sobre `pg` (un `Pool` por proceso, máximo 10 conexiones, 2 s de espera para conectar).
   - Lo expone `DatabaseService` ([`apps/api/src/infrastructure/database/`](../../../apps/api/src/infrastructure/database/)), un módulo global de Nest.
   - Ningún módulo crea su propio pool.
2. **Esquema:** las migraciones SQL siguen siendo la **única fuente de verdad**.
   - Los tipos de Kysely (`database.types.ts`) reflejan esas tablas a mano, tabla por tabla, cuando un módulo empieza a usarlas en F4.
   - Una migración aplicada no se edita: los cambios van en una migración nueva (`database/README.md`).
3. **Repositorios por módulo:** cada módulo de dominio tiene sus repositorios, que reciben `DatabaseService`.
   - Un módulo no consulta tablas de otro: usa su servicio público (ADR-002).
4. **Transacciones:** una operación de dominio que modifica datos abre una transacción.
   - Dentro de esa transacción escribe su evento de auditoría (RN-SEG-20).
   - Si la auditoría falla, se revierte todo.
5. **Concurrencia:** las tablas mutables llevan `version INTEGER`.
   - Las actualizaciones usan `WHERE id = $1 AND version = $2`.
   - Si no actualizan ninguna fila, la API responde 412 (`If-Match`) o 409, según la ficha.
6. **Arranque sin base:** si `DATABASE_URL` no está definida en desarrollo, la API arranca igual y `/health/ready` informa `not_configured` (503).
   - En producción la variable es obligatoria (validación Zod de [`env.schema.ts`](../../../apps/api/src/config/env.schema.ts)).

## 4. Consecuencias

- **Positivas:**
  - Una sola definición del esquema.
  - SQL explícito y revisable.
  - Tipos en las consultas.
  - Sin dependencias binarias en la imagen Docker.
- **Negativas:**
  - Los tipos de las tablas se mantienen a mano. Se mitiga con una prueba de integración por repositorio contra PostgreSQL real en el CI (job `migraciones`).
  - Si el mantenimiento manual de los tipos se vuelve costoso, se evaluará `kysely-codegen`.
- **Sobre RF-037:** la auditoría no usa interceptores de ORM, sino la escritura explícita en la transacción del servicio. Se registra en el SDD de M5.

## 5. Verificación

- `apps/api/test/unit/infrastructure.spec.ts` prueba `not_configured` y `down`.
- El job `migraciones` del CI aplica las migraciones dos veces sobre PostgreSQL 16 y exige 0 pendientes.
