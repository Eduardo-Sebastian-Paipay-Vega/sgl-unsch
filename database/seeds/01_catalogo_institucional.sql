-- ==============================================================================
-- SGL-UNSCH — Seeds Iniciales de Configuración Institucional
-- Carga canónica de Roles y Facultades oficiales de la UNSCH
-- ==============================================================================

BEGIN;

-- 1. Roles Institucionales
INSERT INTO roles (codigo_rol, nombre, descripcion) VALUES
('ADMIN_GENERAL_OTIC', 'Administrador General OTIC', 'Gestión global de la infraestructura y usuarios del sistema'),
('DECANO_FACULTAD', 'Decano de Facultad', 'Supervisión de indicadores de disponibilidad y acreditación por facultad'),
('DIRECTOR_ESCUELA', 'Director de Escuela Profesional', 'Revisión de guías de laboratorio y dossier de calidad ICACIT'),
('RESPONSABLE_LABORATORIO', 'Responsable de Laboratorio', 'Custodia de bienes, programación de mantenimiento y layout 2D'),
('TECNICO_SOPORTE_OTIC', 'Técnico de Soporte OTIC', 'Diagnóstico y ejecución de mantenimientos correctivos y preventivos'),
('DOCENTE_UNSCH', 'Docente de Asignatura', 'Consulta de disponibilidad previa (Lab Readiness) y control de asistencia'),
('ESTUDIANTE_UNSCH', 'Estudiante Universitario', 'Uso de puestos de cómputo, turnos Open Lab y reporte guiado de fallas'),
('CONTROL_PATRIMONIAL', 'Unidad de Control Patrimonial', 'Conciliación de inventarios físicos según Directiva MEF N.º 0006-2021')
ON CONFLICT (codigo_rol) DO NOTHING;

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
