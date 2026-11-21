// Mide cajas DOM de elementos equivalentes en referencia (ref) y resultado (res).
// Se ejecuta con browser_run_code_unsafe: async (page) => { ... } leyendo este archivo.
async (page) => {
  const pairs = {
    h1: ['.headline', 'h1'],
    subtitle: ['.subtitle', 'h1 + p'],
    cta1: ['.btn.mac', 'a[href="/login"][class*="btnBrand"]'],
    bigVideo: ['.hellomov', 'button[aria-label="Ver recorrido del tablero"]'],
    feat1H: ['.feat-h', 'article h2'],
    feat1Win: ['.feat-win', '[class*="featWin"]'],
    manWin: ['.manifesto', 'article[class*="manifesto"]'],
    marquee: ['.fb-marquee', '[class*="marquee_"]'],
    card1: ['.fb-card', 'figure[class*="card"]'],
    banner: ['.fb-banner', '[class*="banner_"]'],
    prTitle: ['.pr-title', '#pr-title'],
    toggle: ['.pr-toggle', '[role="radiogroup"]'],
    prCard1: ['.pr-card', 'article[class*="prCard"]'],
    builder: ['.pr-builder', '[class*="builder_"]'],
    faqTitle: ['.faq-title', '#faq-title'],
    faqItem1: ['.faq-item', 'li[class*="faqItem"]'],
    footLinks: ['.footer-links', 'nav[aria-label="Pie de página"]'],
    mark: ['.footer-mark', '[class*="mark_"]']
  };
  const out = {};
  for (const [name, url] of [['ref', 'https://www.heyclicky.com/'], ['res', 'http://localhost:3100/']]) {
    await page.goto(url, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(1500);
    out[name] = await page.evaluate((pairs) => {
      const idx = location.hostname.includes('heyclicky') ? 0 : 1;
      const r = {};
      for (const [k, sel] of Object.entries(pairs)) {
        const e = document.querySelector(sel[idx]);
        if (!e) { r[k] = null; continue; }
        const b = e.getBoundingClientRect();
        r[k] = [Math.round(b.x), Math.round(b.y + scrollY), Math.round(b.width), Math.round(b.height)];
      }
      r._docH = document.documentElement.scrollHeight;
      r._cw = document.documentElement.clientWidth;
      return r;
    }, pairs);
  }
  const rows = [];
  for (const k of Object.keys(pairs)) {
    const a = out.ref[k], b = out.res[k];
    if (!a || !b) { rows.push(`${k}: ref=${JSON.stringify(a)} res=${JSON.stringify(b)}`); continue; }
    const s = 1440 / out.res._cw; // normaliza el resultado a 1440 de ancho útil
    const nb = b.map((v) => Math.round(v * s));
    rows.push(`${k}: ref ${a.join(',')} | res(norm) ${nb.join(',')} | Δy ${nb[1] - a[1]} Δh ${nb[3] - a[3]} Δw ${nb[2] - a[2]}`);
  }
  rows.push(`docH ref ${out.ref._docH} res ${out.res._docH} (cw ${out.res._cw})`);
  return rows.join('\n');
}
