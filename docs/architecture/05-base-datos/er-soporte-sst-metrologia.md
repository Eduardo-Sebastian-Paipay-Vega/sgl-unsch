# ER — Soporte Técnico, Mantenimiento, Metrología y SST (14 tablas)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** Modelo de Datos Físico (PostgreSQL 16 + RLS)  
**Audiencia:** Backend, DBA, Arquitectos, Auditoría de Datos  
**Artefactos:** [`er-soporte-sst-metrologia.drawio`](er-soporte-sst-metrologia.drawio) · [`er-soporte-sst-metrologia.svg`](er-soporte-sst-metrologia.svg) · [`er-soporte-sst-metrologia.png`](../07-exportaciones/er-soporte-sst-metrologia.png)

## 1. Alcance del Dominio

Todas las 14 tablas poseen aislamiento multi-tenant con FORCE ROW LEVEL SECURITY (`tenant_id`) y trazabilidad hacia activos, laboratorios y responsables.

## 2. Inventario Verificado desde Migraciones SQL (`001–009`)

| Tabla | Aislamiento (`008`) | Columnas | Migración origen | Claves foráneas principales |
| :--- | :--- | :---: | :--- | :--- |
| `tickets_incidencia` | `FORCE RLS` | 25 | `001_initial_schema.sql` | `activo_id -> activos`, `laboratorio_id -> laboratorios`, `reportado_por_id -> usuarios`, `tecnico_asignado_id -> usuarios` |
| `diagnosticos_incidencia` | `FORCE RLS` | 10 | `004_soporte_mantenimiento_sst.sql` | `incidencia_id -> tickets_incidencia`, `tecnico_id -> usuarios` |
| `mantenimientos_correctivos` | `FORCE RLS` | 10 | `004_soporte_mantenimiento_sst.sql` | `incidencia_id -> tickets_incidencia`, `activo_id -> activos`, `tecnico_id -> usuarios` |
| `repuestos_almacen` | `FORCE RLS` | 10 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios` |
| `despachos_repuestos` | `FORCE RLS` | 8 | `007_release2_release3_89rf.sql` | `repuesto_id -> repuestos_almacen`, `mantenimiento_id -> mantenimientos_correctivos`, `despachado_por_id -> usuarios` |
| `ordenes_mantenimiento_preventivo` | `FORCE RLS` | 15 | `004_soporte_mantenimiento_sst.sql` | `activo_id -> activos`, `laboratorio_id -> laboratorios`, `programado_por_id -> usuarios`, `tecnico_asignado_id -> usuarios` |
| `calibraciones_metrologia` | `FORCE RLS` | 11 | `007_release2_release3_89rf.sql` | `activo_id -> activos`, `registrado_por_id -> usuarios` |
| `certificados_metrologia` | `FORCE RLS` | 8 | `007_release2_release3_89rf.sql` | `calibracion_id -> calibraciones_metrologia` |
| `articulos_conocimiento` | `FORCE RLS` | 8 | `007_release2_release3_89rf.sql` | `autor_id -> usuarios` |
| `hojas_seguridad_msds` | `FORCE RLS` | 12 | `004_soporte_mantenimiento_sst.sql` | *(solo `tenant_id`)* |
| `dispositivos_emergencia_sst` | `FORCE RLS` | 11 | `004_soporte_mantenimiento_sst.sql` | `laboratorio_id -> laboratorios` |
| `inspecciones_dispositivos_sst` | `FORCE RLS` | 7 | `004_soporte_mantenimiento_sst.sql` | `dispositivo_id -> dispositivos_emergencia_sst`, `inspector_id -> usuarios` |
| `verificaciones_epp_practica` | `FORCE RLS` | 9 | `004_soporte_mantenimiento_sst.sql` | `laboratorio_id -> laboratorios`, `responsable_id -> usuarios` |
| `prestamos_kits_instrumental` | `FORCE RLS` | 13 | `004_soporte_mantenimiento_sst.sql` | `laboratorio_id -> laboratorios`, `responsable_entrega_id -> usuarios` |
