# ADR-005: Despliegues automáticos Cloudflare por rama

**Estado:** ACEPTADO para preparar CI/CD el 10-dic-2026 por instrucción explícita del líder del proyecto (CHG-0005). La activación efectiva queda condicionada a completar los prerrequisitos del runbook.
**Decisores:** Líder de proyecto y arquitectura
**Relacionado:** ADR-004, CHG-0004, CHG-0005

## Contexto

El repositorio ya contiene Workers de dominio, Gateway, Workflows, API en Containers y frontend Next.js con OpenNext. CI valida cambios, pero no publica. La instrucción establece `dev` para staging y `main` para producción en `paipay.org`.

## Decisión

- `ci.yml` despliega en pushes a `dev` y `main` mediante jobs que dependen de todas las validaciones y llaman al workflow reutilizable `deploy-cloudflare.yml` (`workflow_call`; no `workflow_run`, que solo corre desde la rama por defecto).
- El hostname público del frontend es la variable `CF_WEB_HOSTNAME` de cada GitHub Environment (`staging.paipay.org` / `paipay.org`); no está fijado en código.
- `dev` publica recursos con sufijo `-staging`; `main` genera configuración separada con sufijo `-production` y conecta `paipay.org` al Worker OpenNext.
- Cada entorno usa Hyperdrive, KV, R2, Queue, secretos y Workers propios. Producción no reutiliza recursos de staging.
- Un script versionado valida variables obligatorias antes de publicar. Las credenciales se guardan en GitHub Environments, nunca en el repositorio.
- No hay push ni merge automático a `main`; producción se despliega tras el merge autorizado por GitFlow.

## Prerrequisitos operativos

Antes del primer despliegue se deben cargar secretos y variables de GitHub descritos en `docs/deployment/cloudflare-staging.md`, crear Hyperdrive y recursos aislados de ambos entornos, aplicar migraciones/semillas autorizadas y resolver D-CF-01 (Redis requerido por NestJS). `paipay.org` debe estar activo como zona Cloudflare de la cuenta. El workflow no aprovisiona bases de datos ni altera DNS de forma independiente.

## Consecuencias y reversión

El despliegue es repetible para código, pero no revierte datos ni configuración de recursos. Para volver atrás, se deshabilita el workflow o se revierte el cambio; se mantienen el dominio y los datos remotos. Antes de un rollback de Worker se revisan los límites de reversión de recursos conectados.
