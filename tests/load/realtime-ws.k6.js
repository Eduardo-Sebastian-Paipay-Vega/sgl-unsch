import ws from 'k6/ws';
import { check } from 'k6';
import { Trend } from 'k6/metrics';

const WS_BASE_URL = __ENV.WS_BASE_URL || 'ws://localhost:8787';
const LAB_ID = __ENV.LAB_ID || '20000000-0000-4000-8000-000000000001';
const wsPropagationMs = new Trend('ws_propagation_ms');

/**
 * Prueba WebSocket en LabRoomDO: 50 clientes simultáneos (RNF-REN-07: p95 <= 1 s).
 */
export const options = {
  vus: 50,
  duration: '30s',
  thresholds: {
    ws_propagation_ms: ['p(95)<1000']
  }
};

export default function () {
  const params = __ENV.SESSION_COOKIE ? { headers: { Cookie: __ENV.SESSION_COOKIE } } : {};
  const url = `${WS_BASE_URL}/ws/v1/laboratorios/${LAB_ID}?lastSeq=0`;

  const res = ws.connect(url, params, (socket) => {
    socket.on('open', () => {
      const sentAt = Date.now();
      socket.send('ping');
      socket.on('message', (msg) => {
        if (msg === 'pong') {
          wsPropagationMs.add(Date.now() - sentAt);
        }
      });
    });
    socket.setTimeout(() => socket.close(), 5000);
  });

  check(res, { 'ws handshake 101': (r) => r && r.status === 101 });
}
