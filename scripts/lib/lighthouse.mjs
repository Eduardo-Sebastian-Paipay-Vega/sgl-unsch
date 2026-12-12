// Funciones puras para resumir corridas de Lighthouse móvil (P8, PLAN_OPTIMIZACION_RENDIMIENTO.md).

export function mediana(valores) {
  const v = valores.filter((n) => typeof n === 'number' && Number.isFinite(n)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** Métricas de laboratorio que pide el plan: LCP, CLS, TBT (proxy de INP), FCP, SI y peso transferido. */
export function extraerMetricas(lhr) {
  const a = lhr?.audits ?? {};
  const num = (id) => (typeof a[id]?.numericValue === 'number' ? a[id].numericValue : null);
  return {
    puntaje: typeof lhr?.categories?.performance?.score === 'number' ? Math.round(lhr.categories.performance.score * 100) : null,
    lcpMs: num('largest-contentful-paint'),
    cls: num('cumulative-layout-shift'),
    tbtMs: num('total-blocking-time'),
    fcpMs: num('first-contentful-paint'),
    siMs: num('speed-index'),
    bytesTransferidos: num('total-byte-weight')
  };
}

export function resumirCorridas(corridas) {
  const claves = ['puntaje', 'lcpMs', 'cls', 'tbtMs', 'fcpMs', 'siMs', 'bytesTransferidos'];
  const mediana_ = Object.fromEntries(claves.map((k) => [k, mediana(corridas.map((c) => c[k]))]));
  return { corridas: corridas.length, mediana: mediana_ };
}

/** Umbrales «buenos» de Core Web Vitals (LCP 2,5 s, CLS 0,1; TBT 200 ms como proxy de INP). */
export function valorar(med) {
  const ok = (v, max) => (v === null ? 'sin dato' : v <= max ? 'bueno' : 'por mejorar');
  return { lcp: ok(med.lcpMs, 2500), cls: ok(med.cls, 0.1), tbt: ok(med.tbtMs, 200) };
}
