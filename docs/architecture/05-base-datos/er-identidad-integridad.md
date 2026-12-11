# ER-1 · Identidad, estructura organizacional e integridad

![ER-1 · Identidad, estructura organizacional e integridad](er-identidad-integridad.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`er-identidad-integridad.drawio`](er-identidad-integridad.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`er-identidad-integridad.svg`](er-identidad-integridad.svg) |
| Imagen (2×) | [`er-identidad-integridad.png`](../07-exportaciones/er-identidad-integridad.png) |
| Nivel de abstracción | Modelo físico entidad-relación (notación pata de gallo). 14 de las 63 tablas de negocio. |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Mostrar las tablas que modelan tenants, estructura UNSCH (facultades, escuelas, laboratorios, puestos), usuarios, roles, ámbitos y tablas transversales de integridad (bitácora, eventos de dominio, outbox, idempotencia), con sus claves y la cardinalidad de cada relación.

## Tecnologías representadas

PostgreSQL 16 (Neon en Cloudflare; `postgres:16-alpine` en CI y Docker Compose). Migraciones SQL sin ORM; acceso con Kysely.

## Estado de verificación

- **Implementado y verificado:** obtenido al leer `database/migrations/001–008` en orden, aplicando cada `ALTER TABLE` (columnas añadidas, renombradas o eliminadas y FK). El job `migraciones` de CI aplica esas mismas migraciones sobre PostgreSQL 16.

## Relación con el código

Cada caja es una tabla de `database/migrations/`; 21 claves foráneas, sin contar `tenant_id`. Las FK hacia tablas de otro diagrama aparecen en cursiva como «→ tabla (ER‑n)» en lugar de una línea. Varias FK de una tabla hacia el mismo padre se dibujan con una sola línea.

| Tabla | Columnas (sin `tenant_id`) | Creada en |
| :--- | ---: | :--- |
| `tenants` | 12 | `006_multi_tenant_rls.sql` |
| `facultades` | 7 | `001_initial_schema.sql` |
| `escuelas` | 8 | `001_initial_schema.sql` |
| `laboratorios` | 14 | `001_initial_schema.sql` |
| `puestos_trabajo` | 10 | `001_initial_schema.sql` |
| `usuarios` | 11 | `001_initial_schema.sql` |
| `roles` | 4 | `001_initial_schema.sql` |
| `usuario_roles` | 4 | `001_initial_schema.sql` |
| `ambitos_usuario` | 7 | `002_identidad_integridad.sql` |
| `laboratorio_responsables` | 8 | `002_identidad_integridad.sql` |
| `auditoria_eventos` | 11 | `001_initial_schema.sql` |
| `eventos_dominio` | 11 | `002_identidad_integridad.sql` |
| `idempotencia_operaciones` | 9 | `002_identidad_integridad.sql` |
| `outbox_despacho` | 7 | `006_multi_tenant_rls.sql` |

## Fuentes consultadas

`database/migrations/*.sql`. El parseo se cruzó con un conteo de `REFERENCES` (151 frente a 147 FK útiles; la diferencia son las FK `tenant_id` dinámicas y duplicados).

## Limitaciones y notas

- Se omite `tenant_id`: las migraciones 006 y 008 lo añaden a cada tabla de negocio con bloques `DO $$` y activan RLS `FORCE`.
- Se muestran PK, FK y hasta cuatro columnas de negocio; el resto se resume en «+N columnas más». El detalle completo está en `05-database.md` y en las migraciones.
- No se dibujan las auto-referencias (por ejemplo `tenants.parent_tenant_id`); la columna sí aparece marcada como FK.
- `schema_migrations` (control técnico) queda fuera de los diagramas.
