// Funciones puras de la medición T-04/T-05 (docs/deployment/produccion-errores-y-mejoras.md §3.1).

/** Percentil por rango más cercano. */
export function percentil(valores, p) {
  if (!valores.length) return null;
  const orden = [...valores].sort((a, b) => a - b);
  const rango = Math.ceil((p / 100) * orden.length);
  return orden[Math.min(orden.length, Math.max(1, rango)) - 1];
}

export function resumir(valores) {
  const redondear = (n) => (n === null ? null : Math.round(n * 10) / 10);
  return {
    n: valores.length,
    p50: redondear(percentil(valores, 50)),
    p95: redondear(percentil(valores, 95)),
    max: redondear(valores.length ? Math.max(...valores) : null)
  };
}

/** Criterios sugeridos en §3.1. Devuelve una lectura, no una decisión: el costo lo decide el líder. */
export function evaluar({ calientes, frio, metricas }) {
  const t04 = [];
  const p95 = calientes.p95;
  if (p95 !== null && p95 > 1500) t04.push(`p95 en caliente ${p95} ms supera 1500 ms: candidato a subir a standard (confirmar con >= 10 usuarios simultaneos).`);
  else if (p95 !== null) t04.push(`p95 en caliente ${p95} ms dentro del umbral de 1500 ms: mantener basic si el calentamiento lo mantiene vivo.`);
  if (metricas?.uptimeSeconds !== undefined && metricas.uptimeSeconds < 300) t04.push(`El proceso lleva solo ${metricas.uptimeSeconds} s en marcha: hubo un arranque en frio reciente.`);
  if (metricas?.requests?.errors5xx > 0) t04.push(`${metricas.requests.errors5xx} respuestas 5xx desde el arranque del proceso.`);
  if (metricas?.memory?.rssMb > 800) t04.push(`RSS ${metricas.memory.rssMb} MB sobre 800 MB de 1 GiB: riesgo de reinicio por memoria.`);

  const t05 = [];
  if (frio !== null && calientes.p50 !== null) {
    const extra = Math.round((frio - calientes.p50) * 10) / 10;
    t05.push(`Primera consulta tras inactividad ${frio} ms frente a p50 caliente ${calientes.p50} ms (extra ${extra} ms).`);
    if (extra > 1500) t05.push('El extra supera ~1,5 s: la suspension de Neon se nota; evaluar plan con computo siempre activo.');
  }
  if (metricas?.dbPool?.waiting > 0) t05.push(`${metricas.dbPool.waiting} consultas esperando conexion del pool (max ${metricas.dbPool.max}).`);
  return { t04, t05 };
}
