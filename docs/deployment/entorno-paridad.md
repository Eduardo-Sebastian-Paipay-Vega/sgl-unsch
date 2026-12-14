# Entorno de paridad (`M0-06`) — variante local

`scripts/cloud/entorno-paridad.mjs` prepara el entorno de sondeo del *spike* y de las pruebas diferenciales.

| Qué | Estado |
| :-- | :-- |
| **BD `sgl_paridad` separada** | **No creada.** El rol local `sgl_user` no tiene `CREATEDB`/`CREATEROLE`. Con una rama Neon dedicada (decisión `D3(a)`) se crearía la BD completa con las migraciones `001–009` y semilla determinista. |
| **Esquema aislado `sgl_spike`** | Creado/recreado por el script: tabla `spike_rls` (RLS `FORCE`, misma política que la migración 006) y `spike_puestos`. 100 % sintético; **no** toca tablas de la aplicación y se elimina con `--drop`. |
| **NestJS y Worker contra los mismos datos** | Sí, en local: NestJS (`api-dev`, Redis en WSL puerto 6380) y el Worker en `wrangler dev --local` con Hyperdrive local leen la **misma** base de desarrollo (solo lectura) — así se obtuvo el diferencial idéntico 4/4 del `S-1`. |
| **Datos** | Las lecturas de auditoría usan la base de **desarrollo local** (datos de semilla/demostración, no producción). El *spike* no escribe en tablas de la aplicación. |

Garantías del script: solo opera si `DATABASE_URL` apunta a `localhost`; no imprime cadenas de conexión; `--drop` elimina únicamente el esquema `sgl_spike`.
