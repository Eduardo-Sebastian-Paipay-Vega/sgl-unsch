# Plan de Ejecución: Migración de las Rutas Pendientes a Workers de Dominio (`PLAN_EJECUCION_MIGRACION_WORKERS.md`)

**Identificador:** SGL-UNSCH-PLN-MIG-002
**Versión:** 1.0.1
**Fecha:** 2026-12-14
**Estado:** PROPUESTO — pendiente de revisión del líder de proyecto. No mueve tráfico por sí mismo.
**Línea base medida:** `dev` = `main` @ `96536d7` (2026-12-14)
**Documento padre:** [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md) v1.2.0 (estrategia, decisiones D-MIG, fases M0–M8, compuertas). Este documento **no cambia la estrategia**: la convierte en pasos ejecutables, en orden, con la lista completa de rutas y los cambios de frontend.
**Anexos que usa:** [Anexo A](ANEXO_A_MATRIZ_PARIDAD_RUTAS.md) (matriz de rutas), [Anexo B](ANEXO_B_COMPATIBILIDAD_NODE_A_WORKERS.md) (dependencias Node), [Anexo C](ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md) (pruebas), [Anexo D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md) (corte y reversión).

---

## 1. Resumen

| Medición sobre `96536d7` | Valor |
| :-- | --: |
| Endpoints HTTP en NestJS | **169** |
| Con manejador en un Worker de dominio | **34** (13 completos + 19 simplificados + 2 de `integrity/audit-logs`) |
| Servidos en Edge Gateway desde R2 | **2** |
| **Cubiertos en Cloudflare** | **36 / 169 (21,3 %)** |
| **Pendientes (solo NestJS)** | **133 / 169 (78,7 %)**, 471 de los 540 puntos |
| Rutas con la Definición de Migrado completa (shadow + canary + 7 días en `worker`) | **0** |
| Tabla de propiedad de rutas (`ROUTE_OWNERSHIP`) | Implementada, **inactiva** (`ROUTE_OWNERSHIP_ENABLED` sin definir) |

El plan se ejecuta en diez pasos, **E0 a E9**. E0 corrige lo que hoy está roto o mide mal sin tocar el reparto de tráfico. E1 enciende la tabla de propiedad sin cambiar quién sirve cada ruta. E2 lleva las 36 rutas existentes a la Definición de Migrado. E3–E8 migran las 133 pendientes por olas. E9 retira NestJS y Redis.

Reglas que valen para todo el plan:

1. **Ninguna ruta cambia de dueño fuera de la tabla `ROUTE_OWNERSHIP`.** Cada cambio es un valor en KV, reversible en segundos y sin redeploy.
2. **Una ruta solo pasa a `worker` con evidencia** (§6): prueba de contrato, diferencial idéntico, `shadow` limpio (lecturas) o `canary` sin regresiones (escrituras), y la fila del Anexo A actualizada con `pnpm check:parity` en verde.
3. **Nunca se hace `shadow` de una escritura**, porque duplicaría el efecto en la base de datos. Las escrituras van directo a `canary` con idempotencia (§6.3).
4. **Ningún paso se considera hecho por existir el archivo.** Se considera hecho cuando la prueba o la medición lo demuestra (corrige H-15).

---

## 2. Hallazgo previo: fallo de la pantalla de auditoría

**Síntoma.** Al abrir *Auditoría WORM* como ADMIN, la página muestra un «Error 500» genérico. En la consola del navegador aparece `TypeError: Cannot read properties of undefined (reading 'severity')`.

**Causa (frontend, contrato de datos).** No es un fallo del Worker ni de la migración de rutas:

| Pieza | Qué hace | Ubicación |
| :-- | :-- | :-- |
| Contrato compartido | `accion: string` (texto libre) | `packages/contracts/src/common/index.ts:137` |
| API y Worker | Registran **códigos de dominio** (53 distintos en `apps/api`, p. ej. `ACTUALIZAR_LAYOUT_2D`, `UPDATE_ASSET`, `TRANSFER_APPROVE`, `VERIFY_SST_EPP`) | p. ej. `apps/api/src/modules/analytics/analytics.service.ts:125` |
| Adaptador web | Declara `AuditActionType = 'CREATE' \| 'UPDATE' \| 'DELETE' \| 'LOGIN' \| 'LOGOUT'` y **fuerza** el tipo con `row.accion as AuditActionType`, que oculta el desajuste al compilador | `apps/web/src/modules/integrity/adapters/integrity-audit.adapter.ts:40` y `:170` |
| Tabla | `const meta = ACTION_META[row.accion]` y luego `meta.severity`; con cualquier código de dominio `meta` es `undefined` y el render lanza la excepción | `apps/web/src/modules/integrity/screens/audit-log/WormAuditDataTable.tsx:155` |
| Filtro | Ofrece solo `CREATE…LOGOUT`, que no coinciden con ningún registro real: filtrar por acción siempre devuelve vacío | `apps/web/src/modules/integrity/screens/audit-log/AuditFilterToolbar.tsx:34` |

**Por qué se veía «auditado».** El registro de auditoría sí se escribe y la API (NestJS y el Worker `integrity`) lo devuelve. Lo que falla es solo la pantalla que lo muestra. La prueba existente del adaptador (`integrity-audit.adapter.test.ts`) ya usa `ACTUALIZAR_LAYOUT_2D`, pero no hay prueba del render de la tabla, por eso pasó CI.

**Corrección:** paso `E0-01` (§4).

---

## 3. Orden de ejecución y dependencias

| Paso | Qué | Depende de | Mueve tráfico | Sale cuando |
| :-- | :-- | :-- | :-: | :-- |
| **E0** | Correcciones previas (auditoría web, formato de error, verificador de paridad, Gateway, observabilidad, CI) | — | No | Todas las tareas E0 en verde en `dev` |
| **E1** | Encender `ROUTE_OWNERSHIP` con el estado actual sembrado; cerrar `M1-10` | E0-04, E0-05, E0-06 | No (siembra idéntica) | `X-Served-By` igual antes y después en la batería de humo |
| **E2** | Converger las 36 rutas existentes (19 simplificadas primero) | E1 | Sí, ruta a ruta | 36 rutas con Definición de Migrado |
| **E3** | Ola O1: lecturas | E1 (puede ir en paralelo con E2) | Sí | 30 rutas en `worker` + compuerta CM-1 |
| **E4** | Ola O2: escrituras simples | E3, auditoría de escrituras (§7.2) | Sí | 23 rutas + CO-1 |
| **E5** | Ola O3: flujos con estado | E4, reemplazo de Redis (§9) | Sí | 32 rutas |
| **E6** | Ola O4: académico y analítica | E4 | Sí | 18 rutas + CD-1 |
| **E7** | Ola O5: archivos, QR, PDF, imágenes | E4, reemplazo de `sharp` (§9) | Sí | 22 rutas |
| **E8** | Ola O6: autenticación, sesión e ingesta | E3–E7 | Sí | 8 rutas + CD-2 |
| **E9** | Retiro de NestJS, Container y Redis (M8) | 169 rutas 7 días en `worker` | Sí | Container y Redis apagados |

E5, E6 y E7 pueden avanzar en paralelo si hay personas para ello, porque tocan módulos distintos.

---

## 4. E0 — Correcciones previas (no mueven tráfico)

| ID | Tarea | Cambio concreto | Criterio de aceptación |
| :-- | :-- | :-- | :-- |
| **E0-01** | **Pantalla de auditoría** | (1) Llevar el catálogo de acciones al contrato: `AuditActionCode = string` en `packages/contracts` y, si se quiere color por acción, un mapa opcional por prefijo o familia (`CREATE*`, `UPDATE*`, `DELETE*`, `APPROVE*`…). (2) Quitar el `as AuditActionType` del adaptador. (3) En `WormAuditDataTable.tsx`, usar `ACTION_META[row.accion] ?? FALLBACK_ACTION_META`. (4) En `AuditFilterToolbar.tsx`, cargar las acciones reales (lista distinta desde la API o campo de texto) en lugar de las 5 fijas. (5) Envolver cada pantalla en un *error boundary* para que un fallo de componente no tumbe la página entera. | Prueba de render de la tabla con `ACTUALIZAR_LAYOUT_2D` y con una acción desconocida; filtro por acción devuelve registros reales; prueba manual como ADMIN en staging |
| **E0-02** | **Un solo formato de error** | Los Workers heredados (`identity`, `assets`, `support`, `analytics`, `academic`) usan `infra/cloudflare/shared/http-kernel.ts`, que responde `type: https://sgl-unsch.edu.pe/errors/<code>`; `integrity` (con `createDomainWorker`) y NestJS responden `type: about:blank`. Migrar los cinco Workers heredados a `createDomainWorker` y `core-kernel/problem.ts` | El mismo error (p. ej. 401 sin sesión) devuelve el mismo cuerpo en NestJS y en cada Worker; prueba de contrato por Worker |
| **E0-03** | **Delegaciones a medias** | `POST /auth/jit`, `POST /incidencias` y `POST /estudiantes/open-lab/reservar` tienen manejador que delega (`NOT_IMPLEMENTED_HERE`, H-07). Mientras no llegue su ola, quedan en modo `nest` explícito en la tabla y el manejador se retira o devuelve `x-strangler-unhandled` | Ninguna ruta aparece como Worker en el Anexo A sin lógica propia |
| **E0-04** | **Verificador de paridad que mida de verdad** | Hoy `scripts/cloud/paridad-rutas.mjs` compara NestJS ↔ Anexo A ↔ OpenAPI, pero **no** compara el estado «Worker» del Anexo con el código de los Workers (por eso la deriva 32 → 34 pasó en verde), no extrae rutas Hono con parámetros `:id`, y la cifra «Paridad verificada: 0» está fija en el código. Cambios: (a) extraer rutas de cada `workers/*/src/index.ts` (incluidos `:param` y `tableMap`); (b) fallar si el Anexo dice Worker y el código no tiene manejador, o al revés; (c) contar «verificada» a partir de `evidencias/<ola>/<ruta>`; (d) obligatorio en CI | Un cambio de prueba que quita una fila Worker del Anexo hace fallar `pnpm check:parity` |
| **E0-05** | **Enrutamiento del Gateway** | Corregir G-01…G-05 del Anexo A §A.5: resolver dueño por **método + patrón** (la misma tabla de E1) en lugar de por prefijo, asignar Worker a las rutas de G-04 y decidir el destino **antes** de leer el cuerpo (G-05) | Prueba del Gateway por cada caso G-xx |
| **E0-06** | **Observabilidad y CI** (`M1-08`, `M1-09`) | Paneles de p95, 5xx y *fallback* por ruta y modo, a partir de `X-Served-By` y `X-Route-Mode`; `wrangler deploy --dry-run` y `test:cloudflare` por Worker en CI | Un 5xx provocado en staging aparece en el panel con su ruta y modo |
| **E0-07** | **Verificación de corte real** | `verify-cutover-readiness.mjs` solo comprueba que existan archivos (H-15). Pasarlo a comprobar comportamiento: salud de cada Worker, ruta de *fallback* y lectura de la tabla de propiedad | Falla si un Worker no responde `/health/ready` |

---

## 5. E1 — Encender la tabla de propiedad sin cambiar quién sirve

Hoy, sin tabla, una ruta la sirve el Worker si tiene manejador y NestJS si no. Encender la tabla con el valor por defecto `nest` **movería** las 34 rutas de Worker a NestJS. Por eso el encendido se hace en dos tiempos:

1. **Sembrar el estado actual en KV:** 34 rutas en `worker`, 2 en Edge, 133 en `nest`. Generar la siembra desde el Anexo A con el verificador de E0-04, no a mano.
2. **Encender en staging** (`ROUTE_OWNERSHIP_ENABLED=true`) y comparar `X-Served-By` de una batería de humo de las 169 rutas antes y después. Debe ser idéntico.
3. **Encender en producción** con la misma comprobación.
4. **Decisión tomada (2026-12-14, líder de proyecto):** las **19 rutas simplificadas** quedan en `nest` en cuanto la tabla esté encendida. Hoy responden `SELECT * … LIMIT` sin alcance por facultad o laboratorio (H-05), es decir, un usuario puede ver filas de otra facultad. NestJS sí aplica el alcance. Es un cambio de tráfico, pero reduce riesgo y se revierte en segundos. Vuelven a `worker` en E2, ya convergidas.
5. **Cerrar `M1-10`:** migrar `GET /api/v1/health/metrics`; llevar `integrity/audit-logs` y `/:id` por `shadow` → `canary` → `worker` y 7 días estables. Es la primera ruta con Definición de Migrado completa y valida todo el carril.

---

## 6. Procedimiento por ruta (se repite 169 veces)

### 6.1 Construir

1. Extraer la lógica de dominio y el repositorio Kysely del servicio NestJS a `packages/<modulo>-core` (sin imports entre dominios; D-MIG-02). NestJS pasa a consumir ese paquete **antes** de tocar el Worker, de modo que la paridad sea consecuencia de compartir código.
2. Escribir el manejador en el Worker del módulo con `createDomainWorker`, el mismo `DbPort` (Hyperdrive) y la misma validación Zod de `packages/contracts`.
3. Mantener los mismos efectos secundarios que NestJS: **registro de auditoría con el mismo código de acción**, evento en `outbox`, invalidación de caché.
4. `set_config` de RLS en ámbito de **transacción** en ambos lados (H-13), para que el alcance por tenant sea el mismo.

### 6.2 Probar antes de mover tráfico

1. **Contrato:** la respuesta valida contra `docs/api/openapi.v1.json` (estado, forma, cabeceras, formato de error de E0-02).
2. **Diferencial local:** misma petición a NestJS y al Worker sobre el dataset de `M0-09`, con los cinco roles y al menos dos tenants; respuestas idénticas campo a campo, salvo los campos volátiles declarados en el Anexo C.
3. **Alcance:** un usuario de la facultad A no ve filas de la facultad B (prueba negativa obligatoria).
4. **Auditoría:** cada escritura deja en `audit_logs` el mismo registro que dejaría NestJS.

### 6.3 Mover tráfico

| Tipo de ruta | Secuencia de modos | Duración mínima | Condición para avanzar |
| :-- | :-- | :-- | :-- |
| Lectura (`GET`) | `nest` → `shadow` → `canary` 5 % → 25 % → 50 % → `worker` | 48 h en `shadow`; 24 h por escalón | 0 diferencias en `shadow`; 5xx y p95 dentro de la tolerancia D-MIG-06 |
| Escritura | `nest` → `canary` 5 % → 25 % → 50 % → `worker` (sin `shadow`) | 24 h por escalón | Cabecera de idempotencia; mismo estado final en base de datos que NestJS en el entorno de paridad; 0 errores de auditoría |
| Pública anónima | Igual que lectura, con WAF y *rate limit* del borde activos | — | El DTO público no expone campos internos |

La ruta cumple la **Definición de Migrado** (plan padre §9) tras **7 días en `worker`** sin incidentes. Entonces se guarda la evidencia en `evidencias/<ola>/<método>-<ruta>.md` (plantilla en Anexo D §D-8), se cambia su fila del Anexo A y `pnpm check:parity` debe quedar en verde.

### 6.4 Revertir

Cualquiera de estas condiciones devuelve la ruta a `nest` cambiando su valor en KV, sin redeploy:

- una diferencia en `shadow`;
- 5xx por encima de la línea base de NestJS;
- p95 fuera de la tolerancia;
- un error de autenticación o de alcance;
- un registro de auditoría distinto o ausente.

Tras revertir se abre un incidente, se corrige en `packages/<modulo>-core` y se repite desde §6.2. El procedimiento completo está en el Anexo D.

---

## 7. E2 — Converger las 36 rutas existentes

### 7.1 Las 19 rutas simplificadas

Se sustituye la consulta directa por el repositorio compartido del módulo, con alcance, filtros, paginación y mapeo a DTO idénticos a NestJS. Al cambiar la forma de la respuesta, se revisa el adaptador web de cada pantalla que la consume (§10).

| # | Módulo | Método | Ruta | Ola de convergencia |
| --: | :-- | :-- | :-- | :-- |
| 1 | assets | GET | `/api/v1/catalogos/marcas` | O1 |
| 2 | assets | GET | `/api/v1/catalogos/modelos` | O1 |
| 3 | assets | GET | `/api/v1/traslados` | O1 |
| 4 | assets | GET | `/api/v1/bajas` | O1 |
| 5 | assets | GET | `/api/v1/prestamos` | O1 |
| 6 | assets | GET | `/api/v1/garantias` | O1 |
| 7 | assets | GET | `/api/v1/software/licencias` | O1 |
| 8 | assets | GET | `/api/v1/inventario/jornadas` | O1 |
| 9 | assets | GET | `/api/v1/topologia/dependencias` | O1 |
| 10 | assets | GET | `/api/v1/gestion-ambiental/residuos` | O1 |
| 11 | assets | GET | `/api/v1/muestras/custodia` | O1 |
| 12 | assets | GET | `/api/v1/catalogos/categorias` | O1 |
| 13 | support | GET | `/api/v1/metrologia/calibraciones` | O1 |
| 14 | support | GET | `/api/v1/mantenimiento/repuestos` | O1 |
| 15 | support | GET | `/api/v1/conocimiento/articulos` | O1 |
| 16 | academic | GET | `/api/v1/academico/reservas` | O4 |
| 17 | academic | GET | `/api/v1/investigacion/corridas-experimentales` | O1 |
| 18 | analytics | GET | `/api/v1/auditoria/consistencia` | O1 |
| 19 | analytics | GET | `/api/v1/iot/telemetria-ambiental/alertas` | O1 |

### 7.2 Las 13 rutas completas, las 2 de `integrity` y las 2 de Edge

- Las 13 completas pasan a `createDomainWorker` (E0-02) y al núcleo compartido, y luego por §6.2–§6.3.
- Las 2 de `integrity/audit-logs` se cierran en E1 (`M1-10`).
- Las 2 de Edge (`landing-media` desde R2) solo necesitan prueba de contrato y evidencia.

**Requisito para O2 en adelante:** antes de migrar la primera escritura, el Worker debe escribir el registro de auditoría dentro de la misma transacción que el cambio, con el mismo código de acción que NestJS. Si no, la migración rompería la trazabilidad WORM que la pantalla de E0-01 muestra.

---

## 8. E3–E8 — Las 133 rutas pendientes por ola y módulo

### 8.1 Matriz de rutas pendientes

| Módulo (Worker) | O1 | O2 | O3 | O4 | O5 | O6 | Total | Puntos |
| :-- | --: | --: | --: | --: | --: | --: | --: | --: |
| identity (`identity`) | 7 | 10 | 0 | 0 | 0 | 6 | **23** | 68 |
| assets (`assets`) | 8 | 13 | 13 | 0 | 8 | 1 | **43** | 146 |
| support (`support`) | 7 | 0 | 19 | 0 | 2 | 0 | **28** | 86 |
| analytics (`analytics`) | 6 | 0 | 0 | 7 | 12 | 1 | **26** | 127 |
| academic (`academic`) | 1 | 0 | 0 | 11 | 0 | 0 | **12** | 43 |
| health (`integrity`) | 1 | 0 | 0 | 0 | 0 | 0 | **1** | 1 |
| **Total** | **30** | **23** | **32** | **18** | **22** | **8** | **133** | **471** |
| Puntos por ola | 41 | 46 | 114 | 64 | 160 | 46 | | |

Puntos: S=1, M=2, L=4, XL=8 (Anexo A). Las listas siguientes se generan desde el Anexo A; si cambia el Anexo, se regeneran.

### 8.2 E3 · Ola O1 — Lecturas de bajo riesgo

**Requisitos:** E1. **Riesgo principal:** alcance por facultad o laboratorio. **Frontend:** ningún cambio de URL; revisar paginación en los adaptadores.

**identity → Worker `identity`** (7 rutas, 10 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/auth/tenant` | S | Resolución de tenant por subdominio |
| 2 | GET | `/api/v1/facultades` | S | Lectura con alcance por rol |
| 3 | GET | `/api/v1/escuelas` | S | Lectura con alcance por rol |
| 4 | GET | `/api/v1/laboratorios/:id` | M | Detalle con alcance (facultad/laboratorio) |
| 5 | GET | `/api/v1/laboratorios/:id/responsables` | M | Detalle con alcance (facultad/laboratorio) |
| 6 | GET | `/api/v1/usuarios` | S | Lectura con alcance por rol |
| 7 | GET | `/api/v1/usuarios/:id` | M | Detalle con alcance (facultad/laboratorio) |

**assets → Worker `assets`** (8 rutas, 12 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/activos` | S | Lectura con alcance por rol |
| 2 | GET | `/api/v1/activos/:id` | M | Detalle con alcance (facultad/laboratorio) |
| 3 | GET | `/api/v1/activos/:id/componentes` | M | Detalle con alcance (facultad/laboratorio) |
| 4 | GET | `/api/v1/configuracion/tipos-laboratorio` | S | Lectura con alcance por rol |
| 5 | GET | `/api/v1/laboratorios/:id/estaciones` | M | Detalle con alcance (facultad/laboratorio) |
| 6 | GET | `/api/v1/estaciones/:id/telemetria` | M | Detalle con alcance (facultad/laboratorio) |
| 7 | GET | `/api/v1/materiales/insumos` | S | Lectura con alcance por rol |
| 8 | GET | `/api/v1/materiales/kardex` | S | Lectura con alcance por rol |

**support → Worker `support`** (7 rutas, 8 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/incidencias/:id` | M | Detalle con alcance (facultad/laboratorio) |
| 2 | GET | `/api/v1/mantenimientos/preventivos` | S | Lectura con alcance por rol |
| 3 | GET | `/api/v1/sst/hojas-seguridad` | S | Lectura con alcance por rol |
| 4 | GET | `/api/v1/sst/verificaciones-epp` | S | Lectura con alcance por rol |
| 5 | GET | `/api/v1/sst/dispositivos-emergencia` | S | Lectura con alcance por rol |
| 6 | GET | `/api/v1/prestamos/kits` | S | Lectura con alcance por rol |
| 7 | GET | `/api/v1/mantenimientos/alertas` | S | Lectura con alcance por rol |

**analytics → Worker `analytics`** (6 rutas, 9 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/iot/telemetria-ambiental/lecturas/:labId` | M | Detalle con alcance (facultad/laboratorio) |
| 2 | GET | `/api/v1/dashboard/resumen` | S | Lectura con alcance por rol |
| 3 | GET | `/api/v1/activos/:id/historial` | M | Detalle con alcance (facultad/laboratorio) |
| 4 | GET | `/api/v1/laboratorios/:id/layout` | M | Detalle con alcance (facultad/laboratorio) |
| 5 | GET | `/api/v1/public/estadisticas` | S | Lectura con alcance por rol |
| 6 | GET | `/api/v1/public/laboratorios` | S | Lectura con alcance por rol |

**academic → Worker `academic`** (1 rutas, 1 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/academico/grupos` | S | Lectura con alcance por rol |

**health → Worker `integrity`** (1 rutas, 1 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/health/metrics` | S | Métricas operativas protegidas con cabecera `X-Metrics-Token` (404 sin token) |

### 8.3 E4 · Ola O2 — Escrituras simples

**Requisitos:** E3; auditoría transaccional (§7.2); idempotencia. **Riesgo principal:** efectos secundarios (auditoría, *outbox*) distintos a los de NestJS.

**identity → Worker `identity`** (10 rutas, 20 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/facultades` | M | Escritura con validación Zod + RLS |
| 2 | PATCH | `/api/v1/facultades/:id` | M | Escritura con validación Zod + RLS |
| 3 | POST | `/api/v1/escuelas` | M | Escritura con validación Zod + RLS |
| 4 | PATCH | `/api/v1/escuelas/:id` | M | Escritura con validación Zod + RLS |
| 5 | PATCH | `/api/v1/laboratorios/:id` | M | Escritura con validación Zod + RLS |
| 6 | POST | `/api/v1/laboratorios/:id/responsables` | M | Escritura con validación Zod + RLS |
| 7 | DELETE | `/api/v1/laboratorios/:id/responsables/:usuarioId` | M | Escritura con validación Zod + RLS |
| 8 | POST | `/api/v1/usuarios` | M | Escritura con validación Zod + RLS |
| 9 | PATCH | `/api/v1/usuarios/:id` | M | Escritura con validación Zod + RLS |
| 10 | PATCH | `/api/v1/usuarios/:id/estado` | M | Escritura con validación Zod + RLS |

**assets → Worker `assets`** (13 rutas, 26 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/activos` | M | Alta/edición de activo con validación de catálogo |
| 2 | PATCH | `/api/v1/activos/:id` | M | Alta/edición de activo con validación de catálogo |
| 3 | POST | `/api/v1/prestamos` | M | Escritura con validación Zod + RLS |
| 4 | POST | `/api/v1/activos/:id/componentes` | M | Escritura con validación Zod + RLS |
| 5 | POST | `/api/v1/laboratorios/:id/estaciones` | M | Escritura con validación Zod + RLS |
| 6 | PATCH | `/api/v1/estaciones/:id/componentes` | M | Escritura con validación Zod + RLS |
| 7 | POST | `/api/v1/activos/:id/garantias` | M | Escritura con validación Zod + RLS |
| 8 | POST | `/api/v1/software/licencias/:id/asignar` | M | Escritura con validación Zod + RLS |
| 9 | POST | `/api/v1/inventario/jornadas` | M | Escritura con validación Zod + RLS |
| 10 | POST | `/api/v1/topologia/dependencias` | M | Escritura con validación Zod + RLS |
| 11 | POST | `/api/v1/gestion-ambiental/residuos/registro` | M | Escritura con validación Zod + RLS |
| 12 | POST | `/api/v1/laboratorios/muestras/custodia` | M | Escritura con validación Zod + RLS |
| 13 | POST | `/api/v1/configuracion/tipos-laboratorio` | M | Escritura con validación Zod + RLS |

### 8.4 E5 · Ola O3 — Flujos con estado

**Requisitos:** E4; máquinas de estado de [`modelos-estado.md`](../../requirements/modelos-estado.md) en `packages/<modulo>-core`; reemplazo de los bloqueos y colas de Redis (§9). **Riesgo principal:** transiciones de estado concurrentes (traslados, bajas, incidencias, mantenimientos).

**assets → Worker `assets`** (13 rutas, 52 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | PATCH | `/api/v1/activos/:id/ubicacion` | L | Tres ejes de estado (modelos-estado.md) + If-Match |
| 2 | POST | `/api/v1/activos/traslados/solicitar` | L | Flujo de aprobación + máquina de estados + Outbox |
| 3 | PATCH | `/api/v1/activos/traslados/:id/aprobar` | L | Flujo de aprobación + máquina de estados + Outbox |
| 4 | PATCH | `/api/v1/activos/traslados/:id/recibir` | L | Flujo de aprobación + máquina de estados + Outbox |
| 5 | PATCH | `/api/v1/activos/traslados/:id/cancelar` | L | Flujo de aprobación + máquina de estados + Outbox |
| 6 | POST | `/api/v1/activos/:id/baja/solicitar` | L | Flujo de aprobación + máquina de estados + Outbox |
| 7 | POST | `/api/v1/activos/:id/baja/dictamen` | L | Flujo de aprobación + máquina de estados + Outbox |
| 8 | POST | `/api/v1/activos/:id/baja/autorizar` | L | Flujo de aprobación + máquina de estados + Outbox |
| 9 | PATCH | `/api/v1/prestamos/:id/devolucion` | L | Movimiento con invariantes de stock/estado |
| 10 | POST | `/api/v1/inventario/jornadas/:id/escanear` | L | Movimiento con invariantes de stock/estado |
| 11 | GET | `/api/v1/patrimonio/conciliaciones` | L | Movimiento con invariantes de stock/estado |
| 12 | POST | `/api/v1/patrimonio/conciliacion-mef` | L | Movimiento con invariantes de stock/estado |
| 13 | POST | `/api/v1/materiales/kardex/movimiento` | L | Movimiento con invariantes de stock/estado |

**support → Worker `support`** (19 rutas, 62 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/incidencias/reporte-guiado` | L | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 2 | GET | `/api/v1/incidencias` | L | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 3 | POST | `/api/v1/incidencias` | L | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 4 | PATCH | `/api/v1/incidencias/:id/asignacion` | L | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 5 | PATCH | `/api/v1/incidencias/:id/diagnostico` | L | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 6 | POST | `/api/v1/mantenimientos` | L | Mantenimiento: estados + inventario de repuestos |
| 7 | POST | `/api/v1/mantenimientos/programacion` | L | Mantenimiento: estados + inventario de repuestos |
| 8 | POST | `/api/v1/mantenimientos/preventivos/:id/iniciar` | L | Mantenimiento: estados + inventario de repuestos |
| 9 | POST | `/api/v1/mantenimientos/preventivos/:id/ejecutar` | L | Mantenimiento: estados + inventario de repuestos |
| 10 | POST | `/api/v1/sst/verificaciones-epp` | M | Escritura con validación Zod + RLS |
| 11 | POST | `/api/v1/sst/inspecciones-dispositivos` | M | Escritura con validación Zod + RLS |
| 12 | POST | `/api/v1/prestamos/kits/despacho-checklist` | L | Movimiento con invariantes de stock/estado |
| 13 | PATCH | `/api/v1/prestamos/kits/:id/devolucion` | L | Movimiento con invariantes de stock/estado |
| 14 | PATCH | `/api/v1/incidencias/:id/conformidad` | L | Máquina de estados de incidencia (modelos-estado.md) + If-Match |
| 15 | POST | `/api/v1/mantenimientos/:id/repuestos` | M | Escritura con validación Zod + RLS |
| 16 | POST | `/api/v1/instrumentos/:id/calibraciones` | M | Escritura con validación Zod + RLS |
| 17 | POST | `/api/v1/metrologia/certificados` | M | Escritura con validación Zod + RLS |
| 18 | POST | `/api/v1/mantenimiento/repuestos/despacho` | M | Escritura con validación Zod + RLS |
| 19 | POST | `/api/v1/conocimiento/articulos` | M | Escritura con validación Zod + RLS |

### 8.5 E6 · Ola O4 — Académico y analítica

**Requisitos:** E4. **Riesgo principal:** consultas pesadas y tiempo de CPU del Worker; medir p95 en `shadow` antes de cualquier `canary`. Cierra con la compuerta CD-1.

**analytics → Worker `analytics`** (7 rutas, 22 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/analitica/fallas-recurrentes` | L | Cómputo analítico |
| 2 | POST | `/api/v1/auditoria/consistencia/ejecutar` | M | Escritura con validación Zod + RLS |
| 3 | GET | `/api/v1/analitica/tco/:id` | L | Cómputo analítico |
| 4 | POST | `/api/v1/analitica/riesgos/evaluar-impacto` | L | Cómputo analítico |
| 5 | POST | `/api/v1/telemetria/analizar-anomalias` | L | Cómputo analítico |
| 6 | POST | `/api/v1/calidad/encuestas-post-practica` | M | Escritura con validación Zod + RLS |
| 7 | PUT | `/api/v1/laboratorios/:id/layout` | M | Escritura con validación Zod + RLS |

**academic → Worker `academic`** (11 rutas, 42 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/academico/reservas` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 2 | GET | `/api/v1/academico/sesiones/:id/preparacion` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 3 | POST | `/api/v1/academico/sesiones/:id/auditar-preparacion` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 4 | POST | `/api/v1/academico/contingencias/buscar-alternativas` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 5 | POST | `/api/v1/investigacion/corridas-experimentales` | M | Escritura con validación Zod + RLS |
| 6 | POST | `/api/v1/estudiantes/open-lab/reservar` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 7 | GET | `/api/v1/academico/sesiones` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 8 | POST | `/api/v1/academico/sesiones/abrir` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 9 | POST | `/api/v1/academico/sesiones/cerrar` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 10 | POST | `/api/v1/academico/grupos/:id/matriculas` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |
| 11 | POST | `/api/v1/academico/sesiones/:id/despacho-insumos` | L | Reservas/puestos: ACID, bloqueo de concurrencia (RF-054) |

### 8.6 E7 · Ola O5 — Archivos, QR, PDF e imágenes

**Requisitos:** E4; reemplazo de `sharp` (§9); subida en *streaming* a R2 sin leer el cuerpo entero en memoria (G-05); generación de PDF en `evidence-pdf`. **Riesgo principal:** límite de 128 MB por isolate con CSV de importación y evidencias.

**assets → Worker `assets`** (8 rutas, 52 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/activos/importar/plantilla` | XL | Importación por lote: CSV, R2, Workflow (RF-041) |
| 2 | POST | `/api/v1/activos/importar/prevalidar` | XL | Importación por lote: CSV, R2, Workflow (RF-041) |
| 3 | POST | `/api/v1/activos/importar/confirmar` | XL | Importación por lote: CSV, R2, Workflow (RF-041) |
| 4 | GET | `/api/v1/activos/:id/qr` | L | Generación de documento/imagen |
| 5 | GET | `/api/v1/traslados/:id/papeleta` | L | Generación de documento/imagen |
| 6 | GET | `/api/v1/activos/:id/pasaporte-digital` | L | Generación de documento/imagen |
| 7 | GET | `/api/v1/inventario/paquete-offline/:labId` | XL | Sincronización offline con resolución de conflictos (RF-044) |
| 8 | POST | `/api/v1/inventario/sincronizar-lote-offline` | XL | Sincronización offline con resolución de conflictos (RF-044) |

**support → Worker `support`** (2 rutas, 16 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/evidencias` | XL | R2 + MIME/tamaño (RNF-SEG-04) |
| 2 | GET | `/api/v1/evidencias/descarga` | XL | R2 + MIME/tamaño (RNF-SEG-04) |

**analytics → Worker `analytics`** (12 rutas, 92 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | GET | `/api/v1/reportes/:tipo` | L | Reportes agregados |
| 2 | GET | `/api/v1/calidad/acreditacion/dossiers` | XL | Workflow + R2 + PDF (RF-087) |
| 3 | POST | `/api/v1/calidad/acreditacion/dossier` | XL | Workflow + R2 + PDF (RF-087) |
| 4 | GET | `/api/v1/landing/imagenes` | XL | Landing media (slots fijos): lectura de estado en manifiesto R2 (subsistema CHG-0010) |
| 5 | POST | `/api/v1/landing/imagenes/:slot` | XL | Landing media (subida): `sharp` no corre en Workers → Cloudflare Images (CHG-0010) |
| 6 | DELETE | `/api/v1/landing/imagenes/:slot` | XL | Landing media (slots fijos): restauración en manifiesto R2 (subsistema CHG-0010) |
| 7 | GET | `/api/v1/landing/colecciones` | XL | Landing media (colecciones): lectura de manifiesto R2 + ETag/revisión (CHG-0010) |
| 8 | POST | `/api/v1/landing/colecciones/:coleccion/items` | XL | Landing media (subida a colección): `sharp` + `If-Match` → Cloudflare Images (CHG-0010) |
| 9 | POST | `/api/v1/landing/colecciones/:coleccion/items/:id/archivo` | XL | Landing media (reemplazo de archivo): `sharp` + `If-Match` → Cloudflare Images (CHG-0010) |
| 10 | PATCH | `/api/v1/landing/colecciones/:coleccion/items/:id` | XL | Landing media (metadatos de ítem): manifiesto R2 + `If-Match` (sin `sharp`) |
| 11 | PUT | `/api/v1/landing/colecciones/:coleccion/orden` | XL | Landing media (orden de colección): manifiesto R2 + `If-Match` (sin `sharp`) |
| 12 | DELETE | `/api/v1/landing/colecciones/:coleccion/items/:id` | XL | Landing media (baja de ítem): manifiesto R2 + `If-Match` (sin `sharp`) |

### 8.7 E8 · Ola O6 — Autenticación, sesión e ingesta

**Requisitos:** E3–E7 estables; `SessionDO` con hash de contraseña en WebCrypto compatible con los hashes actuales; plan de convivencia de sesiones (§10). **Riesgo principal:** cerrar la sesión de todos los usuarios o dejar dos fuentes de sesión. Cierra con la compuerta CD-2.

**identity → Worker `identity`** (6 rutas, 38 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/auth/login` | XL | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 2 | POST | `/api/v1/auth/jit` | XL | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 3 | POST | `/api/v1/auth/recuperar-contrasena` | XL | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 4 | POST | `/api/v1/auth/restablecer-contrasena` | XL | Credenciales scrypt + sesión + Turnstile/correo (Anexo B §B-03, B-04) |
| 5 | POST | `/api/v1/auth/logout` | M | Revocación de sesión (SessionDO) |
| 6 | POST | `/api/v1/integracion/academica/sincronizar` | L | Integración externa idempotente (RF-077) |

**assets → Worker `assets`** (1 rutas, 4 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/telemetria/ingesta` | L | Ingesta máquina con `X-Telemetry-Token` + alta frecuencia |

**analytics → Worker `analytics`** (1 rutas, 4 pts)

| # | Método | Ruta | Compl. | Nota del Anexo A |
| --: | :-- | :-- | :-: | :-- |
| 1 | POST | `/api/v1/iot/telemetria-ambiental/ingesta` | L | Ingesta máquina con `X-Telemetry-Token` + alta frecuencia |

---

## 9. Dependencias de Node que hay que reemplazar

| ID | Dependencia | Dónde se usa | Reemplazo en Workers | Antes de |
| :-- | :-- | :-- | :-- | :-- |
| H-11 | `ioredis` | Bloqueos, contadores, caché y colas en varios servicios | Durable Objects para bloqueos y contadores; KV para caché; Queues para colas | O3 |
| H-12 | `sharp` | Variantes de imagen del landing | Cloudflare Images (CHG-0010, pregunta Q-04) o variantes generadas al subir | O5 |
| — | `scrypt` de Node | Hash de contraseñas | WebCrypto con parámetros compatibles, o rehash progresivo al iniciar sesión | O6 |
| H-13 | `set_config` en ámbito de sesión | RLS en NestJS | Ámbito de transacción en ambos lados | E2 (ya en la primera ruta convergida) |

El detalle por paquete está en el Anexo B.

---

## 10. Cambios en el frontend (`apps/web`)

| Tema | Situación medida en `96536d7` | Cambio | Paso |
| :-- | :-- | :-- | :-- |
| **URL base** | Una sola: `NEXT_PUBLIC_API_URL` en `apps/web/src/shared/api/client.ts`. Todo va al Gateway, que reparte por ruta. Se revisaron ≈ 332 referencias a rutas de API en el frontend: ninguna difiere del contrato | **Ninguno.** No hay URL por Worker y no debe haberla | — |
| **Pantalla de auditoría** | Se rompe con cualquier acción de dominio (§2) | E0-01 | E0 |
| **Manejo de errores** | `client.ts` decide por código HTTP (401 redirige a `/401`, 403, 429, 503), no por el campo `type`; por eso hoy tolera los dos formatos | Mantener la decisión por estado; leer `code` cuando exista; prueba con los dos formatos hasta que E0-02 los unifique | E0 |
| **Errores de render** | Un fallo de un componente se ve como «Error 500» de toda la página | *Error boundary* por pantalla, con mensaje y `traceId` | E0-01 |
| **Listados de las 19 rutas simplificadas** | Hoy el Worker devuelve una forma más pobre que NestJS (sin paginación ni DTO) | Al converger, verificar el adaptador de cada pantalla contra la forma de NestJS; prueba de adaptador por ruta | E2 |
| **Login y sesión** | Cookie con `credentials: 'include'`; `GET /auth/me` ya lo sirve `identity`; el login lo sirve NestJS | En O6: mismo nombre, dominio y atributos de cookie; `SessionDO` acepta durante la transición las sesiones emitidas por NestJS (lectura doble) para no cerrar la sesión de nadie; la redirección a `/401` no cambia | E8 |
| **Recuperar y restablecer contraseña** | NestJS | Mismas rutas y respuestas; probar el flujo completo con correo real en staging | E8 |
| **Subida de archivos** | `FormData` a NestJS | Mismo contrato; comprobar límites de tamaño y el error 413 del Worker | E7 |
| **Inventario sin conexión** | Paquete y sincronización por lotes en NestJS | Misma forma del paquete; prueba del ciclo completo sin red | E7 |

---

## 11. E9 — Retiro de NestJS y Redis (M8)

Se ejecuta solo cuando las 169 rutas llevan 7 días en `worker` y la compuerta CD-2 está aprobada:

1. Quitar el *fallback* a `ORIGIN_API_SERVICE` en el Gateway (detrás de una variable, reversible).
2. Apagar el Container de NestJS tras 14 días sin tráfico de *fallback*.
3. Apagar Redis.
4. Decidir si `apps/api` se conserva como adaptador local de desarrollo (pregunta Q-06).
5. Actualizar ADR-002 y la documentación de arquitectura (plan padre §18).

---

## 12. Esfuerzo

| Bloque | Puntos |
| :-- | --: |
| 133 rutas pendientes (E3–E8) | 471 |
| Convergencia de las 36 existentes (E2) | 69 |
| **Total de rutas** | **540** |
| E0, E1 y E9 | No estimados en puntos; tareas de plataforma |

Con 25 puntos por sprint de dos semanas, solo las rutas son unos 19–22 sprints (plan padre §17). El repositorio no registra la velocidad real del equipo (pregunta Q-03). La recomendación es medir horas por punto durante O1 y recalcular antes de la compuerta CM-1.

**Orden recomendado si el tiempo es corto:** E0-01 (auditoría), E0-04 (verificador), E1 con la decisión del punto 4 (las 19 simplificadas quedan en NestJS) y el cierre de `M1-10`. Con eso el sistema queda **correcto y medible**. Las olas pueden continuar después sin deuda oculta.

---

## 13. Seguimiento

| Paso | Estado al 2026-12-14 |
| :-- | :-- |
| E0-01 Pantalla de auditoría | ✅ **Hecho en `dev`:** `AuditActionCode` + `KNOWN_AUDIT_ACTION_CODES` + `classifyAuditActionFamily` en `@sgl-unsch/contracts`; adaptador sin cast forzado; `WormAuditDataTable` con clasificación por familia y respaldo neutro; `AuditFilterToolbar` con catálogo real + acciones observadas y búsqueda; `ScreenErrorBoundary` en `PageShell`; `ApiClientError.code` y pruebas (`WormAuditScreen.test.tsx`, `ScreenErrorBoundary.test.tsx`, `client.test.ts`) |
| E0-02 Formato de error único | ✅ **Hecho en `dev`:** los 5 Workers heredados (`identity`, `assets`, `support`, `analytics`, `academic`) migrados a `createDomainWorker` + `core-kernel/problem.ts` (`type: about:blank`); verificado 401 idéntico a NestJS en los 6 Workers (`tests/parity/nest-parity.test.mjs`) |
| E0-03 Delegaciones a medias | ✅ **Hecho en `dev`:** retirados los stubs `NOT_IMPLEMENTED_HERE` en `identity` (`POST /api/v1/auth/jit`) y `support` (`POST /api/v1/incidencias`); las rutas caen a `X-Strangler-Unhandled: 1` sin lógica fantasma |
| E0-04 Verificador de paridad | ✅ **Hecho en `dev`:** `scripts/cloud/paridad-rutas.mjs` valida bidireccionalmente Anexo A ↔ NestJS ↔ Workers Hono (incluidos `:param` y `SIMPLIFIED_TABLE_MAP`), rechaza `NOT_IMPLEMENTED_HERE` y cuenta evidencias reales (`evidencias/O[1-6]/*.md`); probado en `tests/parity/paridad-rutas.test.mjs` |
| E0-05 Gateway G-01…G-05 | ✅ **Hecho en `dev`:** `ROUTE_CATALOG` generado (`scripts/cloud/generar-tabla-rutas.mjs`), `resolveDomainService` por método+patrón en `edge-gateway` y sin `request.clone()` en `index.ts` ni `owned-route.ts`; probado en `tests/parity/gateway-routing.test.mjs` |
| E0-06 Observabilidad y CI | ✅ **Hecho en `dev`:** `observability.ts` registra `routeKey`, `servedBy`, `routeMode` e `isFallback`; consultas SQL y `scripts/cloud/panel-observabilidad.mjs` (`tests/parity/observability-panel.test.mjs`); `pnpm check:workers:dry-run` (10/10 Workers) y `verify-cutover-readiness.mjs` integrados en `.github/workflows/ci.yml` |
| E0-07 Verificación de corte | ✅ **Hecho en `dev`:** `scripts/verify-cutover-readiness.mjs` valida `/health/ready` (200/503) de los 6 Workers, fallback Strangler Fig, `ROUTE_OWNERSHIP` y compuerta `--final-cutover`; probado en `tests/parity/cutover-readiness.test.mjs` |
| E1 Tabla de propiedad | Implementada e inactiva (`ROUTE_OWNERSHIP_ENABLED` apagado); `M1-10` con `integrity` hecho, `health/metrics` pendiente |
| E2 Convergencia | 0 de 36 |
| E3–E8 Olas | 0 de 133 |
| E9 Retiro | No iniciado |

---

## Historial del documento

| Versión | Fecha | Cambio | Autor |
| :-- | :-- | :-- | :-- |
| 1.0.0 | 2026-12-14 | Versión inicial sobre `96536d7`: hallazgo de auditoría, pasos E0–E9, 133 rutas por ola y módulo, procedimiento por ruta, cambios de frontend | agente |
| 1.0.1 | 2026-12-14 | Incorporado en `docs/architecture/cloud-evolution/` y actualizado `§13` con el cierre verificado de `E0-01` a `E0-07` | agente |
