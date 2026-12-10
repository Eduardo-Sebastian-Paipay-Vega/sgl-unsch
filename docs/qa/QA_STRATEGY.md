# Estrategia de Calidad y Pruebas (Engineering QA) — SGL-UNSCH

- **Fecha:** 2026-11-30
- **Runners confirmados en el monorepo:**
  - **Backend (`apps/api/package.json`):** Jest `^29.7.0` + `ts-jest ^29.4.15` + `Supertest ^7.3.2` (meta de cobertura mínima del **70 %** con `pnpm test:cov`, `AGENTS.md` §3).
  - **Frontend (`apps/web/package.json`):** Vitest `^3.2.7` + `@testing-library/react ^16.3.3` + `@testing-library/jest-dom ^6.9.1` + `jsdom ^25.0.1`.
- **Línea base detectada (`autopilot qa escanear`):** `21` archivos de pruebas unitarias (`0` integración, `0` E2E), `0` hallazgos `QA-001..QA-006`.
- **Scripts de verificación del monorepo (`package.json`):** `pnpm test`, `pnpm test:cov`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm check:requirements`, `pnpm db:migrate:check`.

---

## 1. Pirámide de Pruebas Obligatoria

1. **Unitarias:** Invariantes de dominio, máquinas de estado (`modelos-estado.md`), validadores y utilidades UI (`Jest` en `apps/api`, `Vitest` en `apps/web`).
2. **Integración:** Casos de uso + PostgreSQL 16 (Kysely) / Redis 7 reales, transacciones atómicas, auditoría WORM (`auditoria_eventos`), idempotencia (`Idempotency-Key`), locking optimista (`412`/`409`) y RBAC por ámbito (`ambitos_usuario`).
3. **Contrato:** Payloads, encabezados y códigos HTTP (`200/201/400/401/403/404/409/410/412/422/429/500/503`) contra [`docs/arquitectura/routes-map.json`](../arquitectura/routes-map.json) y RFC 9457 (`ProblemDetails`).
4. **E2E:** Flujos críticos completos (login `sgl_sid` + CSRF, ficha pública QR `/qr/[codigo]`, alta/traslado de activos, FSM de incidencias, pantallas de estado del sistema).
5. **Trazabilidad:** Todo criterio de aceptación debe mapearse a las 89 fichas RF v2.0 (secciones Gherkin `CA-*` en [`docs/fase de rfh/fichas_rf/`](../fase%20de%20rfh/fichas_rf/)) y a [`docs/arquitectura/routes-map.json`](../arquitectura/routes-map.json).

---

## 2. Regla Verification-Before-Completion y Compuertas

- Ningún cambio `C2–C4` se cierra sin ejecutar:
  - `pnpm test` (`pnpm test:cov` en backend)
  - `pnpm typecheck` · `pnpm lint` · `pnpm build`
  - `autopilot qa auditar --strict` (bloquea `.only`, tests sin aserciones o aserciones tautológicas `expect(true).toBe(true)`)
  - `autopilot escanear --strict` (`/mock-free-audit`)
  - `autopilot seguridad auditar --strict` (`/appsec-engineering`)
  - `autopilot pt gate`
- Adjuntar salida real de pruebas en el PR y en la ficha `CHG-XXXX` (`.change-management/changes/`), usando la plantilla [`qa-report.template.md`](qa-report.template.md).
