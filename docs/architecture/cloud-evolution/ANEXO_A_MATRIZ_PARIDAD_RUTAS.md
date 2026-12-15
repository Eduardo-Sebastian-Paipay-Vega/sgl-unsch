# Anexo A — Matriz de paridad de rutas NestJS ↔ Workers (`ANEXO_A_MATRIZ_PARIDAD_RUTAS.md`)

**Identificador:** SGL-UNSCH-PLN-MIG-001-A · **Versión:** 1.0.0 · **Fecha de medición:** 2026-12-13 · **Línea base:** rama `dev` @ `3f141af`
**Plan padre:** [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)

> [!IMPORTANT]
> Esta matriz es una **medición estática** (lectura de decoradores `@Controller/@Get/@Post/@Patch/@Put/@Delete` de `apps/api/src/modules/**/*.controller.ts` y de las rutas literales de `infra/cloudflare/workers/*/src/index.ts`). **No ejecuta tráfico.** «Worker» significa que existe un manejador con el mismo método y ruta, **no** que su comportamiento sea equivalente. Ninguna fila cuenta como *migrada* hasta cumplir la Definición de Migrado (plan §9).

## A.1 Resumen

| Indicador | Valor |
| :-- | --: |
| Endpoints HTTP en NestJS (decoradores de método) | **169** |
| Con manejador homónimo en un Worker de dominio | **34** (20.1 % — 15 `Worker` + 19 `Worker (simplificado)`) |
| …de ellos con consulta SQL directa simplificada (sin paridad de repositorio) | 19 (14 `SELECT * … LIMIT 100` + 2 `SELECT * … LIMIT 20/50` + 3 catálogos globales sin `LIMIT`) |
| Servidos directamente en Edge Gateway desde R2 (sin despertar Container) | **2** (1.2 %, lectura pública de `landing-media`) |
| Solo en NestJS (sin manejador en Cloudflare) | **133** (78.7 %) |
| Rutas que existen **solo** en un Worker (deriva de contrato) | 4 |
| Paridad **verificada** (Definición de Migrado completa) | **0** (no existe aún prueba ejecutable Worker↔NestJS) |
| Peso total del backlog (S=1, M=2, L=4, XL=8) | **540 puntos** totales (**471** en las 133 rutas `Solo NestJS` + **69** en las 36 rutas con manejador actual aún sin paridad verificada) |

Por módulo:

| Módulo | Endpoints | Con Worker / Edge | Solo NestJS | Peso Solo NestJS |
| :-- | --: | --: | --: | --: |
| M1 · identity | 26 | 3 | 23 | 68 |
| M2 · assets | 57 | 14 | 43 | 146 |
| M3 · support | 33 | 5 | 28 | 86 |
| M6 · academic | 16 | 4 | 12 | 43 |
| M4 · analytics | 31 | 5 (3 Worker + 2 Edge) | 26 | 127 |
| M5 · integrity | 2 | 2 | 0 | 0 |
| M5 · health | 4 | 3 | 1 | 1 |

Por ola (ver plan §8):

| Ola | Endpoints | Peso | Contenido |
| :-- | --: | --: | :-- |
| O1 | 59 | 76 | Lecturas, catálogos, público, health (bajo riesgo, sin estado) |
| O2 | 24 | 48 | Escrituras simples de identidad y activos |
| O3 | 34 | 122 | Flujos con máquina de estados y aprobaciones (assets, support) |
| O4 | 19 | 68 | Académico y analítica (reservas ACID, cómputo) |
| O5 | 25 | 180 | Binarios, R2, Workflows, PDF, offline, streaming |
| O6 | 8 | 46 | Credenciales, sesión, JIT, ingesta IoT (crítico de seguridad) |

## A.2 Leyenda

- **Estado:** `Solo NestJS` · `Worker` (manejador homónimo) · `Worker (simplificado)` (consulta SQL directa sin paridad semántica) · `Edge Gateway (R2)` (atendido directamente en `edge-gateway` sobre R2 sin pasar por el Container).
- **Cx (complejidad):** `S` lectura con alcance · `M` escritura/detalle · `L` máquina de estados, ACID multi-tabla, cómputo · `XL` binarios, credenciales, imágenes, PDF, offline.
- **Ola:** O1–O6, ver plan §8.
- Todas las rutas llevan el prefijo `/api/v1` salvo `GET /health/live` y `GET /health/ready`, que `apps/api/src/app.setup.ts` excluye explícitamente del prefijo global (`GET /api/v1/health` y `GET /api/v1/health/metrics` sí conservan el prefijo).

## A.3 Detalle por módulo

### M1 · identity — 26 endpoints → Worker `identity`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | GET | `/api/v1/auth/tenant` | Solo NestJS | S | O1 | Resolución de tenant por subdominio |
| 2 | POST | `/api/v1/auth/login` | Solo NestJS | XL | O6 | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 3 | POST | `/api/v1/auth/jit` | Solo NestJS | XL | O6 | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 4 | POST | `/api/v1/auth/recuperar-contrasena` | Solo NestJS | XL | O6 | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 5 | POST | `/api/v1/auth/restablecer-contrasena` | Solo NestJS | XL | O6 | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 6 | POST | `/api/v1/auth/logout` | Solo NestJS | M | O6 | Revocación de sesión (SessionDO) |
| 7 | GET | `/api/v1/auth/me` | Worker | S | O1 | Lectura con alcance por rol |
| 8 | POST | `/api/v1/integracion/academica/sincronizar` | Solo NestJS | L | O6 | Integración externa idempotente (RF-077) |
| 9 | GET | `/api/v1/facultades` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 10 | POST | `/api/v1/facultades` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 11 | PATCH | `/api/v1/facultades/:id` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 12 | GET | `/api/v1/escuelas` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 13 | POST | `/api/v1/escuelas` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 14 | PATCH | `/api/v1/escuelas/:id` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 15 | GET | `/api/v1/laboratorios` | Worker | S | O1 | Lectura con alcance por rol |
| 16 | GET | `/api/v1/laboratorios/:id` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 17 | POST | `/api/v1/laboratorios` | Worker | M | O2 | Escritura con validación Zod + RLS |
| 18 | PATCH | `/api/v1/laboratorios/:id` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 19 | GET | `/api/v1/laboratorios/:id/responsables` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 20 | POST | `/api/v1/laboratorios/:id/responsables` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 21 | DELETE | `/api/v1/laboratorios/:id/responsables/:usuarioId` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 22 | GET | `/api/v1/usuarios` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 23 | GET | `/api/v1/usuarios/:id` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 24 | POST | `/api/v1/usuarios` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 25 | PATCH | `/api/v1/usuarios/:id` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 26 | PATCH | `/api/v1/usuarios/:id/estado` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |

### M2 · assets — 57 endpoints → Worker `assets`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | GET | `/api/v1/activos/importar/plantilla` | Solo NestJS | XL | O5 | Importación por lote: CSV, R2, Workflow (RF-041) |
| 2 | POST | `/api/v1/activos/importar/prevalidar` | Solo NestJS | XL | O5 | Importación por lote: CSV, R2, Workflow (RF-041) |
| 3 | POST | `/api/v1/activos/importar/confirmar` | Solo NestJS | XL | O5 | Importación por lote: CSV, R2, Workflow (RF-041) |
| 4 | GET | `/api/v1/activos` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 5 | POST | `/api/v1/activos` | Solo NestJS | M | O2 | Alta/edición de activo con validación de catálogo |
| 6 | GET | `/api/v1/activos/:id` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 7 | PATCH | `/api/v1/activos/:id` | Solo NestJS | M | O2 | Alta/edición de activo con validación de catálogo |
| 8 | PATCH | `/api/v1/activos/:id/ubicacion` | Solo NestJS | L | O3 | Tres ejes de estado (modelos-estado.md) + If-Match |
| 9 | PATCH | `/api/v1/activos/:id/estado` | Worker | L | O3 | Tres ejes de estado (modelos-estado.md) + If-Match |
| 10 | GET | `/api/v1/activos/:id/qr` | Solo NestJS | L | O5 | Generación de documento/imagen |
| 11 | GET | `/api/v1/catalogos/marcas` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 12 | GET | `/api/v1/catalogos/modelos` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 13 | GET | `/api/v1/traslados` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 14 | GET | `/api/v1/traslados/:id/papeleta` | Solo NestJS | L | O5 | Generación de documento/imagen |
| 15 | POST | `/api/v1/activos/traslados/solicitar` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 16 | PATCH | `/api/v1/activos/traslados/:id/aprobar` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 17 | PATCH | `/api/v1/activos/traslados/:id/recibir` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 18 | PATCH | `/api/v1/activos/traslados/:id/cancelar` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 19 | GET | `/api/v1/bajas` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 20 | POST | `/api/v1/activos/:id/baja/solicitar` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 21 | POST | `/api/v1/activos/:id/baja/dictamen` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 22 | POST | `/api/v1/activos/:id/baja/autorizar` | Solo NestJS | L | O3 | Flujo de aprobación + máquina de estados + Outbox |
| 23 | GET | `/api/v1/prestamos` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 24 | POST | `/api/v1/prestamos` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 25 | PATCH | `/api/v1/prestamos/:id/devolucion` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 26 | GET | `/api/v1/activos/:id/componentes` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 27 | POST | `/api/v1/activos/:id/componentes` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 28 | GET | `/api/v1/activos/:id/pasaporte-digital` | Solo NestJS | L | O5 | Generación de documento/imagen |
| 29 | POST | `/api/v1/laboratorios/:id/estaciones` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 30 | PATCH | `/api/v1/estaciones/:id/componentes` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 31 | GET | `/api/v1/garantias` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 32 | POST | `/api/v1/activos/:id/garantias` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 33 | GET | `/api/v1/software/licencias` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 34 | POST | `/api/v1/software/licencias/:id/asignar` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 35 | GET | `/api/v1/inventario/jornadas` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 36 | POST | `/api/v1/inventario/jornadas` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 37 | POST | `/api/v1/inventario/jornadas/:id/escanear` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 38 | GET | `/api/v1/inventario/paquete-offline/:labId` | Solo NestJS | XL | O5 | Sincronización offline con resolución de conflictos (RF-044) |
| 39 | POST | `/api/v1/inventario/sincronizar-lote-offline` | Solo NestJS | XL | O5 | Sincronización offline con resolución de conflictos (RF-044) |
| 40 | GET | `/api/v1/topologia/dependencias` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 41 | POST | `/api/v1/topologia/dependencias` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 42 | GET | `/api/v1/gestion-ambiental/residuos` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 43 | POST | `/api/v1/gestion-ambiental/residuos/registro` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 44 | GET | `/api/v1/muestras/custodia` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 45 | POST | `/api/v1/laboratorios/muestras/custodia` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 46 | GET | `/api/v1/catalogos/categorias` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 47 | GET | `/api/v1/configuracion/tipos-laboratorio` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 48 | POST | `/api/v1/configuracion/tipos-laboratorio` | Solo NestJS | M | O2 | Escritura con validación Zod + RLS |
| 49 | POST | `/api/v1/telemetria/ingesta` | Solo NestJS | L | O6 | Ingesta máquina con `X-Telemetry-Token` + alta frecuencia |
| 50 | GET | `/api/v1/laboratorios/:id/estaciones` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 51 | GET | `/api/v1/estaciones/:id/telemetria` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 52 | GET | `/api/v1/patrimonio/conciliaciones` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 53 | POST | `/api/v1/patrimonio/conciliacion-mef` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 54 | GET | `/api/v1/materiales/insumos` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 55 | GET | `/api/v1/materiales/kardex` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 56 | POST | `/api/v1/materiales/kardex/movimiento` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 57 | GET | `/api/v1/public/activos/qr/:token` | Worker | M | O1 | Detalle con alcance (facultad/laboratorio) |

### M3 · support — 33 endpoints → Worker `support`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | POST | `/api/v1/evidencias` | Solo NestJS | XL | O5 | R2 + MIME/tamaño (RNF-SEG-04) |
| 2 | GET | `/api/v1/evidencias/descarga` | Solo NestJS | XL | O5 | R2 + MIME/tamaño (RNF-SEG-04) |
| 3 | POST | `/api/v1/incidencias/reporte-guiado` | Solo NestJS | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 4 | GET | `/api/v1/incidencias` | Solo NestJS | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 5 | POST | `/api/v1/incidencias` | Solo NestJS | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 6 | GET | `/api/v1/incidencias/:id` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 7 | PATCH | `/api/v1/incidencias/:id/asignacion` | Solo NestJS | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 8 | PATCH | `/api/v1/incidencias/:id/diagnostico` | Solo NestJS | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 9 | PATCH | `/api/v1/incidencias/:id/estado` | Worker | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 10 | POST | `/api/v1/mantenimientos` | Solo NestJS | L | O3 | Mantenimiento: estados + inventario de repuestos |
| 11 | GET | `/api/v1/mantenimientos/preventivos` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 12 | POST | `/api/v1/mantenimientos/programacion` | Solo NestJS | L | O3 | Mantenimiento: estados + inventario de repuestos |
| 13 | POST | `/api/v1/mantenimientos/preventivos/:id/iniciar` | Solo NestJS | L | O3 | Mantenimiento: estados + inventario de repuestos |
| 14 | POST | `/api/v1/mantenimientos/preventivos/:id/ejecutar` | Solo NestJS | L | O3 | Mantenimiento: estados + inventario de repuestos |
| 15 | POST | `/api/v1/public/activos/qr/:token/incidencias` | Worker | L | O1 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 16 | GET | `/api/v1/sst/hojas-seguridad` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 17 | GET | `/api/v1/sst/verificaciones-epp` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 18 | POST | `/api/v1/sst/verificaciones-epp` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |
| 19 | GET | `/api/v1/sst/dispositivos-emergencia` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 20 | POST | `/api/v1/sst/inspecciones-dispositivos` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |
| 21 | GET | `/api/v1/prestamos/kits` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 22 | POST | `/api/v1/prestamos/kits/despacho-checklist` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 23 | PATCH | `/api/v1/prestamos/kits/:id/devolucion` | Solo NestJS | L | O3 | Movimiento con invariantes de stock/estado |
| 24 | PATCH | `/api/v1/incidencias/:id/conformidad` | Solo NestJS | L | O3 | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 25 | GET | `/api/v1/mantenimientos/alertas` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 26 | POST | `/api/v1/mantenimientos/:id/repuestos` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |
| 27 | GET | `/api/v1/metrologia/calibraciones` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 28 | POST | `/api/v1/instrumentos/:id/calibraciones` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |
| 29 | POST | `/api/v1/metrologia/certificados` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |
| 30 | GET | `/api/v1/mantenimiento/repuestos` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 31 | POST | `/api/v1/mantenimiento/repuestos/despacho` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |
| 32 | GET | `/api/v1/conocimiento/articulos` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 33 | POST | `/api/v1/conocimiento/articulos` | Solo NestJS | M | O3 | Escritura con validación Zod + RLS |

### M6 · academic — 16 endpoints → Worker `academic`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | GET | `/api/v1/academico/reservas` | Worker (simplificado) | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 2 | POST | `/api/v1/academico/reservas` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 3 | GET | `/api/v1/academico/sesiones/:id/preparacion` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 4 | POST | `/api/v1/academico/sesiones/:id/auditar-preparacion` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 5 | POST | `/api/v1/academico/contingencias/buscar-alternativas` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 6 | GET | `/api/v1/investigacion/corridas-experimentales` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 7 | POST | `/api/v1/investigacion/corridas-experimentales` | Solo NestJS | M | O4 | Escritura con validación Zod + RLS |
| 8 | GET | `/api/v1/estudiantes/open-lab/disponibilidad` | Worker | S | O1 | Lectura con alcance por rol |
| 9 | POST | `/api/v1/estudiantes/open-lab/reservar` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 10 | GET | `/api/v1/academico/grupos` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 11 | GET | `/api/v1/academico/sesiones` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 12 | POST | `/api/v1/academico/sesiones/abrir` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 13 | POST | `/api/v1/academico/sesiones/cerrar` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 14 | GET | `/api/v1/academico/laboratorios/:id/puestos` | Worker | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 15 | POST | `/api/v1/academico/grupos/:id/matriculas` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 16 | POST | `/api/v1/academico/sesiones/:id/despacho-insumos` | Solo NestJS | L | O4 | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |

### M4 · analytics — 31 endpoints → Worker `analytics`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | GET | `/api/v1/analitica/fallas-recurrentes` | Solo NestJS | L | O4 | Cómputo analítico |
| 2 | GET | `/api/v1/reportes/:tipo` | Solo NestJS | L | O5 | Reportes agregados |
| 3 | GET | `/api/v1/exportacion/:recurso` | Worker | L | O5 | Streaming CSV (ya existe en Worker; falta paridad de recursos) |
| 4 | GET | `/api/v1/auditoria/consistencia` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 5 | POST | `/api/v1/auditoria/consistencia/ejecutar` | Solo NestJS | M | O4 | Escritura con validación Zod + RLS |
| 6 | GET | `/api/v1/analitica/tco/:id` | Solo NestJS | L | O4 | Cómputo analítico |
| 7 | POST | `/api/v1/analitica/riesgos/evaluar-impacto` | Solo NestJS | L | O4 | Cómputo analítico |
| 8 | POST | `/api/v1/telemetria/analizar-anomalias` | Solo NestJS | L | O4 | Cómputo analítico |
| 9 | POST | `/api/v1/calidad/encuestas-post-practica` | Solo NestJS | M | O4 | Escritura con validación Zod + RLS |
| 10 | GET | `/api/v1/iot/telemetria-ambiental/alertas` | Worker (simplificado) | S | O1 | Lectura con alcance por rol |
| 11 | GET | `/api/v1/iot/telemetria-ambiental/lecturas/:labId` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 12 | POST | `/api/v1/iot/telemetria-ambiental/ingesta` | Solo NestJS | L | O6 | Ingesta máquina con `X-Telemetry-Token` + alta frecuencia |
| 13 | GET | `/api/v1/dashboard/resumen` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 14 | GET | `/api/v1/activos/:id/historial` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 15 | GET | `/api/v1/laboratorios/:id/layout` | Solo NestJS | M | O1 | Detalle con alcance (facultad/laboratorio) |
| 16 | PUT | `/api/v1/laboratorios/:id/layout` | Solo NestJS | M | O4 | Escritura con validación Zod + RLS |
| 17 | GET | `/api/v1/calidad/acreditacion/dossiers` | Solo NestJS | XL | O5 | Workflow + R2 + PDF (RF-087) |
| 18 | POST | `/api/v1/calidad/acreditacion/dossier` | Solo NestJS | XL | O5 | Workflow + R2 + PDF (RF-087) |
| 19 | GET | `/api/v1/landing/imagenes` | Solo NestJS | XL | O5 | Landing media (slots fijos): lectura de estado en manifiesto R2 (subsistema CHG-0010) |
| 20 | POST | `/api/v1/landing/imagenes/:slot` | Solo NestJS | XL | O5 | Landing media (subida): `sharp` no corre en Workers → Cloudflare Images (CHG-0010) |
| 21 | DELETE | `/api/v1/landing/imagenes/:slot` | Solo NestJS | XL | O5 | Landing media (slots fijos): restauración en manifiesto R2 (subsistema CHG-0010) |
| 22 | GET | `/api/v1/landing/colecciones` | Solo NestJS | XL | O5 | Landing media (colecciones): lectura de manifiesto R2 + ETag/revisión (CHG-0010) |
| 23 | POST | `/api/v1/landing/colecciones/:coleccion/items` | Solo NestJS | XL | O5 | Landing media (subida a colección): `sharp` + `If-Match` → Cloudflare Images (CHG-0010) |
| 24 | POST | `/api/v1/landing/colecciones/:coleccion/items/:id/archivo` | Solo NestJS | XL | O5 | Landing media (reemplazo de archivo): `sharp` + `If-Match` → Cloudflare Images (CHG-0010) |
| 25 | PATCH | `/api/v1/landing/colecciones/:coleccion/items/:id` | Solo NestJS | XL | O5 | Landing media (metadatos de ítem): manifiesto R2 + `If-Match` (sin `sharp`) |
| 26 | PUT | `/api/v1/landing/colecciones/:coleccion/orden` | Solo NestJS | XL | O5 | Landing media (orden de colección): manifiesto R2 + `If-Match` (sin `sharp`) |
| 27 | DELETE | `/api/v1/landing/colecciones/:coleccion/items/:id` | Solo NestJS | XL | O5 | Landing media (baja de ítem): manifiesto R2 + `If-Match` (sin `sharp`) |
| 28 | GET | `/api/v1/public/landing-media/manifest.json` | Edge Gateway (R2) | XL | O5 | Ya servida en el borde desde R2 (`landing-media-handler.ts`, caché 30 s); falta prueba de paridad |
| 29 | GET | `/api/v1/public/landing-media/:prefijo/:file` | Edge Gateway (R2) | XL | O5 | Ya servida en el borde desde R2 (`landing-media-handler.ts`, WebP inmutable); falta prueba de paridad |
| 30 | GET | `/api/v1/public/estadisticas` | Solo NestJS | S | O1 | Lectura con alcance por rol |
| 31 | GET | `/api/v1/public/laboratorios` | Solo NestJS | S | O1 | Lectura con alcance por rol |

### M5 · integrity — 2 endpoints → Worker `integrity`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | GET | `/api/v1/integrity/audit-logs` | Worker | S | O1 | Lectura con alcance por rol |
| 2 | GET | `/api/v1/integrity/audit-logs/:id` | Worker | M | O1 | Detalle con alcance (facultad/laboratorio) |

### M5 · health — 4 endpoints → Worker `integrity`

| # | Método | Ruta | Estado | Cx | Ola | Nota técnica |
| --: | :-- | :-- | :-- | :-: | :-: | :-- |
| 1 | GET | `/health/live` | Worker | S | O1 | Sonda liveness sin prefijo (respondida en `edge-gateway` e `integrity-worker`) |
| 2 | GET | `/health/ready` | Worker | S | O1 | Sonda readiness sin prefijo (`Hyperdrive` + `SessionDO` en `integrity-worker`) |
| 3 | GET | `/api/v1/health` | Worker | S | O1 | Resumen de salud versionado (RF-040; atendido en `integrity-worker`) |
| 4 | GET | `/api/v1/health/metrics` | Solo NestJS | S | O1 | Métricas operativas protegidas con cabecera `X-Metrics-Token` (404 sin token) |

## A.4 Rutas que existen solo en un Worker (deriva de contrato)

**Estado tras `M1-07` (`CHG-0013`, 2026-12-13):** de las 5 rutas solo-Worker detectadas (la quinta, el alias de `academic`, no figuraba en la primera redacción), **3 se eliminaron**, **1** queda como **interna** y **1** como **alias deprecado** con fecha de retiro. `scripts/cloud/paridad-rutas.mjs` falla ante cualquier otra ruta solo-Worker.

| Worker | Método | Ruta en Worker | Resolución |
| :-- | :-- | :-- | :-- |
| integrity | GET | `/api/v1/auditoria` | **Eliminada.** Sustituida por `GET /api/v1/integrity/audit-logs` (+`/:id`) con el contrato de NestJS (diferencial idéntico 4/4). |
| analytics | GET | `/api/v1/analytics/dashboard` | **Eliminada** (sin consumidor; el frontend usa `GET /dashboard/resumen`, que entra en `O3`). |
| academic | POST | `/api/v1/open-lab/reservas` | **Eliminada** (devolvía `404 NOT_IMPLEMENTED_HERE`; el `404` + `X-Strangler-Unhandled` final es equivalente). |
| integrity | POST | `/internal/outbox/dispatch` | **Interna** (`INTERNAL_ROUTES`): protegida con `X-Edge-Secret`, fuera del contrato OpenAPI, no migra. |
| assets | POST | `/api/v1/telemetria/lecturas` | **Alias deprecado** (`DEPRECATED_ALIAS_ROUTES`, `Deprecation: true`): ingesta IoT real con contrato distinto de `POST /telemetria/ingesta`. Retirar cuando `M0-08` confirme que ningún agente lo usa ([evidencia](evidencias/M0-08-consumidores.md)). |

## A.5 Hallazgos de enrutamiento del Gateway

`resolveDomainService()` (`infra/cloudflare/edge-gateway/src/index.ts`) enruta por **prefijo**, no por módulo propietario. Aunque ya incluye parches puntuales al inicio para evitar algunas colisiones conocidas, este enfoque sigue siendo frágil:

| ID | Hallazgo | Efecto hoy | Acción |
| :-- | :-- | :-- | :-- |
| G-01 | `resolveDomainService()` ya parchea excepciones puntuales al inicio (`/api/v1/laboratorios/:id/layout` y `/auditoria/consistencia` → `analytics`; `/laboratorios/:id/estaciones` y `/laboratorios/muestras/custodia` → `assets`; `/prestamos/kits` → `support`). | Evita esas colisiones hoy, pero depende de mantener reglas regex manuales antes de los bloques por prefijo. | Reemplazar por tabla de propiedad método+patrón en KV (plan §6.3). |
| G-02 | `/api/v1/telemetria/*` se enruta a `assets`, pero `POST /api/v1/telemetria/analizar-anomalias` es de **analytics**. | El Worker `assets` responde `404` + `X-Strangler-Unhandled` y el Gateway cae a NestJS (salto extra). | Ídem. |
| G-03 | `/api/v1/activos/*` se enruta a `assets`, pero `GET /api/v1/activos/:id/historial` es de **analytics** en NestJS. | Igual que G-02. | Ídem. |
| G-04 | `/api/v1/public/estadisticas`, `/api/v1/public/laboratorios`, `/api/v1/landing/imagenes*`, `/api/v1/landing/colecciones*` y `/api/v1/health/metrics` no tienen Worker asignado en `resolveDomainService()` (mientras `/api/v1/public/landing-media/*` se resuelve antes en el Gateway contra R2). | Caen directo al origen NestJS (correcto mientras no se migren). | Asignar a `analytics` / `integrity` en O1/O5. |
| G-05 | El *fallback* clona la petición (`request.clone()`) antes de invocar al Worker. | Para cuerpos grandes (CSV de importación, evidencias) duplica memoria en un isolate de 128 MB. | Decidir el destino **antes** de leer el cuerpo (plan §6.3). |

## A.6 Cómo regenerar esta matriz

La medición se produjo con un script de una sola pasada (extracción por expresiones regulares de decoradores NestJS + tabla manual de rutas de Worker). Es una **línea base**, no un control continuo. La tarea **M0-03** del plan lo convierte en `scripts/cloud/paridad-rutas.mjs`, que (a) lee `apps/api/dist/openapi.json` en lugar de regex, (b) lee una declaración explícita de rutas en cada Worker y (c) falla en CI si aparece una ruta solo-Worker o si baja la cobertura.

