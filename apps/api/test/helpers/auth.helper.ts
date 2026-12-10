import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

export type TestRole =
  | 'ADMIN'
  | 'RESPONSABLE_FACULTAD'
  | 'RESPONSABLE_LAB'
  | 'TECNICO'
  | 'DOCENTE'
  | 'ESTUDIANTE';

/** Credenciales de los usuarios sembrados por `in-memory-backend.harness.ts`. */
export const TEST_CREDENTIALS: Record<TestRole, { email: string; password: string }> = {
  ADMIN: { email: 'admin@unsch.edu.pe', password: 'AdminSgl2026!' },
  RESPONSABLE_FACULTAD: { email: 'respfac@unsch.edu.pe', password: 'FacSgl2026!' },
  RESPONSABLE_LAB: { email: 'resplab@unsch.edu.pe', password: 'LabSgl2026!' },
  TECNICO: { email: 'tecnico@unsch.edu.pe', password: 'TechSgl2026!' },
  DOCENTE: { email: 'docente@unsch.edu.pe', password: 'DocSgl2026!' },
  ESTUDIANTE: { email: 'estudiante@unsch.edu.pe', password: 'EstSgl2026!' }
};

export interface TestSession {
  role: TestRole;
  /** Valor para la cabecera `Cookie` (`sgl_sid` + `sgl_csrf`). */
  cookie: string;
  csrfToken: string;
}

let loginSeq = 0;

/** Inicia sesión con el usuario sembrado del rol y devuelve cookies y token CSRF. */
export async function loginAs(
  app: INestApplication,
  role: TestRole,
  options?: { distinctIp?: boolean }
): Promise<TestSession> {
  let req = request(app.getHttpServer()).post('/api/v1/auth/login');
  if (options?.distinctIp) {
    const seq = ++loginSeq;
    req = req.set('X-Forwarded-For', `10.250.${Math.floor(seq / 250)}.${(seq % 250) + 1}`);
  }
  const res = await req.send(TEST_CREDENTIALS[role]);
  if (res.status !== 200) {
    throw new Error(`loginAs(${role}) respondió ${res.status}: ${JSON.stringify(res.body)}`);
  }
  const setCookies = res.headers['set-cookie'] as unknown as string[];
  const cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
  const csrfCookie = setCookies.find((c) => c.startsWith('sgl_csrf='));
  if (!csrfCookie) throw new Error('loginAs: la respuesta no trae la cookie sgl_csrf');
  const csrfToken = decodeURIComponent(csrfCookie.split(';')[0]!.split('=')[1]!);
  return { role, cookie, csrfToken };
}
