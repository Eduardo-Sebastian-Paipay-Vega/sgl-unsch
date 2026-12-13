# Anexo D — Runbook de corte, reversión e incidentes (`ANEXO_D_RUNBOOK_CORTE_Y_REVERSION.md`)

**Identificador:** SGL-UNSCH-PLN-MIG-001-D · **Versión:** 1.0.0 · **Fecha:** 2026-12-13
**Plan padre:** [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md)

> [!WARNING]
> **Estado del documento: procedimiento de diseño, aún no ensayado.** Los comandos son **ejemplos de la forma**, no verificados contra el entorno real. Antes de usarlos en M1-05 hay que comprobar la sintaxis con `wrangler kv key put --help` en la versión instalada (`wrangler ^4.172.1` según `package.json`) y definir el *namespace* de KV real. Este proyecto tiene archivos de configuración Wrangler, por lo que se usa `wrangler` y no la CLI `cf` (regla global de Cloudflare del usuario).

> [!CAUTION]
> **Producción.** Hoy `DESPLIEGUE_HABILITADO` está apagado en `production` (hasta completar H-1…H-10 de `PLAN_CIERRE_PENDIENTES.md`). Mientras siga apagado, todo lo de este anexo aplica solo a **staging**. Ningún cambio de modo en producción se ejecuta sin autorización explícita del líder.

## D-1 Conceptos

| Término | Significado |
| :-- | :-- |
| Ruta | Par `método + patrón` (por ejemplo `GET /api/v1/activos/:id`) |
| Modo | `nest` · `shadow` · `canary` · `worker` (plan §6.3) |
| Propietario | Worker que atiende la ruta cuando el modo no es `nest` |
| Ventana de observación | Periodo mínimo en un modo antes de avanzar |
| Reversión | Volver la ruta a `nest` |

## D-2 Quién puede cambiar un modo y cómo se registra

1. **Solo** el rol *Infra* con aprobación del líder (RACI del plan §15). No se hace por commit (P4).
2. Cada cambio queda en el **registro de modos** (`docs/architecture/cloud-evolution/evidencias/registro-modos.md`) con: fecha-hora UTC, ruta, modo anterior → nuevo, motivo, CHG, ejecutor, aprobador y enlace a la evidencia.
3. El Gateway añade `X-Route-Mode` y `X-Served-By` a la respuesta para poder correlacionar un incidente con el modo vigente.
4. El cambio se hace con el *script* `scripts/cloud/ruta-modo.mjs` (M1-05), que valida: ruta existente en el Anexo A; modo permitido para el método (no `shadow` para métodos mutantes); ola autorizada; y que haya expediente de evidencia previo.

## D-3 Procedimiento de corte de una ruta (checklist)

### D-3.1 Antes de empezar (compuerta de entrada)

- [ ] La ruta está en el Anexo A con complejidad y ola asignadas; consumidor identificado (M0-08).
- [ ] El Worker implementa la ruta sobre el **núcleo compartido**.
- [ ] C-1 (contrato), C-2 (diferencial), C-3 (autorización) y C-4 (aislamiento) en verde en **CI**.
- [ ] Reversión ensayada en staging (D-5).
- [ ] Paneles y alertas de la ruta creados (D-6).
- [ ] Hay una persona responsable disponible durante la ventana (no se cambia a las 23:00 ni un viernes tarde).
- [ ] El modo actual es `nest` (o el anterior esperado).

### D-3.2 Secuencia para lecturas (GET)

| Paso | Modo | Ventana mínima | Avanzar si… | Abortar si… |
| :-: | :-- | :-- | :-- | :-- |
| 1 | `shadow` | N peticiones y T horas (D-MIG-06) incluyendo horario de uso real | `paridad_diff_total` = 0 y sin errores del Worker | Cualquier diferencia no explicada ⇒ corregir, reiniciar el conteo |
| 2 | `canary` 1 % | ≥ 1 hora o ≥ 200 peticiones | Error y latencia dentro de presupuesto | Umbrales de D-6 |
| 3 | `canary` 10 % | ≥ 4 horas | Ídem | Ídem |
| 4 | `canary` 50 % | ≥ 1 día hábil | Ídem | Ídem |
| 5 | `worker` 100 % | 14 días (retiro) | Tasa de *fallback* = 0, sin incidentes | Cualquier SEV1/SEV2 |

### D-3.3 Secuencia para escrituras (POST/PUT/PATCH/DELETE)

No hay `shadow`. La confianza proviene de C-2 sobre ramas separadas.

| Paso | Modo | Ventana mínima | Notas |
| :-: | :-- | :-- | :-- |
| 1 | Pruebas diferenciales en rama de paridad y staging | — | Debe pasar C-2, C-3, C-4, C-6 |
| 2 | `canary` 1 % en **staging** con tráfico sintético | ≥ 1 hora | Verifica Outbox y auditoría reales |
| 3 | `canary` 1 % → 10 % → 50 % en producción (solo si autorizado) | Como en D-3.2 | Se vigila el contraste Nest/Worker de filas y eventos creados |
| 4 | `worker` 100 % | 14 días | — |

> Las rutas de **O6** (credenciales) avanzan más despacio: `canary` 1 % durante ≥ 3 días hábiles antes de subir, con monitoreo específico de intentos fallidos, bloqueos y tiempos de login.

### D-3.4 Ejemplos de forma (a verificar antes de usar)

```powershell
# Ver el modo actual de una ruta (ejemplo de la forma; ajustar binding/namespace reales)
wrangler kv key get "GET /api/v1/activos/:id" --binding ROUTE_OWNERSHIP --remote

# Pasar a shadow (solo GET)
wrangler kv key put "GET /api/v1/activos/:id" '{"owner":"assets","mode":"shadow","chg":"CHG-00NN"}' --binding ROUTE_OWNERSHIP --remote

# Reversión inmediata
wrangler kv key put "GET /api/v1/activos/:id" '{"owner":"assets","mode":"nest","chg":"CHG-00NN"}' --binding ROUTE_OWNERSHIP --remote
```

En la práctica se usa `node scripts/cloud/ruta-modo.mjs <ruta> <modo>` (M1-05), que añade las validaciones de D-2.4 y escribe el registro de modos.

> KV es eventualmente consistente: un cambio puede tardar hasta decenas de segundos en propagarse a todos los *colos*. Es aceptable para reversión, pero el procedimiento de incidentes (D-7) contempla un **interruptor global** adicional (variable de entorno `FORCE_NEST=1` del Gateway, que requiere *deploy*), para el caso de que KV no se propague.

## D-4 Reglas de oro durante la convivencia

1. **Una sola base, dos backends.** Ninguna migración destructiva (P8). Toda migración se ejecuta primero en la rama de paridad y se verifica con las suites de **ambos** backends.
2. **Congelación funcional de Nest** en el módulo de la ola vigente: solo parches de seguridad. Si hay que cambiar una regla de negocio, se cambia en el **núcleo compartido**, que sirve a ambos.
3. **No mover dos rutas relacionadas a la vez** (por ejemplo, `POST /traslados/solicitar` y `PATCH /traslados/:id/aprobar` en la misma ventana).
4. **Sin cambios de modo** durante: cierre de semestre académico crítico, importaciones masivas programadas y ventanas de mantenimiento de Neon.
5. **Nunca** replicar métodos mutantes en `shadow`.
6. **Un cambio, una variable:** no combinar cambio de modo con *deploy* de código.

## D-5 Reversión

### D-5.1 Reversión de tráfico (≤ 1 minuto, objetivo de ensayo)

1. Poner la ruta en `nest` (`ruta-modo.mjs <ruta> nest`).
2. Verificar con `X-Served-By: nest` en una petición de prueba (con cookie de sesión de prueba).
3. Confirmar caída de peticiones al Worker y normalización de 5xx/latencia en el panel.
4. Registrar en `registro-modos.md` y abrir incidencia si hubo impacto (D-7).

### D-5.2 Reversión de código

`wrangler rollback` (o desplegar la versión previa) del Worker afectado. Mientras tanto, el modo `nest` protege a los usuarios.

### D-5.3 Reversión de datos

Con una sola base y migraciones aditivas, **no hay divergencia de datos** entre backends. Si una escritura del Worker dejó datos incorrectos, se trata como incidente de datos: se identifica el rango con `X-Served-By`/auditoría, se corrige con una migración de datos revisada y se documenta. No existe un «deshacer» automático: por eso las escrituras exigen C-2 y el *canary* gradual.

### D-5.4 Ensayo obligatorio

Antes de pasar a producción una ola, se ensaya **en staging** la reversión de al menos una ruta de cada tipo (lectura, escritura, binario, credencial), midiendo el tiempo hasta que el 100 % del tráfico vuelve a Nest. El resultado se archiva en la evidencia de la ola.

## D-6 Observabilidad y alertas

**Señales por ruta y por modo:** conteo, p50/p95/p99, ratio 4xx/5xx, `paridad_diff_total`, tasa de *fallback* (`X-Strangler-Unhandled`), *cold start* del Container, tiempo de Hyperdrive, profundidad de Queue y *dead-letter*, uso de CPU/memoria del Worker.

| Alerta | Umbral inicial (a calibrar con M0-07) | Acción |
| :-- | :-- | :-- |
| 5xx de una ruta en `canary` | > línea base + tolerancia durante 5 min | Reversión automática o inmediata (D-5.1) |
| p95 de una ruta | > presupuesto D-MIG-06 durante 10 min | Pausar subida; investigar |
| `paridad_diff_total` en `shadow` | > 0 | Detener avance; analizar la diferencia |
| Fallo de aislamiento C-4 en cualquier entorno | Cualquiera | **SEV1**: todas las rutas a `nest` |
| Tasa de *fallback* en `worker` | > 0 sostenido | Revisar ruta no implementada o propiedad mal declarada |
| Profundidad de Queue / mensajes muertos | Crece de forma sostenida | Revisar consumidores e idempotencia |
| Errores de Hyperdrive/Neon | Aumento súbito | Evaluar `FORCE_NEST` |

Los umbrales son **valores iniciales de diseño**; se fijan con datos en M0-07 y se aprueban en D-MIG-06.

## D-7 Incidentes

| Severidad | Definición | Respuesta |
| :-- | :-- | :-- |
| **SEV1** | Sospecha o confirmación de fuga entre tenants/laboratorios; pérdida o corrupción de datos; imposibilidad generalizada de iniciar sesión | Todas las rutas migradas → `nest` (y `FORCE_NEST=1` si KV no responde); congelar cambios; notificar al líder de inmediato; preservar evidencia; análisis posterior obligatorio |
| **SEV2** | Una ruta o módulo con error o latencia fuera de presupuesto sostenido | Esa ruta/módulo → `nest`; abrir investigación |
| **SEV3** | Degradación leve o diferencia en `shadow` sin impacto de usuario | Detener avance; corregir en la siguiente ventana |

**Pasos comunes:** (1) contener (reversión), (2) comunicar (líder, responsables de módulo), (3) recolectar evidencia (cabeceras `X-Served-By`, `X-Correlation-Id`, registros, métricas, versión desplegada), (4) corregir, (5) volver a pasar C-1…C-4 de la ruta, (6) reanudar desde `shadow`/`canary` 1 %, (7) análisis posterior sin culpables en ≤ 5 días hábiles, registrado en el CHG.

### Casos específicos

| Caso | Primeras acciones |
| :-- | :-- |
| Usuarios deslogueados tras cambio | Revisar compatibilidad de `StoredSessionRecord`/cookie/CSRF (R-12); volver a `nest` |
| Respuestas distintas entre Nest y Worker | Cotejar con el expediente C-2; detener; corregir el núcleo (que sirve a ambos) |
| Duplicados de evento/correo | Revisar `idempotencia_operaciones` y `ack` por mensaje; pausar consumidor |
| Importación bloqueada o con memoria agotada | Pasar la ruta a `nest`; revisar Workflow y *streaming* |
| KV no propaga | Aplicar `FORCE_NEST=1` y desplegar el Gateway; investigar |
| Container en frío > presupuesto | Medir y, si procede, calentar (cron) o revisar tamaño de imagen; documentar para CD-1/CD-2 |

## D-8 Plantilla de expediente de evidencia por endpoint

Archivo: `docs/architecture/cloud-evolution/evidencias/<ola>/<METODO>-<ruta-normalizada>.md`

```markdown
# Evidencia — <MÉTODO> /api/v1/<ruta>
- Ola: O? · Módulo: M? · Complejidad: S/M/L/XL · CHG: CHG-00NN
- Responsable: <rol> · Revisor: <rol> · Fecha de cierre: AAAA-MM-DD

| Criterio de la Definición de Migrado | Resultado | Enlace |
| :-- | :-: | :-- |
| 1 Núcleo compartido | ✅/❌ | PR/commit |
| 2 Contrato OpenAPI | ✅/❌ | corrida CI |
| 3 Diferencial Worker↔Nest | ✅/❌ | informe |
| 4 Autorización (7 actores) | ✅/❌ | informe |
| 5 Aislamiento multi-tenant/alcance | ✅/❌ | informe |
| 6 Outbox + idempotencia | ✅/❌/N/A | informe |
| 7 Shadow / canary | ✅/❌ | panel |
| 8 Rendimiento vs línea base | ✅/❌ | k6/panel |
| 9 Observabilidad | ✅/❌ | panel |
| 10 Reversión ensayada | ✅/❌ | registro |
| 11 Documentación actualizada | ✅/❌ | diff |

## Métricas antes/después
| | Nest | Worker |
| p50 / p95 / p99 | | |
| Errores 5xx | | |
## Notas y desviaciones aprobadas
```

## D-9 Retiro de NestJS y Redis (M8)

**Precondiciones (todas):**

1. Los 169 endpoints (o los vigentes tras D-MIG-08) en estado **Migrado** con expediente.
2. `fallback_total` = 0 de negocio durante **14 días** consecutivos, incluyendo al menos un ciclo académico representativo de uso.
3. Ensayo de reversión completo (D-5.4) con **Container y Redis aún disponibles**.
4. `verify-cutover-readiness.mjs` reescrito (M8-03) y en verde: exige evidencia, no existencia de archivos.
5. Aprobación escrita del líder en el CHG de cierre.

**Secuencia:**

| Paso | Acción | Reversible |
| :-: | :-- | :-: |
| 1 | Congelar NestJS (etiqueta `nest-final`) | Sí |
| 2 | Retirar `ORIGIN_API_SERVICE` del Gateway **en staging** y observar 7 días | Sí |
| 3 | Idem en producción (si autorizado) | Sí (rebinding) |
| 4 | Apagar el Container (sin borrar) durante 14 días | Sí |
| 5 | Apagar Redis (sin borrar) durante 14 días | Sí |
| 6 | Borrar Container, Redis y secretos asociados; retirar `apps/api` o dejarlo como adaptador local (D-MIG-05) | **No** (salvo restaurar desde Git y reaprovisionar) |
| 7 | Actualizar ADR-006/ADR-002 y la documentación (plan §18) | — |

**Reversión de emergencia tras el retiro:** `docker-compose.cloud-cutover.yml` documenta la topología sin NestJS; el modo de vuelta es redeploy de `apps/api` desde la etiqueta `nest-final` en Cloudflare Containers o en el Compose local, y `ORIGIN_API_*` apuntando a él (según ADR-004 *Reversión*).

## D-10 Comunicación

| Evento | Aviso a |
| :-- | :-- |
| Cambio de modo en staging | Canal del equipo (sin aprobación adicional si está en el calendario) |
| Cambio de modo en producción | Líder (previo y posterior) |
| SEV1/SEV2 | Líder de inmediato; responsables de módulo afectados |
| Cierre de ola | CHG con evidencias; resumen en `docs/CHANGELOG_INTERNO.md` |

## D-11 Calendario operativo recomendado

- Ventanas de cambio: lunes a jueves en horario laboral (para tener a las personas disponibles).
- Congelación: cierre de semestre, exámenes y fechas de licenciamiento/acreditación (SUNEDU/ICACIT) en que se generen dossiers.
- Una ola nunca se inicia con otra sin cerrar su compuerta.
