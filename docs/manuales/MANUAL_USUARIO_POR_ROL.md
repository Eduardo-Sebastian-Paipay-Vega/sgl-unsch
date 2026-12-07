# Manual de Usuario por Rol — SGL-UNSCH (`F5-08`)

- **Sistema:** SGL-UNSCH — Gestión Integral de Laboratorios UNSCH
- **Roles cubiertos:** `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE` y acceso público QR (`P-02`)

---

## 1. Acceso al Sistema
- **Personal administrativo y técnico (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`):** ingresar en `/login` con correo `@unsch.edu.pe` y contraseña asignada.
- **Docentes y estudiantes (`DOCENTE`, `ESTUDIANTE`):** auto-registro inmediato (JIT) con correo institucional `@unsch.edu.pe` (`P-03`).
- **Seguridad de sesión:** la sesión expira tras 30 min de inactividad o 60 min absolutos; cerrar siempre desde el menú de perfil (`/api/v1/auth/logout`).

---

## 2. Guía Rápida por Rol

| Rol | Pantallas principales | Operaciones autorizadas |
|---|---|---|
| **ADMIN** | `/inicio`, `/organizacion`, `/usuarios`, `/auditoria`, `/auditoria/consistencia`, `/activos/movimientos` | Gobierno institucional, gestión de usuarios/ámbitos, aprobación de traslados inter-facultad, autorización final de bajas (`RF-043`), auditoría WORM (`RF-037`) y consistencia (`RF-052`). |
| **RESPONSABLE_FACULTAD** | `/inicio`, `/analitica`, `/reportes`, `/acreditacion`, `/laboratorios` | Supervisión de KPIs de su facultad, emisión de reportes (`RF-034`/`035`), evaluación de TCO/riesgos (`RF-070`/`071`) y compilación de Dossiers SUNEDU/ICACIT (`RF-087`). |
| **RESPONSABLE_LAB** | `/activos`, `/insumos`, `/incidencias`, `/sst`, `/prestamos-instrumental`, `/reservas` | Alta y ubicación de activos, Kardex PEPS de insumos (`RF-078`), asignación y cierre por conformidad de incidencias (`RF-045`), traslados/préstamos (`RF-042`/`048`), RESPEL (`RF-081`) y reservas (`RF-062`). |
| **TECNICO** | `/incidencias`, `/mantenimientos`, `/metrologia`, `/almacen-repuestos`, `/base-conocimientos`, `/inventario-movil` | Diagnóstico y mantenimiento correctivo/preventivo, dictamen técnico de bajas, calibraciones ISO/IEC 17025 (`RF-061`/`075`), despacho de repuestos (`RF-068`) e inventario offline-first (`RF-065`). |
| **DOCENTE** | `/practicas`, `/open-lab`, `/reservas` | Apertura y cierre de sesiones de práctica con bitácora SHA-256 (`RF-055`), registro de asistencia, despacho de insumos de práctica (`RF-079`) y uso de Open Lab (`RF-083`). |
| **ESTUDIANTE** | `/open-lab` | Consulta de disponibilidad y reserva de turnos libres Open Lab (`RF-083`) respetando prioridad de clases curriculares (`RN-STU-02`). |
| **Público (sin login)** | `/qr/[codigo]` | Lectura de ficha técnica pública del equipo (`RF-047`) y envío anónimo de reporte de avería (`P-02`, `RF-059`). |
