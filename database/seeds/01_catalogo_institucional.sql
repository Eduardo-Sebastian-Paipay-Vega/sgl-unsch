-- ==============================================================================
-- SGL-UNSCH — Seeds Iniciales de Configuración Institucional
-- Carga canónica de Roles y Facultades oficiales de la UNSCH
-- ==============================================================================

BEGIN;

-- 1. Roles del MVP: catálogo cerrado de 4 roles (RN-SEG-24 de RF-002; decisión P-03, provisional).
--    Docentes y estudiantes no tienen cuenta. Qué puede hacer cada rol: docs/requirements/matriz-rol-operacion.md
INSERT INTO roles (codigo_rol, nombre, descripcion) VALUES
('ADMIN', 'Administrador del sistema (OTIC)', 'Ámbito global: usuarios, estructura organizacional, catálogos y autorización de bajas'),
('RESPONSABLE_FACULTAD', 'Responsable de Facultad', 'Consulta de indicadores, reportes y evidencias de las facultades a su cargo'),
('RESPONSABLE_LAB', 'Responsable de Laboratorio', 'Custodia de bienes, incidencias, préstamos y prácticas de los laboratorios a su cargo'),
('TECNICO', 'Técnico de Soporte', 'Diagnóstico, mantenimiento correctivo y preventivo, y dictamen técnico de bajas')
ON CONFLICT (codigo_rol) DO UPDATE SET nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion;

-- 2. Facultades Oficiales de la UNSCH
INSERT INTO facultades (codigo_oficial, nombre) VALUES
('FIMGC', 'Facultad de Ingeniería de Minas, Geología y Civil'),
('FIQMA', 'Facultad de Ingeniería Química y Metalurgia'),
('FCB', 'Facultad de Ciencias Biológicas'),
('FCEAC', 'Facultad de Ciencias Económicas, Administrativas y Contables'),
('FCS', 'Facultad de Ciencias de la Salud'),
('FCE', 'Facultad de Ciencias de la Educación'),
('FDCP', 'Facultad de Derecho y Ciencias Políticas'),
('FCSociales', 'Facultad de Ciencias Sociales'),
('FCAG', 'Facultad de Ciencias Agrarias')
ON CONFLICT (codigo_oficial) DO NOTHING;

COMMIT;
