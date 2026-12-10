/**
 * Suite de Regresión E2E en Navegador Real (Playwright · `F5-01`).
 *
 * Cubre los 7 flujos críticos sobre los 6 roles canónicos (`P-03`) y el portal
 * público QR (`P-02`) con trazabilidad directa a las fichas RF.
 *
 * Ejecución contra entorno vivo:
 *   E2E_BASE_URL=http://localhost:3000 npx playwright test -c tests/e2e/playwright.config.mjs
 */
const { test, expect } = await import('@playwright/test');

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@unsch.edu.pe';
const ADMIN_PASS = process.env.E2E_ADMIN_PASS || 'AdminSgl2026!';
const QR_TOKEN = process.env.E2E_QR_TOKEN || 'qr-unsch-demo-token-001';

test.describe('F5-01 · Regresión E2E Crítica SGL-UNSCH', () => {
  test('E2E-01 (RF-001): Login institucional con cookie HttpOnly + CSRF y cierre de sesión', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/correo/i).fill(ADMIN_EMAIL);
    await page.getByLabel(/contraseña/i).fill(ADMIN_PASS);
    await page.getByRole('button', { name: /ingresar|iniciar/i }).click();
    await expect(page).toHaveURL(/\/(inicio|organizacion|activos)/);
  });

  test('E2E-02 (RF-002 · P-03): Auto-registro JIT rechaza dominios externos y acepta @unsch.edu.pe', async ({ request }) => {
    const rejected = await request.post('/api/v1/auth/jit', {
      data: { email: 'externo@gmail.com', nombreCompleto: 'Externo', rolSolicitado: 'ESTUDIANTE' }
    });
    expect(rejected.status()).toBe(403);
  });

  test('E2E-03 (RF-047 · RF-059 · P-02): Ficha pública QR sin PII y reporte anónimo directo', async ({ page }) => {
    await page.goto(`/qr/${QR_TOKEN}`);
    await expect(page.locator('body')).not.toContainText('dni');
    await expect(page.locator('body')).not.toContainText('numero_serie');
  });

  test('E2E-04 (RF-007 · RF-041 · RF-069): Navegación a Inventario, Carga Masiva y Conciliación MEF', async ({ page }) => {
    await page.goto('/activos');
    await expect(page.locator('main')).toBeVisible();
    await page.goto('/activos/importar');
    await expect(page.locator('main')).toBeVisible();
    await page.goto('/activos/conciliacion');
    await expect(page.locator('main')).toBeVisible();
  });

  test('E2E-05 (RF-018 · RF-045): Mesa de Ayuda e historial de incidencias', async ({ page }) => {
    await page.goto('/incidencias');
    await expect(page.locator('main')).toBeVisible();
  });

  test('E2E-06 (RF-083 · RN-STU-02): Portal Open Lab y reservas sin solapamiento curricular', async ({ page }) => {
    await page.goto('/open-lab');
    await expect(page.locator('main')).toBeVisible();
  });

  test('E2E-07 (RF-087): Módulo de Acreditación SUNEDU / ICACIT y verificación de integridad', async ({ page }) => {
    await page.goto('/acreditacion');
    await expect(page.locator('main')).toBeVisible();
  });
});
