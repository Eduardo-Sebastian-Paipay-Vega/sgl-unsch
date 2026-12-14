# ER — Inventario, Activos TI, Catálogos, Insumos y Custodia (25 tablas)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** Modelo de Datos Físico (PostgreSQL 16 + RLS)  
**Audiencia:** Backend, DBA, Arquitectos, Auditoría de Datos  
**Artefactos:** [`er-activos.drawio`](er-activos.drawio) · [`er-activos.svg`](er-activos.svg) · [`er-activos.png`](../07-exportaciones/er-activos.png)

## 1. Alcance del Dominio

Incluye 3 catálogos globales de clasificación (`tipos_laboratorio`, `esquemas_atributos`, `categorias_activo`) y 22 tablas operativas con FORCE ROW LEVEL SECURITY.

## 2. Inventario Verificado desde Migraciones SQL (`001–009`)

| Tabla | Aislamiento (`008`) | Columnas | Migración origen | Claves foráneas principales |
| :--- | :--- | :---: | :--- | :--- |
| `tipos_laboratorio` | `Global / Sin RLS` | 3 | `003_activos.sql` | *(ninguna)* |
| `esquemas_atributos` | `Global / Sin RLS` | 6 | `003_activos.sql` | *(ninguna)* |
| `categorias_activo` | `Global / Sin RLS` | 7 | `003_activos.sql` | *(ninguna)* |
| `catalogo_marcas` | `FORCE RLS` | 6 | `007_release2_release3_89rf.sql` | *(solo `tenant_id`)* |
| `catalogo_modelos` | `FORCE RLS` | 8 | `007_release2_release3_89rf.sql` | `marca_id -> catalogo_marcas` |
| `lotes_importacion` | `FORCE RLS` | 13 | `003_activos.sql` | `laboratorio_id -> laboratorios`, `usuario_id -> usuarios` |
| `tokens_ingesta` | `FORCE RLS` | 8 | `003_activos.sql` | `laboratorio_id -> laboratorios`, `creado_por_id -> usuarios` |
| `garantias_contratos` | `FORCE RLS` | 10 | `007_release2_release3_89rf.sql` | `activo_id -> activos` |
| `activos` | `FORCE RLS` | 24 | `001_initial_schema.sql` | `laboratorio_id -> laboratorios`, `puesto_id -> puestos_trabajo`, `responsable_custodio_id -> usuarios`, `esquema_atributos_id -> esquemas_atributos` |
| `telemetria_lecturas` | `FORCE RLS` | 9 | `003_activos.sql` | `activo_id -> activos`, `laboratorio_id -> laboratorios` |
| `licencias_software` | `FORCE RLS` | 11 | `007_release2_release3_89rf.sql` | *(solo `tenant_id`)* |
| `conciliaciones_patrimoniales` | `FORCE RLS` | 10 | `003_activos.sql` | `laboratorio_id -> laboratorios`, `creado_por_id -> usuarios` |
| `componentes_activo` | `FORCE RLS` | 10 | `007_release2_release3_89rf.sql` | `activo_id -> activos` |
| `traslados_activos` | `FORCE RLS` | 16 | `007_release2_release3_89rf.sql` | `activo_id -> activos`, `laboratorio_origen_id -> laboratorios`, `laboratorio_destino_id -> laboratorios`, `solicitado_por_id -> usuarios`, `aprobado_por_id -> usuarios`, `recibido_por_id -> usuarios` |
| `topologia_dependencias` | `FORCE RLS` | 7 | `007_release2_release3_89rf.sql` | `activo_origen_id -> activos`, `activo_destino_id -> activos` |
| `prestamos_activos` | `FORCE RLS` | 14 | `007_release2_release3_89rf.sql` | `activo_id -> activos`, `laboratorio_id -> laboratorios`, `responsable_entrega_id -> usuarios` |
| `asignaciones_licencia` | `FORCE RLS` | 6 | `007_release2_release3_89rf.sql` | `licencia_id -> licencias_software`, `activo_id -> activos`, `asignado_por_id -> usuarios` |
| `bajas_patrimoniales` | `FORCE RLS` | 15 | `007_release2_release3_89rf.sql` | `activo_id -> activos`, `solicitado_por_id -> usuarios`, `dictamen_tecnico_por_id -> usuarios`, `autorizado_por_id -> usuarios` |
| `jornadas_inventario` | `FORCE RLS` | 10 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios`, `responsable_id -> usuarios` |
| `escaneos_inventario` | `FORCE RLS` | 8 | `007_release2_release3_89rf.sql` | `jornada_id -> jornadas_inventario`, `activo_id -> activos`, `escaneado_por_id -> usuarios` |
| `insumos` | `FORCE RLS` | 10 | `003_activos.sql` | `laboratorio_id -> laboratorios` |
| `insumo_lotes` | `FORCE RLS` | 8 | `003_activos.sql` | `insumo_id -> insumos` |
| `kardex_movimientos` | `FORCE RLS` | 10 | `003_activos.sql` | `lote_id -> insumo_lotes`, `usuario_id -> usuarios` |
| `residuos_peligrosos` | `FORCE RLS` | 11 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios`, `registrado_por_id -> usuarios` |
| `muestras_custodia` | `FORCE RLS` | 9 | `007_release2_release3_89rf.sql` | `laboratorio_id -> laboratorios`, `custodio_actual_id -> usuarios` |
