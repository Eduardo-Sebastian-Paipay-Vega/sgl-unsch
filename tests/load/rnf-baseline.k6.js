import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const QR_TOKEN = __ENV.QR_TOKEN || 'qr-unsch-demo-token-001';

/**
 * Escenario base de capacidad RNF-REN-09: 100 usuarios simultáneos.
 * Verifica umbrales RNF-REN-01..06 y disponibilidad (< 0.1% errores 5xx).
 */
export const options = {
  scenarios: {
    base_100_users: {
      executor: 'constant-vus',
      vus: 100,
      duration: '2m'
    }
  },
  thresholds: {
    'http_req_duration{kind:write}': ['p(95)<500'], // RNF-REN-01
    'http_req_duration{kind:read}': ['p(95)<300'], // RNF-REN-02
    'http_req_duration{kind:list}': ['p(95)<2000'], // RNF-REN-03
    'http_req_duration{kind:cache}': ['p(95)<50'], // RNF-REN-04
    'http_req_duration{kind:health}': ['p(99)<200'], // RNF-REN-05
    'http_req_waiting{kind:export}': ['p(95)<1000'], // RNF-REN-06 (TTFB)
    http_req_failed: ['rate<0.001']
  }
};

export default function () {
  const health = http.get(`${BASE_URL}/health/live`, { tags: { kind: 'health' } });
  check(health, { 'health 200': (r) => r.status === 200 });

  const qr = http.get(`${BASE_URL}/api/v1/public/activos/qr/${QR_TOKEN}`, { tags: { kind: 'read' } });
  check(qr, { 'qr 200/404': (r) => r.status === 200 || r.status === 404 });

  if (__ENV.SESSION_COOKIE) {
    const headers = { Cookie: __ENV.SESSION_COOKIE };
    const cats = http.get(`${BASE_URL}/api/v1/catalogos/categorias`, { headers, tags: { kind: 'cache' } });
    check(cats, { 'catalogs ok': (r) => r.status === 200 });

    const list = http.get(`${BASE_URL}/api/v1/activos?page=1&pageSize=20`, { headers, tags: { kind: 'list' } });
    check(list, { 'list ok': (r) => r.status === 200 });

    const exp = http.get(`${BASE_URL}/api/v1/exportacion/activos`, { headers, tags: { kind: 'export' } });
    check(exp, { 'export ok': (r) => r.status === 200 });
  }

  if (__ENV.TELEMETRY_TOKEN) {
    const tel = http.post(
      `${BASE_URL}/api/v1/telemetria/lecturas`,
      JSON.stringify({
        biosSerial: 'SN-K6-BENCH-001',
        sistemaOperativo: 'Ubuntu 24.04 LTS',
        hardwareSpecs: { cpu_uso_pct: 24, ram_uso_pct: 48, disco_usado_pct: 35, estado_energia: 'ENCENDIDO' },
        redSpecs: { hostname: 'pc-lab01-k6', ipv4: '10.10.1.25', tipo_conexion: 'ETHERNET', velocidad_mbps: 1000 }
      }),
      {
        headers: { 'Content-Type': 'application/json', 'X-Telemetry-Token': __ENV.TELEMETRY_TOKEN },
        tags: { kind: 'write' }
      }
    );
    check(tel, { 'telemetry 201/202': (r) => r.status === 201 || r.status === 202 });
  }

  sleep(1);
}
