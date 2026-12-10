# Suite E2E Playwright (`F5-01`)

Pruebas de regresión end-to-end sobre navegador real para los 7 flujos críticos de SGL-UNSCH (`RF-001`, `RF-002`, `RF-041`, `RF-047`, `RF-059`, `RF-069`, `RF-083`, `RF-087`).

## Ejecución en Staging / Local con entorno vivo

1. Instalar Playwright en el agente de CI/staging (fuera del lockfile del monorepo si se ejecuta en runner dedicado):
   ```bash
   npx playwright install chromium
   ```
2. Levantar PostgreSQL, Redis, API (`:3001`) y Web (`:3000`).
3. Ejecutar la suite:
   ```bash
   E2E_BASE_URL=http://localhost:3000 npx playwright test -c tests/e2e/playwright.config.mjs
   ```
