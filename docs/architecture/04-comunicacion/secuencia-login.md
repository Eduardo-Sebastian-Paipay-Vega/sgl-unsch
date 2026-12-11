# Secuencia · Inicio de sesión institucional (RF-001)

![Secuencia · Inicio de sesión institucional (RF-001)](secuencia-login.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`secuencia-login.drawio`](secuencia-login.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`secuencia-login.svg`](secuencia-login.svg) |
| Imagen (2×) | [`secuencia-login.png`](../07-exportaciones/secuencia-login.png) |
| Nivel de abstracción | Diagrama de secuencia (dinámico). |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Describir paso a paso `POST /api/v1/auth/login` en la topología Cloudflare, con Turnstile, bloqueo por intentos, sesión y cookies.

## Tecnologías representadas

Next.js (OpenNext), Edge Gateway, Worker identity, NestJS (`AuthController`, `AuthService`, `TurnstileVerifier`, `SessionStore`), Turnstile Siteverify, `SessionDO` o Redis, PostgreSQL.

## Estado de verificación

- **Implementado y verificado (código):** pasos 7–23 en la API (constantes: 5 intentos, bloqueo de 900 s, inactividad de 1800 s, vida máxima de 3600 s; `sid` de 32 bytes; scrypt).
- **Implementado, no desplegado:** pasos 3–6; el Worker identity responde 404 con `X-Strangler-Unhandled` para `/auth/login` y el Gateway reenvía al Container.

## Relación con el código

Cada mensaje numerado corresponde a una llamada en esos archivos. El recuadro *opt* resume la rama de error: termina la secuencia con 401 o 429.

## Fuentes consultadas

`apps/api/src/modules/identity/presentation/auth.controller.ts`, `.../application/auth.service.ts`, `.../infrastructure/turnstile-verifier.service.ts`, `apps/api/src/infrastructure/session/session-store.service.ts`, `apps/api/src/common/http/cookies.ts`, `infra/cloudflare/edge-gateway/src/index.ts`, `infra/cloudflare/workers/identity/src/index.ts`, `apps/web/src/modules/identity/screens/LoginScreen.tsx`.

## Limitaciones y notas

En desarrollo local la web llama a la API directamente: los pasos 3–6 no ocurren.
