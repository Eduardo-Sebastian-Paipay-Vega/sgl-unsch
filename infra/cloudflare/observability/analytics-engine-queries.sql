-- Consultas de Cloudflare Analytics Engine para SGL-UNSCH (M1-08 / E0-06)
-- Dataset: sgl_unsch_edge_metrics_staging | sgl_unsch_edge_metrics_production
--
-- Mapeo de blobs / doubles emitidos por `withEdgeObservability` y `edge-gateway`:
--   blob1: serviceName ('edge-gateway')
--   blob2: method ('GET', 'POST', ...)
--   blob3: pathname literal
--   blob4: correlationId
--   blob5: routeKey ('GET /api/v1/integrity/audit-logs')
--   blob6: servedBy ('nest' | 'worker' | 'canary' | 'edge')
--   blob7: routeMode ('nest' | 'shadow' | 'canary' | 'worker')
--   double1: HTTP status
--   double2: durationMs
--   double3: is5xx (1 | 0)
--   double4: isFallback (1 | 0)
--   double5: is4xx (1 | 0)

-- 1. Latencia (p50, p95, p99), volumen, 4xx, 5xx y fallbacks por ruta y modo (última hora)
SELECT
  blob5 AS route_key,
  blob7 AS route_mode,
  blob6 AS served_by,
  COUNT() AS total_requests,
  quantileExactWeighted(0.50)(double2, _sample_interval) AS p50_ms,
  quantileExactWeighted(0.95)(double2, _sample_interval) AS p95_ms,
  quantileExactWeighted(0.99)(double2, _sample_interval) AS p99_ms,
  SUM(double5 * _sample_interval) AS errors_4xx,
  SUM(double3 * _sample_interval) AS errors_5xx,
  SUM(double4 * _sample_interval) AS fallbacks
FROM sgl_unsch_edge_metrics_production
WHERE blob1 = 'edge-gateway'
  AND timestamp >= NOW() - INTERVAL '1' HOUR
GROUP BY route_key, route_mode, served_by
ORDER BY errors_5xx DESC, p95_ms DESC;

-- 2. Eventos de fallback y diferencias en shadow (index1 = nombre de métrica)
SELECT
  index1 AS metric_name,
  blob1 AS route_key,
  blob2 AS detail,
  SUM(double1 * _sample_interval) AS total
FROM sgl_unsch_edge_metrics_production
WHERE index1 IN ('fallback_total', 'paridad_diff_total')
  AND timestamp >= NOW() - INTERVAL '24' HOUR
GROUP BY metric_name, route_key, detail
ORDER BY total DESC;
