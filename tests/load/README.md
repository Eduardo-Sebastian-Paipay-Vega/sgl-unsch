# Suite de Pruebas de Carga y Resiliencia `k6` (`IMP-21`)

Pruebas diseñadas para certificar los umbrales de [`catalogo-rnf.md`](../../docs/requirements/catalogo-rnf.md) y [`SCALABILITY_PLAN.md`](../../docs/architecture/cloud-evolution/SCALABILITY_PLAN.md).

## Escenarios

1. **Línea base `100` usuarios (`RNF-REN-01..06`, `RNF-REN-09`):**
   ```bash
   k6 run -e BASE_URL=https://api.unsch.edu.pe tests/load/rnf-baseline.k6.js
   ```
2. **Picos y concurrencia SQL `If-Match`:**
   ```bash
   k6 run -e BASE_URL=https://api.unsch.edu.pe tests/load/concurrency-and-spike.k6.js
   ```
3. **WebSockets `50` clientes (`RNF-REN-07`, `p95 < 1 s`):**
   ```bash
   k6 run -e WS_BASE_URL=wss://edge.unsch.edu.pe tests/load/realtime-ws.k6.js
   ```
