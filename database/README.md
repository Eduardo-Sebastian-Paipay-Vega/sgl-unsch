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

### Datos de demostración (solo desarrollo / UAT)

```bash
pnpm db:seed             # catálogo base + usuarios demo + datos mock de todos los módulos
pnpm db:seed -- --base   # solo catálogo base y los 6 usuarios canónicos
```

`scripts/seed-dev-demo.mjs` carga `seeds/01_catalogo_institucional.sql`, crea los usuarios demo (contraseñas en el propio script) y luego `seeds/02_datos_demo.sql`, que puebla el tenant UNSCH con información ficticia y coherente con `docs/requirements/modelos-estado.md`: 7 laboratorios (cómputo, depósito, química, biología y civil), 61 puestos, unos 85 activos con sus tres ejes de estado, incidencias en todos los estados (más 24 cerradas para tendencias y MTTR), preventivos, SST, insumos con kárdex, licencias, traslados, bajas, préstamos, grupos de práctica con matrícula por puesto, sesiones, reservas, lecturas IoT de 48 h, dossier ICACIT, eventos de dominio y auditoría.

Usuarios demo adicionales: `tecnico2`, `resplab2` (LAB-IQ-01 y LAB-BIO-01), `resplab3` (LAB-IC-01) y `docente2`, todos `@unsch.edu.pe`. Es idempotente (ID derivados con md5 y `ON CONFLICT DO NOTHING`) y las fechas son relativas a `now()`. **Nunca se ejecuta en producción.**

`db:migrate` toma un *advisory lock* de PostgreSQL, así que dos ejecuciones simultáneas no aplican la misma migración. Si una falla, se detiene, informa el archivo y el error, y sale con código distinto de 0; las anteriores quedan aplicadas.

Con Docker Compose, una base **nueva** (volumen vacío) se crea con todas las migraciones mediante `/docker-entrypoint-initdb.d`. Las migraciones posteriores se aplican con `pnpm db:migrate`, que detecta las ya registradas y las omite.

El CI (`.github/workflows/ci.yml`, job `migraciones`) aplica todas sobre un PostgreSQL 16 vacío y comprueba que una segunda ejecución no deja pendientes.
