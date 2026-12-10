/**
 * Comparador visual referencia vs. resultado.
 * Uso: SHARP=<ruta sharp> node docs/visual/compare.cjs <ref.png> <res.png> <prefijo-salida> <secciones.json>
 * - Si el ancho difiere (barra de scroll recortada en capturas fullPage), rellena a la derecha
 *   con el color de fondo en lugar de escalar: el render ya es 1:1.
 * - Por sección: genera imagen lado a lado y calcula
 *   * MAE: error absoluto medio por canal (0-255) en escala de grises 1/4.
 *   * diff%: % de píxeles con diferencia de luminancia > 32.
 * La métrica de píxeles NO mide calidad visual: contenido/marca difieren a propósito.
 */
const sharp = require(process.env.SHARP);
const fs = require('fs');
const [, , refP, resP, out, secP] = process.argv;
const sections = JSON.parse(fs.readFileSync(secP, 'utf8'));
(async () => {
  const rm = await sharp(refP).metadata();
  const resMeta = await sharp(resP).metadata();
  const resBuf = resMeta.width === rm.width
    ? await sharp(resP).png().toBuffer()
    : resMeta.width < rm.width
      ? await sharp(resP).extend({ right: rm.width - resMeta.width, background: '#f5f5f5' }).png().toBuffer()
      : await sharp(resP).extract({ left: 0, top: 0, width: rm.width, height: resMeta.height }).png().toBuffer();
  const sm = await sharp(resBuf).metadata();
  const report = [];
  for (const s of sections) {
    const h = Math.min(s.h, rm.height - s.y, sm.height - s.y);
    if (h <= 0) continue;
    const a = await sharp(refP).extract({ left: 0, top: s.y, width: rm.width, height: h }).png().toBuffer();
    const b = await sharp(resBuf).extract({ left: 0, top: s.y, width: rm.width, height: h }).png().toBuffer();
    const small = async (buf) => sharp(buf).resize({ width: Math.round(rm.width / 4) }).greyscale().raw().toBuffer({ resolveWithObject: true });
    const A = await small(a), B = await small(b);
    let sum = 0, cnt = 0;
    for (let i = 0; i < A.data.length; i++) { const d = Math.abs(A.data[i] - B.data[i]); sum += d; if (d > 32) cnt++; }
    const mae = +(sum / A.data.length).toFixed(2), diff = +((cnt / A.data.length) * 100).toFixed(1);
    const gap = 16, W = rm.width * 2 + gap;
    const side = await sharp({ create: { width: W, height: h, channels: 3, background: '#ff00ff' } })
      .composite([{ input: a, left: 0, top: 0 }, { input: b, left: rm.width + gap, top: 0 }]).png().toBuffer();
    await sharp(side).resize({ width: Math.min(W, 1800) }).png().toFile(`${out}-${s.name}.png`);
    report.push({ section: s.name, y: s.y, h, mae, diffPct: diff });
  }
  console.log(JSON.stringify(report, null, 1));
})();
