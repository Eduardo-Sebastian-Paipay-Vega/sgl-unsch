#!/usr/bin/env node
/**
 * SGL-UNSCH — Prueba viva de aislamiento Multi-Tenant Jerárquico (UNSCH -> Facultad -> Carrera),
 * FORCE ROW LEVEL SECURITY y resolución de subdominios contra PostgreSQL + Redis + NestJS reales.
 *
 * Uso:
 *   node scripts/test-multitenant-hierarchy-live.mjs --live-url http://127.0.0.1:3011
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(rootDir, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

function getArg(name, fallback) {
  const idx = process.argv.indexOf(name);
  return idx >= 0 && process.argv[idx + 1] ? process.argv[idx + 1] : fallback;
}

const BASE_URL = getArg('--live-url', process.env.API_LIVE_URL || 'http://127.0.0.1:3011').replace(/\/+$/, '');
const DEMO_PASS = process.env.SGL_DEMO_ADMIN_PASSWORD ?? 'AdminSgl2026!';

function unwrap(json) {
  return json && typeof json === 'object' && 'data' in json ? json.data : json;
}

async function apiReq(routePath, { method = 'GET', host, headers = {}, body, cookie } = {}) {
  const reqHeaders = {
    Accept: 'application/json',
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(host ? { Host: host, 'X-Forwarded-Host': host } : {}),
    ...(cookie ? { Cookie: cookie } : {}),
    ...headers
  };
  const res = await fetch(`${BASE_URL}${routePath}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  const setCookies = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
  return { status: res.status, json, data: unwrap(json), cookieHeader };
}

async function loginPortal(email, password, host) {
  const res = await apiReq('/api/v1/auth/login', {
    method: 'POST',
    host,
    body: { email, password }
  });
  return {
    ...res,
    csrfToken: res.data?.csrfToken,
    user: res.data?.usuario
  };
}

async function main() {
  const runTag = String(Date.now()).slice(-6);
  const sharedLabCode = `LAB-MT-${runTag}`;
  const sharedAssetCode = `ACT-MT-${runTag}`;
  const createdTenantUsers = [];

  console.log(`==> Verificando Multi-Tenant Jerárquico + Subdominios en ${BASE_URL}`);

  // 1. Resolución pública de subdominios
  {
    const rSis = await apiReq('/api/v1/auth/tenant', { host: 'sistemas.lab.unsch.edu.pe' });
    assert.equal(rSis.status, 200, `Expected 200 for sistemas subdomain, got ${rSis.status}`);
    assert.equal(rSis.data.slug, 'sistemas');
    assert.equal(rSis.data.tipoTenant, 'CARRERA');

    const rCiv = await apiReq('/api/v1/auth/tenant', { host: 'civil.laboratorios.unsch.edu.pe' });
    assert.equal(rCiv.status, 200);
    assert.equal(rCiv.data.slug, 'civil');
    assert.equal(rCiv.data.tipoTenant, 'CARRERA');

    const rFac = await apiReq('/api/v1/auth/tenant', { host: 'fimgc.lab.unsch.edu.pe' });
    assert.equal(rFac.status, 200);
    assert.equal(rFac.data.slug, 'fimgc');
    assert.equal(rFac.data.tipoTenant, 'FACULTAD');

    const rRoot = await apiReq('/api/v1/auth/tenant', { host: 'lab.unsch.edu.pe' });
    assert.equal(rRoot.status, 200);
    assert.equal(rRoot.data.slug, 'unsch');
    assert.equal(rRoot.data.tipoTenant, 'INSTITUCION');

    const rMissing = await apiReq('/api/v1/auth/tenant', { host: 'noexiste.lab.unsch.edu.pe' });
    assert.equal(rMissing.status, 404);
    assert.equal(rMissing.json?.code, 'TENANT_SUBDOMAIN_NOT_FOUND');
    console.log('✓ 1. Resolución de subdominios (CARRERA / FACULTAD / INSTITUCION / 404)');
  }

  // 2. Guardia de subdominio en login
  {
    const mismatch = await loginPortal('admin.civil@unsch.edu.pe', DEMO_PASS, 'sistemas.lab.unsch.edu.pe');
    assert.equal(mismatch.status, 403, `Expected 403 mismatch, got ${mismatch.status}`);
    assert.equal(mismatch.json?.code, 'TENANT_SUBDOMAIN_MISMATCH');

    const facIntoChild = await loginPortal('admin.fimgc@unsch.edu.pe', DEMO_PASS, 'sistemas.lab.unsch.edu.pe');
    assert.equal(facIntoChild.status, 200, 'Faculty supervisor should access child career subdomain');

    const globalIntoChild = await loginPortal('admin@unsch.edu.pe', DEMO_PASS, 'sistemas.lab.unsch.edu.pe');
    assert.equal(globalIntoChild.status, 200, 'Global UNSCH admin should access child career subdomain');
    console.log('✓ 2. Validación de pertenencia a subdominio en login');
  }

  // 3. Logins de cada ecosistema
  const sisAuth = await loginPortal('admin.sistemas@unsch.edu.pe', DEMO_PASS, 'sistemas.lab.unsch.edu.pe');
  assert.equal(sisAuth.status, 200, `Login admin.sistemas failed: ${JSON.stringify(sisAuth.json)}`);
  assert.equal(sisAuth.user.scope.tenantSlug, 'sistemas');
  assert.equal(sisAuth.user.scope.tenantTipo, 'CARRERA');

  const civAuth = await loginPortal('admin.civil@unsch.edu.pe', DEMO_PASS, 'civil.lab.unsch.edu.pe');
  assert.equal(civAuth.status, 200, `Login admin.civil failed: ${JSON.stringify(civAuth.json)}`);
  assert.equal(civAuth.user.scope.tenantSlug, 'civil');
  assert.equal(civAuth.user.scope.tenantTipo, 'CARRERA');

  const derAuth = await loginPortal('admin.derecho@unsch.edu.pe', DEMO_PASS, 'derecho.lab.unsch.edu.pe');
  assert.equal(derAuth.status, 200, `Login admin.derecho failed: ${JSON.stringify(derAuth.json)}`);
  assert.equal(derAuth.user.scope.tenantSlug, 'derecho');

  const fimgcAuth = await loginPortal('admin.fimgc@unsch.edu.pe', DEMO_PASS, 'fimgc.lab.unsch.edu.pe');
  assert.equal(fimgcAuth.status, 200, `Login admin.fimgc failed: ${JSON.stringify(fimgcAuth.json)}`);
  assert.equal(fimgcAuth.user.scope.tenantTipo, 'FACULTAD');
  assert.ok(fimgcAuth.user.scope.allowedTenantIds.includes(sisAuth.user.scope.tenantId));
  assert.ok(fimgcAuth.user.scope.allowedTenantIds.includes(civAuth.user.scope.tenantId));
  assert.ok(!fimgcAuth.user.scope.allowedTenantIds.includes(derAuth.user.scope.tenantId));

  const unschAuth = await loginPortal('admin@unsch.edu.pe', DEMO_PASS, 'lab.unsch.edu.pe');
  assert.equal(unschAuth.status, 200, `Login admin@unsch.edu.pe failed: ${JSON.stringify(unschAuth.json)}`);
  assert.equal(unschAuth.user.scope.tenantTipo, 'INSTITUCION');
  console.log('✓ 3. Sesiones multi-nivel (CARRERA, FACULTAD, INSTITUCION)');

  // 4. Mini-ecosistemas independientes con códigos iguales sin colisión (FORCE RLS)
  const sisSchools = await apiReq('/api/v1/escuelas', { cookie: sisAuth.cookieHeader });
  const civSchools = await apiReq('/api/v1/escuelas', { cookie: civAuth.cookieHeader });
  const derSchools = await apiReq('/api/v1/escuelas', { cookie: derAuth.cookieHeader });
  assert.equal(sisSchools.data.length, 1);
  assert.equal(sisSchools.data[0].codigoOficial, 'EPIS');
  assert.equal(civSchools.data.length, 1);
  assert.equal(civSchools.data[0].codigoOficial, 'EPIC');
  assert.equal(derSchools.data.length, 1);
  assert.equal(derSchools.data[0].codigoOficial, 'EPD');

  const sisLabRes = await apiReq('/api/v1/laboratorios', {
    method: 'POST',
    cookie: sisAuth.cookieHeader,
    headers: { 'X-CSRF-Token': sisAuth.csrfToken },
    body: {
      escuelaId: sisSchools.data[0].id,
      codigoSala: sharedLabCode,
      nombreLab: 'Lab Sistemas Redes MT',
      pabellon: 'H',
      piso: '2',
      tipoAmbiente: 'LABORATORIO',
      capacidadPuestos: 24,
      tipoLaboratorio: 'COMPUTO'
    }
  });
  assert.equal(sisLabRes.status, 201, `Create EPIS lab failed: ${JSON.stringify(sisLabRes.json)}`);
  const sisLabId = sisLabRes.data.id;

  const civLabRes = await apiReq('/api/v1/laboratorios', {
    method: 'POST',
    cookie: civAuth.cookieHeader,
    headers: { 'X-CSRF-Token': civAuth.csrfToken },
    body: {
      escuelaId: civSchools.data[0].id,
      codigoSala: sharedLabCode,
      nombreLab: 'Lab Civil Estructuras MT',
      pabellon: 'C',
      piso: '1',
      tipoAmbiente: 'LABORATORIO',
      capacidadPuestos: 20,
      tipoLaboratorio: 'CIVIL'
    }
  });
  assert.equal(civLabRes.status, 201, `Create EPIC lab with same code failed: ${JSON.stringify(civLabRes.json)}`);
  const civLabId = civLabRes.data.id;

  const derLabRes = await apiReq('/api/v1/laboratorios', {
    method: 'POST',
    cookie: derAuth.cookieHeader,
    headers: { 'X-CSRF-Token': derAuth.csrfToken },
    body: {
      escuelaId: derSchools.data[0].id,
      codigoSala: sharedLabCode,
      nombreLab: 'Sala Derecho Litigacion MT',
      pabellon: 'D',
      piso: '1',
      tipoAmbiente: 'LABORATORIO',
      capacidadPuestos: 30,
      tipoLaboratorio: 'COMPUTO'
    }
  });
  assert.equal(derLabRes.status, 201, `Create EPD lab failed: ${JSON.stringify(derLabRes.json)}`);
  const derLabId = derLabRes.data.id;

  const sisAssetRes = await apiReq('/api/v1/activos', {
    method: 'POST',
    cookie: sisAuth.cookieHeader,
    headers: { 'X-CSRF-Token': sisAuth.csrfToken, 'Idempotency-Key': randomUUID() },
    body: {
      codigoInstitucional: sharedAssetCode,
      categoria: 'COMPUTADORA',
      marca: 'Lenovo',
      modelo: 'ThinkCentre M70q',
      numeroSerie: `SN-MT-${runTag}`,
      laboratorioId: sisLabId
    }
  });
  assert.equal(sisAssetRes.status, 201, `Create EPIS asset failed: ${JSON.stringify(sisAssetRes.json)}`);
  const sisAssetId = sisAssetRes.data.id;
  const sisQrToken = sisAssetRes.data.tokenPublicoQr;

  const civAssetRes = await apiReq('/api/v1/activos', {
    method: 'POST',
    cookie: civAuth.cookieHeader,
    headers: { 'X-CSRF-Token': civAuth.csrfToken, 'Idempotency-Key': randomUUID() },
    body: {
      codigoInstitucional: sharedAssetCode,
      categoria: 'COMPUTADORA',
      marca: 'HP',
      modelo: 'Z2 Mini',
      numeroSerie: `SN-MT-${runTag}`,
      laboratorioId: civLabId
    }
  });
  assert.equal(civAssetRes.status, 201, `Create EPIC asset with same code failed: ${JSON.stringify(civAssetRes.json)}`);
  const civAssetId = civAssetRes.data.id;

  // Usuario local dentro de la carrera sistemas
  const localTechEmail = `tec.sis.${runTag}@unsch.edu.pe`;
  const createLocalUserRes = await apiReq('/api/v1/usuarios', {
    method: 'POST',
    cookie: sisAuth.cookieHeader,
    headers: { 'X-CSRF-Token': sisAuth.csrfToken },
    body: {
      email: localTechEmail,
      password: 'TechUser2026!',
      nombreCompleto: 'Técnico Local Sistemas',
      roles: ['TECNICO'],
      ambitos: [{ laboratorioId: sisLabId }]
    }
  });
  assert.equal(createLocalUserRes.status, 201, `Create local user in EPIS failed: ${JSON.stringify(createLocalUserRes.json)}`);
  createdTenantUsers.push(localTechEmail);
  console.log(`✓ 4. Mini-ecosistemas crearon mismo código ${sharedLabCode} / ${sharedAssetCode} sin colisión`);

  // 5. Aislamiento estricto entre carreras (FORCE RLS)
  {
    const sisLabs = await apiReq('/api/v1/laboratorios', { cookie: sisAuth.cookieHeader });
    const sisLabIds = new Set(sisLabs.data.map((l) => l.id));
    assert.ok(sisLabIds.has(sisLabId));
    assert.ok(!sisLabIds.has(civLabId), 'EPIS no debe ver laboratorios de EPIC');
    assert.ok(!sisLabIds.has(derLabId), 'EPIS no debe ver laboratorios de Derecho');

    const crossLabGet = await apiReq(`/api/v1/laboratorios/${civLabId}`, { cookie: sisAuth.cookieHeader });
    assert.equal(crossLabGet.status, 404, 'EPIS leyendo lab de EPIC por UUID directo debe recibir 404');

    const crossAssetGet = await apiReq(`/api/v1/activos/${civAssetId}`, { cookie: sisAuth.cookieHeader });
    assert.equal(crossAssetGet.status, 404, 'EPIS leyendo activo de EPIC por UUID directo debe recibir 404');

    const civUsers = await apiReq('/api/v1/usuarios', { cookie: civAuth.cookieHeader });
    assert.ok(
      !civUsers.data.items.some((u) => u.email === localTechEmail),
      'EPIC no debe ver usuarios creados en el mini-ecosistema EPIS'
    );
    console.log('✓ 5. Aislamiento total entre carreras probado (FORCE RLS SELECT + lookup por ID)');
  }

  // 6. QR público y reporte anónimo aterrizan exclusivamente en el tenant de la carrera
  {
    const qrPublic = await apiReq(`/api/v1/public/activos/qr/${sisQrToken}`);
    assert.equal(qrPublic.status, 200, `Public QR GET failed: ${JSON.stringify(qrPublic.json)}`);
    assert.equal(qrPublic.data.codigoInstitucional, sharedAssetCode);

    const qrIncident = await apiReq(`/api/v1/public/activos/qr/${sisQrToken}/incidencias`, {
      method: 'POST',
      headers: { 'Idempotency-Key': randomUUID() },
      body: {
        tituloFalla: `Falla prueba MT ${runTag}`,
        descripcion: 'Reporte QR en vivo para verificar enrutamiento al tenant EPIS',
        categoriaFalla: 'HARDWARE'
      }
    });
    assert.equal(qrIncident.status, 201, `Anonymous QR POST failed: ${JSON.stringify(qrIncident.json)}`);

    const sisInc = await apiReq('/api/v1/incidencias', { cookie: sisAuth.cookieHeader });
    const civInc = await apiReq('/api/v1/incidencias', { cookie: civAuth.cookieHeader });
    assert.ok(sisInc.data.items.some((t) => t.id === qrIncident.data.id), 'EPIS debe ver el ticket QR de su activo');
    assert.ok(!civInc.data.items.some((t) => t.id === qrIncident.data.id), 'EPIC no debe ver el ticket QR de EPIS');
    console.log('✓ 6. QR público y reporte anónimo aterrizan aislados en la carrera dueña del activo');
  }

  // 7. Jerarquía Facultad (FIMGC) vs UNSCH Global
  {
    const fimgcLabs = await apiReq('/api/v1/laboratorios', { cookie: fimgcAuth.cookieHeader });
    const fimgcLabIds = new Set(fimgcLabs.data.map((l) => l.id));
    assert.ok(fimgcLabIds.has(sisLabId), 'FIMGC debe ver laboratorios de EPIS');
    assert.ok(fimgcLabIds.has(civLabId), 'FIMGC debe ver laboratorios de EPIC');
    assert.ok(!fimgcLabIds.has(derLabId), 'FIMGC NO debe ver laboratorios de Derecho (FDCP)');

    const fimgcAssets = await apiReq('/api/v1/activos', { cookie: fimgcAuth.cookieHeader });
    const fimgcAssetIds = new Set(fimgcAssets.data.items.map((a) => a.id));
    assert.ok(fimgcAssetIds.has(sisAssetId));
    assert.ok(fimgcAssetIds.has(civAssetId));

    const unschLabs = await apiReq('/api/v1/laboratorios', { cookie: unschAuth.cookieHeader });
    const unschLabIds = new Set(unschLabs.data.map((l) => l.id));
    assert.ok(unschLabIds.has(sisLabId), 'Admin Global UNSCH debe ver EPIS');
    assert.ok(unschLabIds.has(civLabId), 'Admin Global UNSCH debe ver EPIC');
    assert.ok(unschLabIds.has(derLabId), 'Admin Global UNSCH debe ver Derecho');
    console.log('✓ 7. Jerarquía Facultad (FIMGC -> EPIS + EPIC, sin FDCP) y Admin Global UNSCH verificadas');
  }

  console.log('\n==> TODAS LAS ASERCIONES MULTI-TENANT JERÁRQUICAS PASARON EN VIVO (exit 0)');
}

main().catch((err) => {
  console.error('\n✗ Falló verificación multi-tenant:', err);
  process.exit(1);
});
