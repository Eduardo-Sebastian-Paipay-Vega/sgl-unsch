# ER-3 · Soporte, mantenimiento, metrología y SST

![ER-3 · Soporte, mantenimiento, metrología y SST](er-soporte-sst-metrologia.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`er-soporte-sst-metrologia.drawio`](er-soporte-sst-metrologia.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`er-soporte-sst-metrologia.svg`](er-soporte-sst-metrologia.svg) |
| Imagen (2×) | [`er-soporte-sst-metrologia.png`](../07-exportaciones/er-soporte-sst-metrologia.png) |
| Nivel de abstracción | Modelo físico entidad-relación (notación pata de gallo). 14 de las 63 tablas de negocio. |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Mostrar las tablas que modelan el ciclo de incidencias, mantenimiento correctivo y preventivo, calibraciones y certificados, repuestos, base de conocimiento y seguridad de laboratorio, con sus claves y la cardinalidad de cada relación.

## Tecnologías representadas

PostgreSQL 16 (Neon en Cloudflare; `postgres:16-alpine` en CI y Docker Compose). Migraciones SQL sin ORM; acceso con Kysely.

## Estado de verificación

- **Implementado y verificado:** obtenido al leer `database/migrations/001–008` en orden, aplicando cada `ALTER TABLE` (columnas añadidas, renombradas o eliminadas y FK). El job `migraciones` de CI aplica esas mismas migraciones sobre PostgreSQL 16.

## Relación con el código

Cada caja es una tabla de `database/migrations/`; 28 claves foráneas, sin contar `tenant_id`. Las FK hacia tablas de otro diagrama aparecen en cursiva como «→ tabla (ER‑n)» en lugar de una línea. Varias FK de una tabla hacia el mismo padre se dibujan con una sola línea.

| Tabla | Columnas (sin `tenant_id`) | Creada en |
| :--- | ---: | :--- |
| `tickets_incidencia` | 24 | `001_initial_schema.sql` |
| `diagnosticos_incidencia` | 9 | `004_soporte_mantenimiento_sst.sql` |
| `mantenimientos_correctivos` | 9 | `004_soporte_mantenimiento_sst.sql` |
| `ordenes_mantenimiento_preventivo` | 16 | `004_soporte_mantenimiento_sst.sql` |
| `hojas_seguridad_msds` | 11 | `004_soporte_mantenimiento_sst.sql` |
| `verificaciones_epp_practica` | 8 | `004_soporte_mantenimiento_sst.sql` |
| `dispositivos_emergencia_sst` | 10 | `004_soporte_mantenimiento_sst.sql` |
| `inspecciones_dispositivos_sst` | 7 | `004_soporte_mantenimiento_sst.sql` |
| `prestamos_kits_instrumental` | 12 | `004_soporte_mantenimiento_sst.sql` |
| `calibraciones_metrologia` | 10 | `007_release2_release3_89rf.sql` |
| `certificados_metrologia` | 7 | `007_release2_release3_89rf.sql` |
| `repuestos_almacen` | 9 | `007_release2_release3_89rf.sql` |
| `despachos_repuestos` | 7 | `007_release2_release3_89rf.sql` |
| `articulos_conocimiento` | 7 | `007_release2_release3_89rf.sql` |

## Fuentes consultadas

`database/migrations/*.sql`. El parseo se cruzó con un conteo de `REFERENCES` (151 frente a 147 FK útiles; la diferencia son las FK `tenant_id` dinámicas y duplicados).

## Limitaciones y notas

- Se omite `tenant_id`: las migraciones 006 y 008 lo añaden a cada tabla de negocio con bloques `DO $$` y activan RLS `FORCE`.
- Se muestran PK, FK y hasta cuatro columnas de negocio; el resto se resume en «+N columnas más». El detalle completo está en `05-database.md` y en las migraciones.
- No se dibujan las auto-referencias (por ejemplo `tenants.parent_tenant_id`); la columna sí aparece marcada como FK.
- `schema_migrations` (control técnico) queda fuera de los diagramas.
