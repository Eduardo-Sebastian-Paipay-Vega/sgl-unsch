# ER — Gestión Académica de Laboratorios, Analítica e IoT (9 tablas)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** Modelo de Datos Físico (PostgreSQL 16 + RLS)  
**Audiencia:** Backend, DBA, Arquitectos, Auditoría de Datos  
**Artefactos:** [`er-academico-analitica.drawio`](er-academico-analitica.drawio) · [`er-academico-analitica.svg`](er-academico-analitica.svg) · [`er-academico-analitica.png`](../07-exportaciones/er-academico-analitica.png)

## 1. Alcance del Dominio

Las 9 tablas operan bajo FORCE ROW LEVEL SECURITY (`tenant_id`) vinculando la ejecución de prácticas académicas con evidencias de acreditación y calidad.

## 2. Inventario Verificado desde Migraciones SQL (`001–009`)

| Tabla | Aislamiento (`008`) | Columnas | Migración origen | Claves foráneas principales |
| :--- | :--- | :---: | :--- | :--- |
| `grupos_practica` | `FORCE RLS` | 12 | `005_academico_analitica.sql` | `laboratorio_id -> laboratorios`, `registrado_por_id -> usuarios` |
| `matriculas_puesto_grupo` | `FORCE RLS` | 8 | `005_academico_analitica.sql` | `grupo_id -> grupos_practica`, `puesto_id -> puestos_trabajo`, `asignado_por_id -> usuarios` |
| `reservas_laboratorio` | `FORCE RLS` | 11 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios`, `puesto_id -> puestos_trabajo`, `solicitante_id -> usuarios` |
| `sesiones_practica` | `FORCE RLS` | 15 | `005_academico_analitica.sql` | `grupo_id -> grupos_practica`, `laboratorio_id -> laboratorios`, `abierta_por_id -> usuarios`, `cerrada_por_id -> usuarios` |
| `encuestas_post_practica` | `FORCE RLS` | 9 | `007_release2_release3_89rf.sql` | `sesion_id -> sesiones_practica`, `laboratorio_id -> laboratorios`, `registrado_por_id -> usuarios` |
| `corridas_experimentales` | `FORCE RLS` | 10 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios`, `activo_id -> activos`, `registrado_por_id -> usuarios` |
| `dossiers_acreditacion` | `FORCE RLS` | 9 | `005_academico_analitica.sql` | `escuela_id -> escuelas`, `generado_por_id -> usuarios` |
| `lecturas_iot_ambiental` | `FORCE RLS` | 9 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios` |
| `auditorias_consistencia` | `FORCE RLS` | 6 | `007_release2_release3_89rf.sql` | `ejecutado_por_id -> usuarios` |
