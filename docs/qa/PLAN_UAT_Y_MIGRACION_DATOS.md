# Plan UAT y Protocolo de Migración de Datos Reales (`F5-06` y `F5-07`)

- **Sistema:** SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)
- **Alcance:** 89 Requisitos Funcionales (`RF-001` a `RF-089`), 6 roles canónicos (`P-03`) y portal público QR (`P-02`)
- **Fecha:** 2026-12-06

---

## Parte I — Protocolo de Migración y Conciliación de Inventario Real (`F5-06`)

### 1. Inicialización de PostgreSQL 16 (Local o Staging OTIC)
1. Verificar que PostgreSQL 16 esté activo en `localhost:5432` (o mediante `pnpm docker:up`).
2. Si `pnpm db:migrate:check` reporta fallo de autenticación para `sgl_user`, crear o alinear el rol y la base de datos:
   ```sql
   CREATE USER sgl_user WITH PASSWORD '<POSTGRES_PASSWORD>';
   CREATE DATABASE sgl_unsch OWNER sgl_user;
   ```
3. Configurar `.env` en la raíz a partir de `.env.example` con `DATABASE_URL=postgresql://sgl_user:<POSTGRES_PASSWORD>@localhost:5432/sgl_unsch`.
4. Ejecutar las `7` migraciones SQL (`001` a `007`, `63` tablas con RLS):
   ```bash
   pnpm db:migrate
   pnpm db:migrate:check
   ```

### 2. Carga Masiva Atómica (`RF-041`) y Conciliación MEF (`RF-069`)
1. Descargar plantilla CSV desde `/activos/importar` (`GET /api/v1/activos/importar/plantilla`).
2. Prevalidar el padrón institucional (`POST /api/v1/activos/importar/prevalidar`), corrigiendo códigos SBN duplicados o laboratorios inválidos hasta obtener `0` filas con error.
3. Confirmar la importación atómica (`POST /api/v1/activos/importar/confirmar` con `Idempotency-Key` y `hashLote`).
4. Cargar el conteo físico en `/activos/conciliacion` (`POST /api/v1/patrimonio/conciliacion-mef`):
   - **Criterio de aceptación (`F5-06`):** desviación entre padrón importado y conteo físico **$\le 0.5\%$** y toda diferencia explicada antes de suscribir el acta (`suscribir: true`).

---

## Parte II — Cuaderno de Guiones UAT por Rol (`F5-07`)

| ID Guion | Actor / Rol | Escenario UAT (derivado de CA Gherkin) | Resultado esperado | Estado |
|---|---|---|---|---|
| **UAT-01** | `ADMIN` | Alta de facultad/escuela/laboratorio (`RF-003..005`), gestión de roles (`RF-002`), autorización etapa 3 de baja (`RF-043`), auditoría WORM (`RF-037`) y diagnóstico de consistencia (`RF-052`). | Operaciones auditadas; bloqueos `409`/`422` ante invariantes; `0` mutaciones en `auditoria_eventos`. | Listo para ejecución en vivo |
| **UAT-02** | `RESPONSABLE_FACULTAD` | Consulta de KPIs ejecutivos por facultad (`RF-033`), reportes (`RF-034`, `RF-035`) y compilación de Dossier SUNEDU/ICACIT (`RF-087`) con hash SHA-256. | Aislamiento estricto a su facultad; dossier generado con hash verificable. | Listo para ejecución en vivo |
| **UAT-03** | `RESPONSABLE_LAB` | Registro de activo (`RF-007`), ingreso/salida Kardex PEPS (`RF-078`), solicitud de traslado (`RF-042`), validación de conformidad de cierre (`RF-045`), RESPEL (`RF-081`) y reserva de laboratorio (`RF-062`). | Rechazo `422` si activo tiene ticket `EN_ATENCION` (`INV-ACT-06`); stock PEPS consistente. | Listo para ejecución en vivo |
| **UAT-04** | `TECNICO` | Diagnóstico y mantenimiento correctivo (`RF-024`, `RF-025`), ejecución preventiva (`RF-050`), calibración y certificado ISO/IEC 17025 (`RF-061`, `RF-075`), despacho de repuestos (`RF-068`) e inventario móvil offline (`RF-065`). | Sincronización offline idempotente (`aceptadas` vs. `duplicadas`); stock de repuestos descontado. | Listo para ejecución en vivo |
| **UAT-05** | `DOCENTE` | Auto-registro JIT `@unsch.edu.pe` (`P-03`), apertura/cierre de sesión de práctica con hash de bitácora (`RF-055`) y despacho de insumos (`RF-079`). | Rechazo `403` para correos externos; cierre genera `hash_bitacora` SHA-256. | Listo para ejecución en vivo |
| **UAT-06** | `ESTUDIANTE` + Público QR | Auto-registro JIT `@unsch.edu.pe` (`P-03`), reserva Open Lab (`RF-083`), escaneo QR público sin PII (`RF-047`) y reporte anónimo directo (`P-02`, `RF-059`). | `409 CURRICULAR_SESSION_CONFLICT` si hay práctica activa (`RN-STU-02`); reporte QR anónimo devuelve `201/202` sin login. | Listo para ejecución en vivo |
