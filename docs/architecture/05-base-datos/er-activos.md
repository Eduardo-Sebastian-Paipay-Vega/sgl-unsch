# ER-2 · Inventario y activos TI

![ER-2 · Inventario y activos TI](er-activos.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`er-activos.drawio`](er-activos.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`er-activos.svg`](er-activos.svg) |
| Imagen (2×) | [`er-activos.png`](../07-exportaciones/er-activos.png) |
| Nivel de abstracción | Modelo físico entidad-relación (notación pata de gallo). 25 de las 63 tablas de negocio. |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Mostrar las tablas que modelan el activo y sus tres ejes de estado, catálogos, importación, telemetría, movimientos patrimoniales, licencias, inventario físico, insumos con kardex, residuos y cadena de custodia, con sus claves y la cardinalidad de cada relación.

## Tecnologías representadas

PostgreSQL 16 (Neon en Cloudflare; `postgres:16-alpine` en CI y Docker Compose). Migraciones SQL sin ORM; acceso con Kysely.

## Estado de verificación

- **Implementado y verificado:** obtenido al leer `database/migrations/001–008` en orden, aplicando cada `ALTER TABLE` (columnas añadidas, renombradas o eliminadas y FK). El job `migraciones` de CI aplica esas mismas migraciones sobre PostgreSQL 16.

## Relación con el código

Cada caja es una tabla de `database/migrations/`; 51 claves foráneas, sin contar `tenant_id`. Las FK hacia tablas de otro diagrama aparecen en cursiva como «→ tabla (ER‑n)» en lugar de una línea. Varias FK de una tabla hacia el mismo padre se dibujan con una sola línea.

| Tabla | Columnas (sin `tenant_id`) | Creada en |
| :--- | ---: | :--- |
| `activos` | 23 | `001_initial_schema.sql` |
| `categorias_activo` | 7 | `003_activos.sql` |
| `tipos_laboratorio` | 3 | `003_activos.sql` |
| `esquemas_atributos` | 6 | `003_activos.sql` |
| `lotes_importacion` | 12 | `003_activos.sql` |
| `tokens_ingesta` | 7 | `003_activos.sql` |
| `telemetria_lecturas` | 8 | `003_activos.sql` |
| `conciliaciones_patrimoniales` | 9 | `003_activos.sql` |
| `insumos` | 9 | `003_activos.sql` |
| `insumo_lotes` | 7 | `003_activos.sql` |
| `kardex_movimientos` | 9 | `003_activos.sql` |
| `catalogo_marcas` | 5 | `007_release2_release3_89rf.sql` |
| `catalogo_modelos` | 7 | `007_release2_release3_89rf.sql` |
| `traslados_activos` | 15 | `007_release2_release3_89rf.sql` |
| `bajas_patrimoniales` | 14 | `007_release2_release3_89rf.sql` |
| `prestamos_activos` | 13 | `007_release2_release3_89rf.sql` |
| `componentes_activo` | 9 | `007_release2_release3_89rf.sql` |
| `topologia_dependencias` | 6 | `007_release2_release3_89rf.sql` |
| `garantias_contratos` | 9 | `007_release2_release3_89rf.sql` |
| `licencias_software` | 10 | `007_release2_release3_89rf.sql` |
| `asignaciones_licencia` | 5 | `007_release2_release3_89rf.sql` |
| `jornadas_inventario` | 9 | `007_release2_release3_89rf.sql` |
| `escaneos_inventario` | 7 | `007_release2_release3_89rf.sql` |
| `residuos_peligrosos` | 10 | `007_release2_release3_89rf.sql` |
| `muestras_custodia` | 8 | `007_release2_release3_89rf.sql` |

## Fuentes consultadas

`database/migrations/*.sql`. El parseo se cruzó con un conteo de `REFERENCES` (151 frente a 147 FK útiles; la diferencia son las FK `tenant_id` dinámicas y duplicados).

## Limitaciones y notas

- Se omite `tenant_id`: las migraciones 006 y 008 lo añaden a cada tabla de negocio con bloques `DO $$` y activan RLS `FORCE`.
- Se muestran PK, FK y hasta cuatro columnas de negocio; el resto se resume en «+N columnas más». El detalle completo está en `05-database.md` y en las migraciones.
- No se dibujan las auto-referencias (por ejemplo `tenants.parent_tenant_id`); la columna sí aparece marcada como FK.
- `schema_migrations` (control técnico) queda fuera de los diagramas.
