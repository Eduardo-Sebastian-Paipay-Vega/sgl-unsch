import http from 'k6/http';
import { check } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3001';
const ASSET_ID = __ENV.ASSET_ID || '50000000-0000-4000-8000-000000000001';
const QR_TOKEN = __ENV.QR_TOKEN || 'qr-unsch-demo-token-001';

/**
 * Escenario de picos (inicio de semestre) y concurrencia SQL optimista (`If-Match`).
 */
export const options = {
  scenarios: {
    qr_spike: {
      executor: 'ramping-vus',
      startVUs: 10,
      stages: [
        { duration: '20s', target: 250 },
        { duration: '30s', target: 250 },
        { duration: '10s', target: 0 }
      ],
      exec: 'qrSpike'
    },
    if_match_race: {
      executor: 'per-vu-iterations',
      vus: 20,
      iterations: 1,
      exec: 'optimisticRace'
    }
  },
  thresholds: {
    http_req_failed: ['rate<0.01']
  }
};

export function qrSpike() {
  const res = http.get(`${BASE_URL}/api/v1/public/activos/qr/${QR_TOKEN}`);
  check(res, { 'no 5xx on spike': (r) => r.status < 500 });
}

export function optimisticRace() {
  if (!__ENV.SESSION_COOKIE || !__ENV.CSRF_TOKEN) return;
  const ifMatch = __ENV.IF_MATCH || '"1"';
  const res = http.patch(
    `${BASE_URL}/api/v1/activos/${ASSET_ID}/estado`,
    JSON.stringify({ eje: 'condicion_tecnica', valor: 'EN_MANTENIMIENTO', motivo: 'Prueba concurrencia k6' }),
    {
      headers: {
        'Content-Type': 'application/json',
        Cookie: __ENV.SESSION_COOKIE,
        'X-CSRF-Token': __ENV.CSRF_TOKEN,
        'If-Match': ifMatch
      }
    }
  );
  check(res, {
    'winner 200 or conflict 409/412': (r) => r.status === 200 || r.status === 409 || r.status === 412
  });
}
