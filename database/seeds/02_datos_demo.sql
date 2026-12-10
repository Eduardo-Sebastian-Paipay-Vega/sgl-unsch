-- ==============================================================================
-- SGL-UNSCH — Datos de demostración (mock) para desarrollo y UAT
--
-- SOLO PARA ENTORNOS DE DESARROLLO / DEMO. Nunca cargar en producción.
--
-- Puebla todos los módulos (M1–M6) del tenant institucional UNSCH con información
-- ficticia pero coherente con docs/requirements/modelos-estado.md:
--   · M1  escuelas, laboratorios, puestos y responsables designados
--   · M2  activos con sus tres ejes de estado, licencias, garantías, componentes,
--         topología, traslados, bajas, préstamos, inventario, insumos y kárdex
--   · M3  incidencias en todos los estados, diagnósticos, correctivos, preventivos,
--         SST (MSDS, dispositivos, inspecciones, EPP), kits, residuos, metrología
--   · M4  lecturas IoT, telemetría, dossier de acreditación, conciliación
--   · M5  eventos de dominio y auditoría
--   · M6  grupos de práctica, matrículas por puesto, sesiones, reservas, encuestas
--
-- Requisitos: migraciones 001–008, seed 01 y los usuarios demo que crea
-- `scripts/seed-dev-demo.mjs` (se ejecuta con `pnpm db:seed`).
--
-- Idempotente: los ID se derivan de una clave estable (md5) y todo INSERT usa
-- ON CONFLICT DO NOTHING; volver a ejecutarlo no duplica ni pisa datos editados.
-- Las fechas son relativas a now(), así la demo siempre luce "reciente".
-- ==============================================================================

BEGIN;

SELECT set_config('app.tenant_bypass', '1', true),
       set_config('app.tenant_id', '00000000-0000-4000-8000-000000000001', true);

-- ------------------------------------------------------------------------------
-- Funciones auxiliares (temporales: desaparecen al cerrar la sesión)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION pg_temp.k(p text) RETURNS uuid
  LANGUAGE sql IMMUTABLE AS $$ SELECT md5('sgl-demo:' || p)::uuid $$;

CREATE OR REPLACE FUNCTION pg_temp.u(p text) RETURNS uuid
  LANGUAGE sql STABLE AS $$ SELECT id FROM usuarios WHERE email = p || '@unsch.edu.pe' $$;

CREATE OR REPLACE FUNCTION pg_temp.lab(p text) RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT id FROM laboratorios
     WHERE tenant_id = '00000000-0000-4000-8000-000000000001' AND codigo_sala = p $$;

CREATE OR REPLACE FUNCTION pg_temp.act(p text) RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT id FROM activos
     WHERE tenant_id = '00000000-0000-4000-8000-000000000001' AND codigo_institucional = p $$;

CREATE OR REPLACE FUNCTION pg_temp.pto(p_lab text, p_pto text) RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT p.id FROM puestos_trabajo p
     WHERE p.laboratorio_id = pg_temp.lab(p_lab) AND p.codigo_puesto = p_pto $$;

CREATE OR REPLACE FUNCTION pg_temp.fac(p text) RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT id FROM facultades
     WHERE tenant_id = '00000000-0000-4000-8000-000000000001' AND codigo_oficial = p $$;

CREATE OR REPLACE FUNCTION pg_temp.esc(p text) RETURNS uuid
  LANGUAGE sql STABLE AS $$
    SELECT id FROM escuelas
     WHERE tenant_id = '00000000-0000-4000-8000-000000000001' AND codigo_oficial = p $$;

CREATE OR REPLACE FUNCTION pg_temp.sha(p text) RETURNS text
  LANGUAGE sql IMMUTABLE AS $$ SELECT encode(sha256(convert_to(p, 'UTF8')), 'hex') $$;

-- Nombres ficticios para estudiantes (n = 1..∞)
CREATE OR REPLACE FUNCTION pg_temp.alumno(n int) RETURNS text
  LANGUAGE sql IMMUTABLE AS $$
    SELECT (ARRAY['Luis','Ana','Carlos','Lucía','Miguel','Rocío','Diego','Milagros','José','Karina',
                  'Renzo','Yesenia','Frank','Noemí','Edwin','Sheyla','Wilber','Flor','Abel','Gianella'])[(n - 1) % 20 + 1]
        || ' ' ||
           (ARRAY['Quispe','Huamán','Ccahuana','Palomino','Gutiérrez','Mendoza','Cárdenas','Pariona',
                  'Huaytalla','Taipe','Prado','Bautista','Allcca','Medina','Rojas','Vargas'])[(n * 7) % 16 + 1]
        || ' ' ||
           (ARRAY['Quispe','Huamán','Ccahuana','Palomino','Gutiérrez','Mendoza','Cárdenas','Pariona',
                  'Huaytalla','Taipe','Prado','Bautista','Allcca','Medina','Rojas','Vargas'])[(n * 3) % 16 + 1] $$;

-- ==============================================================================
-- M1 · Estructura organizacional
-- ==============================================================================
INSERT INTO escuelas (id, facultad_id, codigo_oficial, nombre) VALUES
  (pg_temp.k('esc-epic'), pg_temp.fac('FIMGC'), 'EPIC', 'Escuela Profesional de Ingeniería Civil'),
  (pg_temp.k('esc-epiq'), pg_temp.fac('FIQMA'), 'EPIQ', 'Escuela Profesional de Ingeniería Química'),
  (pg_temp.k('esc-epb'),  pg_temp.fac('FCB'),   'EPB',  'Escuela Profesional de Biología')
ON CONFLICT DO NOTHING;

INSERT INTO laboratorios (id, escuela_id, codigo_sala, nombre_lab, pabellon, piso, capacidad_puestos, tipo_ambiente, tipo_laboratorio, es_multidisciplinario) VALUES
  (pg_temp.k('lab-is-03'),  pg_temp.esc('EPIS'), 'LAB-IS-03',  'Laboratorio de Ingeniería de Software', 'H', '3', 24, 'LABORATORIO', 'COMPUTO',   false),
  (pg_temp.k('dep-is-01'),  pg_temp.esc('EPIS'), 'DEP-IS-01',  'Depósito de Equipos de Sistemas',       'H', '1',  0, 'DEPOSITO',    'COMPUTO',   false),
  (pg_temp.k('lab-ic-01'),  pg_temp.esc('EPIC'), 'LAB-IC-01',  'Laboratorio de Mecánica de Suelos',     'C', '1', 20, 'LABORATORIO', 'CIVIL',     false),
  (pg_temp.k('lab-iq-01'),  pg_temp.esc('EPIQ'), 'LAB-IQ-01',  'Laboratorio de Química Analítica',      'Q', '2', 24, 'LABORATORIO', 'QUIMICA',   false),
  (pg_temp.k('lab-bio-01'), pg_temp.esc('EPB'),  'LAB-BIO-01', 'Laboratorio de Microbiología',          'B', '1', 20, 'LABORATORIO', 'BIOMEDICO', true)
ON CONFLICT DO NOTHING;

-- Puestos de trabajo: cuadrícula de 5 columnas en el plano 2D
INSERT INTO puestos_trabajo (id, laboratorio_id, codigo_puesto, etiqueta, coordenada_x_2d, coordenada_y_2d, condicion)
SELECT pg_temp.k('pto-' || l.codigo || '-' || n),
       pg_temp.lab(l.codigo),
       l.prefijo || lpad(n::text, 2, '0'),
       l.etiqueta || ' ' || lpad(n::text, 2, '0'),
       120 + ((n - 1) % 5) * 110,
       80 + ((n - 1) / 5) * 100,
       CASE WHEN l.codigo = 'LAB-IS-01' AND n = 17 THEN 'INHABILITADO' ELSE 'HABILITADO' END
  FROM (VALUES ('LAB-IS-01', 'PC-', 'Estación', 20),
               ('LAB-IS-02', 'PC-', 'Estación', 15),
               ('LAB-IS-03', 'PC-', 'Estación', 12),
               ('LAB-IQ-01', 'MESA-', 'Mesa', 6),
               ('LAB-BIO-01', 'MESA-', 'Mesa', 4),
               ('LAB-IC-01', 'MESA-', 'Mesa', 4)) AS l(codigo, prefijo, etiqueta, total)
 CROSS JOIN LATERAL generate_series(1, l.total) AS n
ON CONFLICT DO NOTHING;

INSERT INTO laboratorio_responsables (id, laboratorio_id, usuario_id, documento_designacion, es_principal, fecha_inicio) VALUES
  (pg_temp.k('resp-is-01'),  pg_temp.lab('LAB-IS-01'),  pg_temp.u('resplab'),  'RD-0112-2026-UNSCH-FIMGC', true, (now() - interval '300 days')::date),
  (pg_temp.k('resp-is-02'),  pg_temp.lab('LAB-IS-02'),  pg_temp.u('resplab'),  'RD-0113-2026-UNSCH-FIMGC', true, (now() - interval '300 days')::date),
  (pg_temp.k('resp-is-03'),  pg_temp.lab('LAB-IS-03'),  pg_temp.u('resplab'),  'RD-0114-2026-UNSCH-FIMGC', true, (now() - interval '120 days')::date),
  (pg_temp.k('resp-dep-01'), pg_temp.lab('DEP-IS-01'),  pg_temp.u('resplab'),  'RD-0115-2026-UNSCH-FIMGC', true, (now() - interval '120 days')::date),
  (pg_temp.k('resp-iq-01'),  pg_temp.lab('LAB-IQ-01'),  pg_temp.u('resplab2'), 'RD-0041-2026-UNSCH-FIQMA', true, (now() - interval '250 days')::date),
  (pg_temp.k('resp-bio-01'), pg_temp.lab('LAB-BIO-01'), pg_temp.u('resplab2'), 'RD-0057-2026-UNSCH-FCB',   true, (now() - interval '200 days')::date),
  (pg_temp.k('resp-ic-01'),  pg_temp.lab('LAB-IC-01'),  pg_temp.u('resplab3'), 'RD-0098-2026-UNSCH-FIMGC', true, (now() - interval '180 days')::date)
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M2 · Catálogo de marcas y modelos
-- ==============================================================================
INSERT INTO catalogo_marcas (id, codigo, nombre) VALUES
  (pg_temp.k('marca-dell'),   'DELL',   'Dell Technologies'),
  (pg_temp.k('marca-hp'),     'HP',     'HP Inc.'),
  (pg_temp.k('marca-lenovo'), 'LENOVO', 'Lenovo'),
  (pg_temp.k('marca-cisco'),  'CISCO',  'Cisco Systems'),
  (pg_temp.k('marca-epson'),  'EPSON',  'Epson'),
  (pg_temp.k('marca-apc'),    'APC',    'APC by Schneider Electric'),
  (pg_temp.k('marca-ubnt'),   'UBIQUITI', 'Ubiquiti'),
  (pg_temp.k('marca-vaisala'), 'VAISALA', 'Vaisala')
ON CONFLICT DO NOTHING;

INSERT INTO catalogo_modelos (id, marca_id, categoria, nombre, especificaciones_base) VALUES
  (pg_temp.k('mod-optiplex'),  pg_temp.k('marca-dell'),   'COMPUTADORA', 'OptiPlex 7010',        '{"cpu":"Intel Core i7-13700","ram":"16 GB","disco":"SSD 512 GB"}'),
  (pg_temp.k('mod-prodesk'),   pg_temp.k('marca-hp'),     'COMPUTADORA', 'ProDesk 400 G7',       '{"cpu":"Intel Core i5-10500","ram":"8 GB","disco":"SSD 256 GB"}'),
  (pg_temp.k('mod-m70q'),      pg_temp.k('marca-lenovo'), 'COMPUTADORA', 'ThinkCentre M70q',     '{"cpu":"Intel Core i5-12400T","ram":"16 GB","disco":"SSD 512 GB"}'),
  (pg_temp.k('mod-t14'),       pg_temp.k('marca-lenovo'), 'LAPTOP',      'ThinkPad T14 Gen 3',   '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","disco":"SSD 512 GB"}'),
  (pg_temp.k('mod-r740'),      pg_temp.k('marca-dell'),   'SERVIDOR',    'PowerEdge R740',       '{"cpu":"2x Intel Xeon Silver 4214","ram":"128 GB","disco":"4x SAS 1.2 TB"}'),
  (pg_temp.k('mod-2960x'),     pg_temp.k('marca-cisco'),  'SWITCH',      'Catalyst 2960-X 48P',  '{"puertos":48,"poe":true}'),
  (pg_temp.k('mod-isr4321'),   pg_temp.k('marca-cisco'),  'ROUTER',      'ISR 4321',             '{"interfaces":"2x GE"}'),
  (pg_temp.k('mod-u6pro'),     pg_temp.k('marca-ubnt'),   'ACCESS_POINT', 'UniFi U6 Pro',        '{"wifi":"802.11ax"}'),
  (pg_temp.k('mod-eb-x51'),    pg_temp.k('marca-epson'),  'PROYECTOR',   'PowerLite X51',        '{"lumenes":3800}'),
  (pg_temp.k('mod-smt3000'),   pg_temp.k('marca-apc'),    'UPS',         'Smart-UPS SMT3000',    '{"potencia_va":3000}'),
  (pg_temp.k('mod-gmw90'),     pg_temp.k('marca-vaisala'), 'IOT',        'GMW90 CO2/T/HR',       '{"variables":["co2","temperatura","humedad"]}')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M2 · Activos
--   Los estados por eje se fijan aquí para que cuadren con las incidencias,
--   préstamos, traslados y bajas de más abajo.
-- ==============================================================================

-- LAB-IS-01: 19 computadoras en PC-02..PC-20 (PC-01 = UNSCH-PAT-001 del seed base)
INSERT INTO activos (id, codigo_institucional, codigo_patrimonial_sbn, categoria, marca, modelo, numero_serie,
                     condicion_tecnica, disponibilidad, situacion_patrimonial, laboratorio_id, puesto_id,
                     especificaciones_tecnicas, fecha_adquisicion, responsable_custodio_id)
SELECT pg_temp.k('act-pat-' || n),
       'UNSCH-PAT-' || lpad(n::text, 3, '0'),
       '74089950' || lpad(n::text, 4, '0'),
       'COMPUTADORA',
       CASE WHEN n % 2 = 0 THEN 'Dell' ELSE 'HP' END,
       CASE WHEN n % 2 = 0 THEN 'OptiPlex 7010' ELSE 'ProDesk 400 G7' END,
       'SN-UNSCH-PAT-' || lpad(n::text, 3, '0'),
       CASE WHEN n IN (5, 8, 12, 17) THEN 'EN_FALLA'
            WHEN n = 14 THEN 'EN_MANTENIMIENTO'
            ELSE 'OPERATIVO' END,
       'DISPONIBLE', 'ACTIVO',
       pg_temp.lab('LAB-IS-01'),
       pg_temp.pto('LAB-IS-01', 'PC-' || lpad(n::text, 2, '0')),
       CASE WHEN n % 2 = 0
            THEN '{"cpu":"Intel Core i7-13700","ram":"16 GB","disco":"SSD 512 GB","so":"Windows 11 Education"}'::jsonb
            ELSE '{"cpu":"Intel Core i5-10500","ram":"8 GB","disco":"SSD 256 GB","so":"Windows 11 Education"}'::jsonb END,
       (date '2023-03-15' + (n * 11)),
       pg_temp.u('resplab')
  FROM generate_series(2, 20) AS n
ON CONFLICT DO NOTHING;

-- LAB-IS-02: 15 computadoras Lenovo (UNSCH-PAT-101..115); la 107 está en traslado
INSERT INTO activos (id, codigo_institucional, codigo_patrimonial_sbn, categoria, marca, modelo, numero_serie,
                     condicion_tecnica, disponibilidad, situacion_patrimonial, laboratorio_id, puesto_id,
                     especificaciones_tecnicas, fecha_adquisicion, responsable_custodio_id)
SELECT pg_temp.k('act-pat-' || (100 + n)),
       'UNSCH-PAT-' || (100 + n),
       '74089950' || lpad((100 + n)::text, 4, '0'),
       'COMPUTADORA', 'Lenovo', 'ThinkCentre M70q',
       'MJ0' || (4400 + n * 37),
       'OPERATIVO',
       CASE WHEN n = 7 THEN 'EN_TRASLADO' ELSE 'DISPONIBLE' END,
       'ACTIVO',
       pg_temp.lab('LAB-IS-02'),
       CASE WHEN n = 7 THEN NULL ELSE pg_temp.pto('LAB-IS-02', 'PC-' || lpad(n::text, 2, '0')) END,
       '{"cpu":"Intel Core i5-12400T","ram":"16 GB","disco":"SSD 512 GB","so":"Ubuntu 24.04 LTS"}'::jsonb,
       date '2024-08-20',
       pg_temp.u('resplab')
  FROM generate_series(1, 15) AS n
ON CONFLICT DO NOTHING;

-- LAB-IS-03: 12 computadoras HP (UNSCH-PAT-201..212)
INSERT INTO activos (id, codigo_institucional, codigo_patrimonial_sbn, categoria, marca, modelo, numero_serie,
                     laboratorio_id, puesto_id, especificaciones_tecnicas, fecha_adquisicion, responsable_custodio_id)
SELECT pg_temp.k('act-pat-' || (200 + n)),
       'UNSCH-PAT-' || (200 + n),
       '74089950' || lpad((200 + n)::text, 4, '0'),
       'COMPUTADORA', 'HP', 'ProDesk 400 G7',
       '8CG' || (21000 + n * 53),
       pg_temp.lab('LAB-IS-03'),
       pg_temp.pto('LAB-IS-03', 'PC-' || lpad(n::text, 2, '0')),
       '{"cpu":"Intel Core i5-10500","ram":"16 GB","disco":"SSD 512 GB","so":"Windows 11 Education"}'::jsonb,
       date '2025-02-10',
       pg_temp.u('resplab')
  FROM generate_series(1, 12) AS n
ON CONFLICT DO NOTHING;

-- Activos individuales (infraestructura, portátiles, depósito y laboratorios de otras escuelas)
INSERT INTO activos (id, codigo_institucional, codigo_patrimonial_sbn, categoria, marca, modelo, numero_serie,
                     condicion_tecnica, disponibilidad, situacion_patrimonial, laboratorio_id,
                     especificaciones_tecnicas, fecha_adquisicion, posicion_fisica, responsable_custodio_id)
SELECT pg_temp.k('act-' || v.codigo), v.codigo, v.sbn, v.categoria, v.marca, v.modelo, v.serie,
       v.condicion, v.disponibilidad, v.situacion, pg_temp.lab(v.lab),
       v.specs::jsonb, v.fecha::date, v.posicion, pg_temp.u(v.custodio)
  FROM (VALUES
    -- Infraestructura LAB-IS-01
    ('UNSCH-SRV-001', '740899509001', 'SERVIDOR',     'Dell',     'PowerEdge R740',      'CN7XK2-R740',   'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-01', '{"cpu":"2x Intel Xeon Silver 4214","ram":"128 GB","disco":"4x SAS 1.2 TB RAID 10","so":"Proxmox VE 8"}', '2022-11-04', 'Rack principal, U10-U12', 'resplab'),
    ('UNSCH-SW-001',  '740899509002', 'SWITCH',       'Cisco',    'Catalyst 2960-X 48P', 'FOC2231X0AB',   'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-01', '{"puertos":48,"poe":true,"ios":"15.2(7)E8"}', '2022-11-04', 'Rack principal, U20', 'resplab'),
    ('UNSCH-RT-001',  '740899509003', 'ROUTER',       'Cisco',    'ISR 4321',            'FLM2310W1QZ',   'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-01', '{"interfaces":"2x GE","ios":"17.9.4a"}', '2022-11-04', 'Rack principal, U22', 'resplab'),
    ('UNSCH-AP-001',  '740899509004', 'ACCESS_POINT', 'Ubiquiti', 'UniFi U6 Pro',        '942A6F1B33C0',  'EN_FALLA',  'DISPONIBLE', 'ACTIVO', 'LAB-IS-01', '{"wifi":"802.11ax","ssid":"UNSCH-LAB-REDES"}', '2024-04-18', 'Techo, centro del aula', 'resplab'),
    ('UNSCH-PRY-001', '740899509005', 'PROYECTOR',    'Epson',    'PowerLite X51',       'X4KJ9100223',   'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-01', '{"lumenes":3800,"resolucion":"XGA"}', '2023-06-01', 'Techo, frente al pizarrón', 'resplab'),
    ('UNSCH-UPS-001', '740899509006', 'UPS',          'APC',      'Smart-UPS SMT3000',   'AS2209120334',  'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-01', '{"potencia_va":3000,"autonomia_min":18}', '2022-11-04', 'Base del rack principal', 'resplab'),
    -- LAB-IS-03: portátiles para préstamo e impresora
    ('UNSCH-LAP-001', '740899509101', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XA101', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-03', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","disco":"SSD 512 GB"}', '2025-03-01', 'Armario de portátiles', 'resplab'),
    ('UNSCH-LAP-002', '740899509102', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XA102', 'OPERATIVO', 'PRESTADO',   'ACTIVO', 'LAB-IS-03', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","disco":"SSD 512 GB"}', '2025-03-01', 'Armario de portátiles', 'resplab'),
    ('UNSCH-LAP-003', '740899509103', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XA103', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-03', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","disco":"SSD 512 GB"}', '2025-03-01', 'Armario de portátiles', 'resplab'),
    ('UNSCH-LAP-004', '740899509104', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XA104', 'OPERATIVO', 'PRESTADO',   'ACTIVO', 'LAB-IS-03', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","disco":"SSD 512 GB"}', '2025-03-01', 'Armario de portátiles', 'resplab'),
    ('UNSCH-LAP-005', '740899509105', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XA105', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-03', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","disco":"SSD 512 GB"}', '2025-03-01', 'Armario de portátiles', 'resplab'),
    ('UNSCH-IMP-001', '740899509106', 'IMPRESORA', 'HP', 'LaserJet Pro M404dn', 'PHBQK22109', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IS-03', '{"tipo":"Láser monocromática","red":true}', '2024-01-22', 'Mesa del docente', 'resplab'),
    -- DEP-IS-01: equipos almacenados y en proceso de baja
    ('UNSCH-MON-001', '740899509201', 'MONITOR', 'Dell', 'P2422H', 'CN0D2D1V-001', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO',          'DEP-IS-01', '{"pulgadas":24,"resolucion":"1920x1080"}', '2023-03-15', 'Estante A-2', 'resplab'),
    ('UNSCH-MON-002', '740899509202', 'MONITOR', 'Dell', 'P2422H', 'CN0D2D1V-002', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO',          'DEP-IS-01', '{"pulgadas":24,"resolucion":"1920x1080"}', '2023-03-15', 'Estante A-2', 'resplab'),
    ('UNSCH-MON-003', '740899509203', 'MONITOR', 'LG',   '20M37A', 'LG20M37-9912',  'EN_FALLA',  'DISPONIBLE', 'BAJA_EN_TRAMITE', 'DEP-IS-01', '{"pulgadas":20,"resolucion":"1600x900"}',  '2014-05-08', 'Estante C-1 (bajas)', 'resplab'),
    ('UNSCH-PAT-090', '740899500090', 'COMPUTADORA', 'HP', 'Compaq Pro 6300', 'MXL3090XYZ', 'EN_FALLA', 'DISPONIBLE', 'BAJA_EN_TRAMITE', 'DEP-IS-01', '{"cpu":"Intel Core i3-3220","ram":"4 GB","disco":"HDD 500 GB"}', '2013-09-30', 'Estante C-1 (bajas)', 'resplab'),
    ('UNSCH-PAT-091', '740899500091', 'COMPUTADORA', 'HP', 'Compaq Pro 6300', 'MXL3091XYZ', 'EN_FALLA', 'DISPONIBLE', 'DE_BAJA',         'DEP-IS-01', '{"cpu":"Intel Core i3-3220","ram":"4 GB","disco":"HDD 500 GB"}', '2013-09-30', 'Estante C-2 (dados de baja)', 'resplab'),
    -- LAB-IQ-01
    ('UNSCH-IQ-PC-01',  '740899510001', 'COMPUTADORA', 'Dell', 'OptiPlex 7010', 'SN-IQ-PC-01', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IQ-01', '{"cpu":"Intel Core i7-13700","ram":"16 GB","uso":"Adquisición de datos del espectrofotómetro"}', '2024-06-11', 'Mesa 01', 'resplab2'),
    ('UNSCH-IQ-PC-02',  '740899510002', 'COMPUTADORA', 'Dell', 'OptiPlex 7010', 'SN-IQ-PC-02', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IQ-01', '{"cpu":"Intel Core i7-13700","ram":"16 GB","uso":"Cromatógrafo HPLC"}', '2024-06-11', 'Mesa 03', 'resplab2'),
    ('UNSCH-IQ-IOT-01', '740899510003', 'IOT',  'Vaisala', 'GMW90 CO2/T/HR', 'VSL-GMW90-7781', 'EN_FALLA', 'DISPONIBLE', 'ACTIVO', 'LAB-IQ-01', '{"variables":["co2","temperatura","humedad"],"sensor":"SNS-IQ-01"}', '2025-01-20', 'Pared norte, 1.6 m', 'resplab2'),
    ('UNSCH-IQ-PRY-01', '740899510004', 'PROYECTOR', 'Epson', 'PowerLite X51', 'X4KJ9100871', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IQ-01', '{"lumenes":3800}', '2023-06-01', 'Techo', 'resplab2'),
    ('UNSCH-IQ-UPS-01', '740899510005', 'UPS', 'APC', 'Smart-UPS SMT1500', 'AS2301150021', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IQ-01', '{"potencia_va":1500}', '2024-06-11', 'Bajo mesa 01', 'resplab2'),
    -- LAB-BIO-01
    ('UNSCH-BIO-PC-01',  '740899511001', 'COMPUTADORA', 'Lenovo', 'ThinkCentre M70q', 'MJ0BIO01', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-BIO-01', '{"cpu":"Intel Core i5-12400T","ram":"16 GB","uso":"Microscopio digital"}', '2024-09-02', 'Mesa 01', 'resplab2'),
    ('UNSCH-BIO-PC-02',  '740899511002', 'COMPUTADORA', 'Lenovo', 'ThinkCentre M70q', 'MJ0BIO02', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-BIO-01', '{"cpu":"Intel Core i5-12400T","ram":"16 GB"}', '2024-09-02', 'Mesa 02', 'resplab2'),
    ('UNSCH-BIO-IOT-01', '740899511003', 'IOT', 'Vaisala', 'GMW90 CO2/T/HR', 'VSL-GMW90-7795', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-BIO-01', '{"variables":["co2","temperatura","humedad"],"sensor":"SNS-BIO-01"}', '2025-01-20', 'Junto a la incubadora', 'resplab2'),
    ('UNSCH-BIO-LAP-01', '740899511004', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XB201', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-BIO-01', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB"}', '2025-03-01', 'Armario del responsable', 'resplab2'),
    -- LAB-IC-01
    ('UNSCH-IC-PC-01',  '740899512001', 'COMPUTADORA', 'HP', 'ProDesk 400 G7', '8CGIC0001', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IC-01', '{"cpu":"Intel Core i5-10500","ram":"16 GB","uso":"Software de ensayo triaxial"}', '2023-10-12', 'Mesa 01', 'resplab3'),
    ('UNSCH-IC-PC-02',  '740899512002', 'COMPUTADORA', 'HP', 'ProDesk 400 G7', '8CGIC0002', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IC-01', '{"cpu":"Intel Core i5-10500","ram":"16 GB"}', '2023-10-12', 'Mesa 02', 'resplab3'),
    ('UNSCH-IC-LAP-01', '740899512003', 'LAPTOP', 'Lenovo', 'ThinkPad T14 Gen 3', 'PF3XC301', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IC-01', '{"cpu":"AMD Ryzen 7 PRO 6850U","ram":"16 GB","uso":"Trabajo de campo"}', '2025-03-01', 'Armario del responsable', 'resplab3'),
    ('UNSCH-IC-PRY-01', '740899512004', 'PROYECTOR', 'Epson', 'PowerLite X51', 'X4KJ9101102', 'OPERATIVO', 'DISPONIBLE', 'ACTIVO', 'LAB-IC-01', '{"lumenes":3800}', '2023-06-01', 'Techo', 'resplab3')
  ) AS v(codigo, sbn, categoria, marca, modelo, serie, condicion, disponibilidad, situacion, lab, specs, fecha, posicion, custodio)
ON CONFLICT DO NOTHING;

-- Activos con alta registrada (historial de la ficha)
INSERT INTO eventos_dominio (id, entidad, entidad_id, tipo_evento, estado_previo, estado_nuevo, motivo, datos, usuario_id, ocurrido_en)
SELECT pg_temp.k('ev-alta-' || a.codigo_institucional), 'ACTIVO', a.id, 'ALTA_ACTIVO', NULL, 'OPERATIVO',
       'Alta inicial (datos de demostración)',
       jsonb_build_object('codigoInstitucional', a.codigo_institucional, 'laboratorioId', a.laboratorio_id),
       pg_temp.u('admin'), COALESCE(a.fecha_adquisicion::timestamptz + interval '9 hours', a.creado_en)
  FROM activos a
 WHERE a.tenant_id = '00000000-0000-4000-8000-000000000001'
ON CONFLICT DO NOTHING;

-- Componentes del servidor
INSERT INTO componentes_activo (id, activo_id, tipo_componente, marca, modelo, numero_serie, capacidad, estado) VALUES
  (pg_temp.k('comp-srv-cpu1'), pg_temp.act('UNSCH-SRV-001'), 'PROCESADOR', 'Intel',   'Xeon Silver 4214', 'SRV4214-A', '12 núcleos',  'ACTIVO'),
  (pg_temp.k('comp-srv-cpu2'), pg_temp.act('UNSCH-SRV-001'), 'PROCESADOR', 'Intel',   'Xeon Silver 4214', 'SRV4214-B', '12 núcleos',  'ACTIVO'),
  (pg_temp.k('comp-srv-ram'),  pg_temp.act('UNSCH-SRV-001'), 'MEMORIA_RAM', 'Samsung', 'M393A4K40DB3',    'RAM-R740-01', '128 GB DDR4', 'ACTIVO'),
  (pg_temp.k('comp-srv-hdd1'), pg_temp.act('UNSCH-SRV-001'), 'DISCO',      'Seagate', 'ST1200MM0129',     'WFK1A0B1',  '1.2 TB SAS',  'ACTIVO'),
  (pg_temp.k('comp-srv-hdd2'), pg_temp.act('UNSCH-SRV-001'), 'DISCO',      'Seagate', 'ST1200MM0129',     'WFK1A0B2',  '1.2 TB SAS',  'REEMPLAZADO'),
  (pg_temp.k('comp-pat014-psu'), pg_temp.act('UNSCH-PAT-014'), 'FUENTE_PODER', 'Dell', 'H260EBM-00', 'PSU-014', '260 W', 'ACTIVO')
ON CONFLICT DO NOTHING;

-- Topología de red y energía
INSERT INTO topologia_dependencias (id, activo_origen_id, activo_destino_id, tipo_dependencia, descripcion)
SELECT pg_temp.k('topo-pc-' || n), pg_temp.act('UNSCH-PAT-' || lpad(n::text, 3, '0')), pg_temp.act('UNSCH-SW-001'),
       'RED_LAN', 'Puerto Gi1/0/' || n || ' del switch de acceso'
  FROM generate_series(1, 20) AS n
ON CONFLICT DO NOTHING;

INSERT INTO topologia_dependencias (id, activo_origen_id, activo_destino_id, tipo_dependencia, descripcion) VALUES
  (pg_temp.k('topo-sw-rt'),  pg_temp.act('UNSCH-SW-001'),  pg_temp.act('UNSCH-RT-001'),  'UPLINK',  'Enlace troncal hacia el router de borde'),
  (pg_temp.k('topo-ap-sw'),  pg_temp.act('UNSCH-AP-001'),  pg_temp.act('UNSCH-SW-001'),  'RED_LAN', 'Alimentación PoE en Gi1/0/48'),
  (pg_temp.k('topo-srv-sw'), pg_temp.act('UNSCH-SRV-001'), pg_temp.act('UNSCH-SW-001'),  'RED_LAN', 'Bonding LACP Gi1/0/45-46'),
  (pg_temp.k('topo-srv-ups'), pg_temp.act('UNSCH-SRV-001'), pg_temp.act('UNSCH-UPS-001'), 'ENERGIA', 'Respaldo eléctrico del rack'),
  (pg_temp.k('topo-sw-ups'), pg_temp.act('UNSCH-SW-001'),  pg_temp.act('UNSCH-UPS-001'), 'ENERGIA', 'Respaldo eléctrico del rack')
ON CONFLICT DO NOTHING;

-- Garantías y contratos
INSERT INTO garantias_contratos (id, activo_id, proveedor, numero_contrato, fecha_inicio, fecha_fin, cobertura, estado)
SELECT pg_temp.k('gar-pat-' || n), pg_temp.act('UNSCH-PAT-' || lpad(n::text, 3, '0')),
       'Grupo Deltron S.A.', 'CONT-OTIC-2023-014', date '2023-03-15', date '2026-03-15',
       'Garantía on-site 36 meses: partes, mano de obra y reemplazo de disco', 'VENCIDA'
  FROM generate_series(2, 20, 2) AS n
ON CONFLICT DO NOTHING;

INSERT INTO garantias_contratos (id, activo_id, proveedor, numero_contrato, fecha_inicio, fecha_fin, cobertura, estado) VALUES
  (pg_temp.k('gar-srv'),   pg_temp.act('UNSCH-SRV-001'), 'Dell Perú S.A.C.', 'CONT-OTIC-2022-031', date '2022-11-04', (now() + interval '45 days')::date, 'ProSupport 24x7 con reemplazo en 4 horas', 'VIGENTE'),
  (pg_temp.k('gar-lap1'),  pg_temp.act('UNSCH-LAP-001'), 'Lenovo Perú',      'CONT-OTIC-2025-007', date '2025-03-01', date '2028-03-01', 'Premier Support 3 años', 'VIGENTE'),
  (pg_temp.k('gar-iqiot'), pg_temp.act('UNSCH-IQ-IOT-01'), 'Instrumentos Científicos del Sur', 'CONT-FIQMA-2025-002', date '2025-01-20', date '2027-01-20', 'Garantía del sensor y una recalibración anual', 'VIGENTE')
ON CONFLICT DO NOTHING;

-- Licencias de software y asignaciones
INSERT INTO licencias_software (id, nombre_software, fabricante, tipo_licencia, clave_referencia, cupos_totales, fecha_vencimiento) VALUES
  (pg_temp.k('lic-win11'),   'Windows 11 Education',  'Microsoft', 'CAMPUS',     'EES-UNSCH-2026',      80, (now() + interval '200 days')::date),
  (pg_temp.k('lic-matlab'),  'MATLAB R2026a',         'MathWorks', 'CAMPUS',     'TAH-UNSCH-40871',     40, (now() + interval '25 days')::date),
  (pg_temp.k('lic-autocad'), 'AutoCAD Civil 3D 2026', 'Autodesk',  'EDUCATIVA',  'EDU-UNSCH-CIV-11',    10, (now() + interval '310 days')::date),
  (pg_temp.k('lic-office'),  'Microsoft 365 A3',      'Microsoft', 'SUSCRIPCION', 'M365-A3-UNSCH',     120, (now() + interval '150 days')::date),
  (pg_temp.k('lic-packet'),  'Cisco Packet Tracer 8', 'Cisco',     'GRATUITA',   NULL,                  60, NULL),
  (pg_temp.k('lic-spss'),    'IBM SPSS Statistics 29', 'IBM',      'CONCURRENTE', 'SPSS-UNSCH-0099',     5, (now() - interval '12 days')::date)
ON CONFLICT DO NOTHING;

INSERT INTO asignaciones_licencia (id, licencia_id, activo_id, asignado_por_id, asignado_en)
SELECT pg_temp.k('asig-' || l.lic || '-' || a.codigo_institucional), pg_temp.k(l.lic), a.id, pg_temp.u('tecnico'),
       now() - interval '90 days'
  FROM (VALUES ('lic-win11', 'LAB-IS-01'), ('lic-win11', 'LAB-IS-03'), ('lic-packet', 'LAB-IS-01'),
               ('lic-office', 'LAB-IS-01'), ('lic-office', 'LAB-IS-03'), ('lic-autocad', 'LAB-IC-01')) AS l(lic, lab)
  JOIN activos a ON a.laboratorio_id = pg_temp.lab(l.lab) AND a.categoria IN ('COMPUTADORA', 'LAPTOP')
ON CONFLICT DO NOTHING;

INSERT INTO asignaciones_licencia (id, licencia_id, activo_id, asignado_por_id, asignado_en)
SELECT pg_temp.k('asig-lic-matlab-' || n), pg_temp.k('lic-matlab'), pg_temp.act('UNSCH-PAT-' || (100 + n)),
       pg_temp.u('tecnico'), now() - interval '60 days'
  FROM generate_series(1, 10) AS n
ON CONFLICT DO NOTHING;

UPDATE licencias_software l
   SET cupos_asignados = (SELECT count(*) FROM asignaciones_licencia s WHERE s.licencia_id = l.id)
 WHERE l.id IN (pg_temp.k('lic-win11'), pg_temp.k('lic-matlab'), pg_temp.k('lic-autocad'),
                pg_temp.k('lic-office'), pg_temp.k('lic-packet'), pg_temp.k('lic-spss'));

-- Traslados (papeletas)
INSERT INTO traslados_activos (id, codigo_papeleta, activo_id, laboratorio_origen_id, laboratorio_destino_id,
                               solicitado_por_id, aprobado_por_id, recibido_por_id, requiere_aprobacion_patrimonial,
                               documento_aprobacion, motivo, estado, creado_en) VALUES
  (pg_temp.k('tr-1'), 'TR-2026-D00001', pg_temp.act('UNSCH-PAT-107'), pg_temp.lab('LAB-IS-02'), pg_temp.lab('LAB-IS-03'),
   pg_temp.u('resplab'), NULL, NULL, false, NULL, 'Refuerzo de estaciones para el curso IS-488', 'PENDIENTE_RECEPCION', now() - interval '1 day'),
  (pg_temp.k('tr-2'), 'TR-2026-D00002', pg_temp.act('UNSCH-MON-001'), pg_temp.lab('DEP-IS-01'), pg_temp.lab('LAB-IS-03'),
   pg_temp.u('resplab'), NULL, NULL, true, NULL, 'Monitor adicional para la estación del docente', 'PENDIENTE_APROBACION', now() - interval '3 hours'),
  (pg_temp.k('tr-3'), 'TR-2026-D00003', pg_temp.act('UNSCH-IMP-001'), pg_temp.lab('DEP-IS-01'), pg_temp.lab('LAB-IS-03'),
   pg_temp.u('resplab'), pg_temp.u('admin'), pg_temp.u('resplab'), true, 'MEMO-045-2026-UCP', 'Instalación de impresora en el nuevo laboratorio', 'APLICADO', now() - interval '75 days'),
  (pg_temp.k('tr-4'), 'TR-2026-D00004', pg_temp.act('UNSCH-MON-002'), pg_temp.lab('DEP-IS-01'), pg_temp.lab('LAB-IS-02'),
   pg_temp.u('resplab'), NULL, NULL, true, NULL, 'Reemplazo temporal de monitor', 'CANCELADO', now() - interval '40 days')
ON CONFLICT DO NOTHING;

-- Bajas patrimoniales
INSERT INTO bajas_patrimoniales (id, codigo_expediente, activo_id, solicitado_por_id, motivo_solicitud,
                                 dictamen_tecnico_por_id, dictamen_resultado, dictamen_observacion,
                                 autorizado_por_id, resolucion_numero, estado, creado_en) VALUES
  (pg_temp.k('baja-1'), 'BAJ-2026-D00001', pg_temp.act('UNSCH-PAT-090'), pg_temp.u('resplab'),
   'Equipo con más de 12 años de uso; placa madre con capacitores dañados.', NULL, NULL, NULL, NULL, NULL, 'SOLICITADA', now() - interval '6 days'),
  (pg_temp.k('baja-2'), 'BAJ-2026-D00002', pg_temp.act('UNSCH-MON-003'), pg_temp.u('resplab'),
   'Panel con líneas verticales permanentes.', pg_temp.u('tecnico'), 'OBSOLETO',
   'Repuesto de panel descontinuado; costo de reparación supera el 60 % del valor de reposición.', NULL, NULL, 'DICTAMINADA', now() - interval '20 days'),
  (pg_temp.k('baja-3'), 'BAJ-2026-D00003', pg_temp.act('UNSCH-PAT-091'), pg_temp.u('resplab'),
   'Equipo sin arranque tras descarga eléctrica.', pg_temp.u('tecnico'), 'IRREPARABLE',
   'Placa madre y fuente quemadas.', pg_temp.u('admin'), 'RR-0456-2026-UNSCH', 'AUTORIZADA', now() - interval '95 days')
ON CONFLICT DO NOTHING;

-- Préstamos de activos
INSERT INTO prestamos_activos (id, activo_id, laboratorio_id, responsable_entrega_id, solicitante_nombre, solicitante_documento,
                               fecha_devolucion_estimada, fecha_devolucion_real, observaciones_devolucion, estado, creado_en) VALUES
  (pg_temp.k('pres-1'), pg_temp.act('UNSCH-LAP-002'), pg_temp.lab('LAB-IS-03'), pg_temp.u('resplab'),
   'Rosa Mendoza Aronés', '41785236', now() + interval '2 days', NULL, NULL, 'VIGENTE', now() - interval '1 day'),
  (pg_temp.k('pres-2'), pg_temp.act('UNSCH-LAP-004'), pg_temp.lab('LAB-IS-03'), pg_temp.u('resplab'),
   'Renzo Taipe Huaytalla', '72458913', now() - interval '3 days', NULL, NULL, 'VENCIDO', now() - interval '10 days'),
  (pg_temp.k('pres-3'), pg_temp.act('UNSCH-LAP-005'), pg_temp.lab('LAB-IS-03'), pg_temp.u('resplab'),
   'Milagros Pariona Prado', '70125478', now() - interval '20 days', now() - interval '21 days',
   'Devuelta completa con cargador.', 'DEVUELTO', now() - interval '27 days')
ON CONFLICT DO NOTHING;

-- Jornadas de inventario físico
INSERT INTO jornadas_inventario (id, laboratorio_id, responsable_id, titulo, estado, total_esperados, total_escaneados, creado_en, cerrado_en) VALUES
  (pg_temp.k('jor-1'), pg_temp.lab('LAB-IS-02'), pg_temp.u('resplab'), 'Inventario anual 2026 — LAB-IS-02', 'ABIERTA', 15, 10, now() - interval '2 days', NULL),
  (pg_temp.k('jor-2'), pg_temp.lab('LAB-IS-01'), pg_temp.u('resplab'), 'Inventario semestral 2026-I — LAB-IS-01', 'CERRADA', 26, 26, now() - interval '160 days', now() - interval '159 days')
ON CONFLICT DO NOTHING;

INSERT INTO escaneos_inventario (id, jornada_id, activo_id, escaneado_por_id, estado_hallazgo, observacion, escaneado_en)
SELECT pg_temp.k('esc-jor1-' || n), pg_temp.k('jor-1'), pg_temp.act('UNSCH-PAT-' || (100 + n)), pg_temp.u('tecnico'),
       CASE n WHEN 4 THEN 'DANADO' WHEN 9 THEN 'UBICACION_DISTINTA' ELSE 'CONFORME' END,
       CASE n WHEN 4 THEN 'Carcasa con golpe lateral' WHEN 9 THEN 'Encontrado en el puesto PC-10' END,
       now() - interval '2 days' + n * interval '4 minutes'
  FROM generate_series(1, 10) AS n
ON CONFLICT DO NOTHING;

INSERT INTO escaneos_inventario (id, jornada_id, activo_id, escaneado_por_id, estado_hallazgo, escaneado_en)
SELECT pg_temp.k('esc-jor2-' || a.codigo_institucional), pg_temp.k('jor-2'), a.id, pg_temp.u('tecnico'), 'CONFORME',
       now() - interval '160 days'
  FROM activos a
 WHERE a.laboratorio_id = pg_temp.lab('LAB-IS-01')
ON CONFLICT DO NOTHING;

-- Insumos, lotes y kárdex (los lotes se arman en una tabla temporal para que kárdex y saldo cuadren)
INSERT INTO insumos (id, laboratorio_id, codigo, nombre, unidad_medida, stock_minimo) VALUES
  (pg_temp.k('ins-hcl'),     pg_temp.lab('LAB-IQ-01'),  'HCL-37',         'Ácido clorhídrico 37 %',          'L',       2),
  (pg_temp.k('ins-etanol'),  pg_temp.lab('LAB-IQ-01'),  'ETANOL-96',      'Etanol absoluto 96 %',            'L',       5),
  (pg_temp.k('ins-naoh'),    pg_temp.lab('LAB-IQ-01'),  'NAOH-PELLETS',   'Hidróxido de sodio en lentejas',  'kg',      1),
  (pg_temp.k('ins-guantes'), pg_temp.lab('LAB-IQ-01'),  'GUANTES-NITRILO', 'Guantes de nitrilo talla M',     'caja',   10),
  (pg_temp.k('ins-filtro'),  pg_temp.lab('LAB-IQ-01'),  'PAPEL-FILTRO',   'Papel filtro Whatman N.º 1',      'paquete', 5),
  (pg_temp.k('ins-agar'),    pg_temp.lab('LAB-BIO-01'), 'AGAR-NUTRITIVO', 'Agar nutritivo deshidratado',     'frasco',  3),
  (pg_temp.k('ins-alcohol'), pg_temp.lab('LAB-BIO-01'), 'ALCOHOL-70',     'Alcohol etílico 70 %',            'L',       4),
  (pg_temp.k('ins-petri'),   pg_temp.lab('LAB-BIO-01'), 'PLACAS-PETRI',   'Placas Petri descartables 90 mm', 'unidad', 100),
  (pg_temp.k('ins-utp'),     pg_temp.lab('LAB-IS-01'),  'CABLE-UTP-CAT6', 'Cable UTP categoría 6',           'm',      50),
  (pg_temp.k('ins-rj45'),    pg_temp.lab('LAB-IS-01'),  'CONECTOR-RJ45',  'Conector RJ45 cat. 6',            'unidad', 100),
  (pg_temp.k('ins-pasta'),   pg_temp.lab('LAB-IS-01'),  'PASTA-TERMICA',  'Pasta térmica Arctic MX-4',       'jeringa', 3)
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE _demo_lotes (insumo text, lote text, vence date, ingreso numeric, salida numeric, usuario text, dias int)
  ON COMMIT DROP;
INSERT INTO _demo_lotes VALUES
  ('ins-hcl',     'HCL-2026-01',   (now() + interval '400 days')::date, 5,   3.5, 'resplab2', 120),
  ('ins-hcl',     'HCL-2026-02',   (now() + interval '640 days')::date, 2.5, 0,   'resplab2',  15),
  ('ins-etanol',  'ETA-2026-01',   (now() + interval '300 days')::date, 10,  7,   'resplab2',  90),
  ('ins-naoh',    'NAOH-2025-07',  (now() - interval '10 days')::date,  2,   1.2, 'resplab2', 200),
  ('ins-guantes', 'GNT-2026-03',   (now() + interval '900 days')::date, 20,  14,  'resplab2',  60),
  ('ins-filtro',  'PF-2026-01',    NULL,                                10,  4,   'resplab2',  80),
  ('ins-agar',    'AGR-2026-02',   (now() + interval '25 days')::date,  6,   4,   'resplab2',  70),
  ('ins-alcohol', 'ALC-2026-04',   (now() + interval '500 days')::date, 12,  5,   'resplab2',  45),
  ('ins-petri',   'PTR-2026-05',   NULL,                                500, 430, 'resplab2',  50),
  ('ins-utp',     'UTP-2026-01',   NULL,                                305, 280, 'resplab',  110),
  ('ins-rj45',    'RJ45-2026-01',  NULL,                                500, 220, 'resplab',  110),
  ('ins-pasta',   'MX4-2026-01',   (now() + interval '700 days')::date, 5,   2,   'resplab',   30);

INSERT INTO insumo_lotes (id, insumo_id, lote_codigo, fecha_vencimiento, saldo, creado_en)
SELECT pg_temp.k('lote-' || l.lote), pg_temp.k(l.insumo), l.lote, l.vence, l.ingreso - l.salida,
       now() - l.dias * interval '1 day'
  FROM _demo_lotes l
ON CONFLICT DO NOTHING;

INSERT INTO kardex_movimientos (id, lote_id, tipo_movimiento, cantidad, saldo_resultante, motivo, usuario_id, registrado_en)
SELECT pg_temp.k('kdx-in-' || l.lote), pg_temp.k('lote-' || l.lote), 'INGRESO', l.ingreso, l.ingreso,
       'Ingreso por orden de compra (demo)', pg_temp.u(l.usuario), now() - l.dias * interval '1 day'
  FROM _demo_lotes l
UNION ALL
SELECT pg_temp.k('kdx-out-' || l.lote), pg_temp.k('lote-' || l.lote), 'SALIDA', l.salida, l.ingreso - l.salida,
       'Consumo en prácticas de laboratorio', pg_temp.u(l.usuario), now() - (l.dias / 2) * interval '1 day'
  FROM _demo_lotes l
 WHERE l.salida > 0
ON CONFLICT DO NOTHING;

-- Repuestos del almacén y despachos
INSERT INTO repuestos_almacen (id, laboratorio_id, codigo, nombre, stock_actual, stock_minimo, unidad) VALUES
  (pg_temp.k('rep-ram'),     pg_temp.lab('DEP-IS-01'), 'RAM-DDR4-8GB', 'Memoria RAM DDR4 8 GB 3200 MHz', 6, 4, 'UNIDAD'),
  (pg_temp.k('rep-ssd'),     pg_temp.lab('DEP-IS-01'), 'SSD-480GB',    'Disco SSD SATA 480 GB',          2, 3, 'UNIDAD'),
  (pg_temp.k('rep-psu'),     pg_temp.lab('DEP-IS-01'), 'FUENTE-260W',  'Fuente de poder Dell 260 W',     1, 2, 'UNIDAD'),
  (pg_temp.k('rep-teclado'), pg_temp.lab('DEP-IS-01'), 'TECLADO-USB',  'Teclado USB en español',        11, 5, 'UNIDAD'),
  (pg_temp.k('rep-mouse'),   pg_temp.lab('DEP-IS-01'), 'MOUSE-USB',    'Mouse óptico USB',              14, 5, 'UNIDAD'),
  (pg_temp.k('rep-hdmi'),    pg_temp.lab('DEP-IS-01'), 'CABLE-HDMI-3M', 'Cable HDMI 3 m',                0, 2, 'UNIDAD')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M3 · Mesa de ayuda: incidencias en todo el ciclo de vida
--   REGISTRADA → ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION → RESUELTA → CERRADA | CANCELADA
-- ==============================================================================
INSERT INTO tickets_incidencia (id, codigo_ticket, activo_id, laboratorio_id, reportado_por_id, tecnico_asignado_id,
                                titulo_falla, descripcion, prioridad, estado, categoria_falla, severidad_reportada,
                                afecta_practica_en_curso, informante_externo, motivo_cancelacion,
                                fecha_creacion, fecha_resolucion, fecha_cierre)
SELECT pg_temp.k('tk-' || t.n), 'INC-2026-9' || lpad(t.n::text, 5, '0'), pg_temp.act(t.activo), pg_temp.lab(t.lab),
       pg_temp.u(t.reporta), pg_temp.u(t.tecnico), t.titulo, t.descripcion, t.prioridad, t.estado, t.categoria, t.severidad,
       t.afecta, t.externo, t.motivo_cancel,
       now() - t.horas * interval '1 hour',
       CASE WHEN t.estado IN ('RESUELTA', 'CERRADA') THEN now() - (t.horas - 20) * interval '1 hour' END,
       CASE WHEN t.estado = 'CERRADA' THEN now() - (t.horas - 30) * interval '1 hour' END
  FROM (VALUES
    (1,  'UNSCH-PAT-005',   'LAB-IS-01',  'docente',   NULL,       'El equipo no enciende',                   'Al presionar el botón de encendido no hay luces ni ventiladores. El tomacorriente sí funciona.', 'MEDIA',   'REGISTRADA',     'HARDWARE',     'MEDIA',   false, NULL, NULL, 2),
    (2,  'UNSCH-PAT-008',   'LAB-IS-01',  'docente',   'tecnico',  'Pantalla azul al iniciar Windows',        'Error CRITICAL_PROCESS_DIED tras la última actualización. Se reinicia en bucle.',              'ALTA',    'ASIGNADA',       'SOFTWARE',     'ALTA',    true,  NULL, NULL, 26),
    (3,  'UNSCH-PAT-012',   'LAB-IS-01',  'resplab',   'tecnico',  'Sin conexión a la red',                   'El equipo no obtiene IP por DHCP; el resto del laboratorio sí navega.',                         'MEDIA',   'EN_DIAGNOSTICO', 'RED',          'MEDIA',   false, NULL, NULL, 50),
    (4,  'UNSCH-PAT-014',   'LAB-IS-01',  'docente',   'tecnico',  'Se apaga a los pocos minutos',            'Olor a quemado cerca de la fuente; se apaga sin aviso a los 5–10 minutos de uso.',              'ALTA',    'EN_ATENCION',    'HARDWARE',     'ALTA',    false, NULL, NULL, 74),
    (5,  'UNSCH-PAT-017',   'LAB-IS-01',  'docente',   'tecnico2', 'Chispazo en el tomacorriente del puesto', 'Al conectar el equipo saltó una chispa. Se inhabilitó el puesto PC-17 por seguridad.',          'CRITICA', 'ASIGNADA',       'ELECTRICA',    'CRITICA', true,  NULL, NULL, 5),
    (6,  'UNSCH-PAT-003',   'LAB-IS-01',  'estudiante', 'tecnico', 'Teclado con teclas trabadas',             'Las teclas A, S y Enter quedan presionadas.',                                                   'BAJA',    'RESUELTA',       'HARDWARE',     'BAJA',    false, NULL, NULL, 96),
    (7,  'UNSCH-PAT-009',   'LAB-IS-01',  'docente',   'tecnico',  'MATLAB indica licencia expirada',         'No permite abrir MATLAB durante la práctica de Señales.',                                       'MEDIA',   'CERRADA',        'SOFTWARE',     'MEDIA',   true,  NULL, NULL, 220),
    (8,  'UNSCH-PAT-010',   'LAB-IS-01',  'estudiante', NULL,      'Monitor sin imagen',                      'Reporte duplicado del mismo puesto.',                                                           'BAJA',    'CANCELADA',      'HARDWARE',     'BAJA',    false, NULL, 'Duplicado del ticket del mismo puesto; el monitor solo estaba apagado.', 30),
    (9,  'UNSCH-IQ-IOT-01', 'LAB-IQ-01',  NULL,        NULL,       'Sensor de CO2 con lecturas erráticas',    'Reporte por QR público: la pantalla muestra valores de CO2 que saltan entre 300 y 4000 ppm.',   'MEDIA',   'REGISTRADA',     'INSTRUMENTAL', 'MEDIA',   false, 'Estudiante (reporte QR anónimo)', NULL, 8),
    (10, 'UNSCH-PRY-001',   'LAB-IS-01',  'docente',   'tecnico',  'Proyector con imagen amarillenta',        'Colores degradados y brillo bajo.',                                                             'BAJA',    'CERRADA',        'HARDWARE',     'BAJA',    false, NULL, NULL, 960),
    (11, 'UNSCH-BIO-PC-02', 'LAB-BIO-01', 'resplab2',  'tecnico2', 'No reconoce la cámara del microscopio',   'El software de captura no detecta la cámara USB del microscopio.',                              'MEDIA',   'RESUELTA',       'SOFTWARE',     'MEDIA',   false, NULL, NULL, 120),
    (12, 'UNSCH-AP-001',    'LAB-IS-01',  'resplab',   'tecnico',  'Access point se reinicia constantemente', 'La red inalámbrica del laboratorio se cae cada 15 minutos.',                                    'ALTA',    'EN_DIAGNOSTICO', 'RED',          'ALTA',    true,  NULL, NULL, 30)
  ) AS t(n, activo, lab, reporta, tecnico, titulo, descripcion, prioridad, estado, categoria, severidad, afecta, externo, motivo_cancel, horas)
ON CONFLICT DO NOTHING;

-- Histórico: 24 incidencias cerradas en los últimos 7 meses (tendencias y MTTR en analítica)
INSERT INTO tickets_incidencia (id, codigo_ticket, activo_id, laboratorio_id, reportado_por_id, tecnico_asignado_id,
                                titulo_falla, descripcion, prioridad, estado, categoria_falla, severidad_reportada,
                                fecha_creacion, fecha_resolucion, fecha_cierre)
SELECT pg_temp.k('tk-' || n), 'INC-2026-9' || lpad(n::text, 5, '0'),
       pg_temp.act('UNSCH-PAT-' || (100 + (n % 15) + 1)), pg_temp.lab('LAB-IS-02'),
       pg_temp.u(CASE WHEN n % 3 = 0 THEN 'resplab' ELSE 'docente' END),
       pg_temp.u(CASE WHEN n % 4 = 0 THEN 'tecnico2' ELSE 'tecnico' END),
       (ARRAY['Disco duro con sectores dañados', 'Actualización de Ubuntu fallida', 'Puerto de red sin enlace',
              'Ventilador ruidoso', 'Mouse no responde', 'Sin salida de video'])[(n % 6) + 1],
       'Incidencia histórica generada para la demostración.',
       (ARRAY['BAJA', 'MEDIA', 'MEDIA', 'ALTA'])[(n % 4) + 1],
       'CERRADA',
       (ARRAY['HARDWARE', 'SOFTWARE', 'RED', 'HARDWARE', 'HARDWARE', 'HARDWARE'])[(n % 6) + 1],
       (ARRAY['BAJA', 'MEDIA', 'MEDIA', 'ALTA'])[(n % 4) + 1],
       now() - ((n - 100) * 9) * interval '1 day',
       now() - ((n - 100) * 9) * interval '1 day' + ((n % 5) * 6 + 4) * interval '1 hour',
       now() - ((n - 100) * 9) * interval '1 day' + ((n % 5) * 6 + 28) * interval '1 hour'
  FROM generate_series(101, 124) AS n
ON CONFLICT DO NOTHING;

-- Diagnósticos (incidencias que ya pasaron por EN_DIAGNOSTICO)
INSERT INTO diagnosticos_incidencia (id, incidencia_id, tecnico_id, causa_raiz, accion_propuesta, tiempo_estimado_minutos,
                                     requiere_repuestos, detalle_repuestos, registrado_en)
SELECT pg_temp.k('diag-' || d.n), pg_temp.k('tk-' || d.n), pg_temp.u(d.tecnico), d.causa, d.accion, d.minutos,
       d.repuestos, d.detalle, now() - d.horas * interval '1 hour'
  FROM (VALUES
    (4,  'tecnico',  'Fuente de poder con condensadores hinchados.', 'Reemplazar la fuente por una de 260 W del almacén.', 45, true, '1 × FUENTE-260W', 70),
    (6,  'tecnico',  'Membrana del teclado con residuos de líquido.', 'Reemplazar el teclado.', 15, true, '1 × TECLADO-USB', 92),
    (7,  'tecnico',  'Archivo de licencia del servidor FlexLM vencido.', 'Renovar el archivo de licencia y reiniciar el servicio.', 30, false, NULL, 216),
    (10, 'tecnico',  'Lámpara al final de su vida útil (4 200 h).', 'Reemplazar la lámpara.', 40, false, NULL, 950),
    (11, 'tecnico2', 'Driver UVC desinstalado por una actualización.', 'Reinstalar el driver del fabricante.', 20, false, NULL, 118)
  ) AS d(n, tecnico, causa, accion, minutos, repuestos, detalle, horas)
ON CONFLICT DO NOTHING;

INSERT INTO diagnosticos_incidencia (id, incidencia_id, tecnico_id, causa_raiz, accion_propuesta, tiempo_estimado_minutos, registrado_en)
SELECT pg_temp.k('diag-' || n), pg_temp.k('tk-' || n), pg_temp.u(CASE WHEN n % 4 = 0 THEN 'tecnico2' ELSE 'tecnico' END),
       'Causa identificada durante la revisión en sitio.', 'Corrección y prueba de funcionamiento.', 30 + (n % 5) * 15,
       now() - ((n - 100) * 9) * interval '1 day' + 2 * interval '1 hour'
  FROM generate_series(101, 124) AS n
ON CONFLICT DO NOTHING;

-- Mantenimientos correctivos (incidencias RESUELTAS/CERRADAS)
INSERT INTO mantenimientos_correctivos (id, incidencia_id, activo_id, tecnico_id, acciones_realizadas, resultado,
                                        observaciones, duracion_minutos, ejecutado_en)
SELECT pg_temp.k('mant-' || m.n), pg_temp.k('tk-' || m.n), pg_temp.act(m.activo), pg_temp.u(m.tecnico),
       m.acciones, 'EXITOSO', m.obs, m.minutos, now() - m.horas * interval '1 hour'
  FROM (VALUES
    (6,  'UNSCH-PAT-003',   'tecnico',  'Se reemplazó el teclado y se probó en Word y en la consola.', NULL, 12, 78),
    (7,  'UNSCH-PAT-009',   'tecnico',  'Se renovó la licencia campus y se reinició el servicio lmgrd.', 'Licencia vigente hasta el próximo ciclo.', 35, 200),
    (10, 'UNSCH-PRY-001',   'tecnico',  'Se cambió la lámpara ELPLP96 y se reinició el contador de horas.', NULL, 40, 940),
    (11, 'UNSCH-BIO-PC-02', 'tecnico2', 'Se reinstaló el driver UVC y se bloqueó su actualización automática.', NULL, 25, 100)
  ) AS m(n, activo, tecnico, acciones, obs, minutos, horas)
ON CONFLICT DO NOTHING;

INSERT INTO mantenimientos_correctivos (id, incidencia_id, activo_id, tecnico_id, acciones_realizadas, resultado, duracion_minutos, ejecutado_en)
SELECT pg_temp.k('mant-' || n), pg_temp.k('tk-' || n), pg_temp.act('UNSCH-PAT-' || (100 + (n % 15) + 1)),
       pg_temp.u(CASE WHEN n % 4 = 0 THEN 'tecnico2' ELSE 'tecnico' END),
       'Corrección aplicada y verificada con el usuario.', 'EXITOSO', 25 + (n % 5) * 20,
       now() - ((n - 100) * 9) * interval '1 day' + ((n % 5) * 6 + 3) * interval '1 hour'
  FROM generate_series(101, 124) AS n
ON CONFLICT DO NOTHING;

INSERT INTO despachos_repuestos (id, repuesto_id, mantenimiento_id, cantidad, despachado_por_id, motivo, despachado_en) VALUES
  (pg_temp.k('desp-1'), pg_temp.k('rep-teclado'), pg_temp.k('mant-6'), 1, pg_temp.u('resplab'), 'Reemplazo de teclado (INC-2026-900006)', now() - interval '79 hours'),
  (pg_temp.k('desp-2'), pg_temp.k('rep-psu'),     NULL,               1, pg_temp.u('resplab'), 'Reserva para INC-2026-900004 (en atención)', now() - interval '60 hours'),
  (pg_temp.k('desp-3'), pg_temp.k('rep-hdmi'),    NULL,               2, pg_temp.u('resplab'), 'Entrega a LAB-IS-03 para proyección',        now() - interval '15 days')
ON CONFLICT DO NOTHING;

-- Historial de estados de incidencias y activos
INSERT INTO eventos_dominio (id, entidad, entidad_id, tipo_evento, estado_previo, estado_nuevo, motivo, usuario_id, actor_sistema, ocurrido_en)
SELECT pg_temp.k('ev-tk-reg-' || t.codigo_ticket), 'INCIDENCIA', t.id, 'INCIDENCIA_REGISTRADA', NULL, 'REGISTRADA',
       t.titulo_falla, t.reportado_por_id, CASE WHEN t.reportado_por_id IS NULL THEN 'PUBLIC_QR' END, t.fecha_creacion
  FROM tickets_incidencia t
 WHERE t.id IN (SELECT pg_temp.k('tk-' || n) FROM generate_series(1, 124) n)
ON CONFLICT DO NOTHING;

INSERT INTO eventos_dominio (id, entidad, entidad_id, tipo_evento, estado_previo, estado_nuevo, motivo, usuario_id, ocurrido_en)
SELECT pg_temp.k('ev-tk-fin-' || t.codigo_ticket), 'INCIDENCIA', t.id, 'CAMBIO_ESTADO', 'REGISTRADA', t.estado,
       COALESCE(t.motivo_cancelacion, 'Transición registrada en la demo'),
       COALESCE(t.tecnico_asignado_id, pg_temp.u('admin')),
       COALESCE(t.fecha_cierre, t.fecha_resolucion, t.fecha_creacion + interval '1 hour')
  FROM tickets_incidencia t
 WHERE t.id IN (SELECT pg_temp.k('tk-' || n) FROM generate_series(1, 124) n)
   AND t.estado <> 'REGISTRADA'
ON CONFLICT DO NOTHING;

INSERT INTO eventos_dominio (id, entidad, entidad_id, tipo_evento, estado_previo, estado_nuevo, motivo, usuario_id, actor_sistema, ocurrido_en)
SELECT pg_temp.k('ev-act-falla-' || a.codigo_institucional), 'ACTIVO', a.id, 'CAMBIO_ESTADO', 'OPERATIVO', a.condicion_tecnica,
       'Cambio automático por incidencia abierta', NULL, 'SISTEMA:INCIDENCIAS', now() - interval '2 hours'
  FROM activos a
 WHERE a.tenant_id = '00000000-0000-4000-8000-000000000001'
   AND a.condicion_tecnica <> 'OPERATIVO'
ON CONFLICT DO NOTHING;

-- Base de conocimiento
INSERT INTO articulos_conocimiento (id, titulo, categoria_falla, sintomas, solucion_pasos, autor_id) VALUES
  (pg_temp.k('kb-1'), 'Equipo Dell OptiPlex no enciende', 'HARDWARE',
   'Sin luces ni ventiladores al presionar el botón de encendido.',
   '1. Verificar el tomacorriente con otro equipo. 2. Revisar el LED de la fuente (botón BIST). 3. Si el LED no enciende, reemplazar la fuente de 260 W. 4. Registrar el repuesto en el despacho.',
   pg_temp.u('tecnico')),
  (pg_temp.k('kb-2'), 'Pantalla azul CRITICAL_PROCESS_DIED tras actualización', 'SOFTWARE',
   'Reinicio en bucle con el código CRITICAL_PROCESS_DIED.',
   '1. Entrar a WinRE. 2. Desinstalar la última actualización de calidad. 3. Ejecutar sfc /scannow y DISM /RestoreHealth. 4. Pausar actualizaciones 7 días.',
   pg_temp.u('tecnico')),
  (pg_temp.k('kb-3'), 'Licencia MATLAB campus vencida', 'SOFTWARE',
   'MATLAB muestra "License Manager Error -10".',
   '1. Descargar el nuevo license.dat del portal MathWorks. 2. Reemplazarlo en el servidor FlexLM. 3. Reiniciar lmgrd. 4. Verificar con lmstat -a.',
   pg_temp.u('tecnico')),
  (pg_temp.k('kb-4'), 'Equipo sin IP por DHCP', 'RED',
   'La tarjeta de red muestra 169.254.x.x.',
   '1. Comprobar el enlace en el switch (show interface status). 2. Revisar port-security y VLAN asignada. 3. Liberar y renovar la IP. 4. Cambiar el patch cord si hay errores CRC.',
   pg_temp.u('tecnico2'))
ON CONFLICT DO NOTHING;

-- Mantenimiento preventivo
INSERT INTO ordenes_mantenimiento_preventivo (id, activo_id, laboratorio_id, programado_por_id, tecnico_asignado_id,
                                              fecha_programada, checklist_plantilla, estado, resultado, checklist_ejecutado,
                                              observaciones, iniciado_en, completado_en)
SELECT pg_temp.k('prev-' || p.n), pg_temp.act(p.activo), pg_temp.lab(p.lab), pg_temp.u('resplab'), pg_temp.u(p.tecnico),
       (now() + p.dias * interval '1 day')::date,
       -- Formato que normaliza el adaptador web: {id, etiqueta, completado}
       '[{"id":"limpieza","etiqueta":"Limpieza interna con aire comprimido","completado":false},{"id":"temperaturas","etiqueta":"Revisión de temperaturas (CPU < 80 °C)","completado":false},{"id":"smart","etiqueta":"Verificación SMART del disco","completado":false},{"id":"firmware","etiqueta":"Actualización de firmware/BIOS","completado":false}]'::jsonb,
       p.estado,
       CASE WHEN p.estado = 'COMPLETADO' THEN 'EXITOSO' END,
       CASE WHEN p.estado = 'COMPLETADO' THEN '[{"id":"limpieza","etiqueta":"Limpieza interna con aire comprimido","completado":true},{"id":"temperaturas","etiqueta":"Revisión de temperaturas (CPU < 80 °C)","completado":true},{"id":"smart","etiqueta":"Verificación SMART del disco","completado":true},{"id":"firmware","etiqueta":"Actualización de firmware/BIOS","completado":false}]'::jsonb END,
       p.obs,
       CASE WHEN p.estado IN ('EN_EJECUCION', 'COMPLETADO') THEN now() + p.dias * interval '1 day' END,
       CASE WHEN p.estado = 'COMPLETADO' THEN now() + p.dias * interval '1 day' + interval '50 minutes' END
  FROM (VALUES
    (1, 'UNSCH-PAT-101', 'LAB-IS-02', 'tecnico',  7,   'PROGRAMADO',   NULL),
    (2, 'UNSCH-PAT-102', 'LAB-IS-02', 'tecnico',  7,   'PROGRAMADO',   NULL),
    (3, 'UNSCH-PAT-103', 'LAB-IS-02', 'tecnico2', 14,  'PROGRAMADO',   NULL),
    (4, 'UNSCH-PAT-104', 'LAB-IS-02', 'tecnico2', 14,  'PROGRAMADO',   NULL),
    (5, 'UNSCH-PAT-105', 'LAB-IS-02', 'tecnico',  -4,  'PROGRAMADO',   'Orden vencida: no se ejecutó en la fecha programada.'),
    (6, 'UNSCH-SRV-001', 'LAB-IS-01', 'tecnico',  0,   'EN_EJECUCION', 'Ventana de mantenimiento de 08:00 a 10:00.'),
    (7, 'UNSCH-PAT-002', 'LAB-IS-01', 'tecnico',  -30, 'COMPLETADO',   'Sin observaciones.'),
    (8, 'UNSCH-PAT-004', 'LAB-IS-01', 'tecnico',  -30, 'COMPLETADO',   'Se reemplazó la pasta térmica.'),
    (9, 'UNSCH-UPS-001', 'LAB-IS-01', 'tecnico2', -60, 'COMPLETADO',   'Baterías al 92 % de capacidad.'),
    (10, 'UNSCH-PAT-106', 'LAB-IS-02', 'tecnico', -10, 'CANCELADO',    'Cancelada: el equipo estaba asignado a un examen.')
  ) AS p(n, activo, lab, tecnico, dias, estado, obs)
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M3 · Seguridad y salud en el trabajo (SST)
-- ==============================================================================
INSERT INTO hojas_seguridad_msds (id, codigo_sustancia, nombre_sustancia, pictogramas_sga, epp_obligatorio,
                                  instrucciones_emergencia, documento_url, vigente) VALUES
  (pg_temp.k('msds-hcl'), 'HCL-37', 'Ácido clorhídrico 37 %', '["GHS05","GHS07"]', '["GAFAS_SEGURIDAD","GUANTES_NITRILO","MANDIL","CAMPANA_EXTRACCION"]',
   'Contacto con piel: lavar con abundante agua 15 min. Inhalación: llevar a la víctima al aire libre. Derrame: neutralizar con bicarbonato de sodio.',
   '/documentos/msds/hcl-37.pdf', true),
  (pg_temp.k('msds-etanol'), 'ETANOL-96', 'Etanol absoluto 96 %', '["GHS02","GHS07"]', '["GAFAS_SEGURIDAD","GUANTES_NITRILO","MANDIL"]',
   'Inflamable: alejar de fuentes de ignición. Incendio: usar extintor de CO2 o PQS. Ojos: lavar con agua 15 min.',
   '/documentos/msds/etanol-96.pdf', true),
  (pg_temp.k('msds-naoh'), 'NAOH-PELLETS', 'Hidróxido de sodio', '["GHS05"]', '["GAFAS_SEGURIDAD","CARETA_FACIAL","GUANTES_NITRILO","MANDIL"]',
   'Corrosivo: lavar la piel con agua abundante, no neutralizar con ácido. Ojos: lavaojos 15 min y atención médica.',
   '/documentos/msds/naoh.pdf', true),
  (pg_temp.k('msds-h2so4'), 'H2SO4-98', 'Ácido sulfúrico 98 %', '["GHS05"]', '["GAFAS_SEGURIDAD","CARETA_FACIAL","GUANTES_NEOPRENO","MANDIL","CAMPANA_EXTRACCION"]',
   'Nunca agregar agua al ácido. Contacto: retirar ropa y usar ducha de emergencia.',
   '/documentos/msds/h2so4-98.pdf', true),
  (pg_temp.k('msds-formol'), 'FORMALDEHIDO-37', 'Formaldehído 37 %', '["GHS06","GHS08","GHS05"]', '["GAFAS_SEGURIDAD","RESPIRADOR_FILTRO_FORMALDEHIDO","GUANTES_NITRILO","MANDIL"]',
   'Cancerígeno: manipular solo en campana. Inhalación: aire fresco y atención médica inmediata.',
   '/documentos/msds/formaldehido-37.pdf', false)
ON CONFLICT DO NOTHING;

INSERT INTO dispositivos_emergencia_sst (id, laboratorio_id, codigo_dispositivo, tipo_dispositivo, ubicacion_detalle,
                                         fecha_vencimiento_carga, estado_operativo) VALUES
  (pg_temp.k('sst-ext-is01'),  pg_temp.lab('LAB-IS-01'),  'EXT-IS-01',      'EXTINTOR',         'Junto a la puerta de ingreso',  (now() + interval '180 days')::date, 'VIGENTE'),
  (pg_temp.k('sst-det-is02'),  pg_temp.lab('LAB-IS-02'),  'DET-IS-02',      'DETECTOR_HUMO',    'Techo, centro del aula',        NULL,                                'VIGENTE'),
  (pg_temp.k('sst-ext-iq01'),  pg_temp.lab('LAB-IQ-01'),  'EXT-IQ-01',      'EXTINTOR',         'Pared sur, junto a la campana', (now() - interval '15 days')::date,  'VENCIDO'),
  (pg_temp.k('sst-duc-iq01'),  pg_temp.lab('LAB-IQ-01'),  'DUCHA-IQ-01',    'DUCHA_EMERGENCIA', 'Esquina noreste',               NULL,                                'VIGENTE'),
  (pg_temp.k('sst-lav-iq01'),  pg_temp.lab('LAB-IQ-01'),  'LAVAOJOS-IQ-01', 'LAVAOJOS',         'Lavadero principal',            NULL,                                'OBSERVADO'),
  (pg_temp.k('sst-bot-bio01'), pg_temp.lab('LAB-BIO-01'), 'BOT-BIO-01',     'BOTIQUIN',         'Pared de ingreso',              (now() + interval '60 days')::date,  'VIGENTE'),
  (pg_temp.k('sst-ext-bio01'), pg_temp.lab('LAB-BIO-01'), 'EXT-BIO-01',     'EXTINTOR',         'Junto a la autoclave',          (now() + interval '20 days')::date,  'VIGENTE'),
  (pg_temp.k('sst-ala-ic01'),  pg_temp.lab('LAB-IC-01'),  'ALARMA-IC-01',   'ALARMA',           'Pasillo del pabellón C',        NULL,                                'VIGENTE')
ON CONFLICT DO NOTHING;

INSERT INTO inspecciones_dispositivos_sst (id, dispositivo_id, inspector_id, checklist_resultado, resultado, observaciones, inspeccionado_en) VALUES
  (pg_temp.k('insp-1'), pg_temp.k('sst-ext-is01'), pg_temp.u('tecnico'),  '{"presion_manometro":"OK","precinto":"OK","manguera":"OK","senalizacion":"OK"}', 'CONFORME', NULL, now() - interval '20 days'),
  (pg_temp.k('insp-2'), pg_temp.k('sst-ext-iq01'), pg_temp.u('resplab2'), '{"presion_manometro":"BAJA","precinto":"OK","manguera":"OK","senalizacion":"OK"}', 'NO_CONFORME', 'Carga vencida; solicitar recarga a la empresa contratista.', now() - interval '10 days'),
  (pg_temp.k('insp-3'), pg_temp.k('sst-lav-iq01'), pg_temp.u('resplab2'), '{"caudal":"BAJO","agua_limpia":"OK","acceso_libre":"OK"}', 'NO_CONFORME', 'Caudal insuficiente en la boquilla izquierda.', now() - interval '4 days'),
  (pg_temp.k('insp-4'), pg_temp.k('sst-duc-iq01'), pg_temp.u('resplab2'), '{"caudal":"OK","agua_limpia":"OK","acceso_libre":"OK"}', 'CONFORME', NULL, now() - interval '4 days'),
  (pg_temp.k('insp-5'), pg_temp.k('sst-bot-bio01'), pg_temp.u('resplab2'), '{"vendas":"OK","antisepticos":"OK","guantes":"FALTA"}', 'NO_CONFORME', 'Reponer guantes descartables.', now() - interval '35 days')
ON CONFLICT DO NOTHING;

INSERT INTO verificaciones_epp_practica (id, laboratorio_id, sesion_referencia, responsable_id, epp_exigido, conformidad_total, observaciones, registrado_en) VALUES
  (pg_temp.k('epp-1'), pg_temp.lab('LAB-IQ-01'),  'QU-241-A · Titulación ácido-base',    pg_temp.u('resplab2'), '["GAFAS_SEGURIDAD","GUANTES_NITRILO","MANDIL"]', true,  NULL, now() - interval '7 days'),
  (pg_temp.k('epp-2'), pg_temp.lab('LAB-IQ-01'),  'QU-241-A · Preparación de soluciones', pg_temp.u('resplab2'), '["GAFAS_SEGURIDAD","GUANTES_NITRILO","MANDIL"]', false, '3 estudiantes sin gafas; se les prestó del stock del laboratorio.', now() - interval '2 days'),
  (pg_temp.k('epp-3'), pg_temp.lab('LAB-BIO-01'), 'BI-231-A · Siembra en placa',         pg_temp.u('resplab2'), '["GUANTES_NITRILO","MANDIL","MASCARILLA"]',       true,  NULL, now() - interval '5 days')
ON CONFLICT DO NOTHING;

INSERT INTO prestamos_kits_instrumental (id, laboratorio_id, responsable_entrega_id, receptor_identificacion, receptor_nombre,
                                         items_checklist, trazo_aceptacion_hash, estado, entregado_en, devuelto_en, observaciones_devolucion) VALUES
  (pg_temp.k('kit-1'), pg_temp.lab('LAB-IS-01'), pg_temp.u('resplab'), '2022000101', pg_temp.alumno(1),
   '[{"item":"Crimpeadora RJ45","cantidad":1,"estado":"BUENO"},{"item":"Probador de cable","cantidad":1,"estado":"BUENO"},{"item":"Pelacables","cantidad":1,"estado":"BUENO"}]',
   pg_temp.sha('kit-1'), 'ABIERTO', now() - interval '3 hours', NULL, NULL),
  (pg_temp.k('kit-2'), pg_temp.lab('LAB-IQ-01'), pg_temp.u('resplab2'), '2023000214', pg_temp.alumno(14),
   '[{"item":"Bureta 50 mL","cantidad":2,"estado":"BUENO"},{"item":"Pipeta volumétrica 10 mL","cantidad":2,"estado":"BUENO"},{"item":"Matraz Erlenmeyer 250 mL","cantidad":3,"estado":"BUENO"}]',
   -- 'DEVUELTO_CON_OBSERVACION' (24) no cabe en estado VARCHAR(20): se usa DEVUELTO + observación
   pg_temp.sha('kit-2'), 'DEVUELTO', now() - interval '6 days', now() - interval '6 days' + interval '3 hours',
   'Un matraz Erlenmeyer devuelto con fisura; se registró merma.'),
  (pg_temp.k('kit-3'), pg_temp.lab('LAB-BIO-01'), pg_temp.u('resplab2'), '2022000307', pg_temp.alumno(7),
   '[{"item":"Asa de siembra","cantidad":2,"estado":"BUENO"},{"item":"Mechero Bunsen","cantidad":1,"estado":"BUENO"}]',
   pg_temp.sha('kit-3'), 'DEVUELTO', now() - interval '12 days', now() - interval '12 days' + interval '2 hours', NULL)
ON CONFLICT DO NOTHING;

INSERT INTO residuos_peligrosos (id, laboratorio_id, tipo_residuo, descripcion, cantidad_kg, manifiesto_codigo, operador_disposicion, estado, registrado_por_id, creado_en) VALUES
  (pg_temp.k('res-1'), pg_temp.lab('LAB-IQ-01'),  'RESPEL',       'Soluciones ácidas neutralizadas de titulación', 12.5, NULL,             NULL,                          'ALMACENADO', pg_temp.u('resplab2'), now() - interval '8 days'),
  (pg_temp.k('res-2'), pg_temp.lab('LAB-BIO-01'), 'BIOPELIGROSO', 'Placas Petri con cultivos autoclavados',        4.2,  'MAN-2026-0331', 'EPS-RS Ambiental Andina SAC', 'DISPUESTO',  pg_temp.u('resplab2'), now() - interval '30 days'),
  (pg_temp.k('res-3'), pg_temp.lab('DEP-IS-01'),  'RAEE',         'Monitores CRT y teclados dados de baja',        38,   NULL,             NULL,                          'ALMACENADO', pg_temp.u('resplab'),  now() - interval '50 days')
ON CONFLICT DO NOTHING;

INSERT INTO muestras_custodia (id, codigo_muestra, laboratorio_id, descripcion, custodio_actual_id, estado, historial_cadena, creado_en) VALUES
  (pg_temp.k('mue-1'), 'MUE-BIO-2026-0012', pg_temp.lab('LAB-BIO-01'), 'Muestra de agua del río Cachi para análisis de coliformes', pg_temp.u('resplab2'), 'EN_CUSTODIA',
   jsonb_build_array(jsonb_build_object('custodioId', pg_temp.u('resplab2'), 'fecha', now() - interval '3 days', 'accion', 'INGRESO')), now() - interval '3 days'),
  (pg_temp.k('mue-2'), 'MUE-IC-2026-0045', pg_temp.lab('LAB-IC-01'), 'Muestra de suelo (calicata C-3) para ensayo de Proctor', pg_temp.u('resplab3'), 'EN_CUSTODIA',
   jsonb_build_array(jsonb_build_object('custodioId', pg_temp.u('resplab3'), 'fecha', now() - interval '9 days', 'accion', 'INGRESO'),
                     jsonb_build_object('custodioId', pg_temp.u('resplab3'), 'fecha', now() - interval '2 days', 'accion', 'ENSAYO_PARCIAL')), now() - interval '9 days')
ON CONFLICT DO NOTHING;

-- Metrología
INSERT INTO calibraciones_metrologia (id, activo_id, laboratorio_calibrador, patron_referencia, incertidumbre,
                                      fecha_calibracion, proxima_calibracion, resultado, registrado_por_id) VALUES
  (pg_temp.k('cal-1'), pg_temp.act('UNSCH-BIO-IOT-01'), 'INACAL — Dirección de Metrología', 'Gas patrón CO2 1000 ppm', '± 30 ppm', (now() - interval '100 days')::date, (now() + interval '265 days')::date, 'CONFORME', pg_temp.u('resplab2')),
  (pg_temp.k('cal-2'), pg_temp.act('UNSCH-IQ-IOT-01'),  'INACAL — Dirección de Metrología', 'Gas patrón CO2 1000 ppm', '± 30 ppm', (now() - interval '340 days')::date, (now() + interval '25 days')::date, 'CONFORME', pg_temp.u('resplab2'))
ON CONFLICT DO NOTHING;

INSERT INTO certificados_metrologia (id, calibracion_id, numero_certificado, archivo_object_key, emitido_en) VALUES
  (pg_temp.k('cert-1'), pg_temp.k('cal-1'), 'LCM-2026-08812', 'metrologia/LCM-2026-08812.pdf', (now() - interval '98 days')::date),
  (pg_temp.k('cert-2'), pg_temp.k('cal-2'), 'LCM-2025-12047', 'metrologia/LCM-2025-12047.pdf', (now() - interval '338 days')::date)
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M6 · Gestión académica de laboratorios
-- ==============================================================================
INSERT INTO grupos_practica (id, laboratorio_id, periodo_academico, codigo_asignatura, nombre_asignatura, grupo_codigo,
                             docente_responsable_nombre, registrado_por_id) VALUES
  (pg_temp.k('grp-is441-a'), pg_temp.lab('LAB-IS-01'),  '2026-II', 'IS-441', 'Redes y Comunicación de Datos II', 'A', 'Docente UNSCH',         pg_temp.u('resplab')),
  (pg_temp.k('grp-is441-b'), pg_temp.lab('LAB-IS-01'),  '2026-II', 'IS-441', 'Redes y Comunicación de Datos II', 'B', 'Rosa Mendoza Aronés',   pg_temp.u('resplab')),
  (pg_temp.k('grp-is342-a'), pg_temp.lab('LAB-IS-02'),  '2026-II', 'IS-342', 'Programación Orientada a Objetos', 'A', 'Docente UNSCH',         pg_temp.u('resplab')),
  (pg_temp.k('grp-is488-a'), pg_temp.lab('LAB-IS-03'),  '2026-II', 'IS-488', 'Ingeniería de Software II',        'A', 'Rosa Mendoza Aronés',   pg_temp.u('resplab')),
  (pg_temp.k('grp-qu241-a'), pg_temp.lab('LAB-IQ-01'),  '2026-II', 'QU-241', 'Química Analítica',                'A', 'Héctor Bendezú Ochoa',  pg_temp.u('resplab2')),
  (pg_temp.k('grp-bi231-a'), pg_temp.lab('LAB-BIO-01'), '2026-II', 'BI-231', 'Microbiología General',            'A', 'Gladys Ayala Cisneros', pg_temp.u('resplab2')),
  (pg_temp.k('grp-ic345-a'), pg_temp.lab('LAB-IC-01'),  '2026-II', 'IC-345', 'Mecánica de Suelos I',             'A', 'Wilfredo Ccoyllo Ramos', pg_temp.u('resplab3'))
ON CONFLICT DO NOTHING;

-- Matrículas por puesto (estudiante ↔ estación)
INSERT INTO matriculas_puesto_grupo (id, grupo_id, puesto_id, codigo_estudiante, nombre_estudiante, asignado_por_id, asignado_en)
SELECT pg_temp.k('mat-' || g.grupo || '-' || n), pg_temp.k(g.grupo),
       pg_temp.pto(g.lab, 'PC-' || lpad(n::text, 2, '0')),
       g.prefijo || lpad((g.base + n)::text, 4, '0'),
       pg_temp.alumno(g.base + n),
       pg_temp.u('resplab'), now() - interval '100 days'
  FROM (VALUES ('grp-is441-a', 'LAB-IS-01', '2022', 100, 16),
               ('grp-is441-b', 'LAB-IS-01', '2022', 200, 12),
               ('grp-is342-a', 'LAB-IS-02', '2024', 300, 14),
               ('grp-is488-a', 'LAB-IS-03', '2021', 400, 10)) AS g(grupo, lab, prefijo, base, total)
 CROSS JOIN LATERAL generate_series(1, g.total) AS n
ON CONFLICT DO NOTHING;

-- Sesiones: 6 cerradas del grupo IS-441-A (semanales) y una abierta hoy.
-- asistencias_detalle = { codigo_estudiante: {nombre_estudiante, puesto_id, puesto_etiqueta, presente, metodo, registrado_en} }
-- (forma que mapea el adaptador web). En la sesión abierta, 11 estudiantes ya marcaron por QR.
CREATE TEMP TABLE _demo_sesiones ON COMMIT DROP AS
SELECT s.n,
       pg_temp.k('ses-is441a-' || s.n) AS id,
       (ARRAY['Configuración básica de VLAN', 'Enrutamiento inter-VLAN', 'OSPF de área única', 'ACL estándar y extendidas',
              'NAT y PAT', 'DHCP y DHCP Relay', 'Port-security y STP'])[s.n] AS tema,
       CASE WHEN s.n = 7 THEN now() - interval '40 minutes'
            ELSE date_trunc('day', now()) - (7 - s.n) * interval '7 days' + interval '8 hours' END AS abierta,
       NULL::jsonb AS asistencias
  FROM generate_series(1, 7) AS s(n);

UPDATE _demo_sesiones s
   SET asistencias = (
     SELECT jsonb_object_agg(x.codigo_estudiante, jsonb_build_object(
              'nombre_estudiante', x.nombre_estudiante,
              'puesto_id', x.puesto_id,
              'puesto_etiqueta', x.etiqueta,
              'presente', x.presente,
              'metodo', CASE WHEN x.presente THEN (CASE WHEN x.orden % 5 = 0 THEN 'MANUAL' ELSE 'QR' END) ELSE 'PENDIENTE' END,
              'registrado_en', CASE WHEN x.presente THEN s.abierta + (3 + x.orden) * interval '1 minute' END))
       FROM (SELECT m.codigo_estudiante, m.nombre_estudiante, m.puesto_id, p.etiqueta,
                    row_number() OVER (ORDER BY p.codigo_puesto) AS orden,
                    CASE WHEN s.n = 7 THEN row_number() OVER (ORDER BY p.codigo_puesto) <= 11
                         ELSE abs(hashtext(m.codigo_estudiante) + s.n) % 9 <> 0 END AS presente
               FROM matriculas_puesto_grupo m
               JOIN puestos_trabajo p ON p.id = m.puesto_id
              WHERE m.grupo_id = pg_temp.k('grp-is441-a')) x);

INSERT INTO sesiones_practica (id, grupo_id, laboratorio_id, tema_practica, guia_practica_codigo, estado, asistencias_detalle,
                               incidencias_observadas, abierta_por_id, cerrada_por_id, abierta_en, cerrada_en, hash_bitacora)
SELECT s.id, pg_temp.k('grp-is441-a'), pg_temp.lab('LAB-IS-01'), s.tema, 'GP-IS441-' || lpad(s.n::text, 2, '0'),
       CASE WHEN s.n = 7 THEN 'ABIERTA' ELSE 'CERRADA' END,
       s.asistencias,
       CASE WHEN s.n = 4 THEN 'PC-14 se apagó durante la práctica (ver INC-2026-900004).' END,
       pg_temp.u('docente'),
       CASE WHEN s.n = 7 THEN NULL ELSE pg_temp.u('docente') END,
       s.abierta,
       CASE WHEN s.n = 7 THEN NULL ELSE s.abierta + interval '2 hours' END,
       CASE WHEN s.n = 7 THEN NULL ELSE pg_temp.sha(s.id::text || s.tema || s.asistencias::text) END
  FROM _demo_sesiones s
ON CONFLICT DO NOTHING;

INSERT INTO sesiones_practica (id, grupo_id, laboratorio_id, tema_practica, guia_practica_codigo, estado, asistencias_detalle,
                               abierta_por_id, cerrada_por_id, abierta_en, cerrada_en, hash_bitacora) VALUES
  (pg_temp.k('ses-qu241a-1'), pg_temp.k('grp-qu241-a'), pg_temp.lab('LAB-IQ-01'), 'Titulación ácido-base', 'GP-QU241-03', 'CERRADA',
   jsonb_build_object(
     '2023000214', jsonb_build_object('nombre_estudiante', pg_temp.alumno(14), 'presente', true,  'metodo', 'QR', 'registrado_en', now() - interval '7 days' + interval '5 minutes'),
     '2023000215', jsonb_build_object('nombre_estudiante', pg_temp.alumno(15), 'presente', true,  'metodo', 'QR', 'registrado_en', now() - interval '7 days' + interval '6 minutes'),
     '2023000216', jsonb_build_object('nombre_estudiante', pg_temp.alumno(16), 'presente', false, 'metodo', 'PENDIENTE')),
   pg_temp.u('docente2'), pg_temp.u('docente2'),
   now() - interval '7 days', now() - interval '7 days' + interval '3 hours', pg_temp.sha('ses-qu241a-1')),
  (pg_temp.k('ses-bi231a-1'), pg_temp.k('grp-bi231-a'), pg_temp.lab('LAB-BIO-01'), 'Siembra en placa y aislamiento', 'GP-BI231-05', 'CERRADA',
   jsonb_build_object(
     '2022000307', jsonb_build_object('nombre_estudiante', pg_temp.alumno(7), 'presente', true, 'metodo', 'QR',     'registrado_en', now() - interval '5 days' + interval '4 minutes'),
     '2022000308', jsonb_build_object('nombre_estudiante', pg_temp.alumno(8), 'presente', true, 'metodo', 'MANUAL', 'registrado_en', now() - interval '5 days' + interval '9 minutes')),
   pg_temp.u('docente2'), pg_temp.u('docente2'),
   now() - interval '5 days', now() - interval '5 days' + interval '2 hours', pg_temp.sha('ses-bi231a-1'))
ON CONFLICT DO NOTHING;

INSERT INTO encuestas_post_practica (id, sesion_id, laboratorio_id, calificacion_orden, calificacion_equipos, comentario, registrado_por_id, creado_en)
SELECT pg_temp.k('enc-' || s.n || '-' || e), s.id, pg_temp.lab('LAB-IS-01'),
       3 + (s.n + e) % 3, CASE WHEN s.n = 4 THEN 2 ELSE 3 + (s.n * e) % 3 END,
       CASE WHEN s.n = 4 AND e = 1 THEN 'Una PC se apagó a mitad de la práctica.'
            WHEN e = 2 THEN 'Buena práctica, el switch respondió bien.' END,
       pg_temp.u('estudiante'), s.abierta + interval '2 hours 10 minutes'
  FROM _demo_sesiones s CROSS JOIN generate_series(1, 3) AS e
 WHERE s.n < 7
ON CONFLICT DO NOTHING;

-- Reservas de laboratorio y Open Lab
INSERT INTO reservas_laboratorio (id, laboratorio_id, puesto_id, solicitante_id, tipo_reserva, fecha_inicio, fecha_fin, motivo, estado, creado_en) VALUES
  (pg_temp.k('rsv-1'), pg_temp.lab('LAB-IS-03'), NULL, pg_temp.u('docente'), 'DOCENCIA',
   date_trunc('day', now()) + interval '1 day 8 hours', date_trunc('day', now()) + interval '1 day 10 hours',
   'Sustentación de avances del proyecto IS-488', 'CONFIRMADA', now() - interval '2 days'),
  (pg_temp.k('rsv-2'), pg_temp.lab('LAB-IS-02'), pg_temp.pto('LAB-IS-02', 'PC-05'), pg_temp.u('estudiante'), 'OPEN_LAB',
   date_trunc('day', now()) + interval '2 days 15 hours', date_trunc('day', now()) + interval '2 days 17 hours',
   'Práctica libre de Java (laboratorio 6)', 'CONFIRMADA', now() - interval '1 day'),
  (pg_temp.k('rsv-3'), pg_temp.lab('LAB-IQ-01'), NULL, pg_temp.u('docente2'), 'INVESTIGACION',
   date_trunc('day', now()) + interval '3 days 9 hours', date_trunc('day', now()) + interval '3 days 13 hours',
   'Proyecto VRI-2026-018: caracterización de aguas del río Cachi', 'CONFIRMADA', now() - interval '4 days'),
  (pg_temp.k('rsv-4'), pg_temp.lab('LAB-IS-01'), NULL, pg_temp.u('docente'), 'DOCENCIA',
   date_trunc('day', now()) - interval '2 days' + interval '14 hours', date_trunc('day', now()) - interval '2 days' + interval '16 hours',
   'Recuperación de clase IS-441-B', 'CANCELADA', now() - interval '6 days'),
  (pg_temp.k('rsv-5'), pg_temp.lab('LAB-IS-01'), pg_temp.pto('LAB-IS-01', 'PC-11'), pg_temp.u('estudiante'), 'OPEN_LAB',
   date_trunc('day', now()) + interval '1 day 16 hours', date_trunc('day', now()) + interval '1 day 18 hours',
   'Preparación para la certificación CCNA', 'CONFIRMADA', now() - interval '5 hours')
ON CONFLICT DO NOTHING;

INSERT INTO corridas_experimentales (id, laboratorio_id, activo_id, investigador_nombre, proyecto_codigo, parametros_corrida,
                                     duracion_minutos, registrado_por_id, ejecutado_en) VALUES
  (pg_temp.k('run-1'), pg_temp.lab('LAB-IQ-01'), pg_temp.act('UNSCH-IQ-PC-02'), 'Héctor Bendezú Ochoa', 'VRI-2026-018',
   '{"metodo":"HPLC-UV","longitud_onda_nm":254,"flujo_ml_min":1.0,"muestras":12}', 180, pg_temp.u('resplab2'), now() - interval '9 days'),
  (pg_temp.k('run-2'), pg_temp.lab('LAB-IQ-01'), pg_temp.act('UNSCH-IQ-PC-01'), 'Héctor Bendezú Ochoa', 'VRI-2026-018',
   '{"metodo":"Espectrofotometría UV-Vis","longitud_onda_nm":420,"muestras":8}', 95, pg_temp.u('resplab2'), now() - interval '2 days')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M4 · Telemetría e IoT ambiental
-- ==============================================================================
-- Lecturas horarias de las últimas 48 h para tres sensores
INSERT INTO lecturas_iot_ambiental (id, laboratorio_id, sensor_codigo, temperatura_c, humedad_relativa, co2_ppm, alerta_umbral, capturado_en)
SELECT pg_temp.k('iot-' || s.sensor || '-' || h), pg_temp.lab(s.lab), s.sensor,
       round((s.temp + 3 * sin(h / 24.0 * 2 * pi()))::numeric, 1),
       round((s.hum + 8 * cos(h / 24.0 * 2 * pi()))::numeric, 1),
       v.co2,
       v.co2 > 1000,
       date_trunc('hour', now()) - h * interval '1 hour'
  FROM (VALUES ('SNS-IS-01', 'LAB-IS-01', 21.0, 45.0, 650, 450),
               ('SNS-IQ-01', 'LAB-IQ-01', 19.5, 40.0, 520, 300),
               ('SNS-BIO-01', 'LAB-BIO-01', 23.0, 55.0, 480, 200)) AS s(sensor, lab, temp, hum, co2, amp)
 CROSS JOIN generate_series(0, 47) AS h
 CROSS JOIN LATERAL (SELECT CASE
          -- horario de clases (8–18 h): el CO2 sube con la ocupación
          WHEN extract(hour FROM now() - h * interval '1 hour') BETWEEN 8 AND 18
            THEN s.co2 + s.amp + (h * 37) % 180
          ELSE s.co2 - 120 + (h * 13) % 60 END AS co2) AS v
ON CONFLICT DO NOTHING;

-- Última lectura de inventario automático (agente) para las PC de LAB-IS-01
INSERT INTO telemetria_lecturas (id, activo_id, laboratorio_id, bios_serial, hardware_specs, red_specs, sistema_operativo, recibido_en)
SELECT pg_temp.k('tel-' || n), pg_temp.act('UNSCH-PAT-' || lpad(n::text, 3, '0')), pg_temp.lab('LAB-IS-01'),
       'SN-UNSCH-PAT-' || lpad(n::text, 3, '0'),
       jsonb_build_object('cpu', CASE WHEN n % 2 = 0 THEN 'Intel Core i7-13700' ELSE 'Intel Core i5-10500' END,
                          'ramGb', CASE WHEN n % 2 = 0 THEN 16 ELSE 8 END,
                          'discoGb', CASE WHEN n % 2 = 0 THEN 512 ELSE 256 END,
                          'discoLibrePct', 35 + (n * 7) % 50),
       jsonb_build_object('ip', '10.20.1.' || (10 + n), 'mac', 'D8:9E:F3:10:00:' || lpad(to_hex(n), 2, '0'), 'vlan', 120),
       'Windows 11 Education 24H2',
       now() - ((n * 17) % 90) * interval '1 minute'
  FROM generate_series(1, 20) AS n
 WHERE n NOT IN (5, 14, 17)
ON CONFLICT DO NOTHING;

-- Dossier de acreditación (append-only) y conciliación en borrador
INSERT INTO dossiers_acreditacion (id, escuela_id, periodo_academico, estandar, resumen_indicadores, hash_integridad, generado_por_id, generado_en) VALUES
  (pg_temp.k('dossier-epis-2026-i'), pg_temp.esc('EPIS'), '2026-I', 'ICACIT',
   '{"laboratorios":3,"puestosHabilitados":46,"disponibilidadEquiposPct":94.1,"mttrHoras":18.6,"incidenciasCerradas":31,"sesionesRegistradas":58,"satisfaccionPromedio":4.2,"preventivosCumplidosPct":88.0}',
   pg_temp.sha('dossier-epis-2026-i'), pg_temp.u('respfac'), now() - interval '140 days')
ON CONFLICT DO NOTHING;

INSERT INTO conciliaciones_patrimoniales (id, ejercicio_fiscal, laboratorio_id, estado, resultado, creado_por_id, creado_en) VALUES
  (pg_temp.k('conc-2026-is01'), 2026, pg_temp.lab('LAB-IS-01'), 'BORRADOR',
   '{"bienesRegistrados":26,"bienesVerificados":26,"faltantes":0,"sobrantes":0,"diferenciasUbicacion":0,"observacion":"Pendiente de firma de la Unidad de Control Patrimonial."}',
   pg_temp.u('resplab'), now() - interval '12 days')
ON CONFLICT DO NOTHING;

-- ==============================================================================
-- M5 · Auditoría (append-only)
-- ==============================================================================
INSERT INTO auditoria_eventos (id, usuario_id, accion, entidad, entidad_id, detalles, direccion_ip, agente_usuario, fecha_evento, actor_sistema)
SELECT pg_temp.k('aud-' || a.n), pg_temp.u(a.usuario), a.accion, a.entidad, a.entidad_id, a.detalles::jsonb,
       a.ip, 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) demo', now() - a.horas * interval '1 hour', a.sistema
  FROM (VALUES
    (1, 'admin',    'LOGIN',               'USUARIO',     NULL::uuid,                       '{"resultado":"OK"}',                                  '10.20.0.15', 1,   NULL),
    (2, 'resplab',  'CREAR_TRASLADO',      'TRASLADO',    pg_temp.k('tr-1'),                '{"codigoPapeleta":"TR-2026-D00001"}',                 '10.20.1.4',  24,  NULL),
    (3, 'tecnico',  'ASIGNAR_INCIDENCIA',  'INCIDENCIA',  pg_temp.k('tk-2'),                '{"codigoTicket":"INC-2026-900002"}',                  '10.20.1.8',  25,  NULL),
    (4, 'resplab',  'SOLICITAR_BAJA',      'BAJA',        pg_temp.k('baja-1'),              '{"codigoExpediente":"BAJ-2026-D00001"}',              '10.20.1.4',  144, NULL),
    (5, 'admin',    'AUTORIZAR_BAJA',      'BAJA',        pg_temp.k('baja-3'),              '{"resolucion":"RR-0456-2026-UNSCH"}',                 '10.20.0.15', 2200, NULL),
    (6, NULL,       'REPORTE_QR_PUBLICO',  'INCIDENCIA',  pg_temp.k('tk-9'),                '{"codigoTicket":"INC-2026-900009"}',                  '181.65.20.7', 8,  'PUBLIC_QR'),
    (7, 'respfac',  'GENERAR_DOSSIER',     'DOSSIER',     pg_temp.k('dossier-epis-2026-i'), '{"estandar":"ICACIT","periodo":"2026-I"}',            '10.20.0.40', 3360, NULL),
    (8, 'resplab2', 'REGISTRAR_INSPECCION_SST', 'DISPOSITIVO_SST', pg_temp.k('sst-ext-iq01'), '{"resultado":"NO_CONFORME"}',                      '10.30.2.11', 240, NULL)
  ) AS a(n, usuario, accion, entidad, entidad_id, detalles, ip, horas, sistema)
ON CONFLICT DO NOTHING;

COMMIT;
