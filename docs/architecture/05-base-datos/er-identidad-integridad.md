# ER — Identidad, Jerarquía Multi-Tenant e Integridad WORM (15 tablas)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** Modelo de Datos Físico (PostgreSQL 16 + RLS)  
**Audiencia:** Backend, DBA, Arquitectos, Auditoría de Datos  
**Artefactos:** [`er-identidad-integridad.drawio`](er-identidad-integridad.drawio) · [`er-identidad-integridad.svg`](er-identidad-integridad.svg) · [`er-identidad-integridad.png`](../07-exportaciones/er-identidad-integridad.png)

## 1. Alcance del Dominio

Cubre estructura orgánica UNSCH, RBAC (6 roles cerrados), aislamiento jerárquico RLS, recuperación de clave (30 min), auditoría WORM e idempotencia/Outbox.

## 2. Inventario Verificado desde Migraciones SQL (`001–009`)

| Tabla | Aislamiento (`008`) | Columnas | Migración origen | Claves foráneas principales |
| :--- | :--- | :---: | :--- | :--- |
| `tenants` | `Global / Sin RLS` | 12 | `006_multi_tenant_rls.sql` | *(ninguna)* |
| `facultades` | `FORCE RLS` | 8 | `001_initial_schema.sql` | *(solo `tenant_id`)* |
| `escuelas` | `FORCE RLS` | 9 | `001_initial_schema.sql` | `facultad_id -> facultades` |
| `laboratorios` | `FORCE RLS` | 15 | `001_initial_schema.sql` | `escuela_id -> escuelas`, `tipo_laboratorio -> tipos_laboratorio` |
| `puestos_trabajo` | `FORCE RLS` | 11 | `001_initial_schema.sql` | `laboratorio_id -> laboratorios` |
| `usuarios` | `FORCE RLS` | 13 | `001_initial_schema.sql` | *(solo `tenant_id`)* |
| `roles` | `Global / Sin RLS` | 4 | `001_initial_schema.sql` | *(ninguna)* |
| `usuario_roles` | `FORCE RLS` | 7 | `001_initial_schema.sql` | `usuario_id -> usuarios`, `rol_id -> roles`, `facultad_id -> facultades`, `laboratorio_id -> laboratorios`, `asignado_por_id -> usuarios` |
| `ambitos_usuario` | `FORCE RLS` | 8 | `002_identidad_integridad.sql` | `usuario_id -> usuarios`, `facultad_id -> facultades`, `laboratorio_id -> laboratorios`, `asignado_por_id -> usuarios`, `escuela_id -> escuelas` |
| `laboratorio_responsables` | `FORCE RLS` | 9 | `002_identidad_integridad.sql` | `laboratorio_id -> laboratorios`, `usuario_id -> usuarios` |
| `recuperacion_contrasena` | `Global / Sin RLS` | 7 | `009_recuperacion_contrasena.sql` | *(ninguna)* |
| `auditoria_eventos` | `FORCE RLS` | 12 | `001_initial_schema.sql` | `usuario_id -> usuarios` |
| `idempotencia_operaciones` | `FORCE RLS` | 10 | `002_identidad_integridad.sql` | `usuario_id -> usuarios` |
| `eventos_dominio` | `FORCE RLS` | 12 | `002_identidad_integridad.sql` | `usuario_id -> usuarios` |
| `outbox_despacho` | `FORCE RLS` | 8 | `006_multi_tenant_rls.sql` | `evento_id -> eventos_dominio` |
