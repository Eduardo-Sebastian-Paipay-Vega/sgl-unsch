# Diagrama de Secuencia — Enrutamiento `ROUTE_OWNERSHIP`, Modo `shadow` y `RouteBreaker`

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** C4 / Tráfico Edge y Paridad (`ADR-006`)  
**Audiencia:** Arquitectos, SRE, QA, Desarrolladores Backend  
**Artefactos:** [`secuencia-enrutamiento-shadow-paridad.drawio`](secuencia-enrutamiento-shadow-paridad.drawio) · [`secuencia-enrutamiento-shadow-paridad.svg`](secuencia-enrutamiento-shadow-paridad.svg) · [`secuencia-enrutamiento-shadow-paridad.png`](../07-exportaciones/secuencia-enrutamiento-shadow-paridad.png)

## 1. Estrategia de Corte Seguro (`CHG-0013`)

Para migrar los `169` endpoints de `apps/api` hacia los Workers de dominio sin interrupciones ni regresiones de contrato, `edge-gateway` implementa una máquina de cuatro estados gobernada en **Workers KV (`ROUTE_OWNERSHIP`)** (desactivada por defecto salvo `ROUTE_OWNERSHIP_ENABLED=1`):

1. **`nest` (defecto actual):** todas las rutas se proxean a `sgl-unsch-api-container`.
2. **`shadow`:** el cliente recibe la respuesta íntegra de NestJS mientras `ctx.waitUntil()` ejecuta la petición equivalente contra el Worker de dominio (`integrity-worker`, etc.). `diff-normalizer.ts` excluye `VOLATILE_FIELDS` (`timestamp`, `correlationId`, `fechaGeneracion`, `uptimeSeconds`, `generadoEn`) y `VOLATILE_HEADERS`, calcula hashes FNV-1a de 32 bits (`shortHash`) sin registrar valores sensibles y reporta discrepancias a **Workers Analytics Engine**.
3. **`canary` (0–100 %):** deriva un porcentaje determinista hacia el Worker de dominio.
4. **`worker`:** corte al 100 % sobre el Worker de dominio con `RouteBreaker` automático hacia `nest` ante ráfagas `5xx`.
