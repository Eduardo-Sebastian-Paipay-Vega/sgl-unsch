# C4 nivel 3 · Componentes de la API NestJS

![C4 nivel 3 · Componentes de la API NestJS](c4-n3-componentes-api-nestjs.svg)

| Campo | Valor |
| :--- | :--- |
| Archivo editable | [`c4-n3-componentes-api-nestjs.drawio`](c4-n3-componentes-api-nestjs.drawio) (abrir con draw.io / diagrams.net) |
| Vectorial | [`c4-n3-componentes-api-nestjs.svg`](c4-n3-componentes-api-nestjs.svg) |
| Imagen (2×) | [`c4-n3-componentes-api-nestjs.png`](../07-exportaciones/c4-n3-componentes-api-nestjs.png) |
| Nivel de abstracción | C4 · Nivel 3 (componentes) del contenedor `apps/api`. |
| Versión y fecha | 1.0 · 2026-12-10 |
| Clasificación | Uso interno |

## Objetivo

Abrir el contenedor *API NestJS* y mostrar la cadena transversal de cada petición, los seis módulos de dominio con sus capas (controlador, servicio, dominio, repositorio Kysely) y la infraestructura compartida.

## Tecnologías representadas

NestJS 10, Kysely + `pg`, ioredis, pino, zod, helmet, `@nestjs/throttler`.

## Estado de verificación

- **Implementado y verificado:** orden de guards e interceptores (`ThrottlerGuard → SessionAuthGuard → CsrfGuard → DynamicRbacGuard → TenantContextInterceptor`), módulos con repositorios Kysely reales y dependencias entre módulos leídas de sus `imports`.
- **Implementado parcialmente:** RF-077 (`integracion/academica/sincronizar`) es un esqueleto que no persiste.

## Relación con el código

Las flechas horizontales entre módulos son `imports` de NestJS: `support` y `academic` usan `assets`; los cinco módulos de dominio usan `integrity` (bitácora, idempotencia y outbox). `health` no depende de ningún módulo.

## Fuentes consultadas

`apps/api/src/app.module.ts`, `apps/api/src/app.setup.ts`, `apps/api/src/common/**`, `apps/api/src/modules/*/` (`*.module.ts`, controladores, servicios, repositorios), `apps/api/src/infrastructure/**`.

## Limitaciones y notas

`AGENTS.md` §1 todavía describe la API como esqueleto con `NotImplementedException`; el código ya no contiene ninguna en `modules/`.
