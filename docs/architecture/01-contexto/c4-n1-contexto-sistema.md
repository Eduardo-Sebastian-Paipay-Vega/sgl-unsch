# C4 nivel 1 · Contexto del sistema SGL-UNSCH

![C4 nivel 1 · Contexto del sistema SGL-UNSCH](c4-n1-contexto-sistema.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`c4-n1-contexto-sistema.drawio`](c4-n1-contexto-sistema.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`c4-n1-contexto-sistema.svg`](c4-n1-contexto-sistema.svg) |
| Imagen (2×) | [`c4-n1-contexto-sistema.png`](../07-exportaciones/c4-n1-contexto-sistema.png) |
| Nivel de abstracción | C4 · Nivel 1 (contexto). Sin detalle de contenedores ni tecnologías internas. |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Mostrar SGL-UNSCH como una caja negra: quién lo usa (los seis roles del catálogo cerrado y el reportante anónimo por QR) y con qué sistemas externos se relaciona. Sirve para presentar el alcance a OTIC, Control Patrimonial y evaluadores.

## Tecnologías representadas

- Personas: `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE` y reportante anónimo (QR público, P-02 (b)).
- Sistemas externos: Cloudflare Turnstile, correo institucional `@unsch.edu.pe` (auto-registro JIT), dispositivos de telemetría e IoT ambiental (token de ingesta), sistema académico (sincronización RF-077), base Neon PostgreSQL.

## Estado de verificación

- **Implementado y verificado:** los seis roles y el reportante QR (`matriz-rol-operacion.md`, guards de la API); Turnstile en el login; ingesta con `X-Telemetry-Token`.
- **Implementado parcialmente:** sincronización académica RF-077: el endpoint existe pero solo cuenta registros y no persiste nada.
- **Configurado, no verificado:** la plataforma Cloudflare + Neon (la aplicación aún no está publicada).

## Relación con el código

Cada persona corresponde a un rol de `packages/contracts/src` y a las reglas de `DynamicRbacGuard`. Las flechas hacia sistemas externos corresponden a clientes concretos: `TurnstileVerifier` (identity), ingestas de telemetría (RF-056) e IoT (RF-089) y `integracion/academica/sincronizar` (RF-077).

## Fuentes consultadas

`AGENTS.md` §1, `docs/plan/PLAN_MAESTRO.md`, `docs/requirements/matriz-rol-operacion.md`, `apps/api/src/modules/identity/`, controladores `@MachineAuth` (`identity/presentation/integracion.controller.ts`, `assets/presentation/operaciones-activos.controller.ts`, `analytics/presentation/analytics-r2.controller.ts`), ADR-004.
