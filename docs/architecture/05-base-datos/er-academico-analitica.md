# ER-4 · Gestión académica y analítica

![ER-4 · Gestión académica y analítica](er-academico-analitica.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`er-academico-analitica.drawio`](er-academico-analitica.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`er-academico-analitica.svg`](er-academico-analitica.svg) |
| Imagen (2×) | [`er-academico-analitica.png`](../07-exportaciones/er-academico-analitica.png) |
| Nivel de abstracción | Modelo físico entidad-relación (notación pata de gallo). 9 de las 63 tablas de negocio. |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Mostrar las tablas que modelan grupos y sesiones de práctica, matrículas por puesto, reservas, corridas experimentales, encuestas, lecturas IoT, dossier de acreditación y auditorías de consistencia, con sus claves y la cardinalidad de cada relación.

## Tecnologías representadas

PostgreSQL 16 (Neon en Cloudflare; `postgres:16-alpine` en CI y Docker Compose). Migraciones SQL sin ORM; acceso con Kysely.

## Estado de verificación

- **Implementado y verificado:** obtenido al leer `database/migrations/001–008` en orden, aplicando cada `ALTER TABLE` (columnas añadidas, renombradas o eliminadas y FK). El job `migraciones` de CI aplica esas mismas migraciones sobre PostgreSQL 16.

## Relación con el código

Cada caja es una tabla de `database/migrations/`; 22 claves foráneas, sin contar `tenant_id`. Las FK hacia tablas de otro diagrama aparecen en cursiva como «→ tabla (ER‑n)» en lugar de una línea. Varias FK de una tabla hacia el mismo padre se dibujan con una sola línea.

| Tabla | Columnas (sin `tenant_id`) | Creada en |
| :--- | ---: | :--- |
| `grupos_practica` | 11 | `005_academico_analitica.sql` |
| `matriculas_puesto_grupo` | 7 | `005_academico_analitica.sql` |
| `sesiones_practica` | 14 | `005_academico_analitica.sql` |
| `reservas_laboratorio` | 10 | `007_release2_release3_89rf.sql` |
| `corridas_experimentales` | 9 | `007_release2_release3_89rf.sql` |
| `dossiers_acreditacion` | 8 | `005_academico_analitica.sql` |
| `encuestas_post_practica` | 8 | `007_release2_release3_89rf.sql` |
| `lecturas_iot_ambiental` | 8 | `007_release2_release3_89rf.sql` |
| `auditorias_consistencia` | 5 | `007_release2_release3_89rf.sql` |

## Fuentes consultadas

`database/migrations/*.sql`. El parseo se cruzó con un conteo de `REFERENCES` (151 frente a 147 FK útiles; la diferencia son las FK `tenant_id` dinámicas y duplicados).

## Limitaciones y notas

- Se omite `tenant_id`: las migraciones 006 y 008 lo añaden a cada tabla de negocio con bloques `DO $$` y activan RLS `FORCE`.
- Se muestran PK, FK y hasta cuatro columnas de negocio; el resto se resume en «+N columnas más». El detalle completo está en `05-database.md` y en las migraciones.
- No se dibujan las auto-referencias (por ejemplo `tenants.parent_tenant_id`); la columna sí aparece marcada como FK.
- `schema_migrations` (control técnico) queda fuera de los diagramas.
