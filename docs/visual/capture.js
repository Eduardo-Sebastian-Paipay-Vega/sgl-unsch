// Captura de página completa del resultado en 1440/1024/768/390 con fuentes cargadas,
// scroll previo (dispara revelados) y animaciones estabilizadas.
// Ejecutar con browser_run_code_unsafe (filename). Cambia ROUND antes de cada ronda.
async (page) => {
  const ROUND = globalThis.__ROUND || 'r3';
  const URL = 'http://localhost:3100/';
  const out = {};
  for (const w of [1440, 1024, 768, 390]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 900 });
    await page.goto(URL, { waitUntil: 'networkidle' }).catch(() => {});
    // Oculta la barra de scroll para que el ancho útil sea igual al viewport (como la
    // captura fullPage de Chromium) y la altura medida coincida con la capturada.
    await page.addStyleTag({ content: 'html{scrollbar-width:none}html::-webkit-scrollbar{display:none}' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 80));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(900);
    await page.screenshot({ path: `docs/visual/result/res-${w}-full-${ROUND}.png`, fullPage: true, animations: 'disabled' });
    out[w] = await page.evaluate(() => ({
      docH: document.documentElement.scrollHeight,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth
    }));
  }
  return out;
}
