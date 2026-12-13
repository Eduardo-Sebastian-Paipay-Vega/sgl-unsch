# Anexo C — Estrategia de pruebas y paridad (`ANEXO_C_ESTRATEGIA_DE_PRUEBAS_Y_PARIDAD.md`)

**Identificador:** SGL-UNSCH-PLN-MIG-001-C · **Versión:** 1.0.0 · **Fecha:** 2026-12-13
**Plan padre:** [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)

> [!IMPORTANT]
> **Objetivo único:** convertir «el Worker responde» en **«el Worker es equivalente a NestJS, y lo podemos demostrar»**. Hoy no existe esa prueba (H-14 del plan): las pruebas de Workers son *scripts* de Node que verifican su propio comportamiento, no lo comparan con el monolito. Este anexo define cómo construirla.

## C-0 Principios

1. **NestJS es el oráculo** mientras exista. Ante una diferencia, el defecto está en el Worker salvo CHG explícito.
2. **Misma semilla, mismos datos.** Toda comparación corre sobre la misma base determinista.
3. **Lo no determinista se normaliza, no se ignora.** Se documenta cada regla de normalización (C-2.3).
4. **Escrituras: se compara el estado final de la base**, no solo la respuesta HTTP.
5. **Datos solo sintéticos** fuera de producción (ADR-004). Ninguna prueba usa datos reales de la UNSCH.
6. **Las pruebas viven en el repositorio y corren en CI**; el *shadow* en vivo (C-5) complementa, no sustituye.

## C-1 Pruebas de contrato (OpenAPI)

| Elemento | Detalle |
| :-- | :-- |
| Fuente | `apps/api/src/export-openapi.ts` produce el contrato de NestJS; se versiona en `docs/api/openapi.v1.json` (M0-04) |
| Qué verifica | Rutas, métodos, parámetros, esquemas de petición/respuesta, códigos de estado y esquema de error |
| Cuándo | Cada PR |
| Regla de fallo | Cualquier cambio **incompatible** (campo eliminado, tipo cambiado, código nuevo no declarado) rompe el CI. Cambios compatibles requieren actualizar el *snapshot* con revisión |
| Worker | El OpenAPI del Worker (generado por `@hono/zod-openapi`) se compara contra el *snapshot* de NestJS; la diferencia debe ser vacía para las rutas migradas |
| Alcance de DTO públicos | Se añade una prueba de **no filtración**: el DTO público de QR no contiene campos internos (RF-047, RN-ACT-32..34) |

## C-2 Pruebas diferenciales Worker ↔ NestJS

### C-2.1 Diseño

```mermaid
flowchart LR
  SEED["Semilla determinista (rama Neon base)"]
  A["Rama Neon A (backend NestJS)"]
  B["Rama Neon B (backend Worker)"]
  RUN["Guion de peticiones idéntico"]
  CMP["Comparador: respuestas normalizadas + volcado de tablas"]

  SEED --> A
  SEED --> B
  RUN --> A
  RUN --> B
  A --> CMP
  B --> CMP
```

1. Se crean dos ramas de Neon desde la misma semilla.
2. Un **guion** (lista ordenada de peticiones con actor, cuerpo y cabeceras) se ejecuta contra NestJS (rama A) y contra el Worker (rama B).
3. Se comparan: (a) estado, cuerpo y cabeceras relevantes normalizados; (b) **estado final** de las tablas afectadas (volcado ordenado y normalizado); (c) filas del Outbox generadas; (d) filas de auditoría.

### C-2.2 Contenido mínimo del guion por endpoint

| Caso | Esperado |
| :-- | :-- |
| Camino feliz | Mismo `2xx`, mismo cuerpo, misma BD |
| Validación | Mismos `400/422` y mismo detalle del error |
| Sin sesión | `401` idéntico |
| Rol no permitido | `403` idéntico (por cada rol no permitido) |
| Recurso inexistente | `404` idéntico |
| Concurrencia optimista (`If-Match`) | `409`/`412` idéntico (transiciones de estado) |
| Idempotencia (reintento) | Segundo intento no duplica efectos |
| Tenant ajeno | Sin fuga (ver C-4) |

### C-2.3 Reglas de normalización (fijas y versionadas)

| Campo | Regla |
| :-- | :-- |
| `timestamp`, `creadoEn`, `actualizadoEn` | Se reemplazan por marcador; se verifica que el orden temporal sea coherente |
| `correlationId`, `X-Correlation-Id` | Se verifica presencia y formato, no valor |
| UUID generados | Se reemplazan por alias estables por orden de aparición; se verifica unicidad |
| Orden de arreglos | Solo se ignora si el contrato no define orden; si lo define, se compara tal cual |
| Cabeceras | Se comparan: `Content-Type`, `Cache-Control`, cabeceras de seguridad, `ETag`/versión, `Set-Cookie` (atributos `HttpOnly`, `Secure`, `SameSite`, no el valor) |
| Cuerpos con binarios | Se compara *hash* del contenido |

Cada regla nueva requiere revisión: normalizar de más **oculta** defectos.

### C-2.4 Escrituras y *shadow*

Las escrituras **nunca** se replican en vivo (R-08 del plan). Se prueban con el guion sobre ramas separadas y luego con `canary` real.

## C-3 Matriz de autorización

- Fuente: [`matriz-rol-operacion.md`](../../requirements/matriz-rol-operacion.md), generada desde `routes-map.json`.
- Actores: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE` y anónimo (7).
- Por endpoint: 7 combinaciones; se espera el resultado permitido/prohibido de la matriz **y** el mismo de NestJS.
- **Casos de alcance** (no solo rol): `RESPONSABLE_LAB` sobre un laboratorio ajeno ⇒ prohibido; `RESPONSABLE_FACULTAD` sobre otra facultad ⇒ prohibido.
- **Casos de seguridad:** acceso a objeto ajeno por id (IDOR), asignación masiva de campos no permitidos, inyección en parámetros (los nombres de tabla/columna de los Workers actuales vienen de un mapa fijo, no del usuario; mantener esa regla), recorrido de rutas, y *rate limiting* en `/qr/*` y `/auth/*`.
- Total de pruebas esperadas ≈ 169 endpoints × 7 actores, más los casos de alcance. Se **genera** el producto cartesiano desde la matriz para evitar omisiones.

## C-4 Aislamiento multi-tenant y RLS

| Prueba | Descripción | Aceptación |
| :-- | :-- | :-- |
| C-4.1 Dos tenants | Tenant A y B con datos sembrados; cada endpoint, con la sesión de A, no ve ni modifica datos de B | 0 filas ajenas, 0 modificaciones |
| C-4.2 Intercalado | 100 transacciones de A y B intercaladas contra el **mismo isolate** a través de Hyperdrive (S-4) | Ningún dato cruzado |
| C-4.3 Sin contexto | Consulta sin `app.tenant_id` | Cero filas (política RLS por defecto), nunca todas |
| C-4.4 Rol de BD | Verificar que el rol de conexión no es superusuario ni `BYPASSRLS` | Consulta a `pg_roles` en cada compuerta |
| C-4.5 Equivalencia de caminos | El mismo escenario por el camino Nest (sesión) y Worker (transacción) | Resultados idénticos (H-13) |
| C-4.6 Alcance dentro del tenant | Listados respetan facultad/laboratorio (cierra H-05) | Un `RESPONSABLE_LAB` no ve otro laboratorio |

Existe un *script* previo orientado a esto: `scripts/test-multitenant-hierarchy-live.mjs`. Se reaprovecha y se integra al CI contra la rama de paridad.

## C-5 *Shadow* en vivo (solo GET/HEAD)

1. Modo `shadow` en `ROUTE_OWNERSHIP` (plan §6.3): el usuario recibe la respuesta de NestJS.
2. El Gateway encola una **copia** de la petición; un consumidor la ejecuta contra el Worker y compara con la respuesta normalizada de NestJS.
3. Métrica `paridad_diff_total{ruta}` y registro de la diferencia (sin datos personales en el registro: solo ruta, estado, hash y campo divergente).
4. Criterio para pasar a `canary`: **0 diferencias** en ≥ N peticiones y ≥ T horas (N y T los fija D-MIG-06), incluyendo horario de uso real.
5. **Prohibido** replicar métodos mutantes; el Gateway lo impide y una prueba lo verifica.

## C-6 Outbox, idempotencia y eventos

| Prueba | Aceptación |
| :-- | :-- |
| Escritura + fallo antes del `COMMIT` | Ni dato ni evento |
| Caída del despachador | Eventos pendientes se despachan tras recuperar (0 pérdida) |
| Reintento de la misma operación | Un solo efecto (`idempotencia_operaciones`) |
| Entrega duplicada de Queue (*at-least-once*) | Consumidor no duplica correos/estados |
| Orden de eventos por agregado | Se conserva donde el contrato lo exige |

## C-7 Carga, volumen y caos

| Prueba | Herramienta | Aceptación |
| :-- | :-- | :-- |
| Línea base y comparativa por ruta | `tests/load/rnf-baseline.k6.js` | p95/p99 y errores no peores que NestJS (D-MIG-06) |
| Concurrencia y *spike* | `tests/load/concurrency-and-spike.k6.js` | Sin degradación fuera del presupuesto |
| Tiempo real | `tests/load/realtime-ws.k6.js` | Propagación p95 ≤ 1 s (`RNF-REN-07`) |
| Volumen de importación | Workflow con 1 000+ activos | < 128 MB de memoria; resultado idéntico al de NestJS |
| Exportación | 10 000 filas por *stream* | < 128 MB; archivo idéntico (hash) |
| Reservas concurrentes (RF-054) | 50 solicitudes al mismo puesto | Exactamente 1 éxito |
| Caos: BD no disponible | Cortar Hyperdrive/Neon | Respuesta `503` coherente; sin pérdida de datos; Gateway no degrada rutas `nest` |
| Caos: Worker devuelve 5xx | Inyección | `canary` revierte según umbrales; el usuario no ve error persistente |
| Caos: KV no disponible | Simulado | El Gateway usa `nest` por defecto |
| Caos: Container en frío | Parar y arrancar | Latencia del primer acceso medida y documentada |

## C-8 E2E de flujos críticos

Reutilizar `tests/e2e/critical-flows.e2e.mjs` (Playwright). Se ejecuta **por modo** (`nest`, `canary`, `worker`) contra el Gateway de staging. Flujos mínimos: login (con y sin recuperación), alta y transición de un activo, reporte QR anónimo, ciclo de incidencia, traslado con aprobación, reserva de puesto, importación por lote, exportación.

## C-9 Entornos y datos

| Entorno | Backend | Datos | Uso |
| :-- | :-- | :-- | :-- |
| Local | NestJS local + Redis en WSL + `wrangler dev` | Semilla (`seed-dev-demo.mjs`) | Desarrollo y pruebas unitarias |
| Paridad | Rama Neon `paridad` + NestJS y Worker | Semilla determinista | C-2, C-3, C-4, C-6 |
| Staging | Cloudflare completo | Sintéticos | C-5 (con tráfico sintético), C-7, C-8 |
| Producción | Cloudflare completo | Reales | Solo `shadow` de GET y `canary`; pruebas de humo no destructivas |

El entorno local de la API requiere Redis (en WSL, según el registro de entorno del equipo). Es una restricción de **desarrollo local**; no aplica a CI ni a Cloudflare.

## C-10 Cobertura mínima y reglas de CI

| Regla | Valor |
| :-- | :-- |
| Cobertura de paquetes `*-core` | ≥ 70 % (misma exigencia que `apps/api`) |
| Pruebas de Workers | Migrar los *scripts* `scripts/test-cloudflare-phase*.mjs` a una suite con Vitest y un pool de Workers (o Miniflare) para poder ejecutarlos por módulo; los *scripts* actuales se mantienen hasta tener equivalencia |
| Por endpoint migrado | ≥ 1 caso por fila de C-2.2 + los 7 actores de C-3 + C-4.1 |
| Puerta de CI | `typecheck`, `lint`, `test`, `test:cloudflare`, contrato OpenAPI, `paridad-rutas`, aislamiento C-4 |
| Pruebas inestables | Las ya conocidas (`LandingMediaScreen`, `AppSidebar` del frontend) se repiten solas; no se marcan como «pasan» por reintento sin registro |

## C-11 Evidencia

Cada endpoint genera un expediente corto (plantilla en el [Anexo D](ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md) §D-8) con: enlaces a las corridas de C-1…C-8, métricas antes/después, fecha, responsable y resultado. El CHG de la ola enlaza el índice de expedientes. **Sin expediente no hay «Migrado».**

## C-12 Criterios de salida del anexo

El anexo está **operativo** cuando existen: el *snapshot* OpenAPI en CI; el arnés diferencial con dos ramas Neon; el generador de la matriz de autorización; la suite de aislamiento; y el comparador de `shadow` con normalizador versionado. Su construcción es la tarea **M1** del plan (M1-02, M1-04, M1-06, M1-09).
