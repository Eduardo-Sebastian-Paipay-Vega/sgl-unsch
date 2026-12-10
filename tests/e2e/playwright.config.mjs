/**
 * Configuración Playwright para la suite de regresión E2E en navegador real (`F5-01`).
 * Ejecutar en staging/local tras instalar Playwright:
 *   npx playwright test -c tests/e2e/playwright.config.mjs
 */
const baseURL = process.env.E2E_BASE_URL || 'http://localhost:3000';

export default {
  testDir: '.',
  testMatch: ['**/*.e2e.mjs'],
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'desktop-chromium', use: { browserName: 'chromium', viewport: { width: 1366, height: 768 } } },
    { name: 'mobile-qr-kiosk', use: { browserName: 'chromium', viewport: { width: 390, height: 844 } } }
  ]
};
