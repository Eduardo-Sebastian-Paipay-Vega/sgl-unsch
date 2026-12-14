# Informe del *spike* `M0-05` (`S-1` … `S-7`) — evidencia reproducible

**Fecha:** 2026-12-13 · **Marco:** [`TECHNICAL_RFC.md`](../../TECHNICAL_RFC.md) §4 · **Cambio:** `CHG-0013`
**Ejecución:** `wrangler dev --local` (`workerd` real) con Hyperdrive **local** sobre PostgreSQL 18.4 en `localhost`. **No se desplegó nada.**
**Datos crudos:** [`raw/spike-results.json`](raw/spike-results.json) · [`raw/linea-base-nestjs.json`](raw/linea-base-nestjs.json) · [`raw/linea-base-nestjs-auth.json`](raw/linea-base-nestjs-auth.json)

> [!IMPORTANT]
> **Fidelidad `local`.** Toda medición de latencia de este informe procede de un solo equipo (Windows 11, 12 CPU, Node v26.12.1, wrangler 4.172.1), sin red, sin Neon y con Hyperdrive **emulado** por Miniflare. Sirve para **correctitud** y para la forma de las curvas; **no** es comparable con el presupuesto productivo (`D-MIG-06`). Las preguntas que dependen de Neon/Hyperdrive reales quedan marcadas **«pendiente de plataforma»** y siguen abiertas hasta que el líder aporte una rama Neon y un Hyperdrive de prueba (decisión `D3(a)` del RFC).

## Cómo reproducir

```bash
node scripts/cloud/entorno-paridad.mjs                      # crea SOLO el esquema aislado sgl_spike (sin tocar tablas de la app)
node infra/cloudflare/spikes/m0/run-spikes.mjs              # S-1 S-2 S-3 S-4 S-5 S-7 (acepta subconjuntos: … s4 s5)
NEST_URL=http://127.0.0.1:3001 ADMIN_EMAIL=… ADMIN_PASSWORD=… node infra/cloudflare/spikes/m0/run-spikes.mjs s1   # diferencial contra NestJS real
node scripts/cloud/entorno-paridad.mjs --drop               # elimina el esquema sgl_spike
```

Límite de entorno descubierto: el rol local `sgl_user` **no** tiene `CREATEDB`/`CREATEROLE`; por eso no existe una BD `sgl_paridad` y el entorno de sondeo es un **esquema** (`M0-06`, variante local).

## Veredictos

| ID | Pregunta | Veredicto | Evidencia medida | Pendiente de plataforma |
| :-- | :-- | :-- | :-- | :-- |
| **S-1** | ¿Kysely + `pg` + Hyperdrive + `nodejs_compat` funcionan en un Worker con un repositorio real? | ✅ **viable** (local) | Caso de uso real `queryAuditLogs` de `integrity-core` dentro de `workerd`: **JSON idéntico al de NestJS real** en 4/4 consultas (`pageSize=20`, `page=2&pageSize=10`, filtro `entidad`, `pageSize=100`; total 132 = 132); contra SQL independiente: mismo total (68) y mismos 20 `id` en el mismo orden. 200 peticiones consecutivas, **0 fallos** (sin «Worker's code had hung»). Latencia local por petición (pool nuevo por transacción): p50 59 ms · p95 158 ms · p99 182 ms. | Latencia Worker→Hyperdrive→Neon (ver `S-7a`) |
| **S-2** | ¿`scrypt` de `node:crypto` está disponible en Workers y cuánto cuesta? | 🟡 **viable con reservas** | Disponible en `workerd` con `nodejs_compat` (30/30 respuestas 200). Tiempo de pared: base 7,2 ms → `scrypt` p50 54,2 ms (p95 67,0), es decir **≈47 ms por verificación**; PBKDF2 (100 k it.) Node 153 ms, WebCrypto 164 ms; WebCrypto 600 k it.: p50 1,0 s / p95 2,9 s. 10 verificaciones concurrentes: todas 200, la más lenta 705 ms. | **CPU real**: `workerd` local **no aplica** el límite de CPU y congela el reloj durante la CPU, por lo que lo medido es tiempo de pared. Con los límites vigentes (ver abajo): **Free 10 ms ⇒ inviable**; **Paid 30 s por defecto ⇒ holgado**. Medir `exceededCpu` en *staging* antes de `O6`. |
| **S-3** | ¿Hono + Kysely + `pg` + núcleos caben en el límite de tamaño? | ✅ **viable** | `wrangler deploy --dry-run` del Worker `integrity` **completo**: **708 KiB sin comprimir / 125,6 KiB gzip** = **1,08 %** del límite vigente de 64 MiB sin comprimir (sin límite comprimido). Hono ya incluido; `@hono/zod-openapi` **no** se ha medido (no se instaló). | Tiempo de arranque (límite 1 s) y *cold start* solo medibles en plataforma |
| **S-4** | ¿`set_config(…, true)` por transacción basta y es seguro bajo *pooling*? | ✅ **viable** (local) | 100 transacciones intercaladas de 2 tenants sobre **una sola conexión** (`max:1`) y sobre `max:5`: **0 filas cruzadas**, 0 conteos erróneos, con RLS `FORCE`. **Control negativo:** con `set_config(…, false)` (el camino de sesión de NestJS) el contexto **sí** se filtra a la siguiente petición de la conexión reutilizada (`leakedToNextCheckout: true`), lo que valida que la prueba detecta el defecto. | Reasignación de conexiones del modo transacción de Hyperdrive |
| **S-5** | ¿`SELECT … FOR UPDATE` funciona a través de Hyperdrive? | ✅ **viable** (local) | 50 reservas HTTP simultáneas al mismo puesto: **1 éxito, 49 conflictos**, 0 errores, 0 *deadlocks*; ganador único persistido. Tiempo total 1,5 s (la transacción dura ≥20 ms por `pg_sleep`). | *Pinning* real de conexión de Hyperdrive |
| **S-6** | ¿Qué sustituye a `sharp`? | ⏸ **sin ejecutar** | Requiere una cuenta Cloudflare con Images / *Image Transformations* (acción remota, fuera de alcance por `DEPLOYMENT_POLICY=FORBIDDEN`). `sharp` es binario nativo y **no** corre en Workers (confirmado por la regla ESLint de `AR-02`). **No bloquea `M1`**: el *landing media* permanece en NestJS hasta `O5-03`. | Decisión sobre `CHG-0010` |
| **S-7a** | Latencia Worker→Hyperdrive→Neon frente a Container→Neon | ⏸ **pendiente de plataforma** | Local: NestJS `GET /integrity/audit-logs` p50 16,0 ms / p95 22,2 ms; Worker (con pool nuevo por transacción) p50 59 ms. **La diferencia NO es atribuible a la arquitectura** (el Worker incluye arranque de pool por petición y el proxy local de Miniflare). | Neon + Hyperdrive reales |
| **S-7b** | Fidelidad HTTP en `workerd`: cabeceras, errores, *streams* | 🟡 **viable con una limitación local** | Cabeceras múltiples (`Set-Cookie` ×2 vía `getSetCookie()`, `X-Multi: x, y`), `ETag`, `If-Match`, `X-Correlation-Id`, `X-Served-By`, `X-Route-Mode` y CSP: correctas. Error `5xx`: `application/problem+json`, `detail` genérico, **sin filtrar** el mensaje interno; `404` de negocio sin `X-Strangler-Unhandled`, `404` de ruta no migrada **con** la cabecera. Cuerpo de petición de 256 KB con `arrayBuffer()`: íntegro. **Limitaciones medidas con un Worker de control sin Hono (mismo resultado, luego son del entorno `wrangler dev` y no de `createDomainWorker`):** (i) la respuesta en *stream* llega en **un solo bloque** (no incremental) a través del *proxy* local; (ii) devolver `request.body` como cuerpo de respuesta (*passthrough*) da `500 Body has already been used`. | Repetir (i) y (ii) en *staging*; hasta entonces **no** usar *passthrough* de cuerpos en Gateway/Workers (G-05) y tratar el *streaming* como no verificado |

### Límites vigentes de Cloudflare Workers usados como referencia

Leídos el **2026-12-13** en `developers.cloudflare.com/workers/platform/limits`: tamaño del Worker **64 MiB** sin comprimir (sin límite comprimido) · arranque **1 s** · memoria **128 MB** por isolate · CPU por petición **10 ms (Free)** / **5 min (Paid; 30 s por defecto)** · subpeticiones 50 (Free) / 10 000 (Paid) · conexiones salientes simultáneas **6** por petición. Cloudflare los modifica: volver a leerlos antes de cada decisión.

### Hallazgos adicionales (no estaban en el plan)

1. **Pool por petición y conexiones.** Un `pg.Pool` creado por petición y no cerrado agotó las conexiones del PostgreSQL local en la primera ejecución («las conexiones restantes están reservadas a roles SUPERUSER»). Corrección aplicada: `HyperdriveDbPort` **cierra** el pool que crea (`ownsPool`). Con Hyperdrive real el efecto es menor, pero el *socket* por petición sigue existiendo.
2. **Alcance del tenant.** El primer diferencial contra NestJS dio totales distintos (131 vs 72): el contexto del Worker usaba `scopeMode='TENANT'`, mientras NestJS deriva `GLOBAL` para un `ADMIN` de la institución (`resolveRequestTenantContext`). Se añadió `deriveTenantScope()` a `core-kernel` con la **misma regla** y prueba de paridad; tras ello el diferencial es **idéntico**. Es un riesgo real para cualquier ola futura.
3. **CSP y cabeceras.** La prueba contra el `helmet` real corrigió el valor de la CSP (los *defaults* de helmet añaden `base-uri`, `font-src`, `object-src`, `script-src-attr`, `upgrade-insecure-requests`, etc.). NestJS además emite `Vary: Origin`, `Access-Control-*`, `ETag` y `X-RateLimit-*`: **el Worker aún no los emite** (pendiente de decidir si los aporta el Gateway; ver `TECHNICAL_RFC.md` y `CHG-0013`).
4. **Límite de tasa de NestJS.** Las rutas no-salud de NestJS se limitan a **120 peticiones / 60 s por IP**: la línea base de `audit-logs` debe medirse en ventana propia (hecho).
