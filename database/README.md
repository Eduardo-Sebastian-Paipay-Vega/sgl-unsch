# SGL-UNSCH — Estructura de Persistencia y Migraciones

Este directorio almacena la fuente canónica de esquemas y migraciones para la base de datos PostgreSQL 16 del Sistema de Gestión de Laboratorios de la UNSCH. No hay ORM de modelos: el esquema vive en estos `.sql`.

## Estructura
* `migrations/`: scripts DDL ordenados (`001_initial_schema.sql`, `002_…`).
* `seeds/`: datos maestros institucionales (facultades, escuelas, roles). Los roles del seed aún divergen del catálogo de las fichas (PM-01 abierto en `docs/plan/PLAN_MAESTRO.md`).

## Convención de migraciones
1. Nombre `NNN_descripcion.sql`: tres dígitos consecutivos y minúsculas con guiones bajos. El migrador rechaza otros nombres.
2. Cada archivo abre y cierra su propia transacción (`BEGIN; … COMMIT;`).
3. Cada archivo se registra al final en `schema_migrations` con su nombre sin `.sql`:
   ```sql
   INSERT INTO schema_migrations (version) VALUES ('002_descripcion')
   ON CONFLICT (version) DO NOTHING;
   ```
   El migrador también lo registra tras ejecutarlo, por si se olvida.
4. **Nunca se edita una migración ya aplicada** en algún entorno: cualquier cambio va en una migración nueva (también los `COMMENT ON` del diccionario de datos).

## Comandos
Desde la raíz del repositorio, con `DATABASE_URL` en el entorno o en el `.env` de la raíz:

```bash
pnpm db:migrate        # aplica en orden las migraciones pendientes
pnpm db:migrate:check  # informa las pendientes sin aplicar nada
```

`db:migrate` toma un *advisory lock* de PostgreSQL, así que dos ejecuciones simultáneas no aplican la misma migración. Si una falla, se detiene, informa el archivo y el error, y sale con código distinto de 0; las anteriores quedan aplicadas.

Con Docker Compose, una base **nueva** (volumen vacío) se crea con todas las migraciones mediante `/docker-entrypoint-initdb.d`. Las migraciones posteriores se aplican con `pnpm db:migrate`, que detecta las ya registradas y las omite.

El CI (`.github/workflows/ci.yml`, job `migraciones`) aplica todas sobre un PostgreSQL 16 vacío y comprueba que una segunda ejecución no deja pendientes.
