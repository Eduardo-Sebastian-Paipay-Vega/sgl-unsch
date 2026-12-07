# Diccionario de Datos y Relaciones ER — sgl-unsch

Fuente única viva generada automáticamente por `/db-guardian`. Última actualización: **2026-11-30** · Tablas: **37** · Relaciones FK: **68** · Cambios registrados: **1**.

---

## 1. Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
    activos {
        UUID id PK
        VARCHAR_50_ codigo_patrimonial_unsch
        VARCHAR_40_ categoria
        VARCHAR_80_ marca
        VARCHAR_80_ modelo
        VARCHAR_100_ numero_serie
        VARCHAR_30_ condicion_tecnica
        VARCHAR_30_ situacion_patrimonial
        UUID laboratorio_id FK
        UUID puesto_id FK
        JSONB especificaciones_tecnicas
        DATE fecha_adquisicion
        INTEGER version_registro
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
        fk_activos_lote CONSTRAINT FK
        UUID responsable_custodio_id FK
        VARCHAR_100_ serie_normalizada
    }
    ambitos_usuario {
        UUID id PK
        UUID usuario_id FK
        UUID facultad_id FK
        UUID laboratorio_id FK
        TIMESTAMP asignado_en
        UUID asignado_por_id FK
    }
    auditoria_eventos {
        UUID id PK
        UUID usuario_id FK
        VARCHAR_50_ accion
        VARCHAR_50_ entidad
        UUID entidad_id
        JSONB detalles
        VARCHAR_45_ direccion_ip
        TEXT agente_usuario
        TIMESTAMP fecha_evento
    }
    categorias_activo {
        VARCHAR_30_ codigo PK
        VARCHAR_80_ nombre
        BOOLEAN requiere_serie
        INTEGER periodicidad_dias
        BOOLEAN esta_activa
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    conciliaciones_patrimoniales {
        UUID id PK
        INTEGER ejercicio_fiscal
        UUID laboratorio_id FK
        VARCHAR_20_ estado
        JSONB resultado
        CHAR_64_ hash_acta
        UUID creado_por_id FK
        TIMESTAMP creado_en
        TIMESTAMP suscrita_en
    }
    diagnosticos_incidencia {
        UUID id PK
        UUID incidencia_id FK
        UUID tecnico_id FK
        TEXT causa_raiz
        TEXT accion_propuesta
        INTEGER tiempo_estimado_minutos
        BOOLEAN requiere_repuestos
        TEXT detalle_repuestos
        TIMESTAMP registrado_en
    }
    dispositivos_emergencia_sst {
        UUID id PK
        UUID laboratorio_id FK
        VARCHAR_40_ codigo_dispositivo
        VARCHAR_30_ tipo_dispositivo
        VARCHAR_120_ ubicacion_detalle
        DATE fecha_vencimiento_carga
        VARCHAR_20_ estado_operativo
        INTEGER version
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    dossiers_acreditacion {
        UUID id PK
        UUID escuela_id FK
        VARCHAR_20_ periodo_academico
        VARCHAR_20_ estandar
        JSONB resumen_indicadores
        CHAR_64_ hash_integridad
        UUID generado_por_id FK
        TIMESTAMP generado_en
    }
    escuelas {
        UUID id PK
        UUID facultad_id FK
        VARCHAR_20_ codigo_oficial
        VARCHAR_150_ nombre
        BOOLEAN esta_activa
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    esquemas_atributos {
        UUID id PK
        VARCHAR_20_ tipo_laboratorio FK
        INTEGER version_esquema
        JSONB esquema
        UUID creado_por_id FK
        TIMESTAMP creado_en
    }
    eventos_dominio {
        UUID id PK
        VARCHAR_30_ entidad
        UUID entidad_id
        VARCHAR_50_ tipo_evento
        VARCHAR_30_ estado_previo
        VARCHAR_30_ estado_nuevo
        TEXT motivo
        JSONB datos
        UUID usuario_id FK
        VARCHAR_60_ actor_sistema
        TIMESTAMP ocurrido_en
    }
    facultades {
        UUID id PK
        VARCHAR_20_ codigo_oficial
        VARCHAR_150_ nombre
        BOOLEAN esta_activa
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    grupos_practica {
        UUID id PK
        UUID laboratorio_id FK
        VARCHAR_20_ periodo_academico
        VARCHAR_30_ codigo_asignatura
        VARCHAR_150_ nombre_asignatura
        VARCHAR_20_ grupo_codigo
        VARCHAR_150_ docente_responsable_nombre
        UUID registrado_por_id FK
        INTEGER version
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    hojas_seguridad_msds {
        UUID id PK
        VARCHAR_40_ codigo_sustancia
        VARCHAR_150_ nombre_sustancia
        JSONB pictogramas_sga
        JSONB epp_obligatorio
        TEXT instrucciones_emergencia
        TEXT documento_url
        BOOLEAN vigente
        INTEGER version
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    idempotencia_operaciones {
        UUID clave PK
        UUID usuario_id FK
        VARCHAR_80_ operacion
        CHAR_64_ hash_peticion
        VARCHAR_20_ estado
        SMALLINT codigo_respuesta
        JSONB cuerpo_respuesta
        TIMESTAMP creado_en
        TIMESTAMP expira_en
    }
    inspecciones_dispositivos_sst {
        UUID id PK
        UUID dispositivo_id FK
        UUID inspector_id FK
        JSONB checklist_resultado
        VARCHAR_20_ resultado
        TEXT observaciones
        TIMESTAMP inspeccionado_en
    }
    insumo_lotes {
        UUID id PK
        UUID insumo_id FK
        VARCHAR_40_ lote_codigo
        DATE fecha_vencimiento
        NUMERIC_12__3_ saldo
        INTEGER version
        TIMESTAMP creado_en
    }
    insumos {
        UUID id PK
        UUID laboratorio_id FK
        VARCHAR_30_ codigo
        VARCHAR_150_ nombre
        VARCHAR_20_ unidad_medida
        NUMERIC_12__3_ stock_minimo
        INTEGER version
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    kardex_movimientos {
        UUID id PK
        UUID lote_id FK
        VARCHAR_20_ tipo_movimiento
        NUMERIC_12__3_ cantidad
        NUMERIC_12__3_ saldo_resultante
        UUID referencia_sesion_id
        TEXT motivo
        UUID usuario_id FK
        TIMESTAMP registrado_en
        fk_kardex_sesion CONSTRAINT FK
    }
    laboratorio_responsables {
        UUID id PK
        UUID laboratorio_id FK
        UUID usuario_id FK
        VARCHAR_120_ documento_designacion
        BOOLEAN es_principal
        DATE fecha_inicio
        DATE fecha_fin
        TIMESTAMP creado_en
    }
    laboratorios {
        UUID id PK
        UUID escuela_id FK
        VARCHAR_30_ codigo_sala
        VARCHAR_150_ nombre_lab
        VARCHAR_60_ pabellon
        VARCHAR_20_ piso
        INTEGER capacidad_puestos
        BOOLEAN es_multidisciplinario
        BOOLEAN esta_activo
        TIMESTAMP creado_en
        VARCHAR_20_ tipo_ambiente
        VARCHAR_20_ tipo_laboratorio FK
    }
    lotes_importacion {
        UUID id PK
        CHAR_64_ hash_lote
        UUID laboratorio_id FK
        UUID usuario_id FK
        VARCHAR_200_ nombre_archivo
        INTEGER total_filas
        JSONB filas_validadas
        VARCHAR_20_ estado
        TIMESTAMP expira_en
        TIMESTAMP confirmado_en
        JSONB resultado
        TIMESTAMP creado_en
    }
    mantenimientos_correctivos {
        UUID id PK
        UUID incidencia_id FK
        UUID activo_id FK
        UUID tecnico_id FK
        TEXT acciones_realizadas
        VARCHAR_20_ resultado
        TEXT observaciones
        INTEGER duracion_minutos
        TIMESTAMP ejecutado_en
    }
    matriculas_puesto_grupo {
        UUID id PK
        UUID grupo_id FK
        UUID puesto_id FK
        VARCHAR_20_ codigo_estudiante
        VARCHAR_150_ nombre_estudiante
        UUID asignado_por_id FK
        TIMESTAMP asignado_en
    }
    ordenes_mantenimiento_preventivo {
        UUID id PK
        UUID activo_id FK
        UUID laboratorio_id FK
        UUID programado_por_id FK
        UUID tecnico_asignado_id FK
        DATE fecha_programada
        JSONB checklist_plantilla
        VARCHAR_20_ estado
        VARCHAR_20_ resultado
        JSONB checklist_ejecutado
        TEXT observaciones
        TIMESTAMP iniciado_en
        TIMESTAMP completado_en
        INTEGER version
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
    }
    prestamos_kits_instrumental {
        UUID id PK
        UUID laboratorio_id FK
        UUID responsable_entrega_id FK
        VARCHAR_120_ receptor_identificacion
        VARCHAR_150_ receptor_nombre
        JSONB items_checklist
        CHAR_64_ trazo_aceptacion_hash
        VARCHAR_20_ estado
        TIMESTAMP entregado_en
        TIMESTAMP devuelto_en
        TEXT observaciones_devolucion
        INTEGER version
    }
    puestos_trabajo {
        UUID id PK
        UUID laboratorio_id FK
        VARCHAR_20_ codigo_puesto
        NUMERIC_6__2_ coordenada_x_2d
        NUMERIC_6__2_ coordenada_y_2d
        VARCHAR_30_ condicion
        TIMESTAMP creado_en
    }
    roles {
        UUID id PK
        VARCHAR_50_ codigo_rol
        VARCHAR_100_ nombre
        TEXT descripcion
        ck_roles_catalogo CONSTRAINT
    }
    schema_migrations {
        VARCHAR_64_ version PK
        TIMESTAMP applied_at
    }
    sesiones_practica {
        UUID id PK
        UUID grupo_id FK
        UUID laboratorio_id FK
        VARCHAR_200_ tema_practica
        VARCHAR_60_ guia_practica_codigo
        VARCHAR_20_ estado
        JSONB asistencias_detalle
        TEXT incidencias_observadas
        UUID abierta_por_id FK
        UUID cerrada_por_id FK
        TIMESTAMP abierta_en
        TIMESTAMP cerrada_en
        CHAR_64_ hash_bitacora
        INTEGER version
    }
    telemetria_lecturas {
        UUID id PK
        UUID activo_id FK
        UUID laboratorio_id FK
        VARCHAR_100_ bios_serial
        JSONB hardware_specs
        JSONB red_specs
        VARCHAR_120_ sistema_operativo
        TIMESTAMP recibido_en
    }
    tickets_incidencia {
        UUID id PK
        VARCHAR_30_ codigo_ticket
        UUID activo_id FK
        UUID laboratorio_id FK
        UUID reportado_por_id FK
        UUID tecnico_asignado_id FK
        VARCHAR_200_ titulo_falla
        TEXT descripcion
        VARCHAR_20_ prioridad
        VARCHAR_30_ estado
        TEXT evidencia_fotografica_url
        TIMESTAMP fecha_creacion
        TIMESTAMP fecha_resolucion
    }
    tipos_laboratorio {
        VARCHAR_20_ codigo PK
        VARCHAR_80_ nombre
        TIMESTAMP creado_en
    }
    tokens_ingesta {
        UUID id PK
        UUID laboratorio_id FK
        CHAR_64_ hash_token
        VARCHAR_120_ descripcion
        UUID creado_por_id FK
        TIMESTAMP creado_en
        TIMESTAMP revocado_en
    }
    usuario_roles {
        UUID usuario_id PK,FK
        UUID rol_id PK,FK
        UUID facultad_id FK
        UUID laboratorio_id FK
    }
    usuarios {
        UUID id PK
        VARCHAR_120_ email
        VARCHAR_255_ password_hash
        VARCHAR_150_ nombre_completo
        VARCHAR_15_ dni
        VARCHAR_20_ codigo_universitario
        BOOLEAN esta_activo
        TIMESTAMP ultimo_acceso
        TIMESTAMP creado_en
        TIMESTAMP actualizado_en
        VARCHAR_20_ estado_cuenta
    }
    verificaciones_epp_practica {
        UUID id PK
        UUID laboratorio_id FK
        VARCHAR_80_ sesion_referencia
        UUID responsable_id FK
        JSONB epp_exigido
        BOOLEAN conformidad_total
        TEXT observaciones
        TIMESTAMP registrado_en
    }
    categorias_activo ||--o{ activos : "CONSTRAINT"
    lotes_importacion ||--o{ activos : "CONSTRAINT"
    laboratorios ||--o{ activos : "laboratorio_id"
    puestos_trabajo ||--o{ activos : "puesto_id"
    usuarios ||--o{ activos : "responsable_custodio_id"
    usuarios ||--o{ ambitos_usuario : "asignado_por_id"
    facultades ||--o{ ambitos_usuario : "facultad_id"
    laboratorios ||--o{ ambitos_usuario : "laboratorio_id"
    usuarios ||--o{ ambitos_usuario : "usuario_id"
    usuarios ||--o{ auditoria_eventos : "usuario_id"
    usuarios ||--o{ conciliaciones_patrimoniales : "creado_por_id"
    laboratorios ||--o{ conciliaciones_patrimoniales : "laboratorio_id"
    tickets_incidencia ||--o{ diagnosticos_incidencia : "incidencia_id"
    usuarios ||--o{ diagnosticos_incidencia : "tecnico_id"
    laboratorios ||--o{ dispositivos_emergencia_sst : "laboratorio_id"
    escuelas ||--o{ dossiers_acreditacion : "escuela_id"
    usuarios ||--o{ dossiers_acreditacion : "generado_por_id"
    facultades ||--o{ escuelas : "facultad_id"
    usuarios ||--o{ esquemas_atributos : "creado_por_id"
    tipos_laboratorio ||--o{ esquemas_atributos : "tipo_laboratorio"
    usuarios ||--o{ eventos_dominio : "usuario_id"
    laboratorios ||--o{ grupos_practica : "laboratorio_id"
    usuarios ||--o{ grupos_practica : "registrado_por_id"
    usuarios ||--o{ idempotencia_operaciones : "usuario_id"
    dispositivos_emergencia_sst ||--o{ inspecciones_dispositivos_sst : "dispositivo_id"
    usuarios ||--o{ inspecciones_dispositivos_sst : "inspector_id"
    insumos ||--o{ insumo_lotes : "insumo_id"
    laboratorios ||--o{ insumos : "laboratorio_id"
    sesiones_practica ||--o{ kardex_movimientos : "CONSTRAINT"
    insumo_lotes ||--o{ kardex_movimientos : "lote_id"
    usuarios ||--o{ kardex_movimientos : "usuario_id"
    laboratorios ||--o{ laboratorio_responsables : "laboratorio_id"
    usuarios ||--o{ laboratorio_responsables : "usuario_id"
    escuelas ||--o{ laboratorios : "escuela_id"
    tipos_laboratorio ||--o{ laboratorios : "tipo_laboratorio"
    laboratorios ||--o{ lotes_importacion : "laboratorio_id"
    usuarios ||--o{ lotes_importacion : "usuario_id"
    activos ||--o{ mantenimientos_correctivos : "activo_id"
    tickets_incidencia ||--o{ mantenimientos_correctivos : "incidencia_id"
    usuarios ||--o{ mantenimientos_correctivos : "tecnico_id"
    usuarios ||--o{ matriculas_puesto_grupo : "asignado_por_id"
    grupos_practica ||--o{ matriculas_puesto_grupo : "grupo_id"
    puestos_trabajo ||--o{ matriculas_puesto_grupo : "puesto_id"
    activos ||--o{ ordenes_mantenimiento_preventivo : "activo_id"
    laboratorios ||--o{ ordenes_mantenimiento_preventivo : "laboratorio_id"
    usuarios ||--o{ ordenes_mantenimiento_preventivo : "programado_por_id"
    usuarios ||--o{ ordenes_mantenimiento_preventivo : "tecnico_asignado_id"
    laboratorios ||--o{ prestamos_kits_instrumental : "laboratorio_id"
    usuarios ||--o{ prestamos_kits_instrumental : "responsable_entrega_id"
    laboratorios ||--o{ puestos_trabajo : "laboratorio_id"
    usuarios ||--o{ sesiones_practica : "abierta_por_id"
    usuarios ||--o{ sesiones_practica : "cerrada_por_id"
    grupos_practica ||--o{ sesiones_practica : "grupo_id"
    laboratorios ||--o{ sesiones_practica : "laboratorio_id"
    activos ||--o{ telemetria_lecturas : "activo_id"
    laboratorios ||--o{ telemetria_lecturas : "laboratorio_id"
    activos ||--o{ tickets_incidencia : "activo_id"
    laboratorios ||--o{ tickets_incidencia : "laboratorio_id"
    usuarios ||--o{ tickets_incidencia : "reportado_por_id"
    usuarios ||--o{ tickets_incidencia : "tecnico_asignado_id"
    usuarios ||--o{ tokens_ingesta : "creado_por_id"
    laboratorios ||--o{ tokens_ingesta : "laboratorio_id"
    facultades ||--o{ usuario_roles : "facultad_id"
    laboratorios ||--o{ usuario_roles : "laboratorio_id"
    roles ||--o{ usuario_roles : "rol_id"
    usuarios ||--o{ usuario_roles : "usuario_id"
    laboratorios ||--o{ verificaciones_epp_practica : "laboratorio_id"
    usuarios ||--o{ verificaciones_epp_practica : "responsable_id"
```

---

## 2. Resumen de Tablas

| Tabla | Columnas | FKs | Índices | RLS | Archivo fuente | Descripción |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| `activos` | 18 | 4 | 10 | — | `database/migrations/001_initial_schema.sql` | — |
| `ambitos_usuario` | 6 | 4 | 3 | — | `database/migrations/002_identidad_integridad.sql` | — |
| `auditoria_eventos` | 9 | 1 | 3 | — | `database/migrations/001_initial_schema.sql` | — |
| `categorias_activo` | 7 | 0 | 0 | — | `database/migrations/003_activos.sql` | — |
| `conciliaciones_patrimoniales` | 9 | 2 | 1 | — | `database/migrations/003_activos.sql` | — |
| `diagnosticos_incidencia` | 9 | 2 | 1 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `dispositivos_emergencia_sst` | 10 | 1 | 0 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `dossiers_acreditacion` | 8 | 2 | 1 | — | `database/migrations/005_academico_analitica.sql` | — |
| `escuelas` | 7 | 1 | 1 | — | `database/migrations/001_initial_schema.sql` | — |
| `esquemas_atributos` | 6 | 2 | 0 | — | `database/migrations/003_activos.sql` | — |
| `eventos_dominio` | 11 | 1 | 1 | — | `database/migrations/002_identidad_integridad.sql` | — |
| `facultades` | 6 | 0 | 0 | — | `database/migrations/001_initial_schema.sql` | — |
| `grupos_practica` | 11 | 2 | 0 | — | `database/migrations/005_academico_analitica.sql` | — |
| `hojas_seguridad_msds` | 11 | 0 | 0 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `idempotencia_operaciones` | 9 | 1 | 1 | — | `database/migrations/002_identidad_integridad.sql` | — |
| `inspecciones_dispositivos_sst` | 7 | 2 | 1 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `insumo_lotes` | 7 | 1 | 1 | — | `database/migrations/003_activos.sql` | — |
| `insumos` | 9 | 1 | 0 | — | `database/migrations/003_activos.sql` | — |
| `kardex_movimientos` | 10 | 3 | 1 | — | `database/migrations/003_activos.sql` | — |
| `laboratorio_responsables` | 8 | 2 | 2 | — | `database/migrations/002_identidad_integridad.sql` | — |
| `laboratorios` | 12 | 2 | 1 | — | `database/migrations/001_initial_schema.sql` | — |
| `lotes_importacion` | 12 | 2 | 0 | — | `database/migrations/003_activos.sql` | — |
| `mantenimientos_correctivos` | 9 | 3 | 2 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `matriculas_puesto_grupo` | 7 | 3 | 1 | — | `database/migrations/005_academico_analitica.sql` | — |
| `ordenes_mantenimiento_preventivo` | 16 | 4 | 2 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `prestamos_kits_instrumental` | 12 | 2 | 1 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |
| `puestos_trabajo` | 7 | 1 | 0 | — | `database/migrations/001_initial_schema.sql` | — |
| `roles` | 5 | 0 | 0 | — | `database/migrations/001_initial_schema.sql` | — |
| `schema_migrations` | 2 | 0 | 0 | — | `database/migrations/001_initial_schema.sql` | — |
| `sesiones_practica` | 14 | 4 | 1 | — | `database/migrations/005_academico_analitica.sql` | — |
| `telemetria_lecturas` | 8 | 2 | 2 | — | `database/migrations/003_activos.sql` | — |
| `tickets_incidencia` | 13 | 4 | 4 | — | `database/migrations/001_initial_schema.sql` | — |
| `tipos_laboratorio` | 3 | 0 | 0 | — | `database/migrations/003_activos.sql` | — |
| `tokens_ingesta` | 7 | 2 | 0 | — | `database/migrations/003_activos.sql` | — |
| `usuario_roles` | 4 | 4 | 0 | — | `database/migrations/001_initial_schema.sql` | — |
| `usuarios` | 11 | 0 | 0 | — | `database/migrations/001_initial_schema.sql` | — |
| `verificaciones_epp_practica` | 8 | 2 | 0 | — | `database/migrations/004_soporte_mantenimiento_sst.sql` | — |

---

## 3. Matriz Completa de Relaciones (FK)

| Tabla Origen | Columna FK | Tabla Destino | Columna Destino | Fuente |
| :--- | :--- | :--- | :--- | :--- |
| `activos` | `CONSTRAINT` | `categorias_activo` | `codigo` | `database/migrations/003_activos.sql` |
| `activos` | `CONSTRAINT` | `lotes_importacion` | `id` | `database/migrations/003_activos.sql` |
| `activos` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/001_initial_schema.sql` |
| `activos` | `puesto_id` | `puestos_trabajo` | `id` | `database/migrations/001_initial_schema.sql` |
| `activos` | `responsable_custodio_id` | `usuarios` | `id` | `database/migrations/003_activos.sql` |
| `ambitos_usuario` | `asignado_por_id` | `usuarios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `ambitos_usuario` | `facultad_id` | `facultades` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `ambitos_usuario` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `ambitos_usuario` | `usuario_id` | `usuarios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `auditoria_eventos` | `usuario_id` | `usuarios` | `id` | `database/migrations/001_initial_schema.sql` |
| `conciliaciones_patrimoniales` | `creado_por_id` | `usuarios` | `id` | `database/migrations/003_activos.sql` |
| `conciliaciones_patrimoniales` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/003_activos.sql` |
| `diagnosticos_incidencia` | `incidencia_id` | `tickets_incidencia` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `diagnosticos_incidencia` | `tecnico_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `dispositivos_emergencia_sst` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `dossiers_acreditacion` | `escuela_id` | `escuelas` | `id` | `database/migrations/005_academico_analitica.sql` |
| `dossiers_acreditacion` | `generado_por_id` | `usuarios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `escuelas` | `facultad_id` | `facultades` | `id` | `database/migrations/001_initial_schema.sql` |
| `esquemas_atributos` | `creado_por_id` | `usuarios` | `id` | `database/migrations/003_activos.sql` |
| `esquemas_atributos` | `tipo_laboratorio` | `tipos_laboratorio` | `codigo` | `database/migrations/003_activos.sql` |
| `eventos_dominio` | `usuario_id` | `usuarios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `grupos_practica` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `grupos_practica` | `registrado_por_id` | `usuarios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `idempotencia_operaciones` | `usuario_id` | `usuarios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `inspecciones_dispositivos_sst` | `dispositivo_id` | `dispositivos_emergencia_sst` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `inspecciones_dispositivos_sst` | `inspector_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `insumo_lotes` | `insumo_id` | `insumos` | `id` | `database/migrations/003_activos.sql` |
| `insumos` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/003_activos.sql` |
| `kardex_movimientos` | `CONSTRAINT` | `sesiones_practica` | `id` | `database/migrations/005_academico_analitica.sql` |
| `kardex_movimientos` | `lote_id` | `insumo_lotes` | `id` | `database/migrations/003_activos.sql` |
| `kardex_movimientos` | `usuario_id` | `usuarios` | `id` | `database/migrations/003_activos.sql` |
| `laboratorio_responsables` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `laboratorio_responsables` | `usuario_id` | `usuarios` | `id` | `database/migrations/002_identidad_integridad.sql` |
| `laboratorios` | `escuela_id` | `escuelas` | `id` | `database/migrations/001_initial_schema.sql` |
| `laboratorios` | `tipo_laboratorio` | `tipos_laboratorio` | `codigo` | `database/migrations/003_activos.sql` |
| `lotes_importacion` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/003_activos.sql` |
| `lotes_importacion` | `usuario_id` | `usuarios` | `id` | `database/migrations/003_activos.sql` |
| `mantenimientos_correctivos` | `activo_id` | `activos` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `mantenimientos_correctivos` | `incidencia_id` | `tickets_incidencia` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `mantenimientos_correctivos` | `tecnico_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `matriculas_puesto_grupo` | `asignado_por_id` | `usuarios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `matriculas_puesto_grupo` | `grupo_id` | `grupos_practica` | `id` | `database/migrations/005_academico_analitica.sql` |
| `matriculas_puesto_grupo` | `puesto_id` | `puestos_trabajo` | `id` | `database/migrations/005_academico_analitica.sql` |
| `ordenes_mantenimiento_preventivo` | `activo_id` | `activos` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `ordenes_mantenimiento_preventivo` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `ordenes_mantenimiento_preventivo` | `programado_por_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `ordenes_mantenimiento_preventivo` | `tecnico_asignado_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `prestamos_kits_instrumental` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `prestamos_kits_instrumental` | `responsable_entrega_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `puestos_trabajo` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/001_initial_schema.sql` |
| `sesiones_practica` | `abierta_por_id` | `usuarios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `sesiones_practica` | `cerrada_por_id` | `usuarios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `sesiones_practica` | `grupo_id` | `grupos_practica` | `id` | `database/migrations/005_academico_analitica.sql` |
| `sesiones_practica` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/005_academico_analitica.sql` |
| `telemetria_lecturas` | `activo_id` | `activos` | `id` | `database/migrations/003_activos.sql` |
| `telemetria_lecturas` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/003_activos.sql` |
| `tickets_incidencia` | `activo_id` | `activos` | `id` | `database/migrations/001_initial_schema.sql` |
| `tickets_incidencia` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/001_initial_schema.sql` |
| `tickets_incidencia` | `reportado_por_id` | `usuarios` | `id` | `database/migrations/001_initial_schema.sql` |
| `tickets_incidencia` | `tecnico_asignado_id` | `usuarios` | `id` | `database/migrations/001_initial_schema.sql` |
| `tokens_ingesta` | `creado_por_id` | `usuarios` | `id` | `database/migrations/003_activos.sql` |
| `tokens_ingesta` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/003_activos.sql` |
| `usuario_roles` | `facultad_id` | `facultades` | `id` | `database/migrations/001_initial_schema.sql` |
| `usuario_roles` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/001_initial_schema.sql` |
| `usuario_roles` | `rol_id` | `roles` | `id` | `database/migrations/001_initial_schema.sql` |
| `usuario_roles` | `usuario_id` | `usuarios` | `id` | `database/migrations/001_initial_schema.sql` |
| `verificaciones_epp_practica` | `laboratorio_id` | `laboratorios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |
| `verificaciones_epp_practica` | `responsable_id` | `usuarios` | `id` | `database/migrations/004_soporte_mantenimiento_sst.sql` |

---

## 4. Detalle por Tabla (Diccionario de Datos)

### `activos`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `codigo_patrimonial_unsch` | `VARCHAR(50)` | UNIQUE, NOT NULL | — | — |
| `categoria` | `VARCHAR(40)` | NOT NULL | — | — |
| `marca` | `VARCHAR(80)` | NOT NULL | — | — |
| `modelo` | `VARCHAR(80)` | NOT NULL | — | — |
| `numero_serie` | `VARCHAR(100)` | NOT NULL | — | — |
| `condicion_tecnica` | `VARCHAR(30)` | NOT NULL | — | — |
| `situacion_patrimonial` | `VARCHAR(30)` | NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `puesto_id` | `UUID` | NULL | `puestos_trabajo.id` | — |
| `especificaciones_tecnicas` | `JSONB` | NOT NULL | — | — |
| `fecha_adquisicion` | `DATE` | NULL | — | — |
| `version_registro` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `CONSTRAINT` | `fk_activos_lote` | NULL | `lotes_importacion.id` | — |
| `responsable_custodio_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `serie_normalizada` | `VARCHAR(100)` | NULL | — | — |

**Índices:** `idx_activos_lab` (laboratorio_id) · `idx_activos_condicion` (condicion_tecnica) · `idx_activos_specs` (especificaciones_tecnicas) · `uq_activos_token_qr` (token_publico_qr, UNIQUE) · `uq_activos_codigo_sbn` (codigo_patrimonial_sbn, UNIQUE) · `uq_activos_marca_serie` (upper(btrim(marca, UNIQUE) · `idx_activos_busqueda_codigo` (lower(codigo_institucional) · `idx_activos_busqueda_marca_modelo` (lower(marca) · `idx_activos_filtros` (laboratorio_id) · `idx_activos_custodio` (responsable_custodio_id)

### `ambitos_usuario`
- **Fuente:** `database/migrations/002_identidad_integridad.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `usuario_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `facultad_id` | `UUID` | NULL | `facultades.id` | — |
| `laboratorio_id` | `UUID` | NULL | `laboratorios.id` | — |
| `asignado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `asignado_por_id` | `UUID` | NULL | `usuarios.id` | — |

**Índices:** `uq_ambito_facultad` (usuario_id, UNIQUE) · `uq_ambito_laboratorio` (usuario_id, UNIQUE) · `idx_ambitos_laboratorio` (laboratorio_id)

### `auditoria_eventos`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `usuario_id` | `UUID` | NULL | `usuarios.id` | — |
| `accion` | `VARCHAR(50)` | NOT NULL | — | — |
| `entidad` | `VARCHAR(50)` | NOT NULL | — | — |
| `entidad_id` | `UUID` | NULL | — | — |
| `detalles` | `JSONB` | NOT NULL | — | — |
| `direccion_ip` | `VARCHAR(45)` | NOT NULL | — | — |
| `agente_usuario` | `TEXT` | NULL | — | — |
| `fecha_evento` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_auditoria_fecha` (fecha_evento) · `idx_auditoria_entidad` (entidad) · `idx_auditoria_usuario` (usuario_id)

### `categorias_activo`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `codigo` | `VARCHAR(30)` | PK, NOT NULL | — | — |
| `nombre` | `VARCHAR(80)` | NOT NULL | — | — |
| `requiere_serie` | `BOOLEAN` | NOT NULL | — | — |
| `periodicidad_dias` | `INTEGER` | NULL | — | — |
| `esta_activa` | `BOOLEAN` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `conciliaciones_patrimoniales`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `ejercicio_fiscal` | `INTEGER` | NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NULL | `laboratorios.id` | — |
| `estado` | `VARCHAR(20)` | NOT NULL | — | — |
| `resultado` | `JSONB` | NOT NULL | — | — |
| `hash_acta` | `CHAR(64)` | NULL | — | — |
| `creado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `suscrita_en` | `TIMESTAMP` | NULL | — | — |

**Índices:** `uq_conciliacion_suscrita` (ejercicio_fiscal, UNIQUE)

### `diagnosticos_incidencia`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `incidencia_id` | `UUID` | NOT NULL | `tickets_incidencia.id` | — |
| `tecnico_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `causa_raiz` | `TEXT` | NOT NULL | — | — |
| `accion_propuesta` | `TEXT` | NOT NULL | — | — |
| `tiempo_estimado_minutos` | `INTEGER` | NOT NULL | — | — |
| `requiere_repuestos` | `BOOLEAN` | NOT NULL | — | — |
| `detalle_repuestos` | `TEXT` | NULL | — | — |
| `registrado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_diagnosticos_incidencia` (incidencia_id)

### `dispositivos_emergencia_sst`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `codigo_dispositivo` | `VARCHAR(40)` | UNIQUE, NOT NULL | — | — |
| `tipo_dispositivo` | `VARCHAR(30)` | NOT NULL | — | — |
| `ubicacion_detalle` | `VARCHAR(120)` | NOT NULL | — | — |
| `fecha_vencimiento_carga` | `DATE` | NULL | — | — |
| `estado_operativo` | `VARCHAR(20)` | NOT NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `dossiers_acreditacion`
- **Fuente:** `database/migrations/005_academico_analitica.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `escuela_id` | `UUID` | NOT NULL | `escuelas.id` | — |
| `periodo_academico` | `VARCHAR(20)` | NOT NULL | — | — |
| `estandar` | `VARCHAR(20)` | NOT NULL | — | — |
| `resumen_indicadores` | `JSONB` | NOT NULL | — | — |
| `hash_integridad` | `CHAR(64)` | NOT NULL | — | — |
| `generado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `generado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_dossiers_escuela_periodo` (escuela_id)

### `escuelas`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `facultad_id` | `UUID` | NOT NULL | `facultades.id` | — |
| `codigo_oficial` | `VARCHAR(20)` | UNIQUE, NOT NULL | — | — |
| `nombre` | `VARCHAR(150)` | NOT NULL | — | — |
| `esta_activa` | `BOOLEAN` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_escuelas_facultad` (facultad_id)

### `esquemas_atributos`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `tipo_laboratorio` | `VARCHAR(20)` | NOT NULL | `tipos_laboratorio.codigo` | — |
| `version_esquema` | `INTEGER` | NOT NULL | — | — |
| `esquema` | `JSONB` | NOT NULL | — | — |
| `creado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `eventos_dominio`
- **Fuente:** `database/migrations/002_identidad_integridad.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `entidad` | `VARCHAR(30)` | NOT NULL | — | — |
| `entidad_id` | `UUID` | NOT NULL | — | — |
| `tipo_evento` | `VARCHAR(50)` | NOT NULL | — | — |
| `estado_previo` | `VARCHAR(30)` | NULL | — | — |
| `estado_nuevo` | `VARCHAR(30)` | NULL | — | — |
| `motivo` | `TEXT` | NULL | — | — |
| `datos` | `JSONB` | NOT NULL | — | — |
| `usuario_id` | `UUID` | NULL | `usuarios.id` | — |
| `actor_sistema` | `VARCHAR(60)` | NULL | — | — |
| `ocurrido_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_eventos_entidad` (entidad)

### `facultades`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `codigo_oficial` | `VARCHAR(20)` | UNIQUE, NOT NULL | — | — |
| `nombre` | `VARCHAR(150)` | NOT NULL | — | — |
| `esta_activa` | `BOOLEAN` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `grupos_practica`
- **Fuente:** `database/migrations/005_academico_analitica.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `periodo_academico` | `VARCHAR(20)` | NOT NULL | — | — |
| `codigo_asignatura` | `VARCHAR(30)` | NOT NULL | — | — |
| `nombre_asignatura` | `VARCHAR(150)` | NOT NULL | — | — |
| `grupo_codigo` | `VARCHAR(20)` | NOT NULL | — | — |
| `docente_responsable_nombre` | `VARCHAR(150)` | NOT NULL | — | — |
| `registrado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `version` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `hojas_seguridad_msds`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `codigo_sustancia` | `VARCHAR(40)` | UNIQUE, NOT NULL | — | — |
| `nombre_sustancia` | `VARCHAR(150)` | NOT NULL | — | — |
| `pictogramas_sga` | `JSONB` | NOT NULL | — | — |
| `epp_obligatorio` | `JSONB` | NOT NULL | — | — |
| `instrucciones_emergencia` | `TEXT` | NOT NULL | — | — |
| `documento_url` | `TEXT` | NOT NULL | — | — |
| `vigente` | `BOOLEAN` | NOT NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `idempotencia_operaciones`
- **Fuente:** `database/migrations/002_identidad_integridad.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `clave` | `UUID` | PK, NOT NULL | — | — |
| `usuario_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `operacion` | `VARCHAR(80)` | NOT NULL | — | — |
| `hash_peticion` | `CHAR(64)` | NOT NULL | — | — |
| `estado` | `VARCHAR(20)` | NOT NULL | — | — |
| `codigo_respuesta` | `SMALLINT` | NULL | — | — |
| `cuerpo_respuesta` | `JSONB` | NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `expira_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_idempotencia_expira` (expira_en)

### `inspecciones_dispositivos_sst`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `dispositivo_id` | `UUID` | NOT NULL | `dispositivos_emergencia_sst.id` | — |
| `inspector_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `checklist_resultado` | `JSONB` | NOT NULL | — | — |
| `resultado` | `VARCHAR(20)` | NOT NULL | — | — |
| `observaciones` | `TEXT` | NULL | — | — |
| `inspeccionado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_inspecciones_sst_dispositivo` (dispositivo_id)

### `insumo_lotes`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `insumo_id` | `UUID` | NOT NULL | `insumos.id` | — |
| `lote_codigo` | `VARCHAR(40)` | NOT NULL | — | — |
| `fecha_vencimiento` | `DATE` | NULL | — | — |
| `saldo` | `NUMERIC(12, 3)` | NOT NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_lotes_peps` (insumo_id)

### `insumos`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `codigo` | `VARCHAR(30)` | NOT NULL | — | — |
| `nombre` | `VARCHAR(150)` | NOT NULL | — | — |
| `unidad_medida` | `VARCHAR(20)` | NOT NULL | — | — |
| `stock_minimo` | `NUMERIC(12, 3)` | NOT NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `kardex_movimientos`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `lote_id` | `UUID` | NOT NULL | `insumo_lotes.id` | — |
| `tipo_movimiento` | `VARCHAR(20)` | NOT NULL | — | — |
| `cantidad` | `NUMERIC(12, 3)` | NOT NULL | — | — |
| `saldo_resultante` | `NUMERIC(12, 3)` | NOT NULL | — | — |
| `referencia_sesion_id` | `UUID` | NULL | — | — |
| `motivo` | `TEXT` | NULL | — | — |
| `usuario_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `registrado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `CONSTRAINT` | `fk_kardex_sesion` | NULL | `sesiones_practica.id` | — |

**Índices:** `idx_kardex_lote` (lote_id)

### `laboratorio_responsables`
- **Fuente:** `database/migrations/002_identidad_integridad.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `usuario_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `documento_designacion` | `VARCHAR(120)` | NOT NULL | — | — |
| `es_principal` | `BOOLEAN` | NOT NULL | — | — |
| `fecha_inicio` | `DATE` | NOT NULL | — | — |
| `fecha_fin` | `DATE` | NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `uq_responsable_vigente` (laboratorio_id, UNIQUE) · `uq_responsable_principal_vigente` (laboratorio_id, UNIQUE)

### `laboratorios`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `escuela_id` | `UUID` | NOT NULL | `escuelas.id` | — |
| `codigo_sala` | `VARCHAR(30)` | UNIQUE, NOT NULL | — | — |
| `nombre_lab` | `VARCHAR(150)` | NOT NULL | — | — |
| `pabellon` | `VARCHAR(60)` | NOT NULL | — | — |
| `piso` | `VARCHAR(20)` | NOT NULL | — | — |
| `capacidad_puestos` | `INTEGER` | NOT NULL | — | — |
| `es_multidisciplinario` | `BOOLEAN` | NOT NULL | — | — |
| `esta_activo` | `BOOLEAN` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `tipo_ambiente` | `VARCHAR(20)` | NOT NULL | — | — |
| `tipo_laboratorio` | `VARCHAR(20)` | NULL | `tipos_laboratorio.codigo` | — |

**Índices:** `idx_laboratorios_escuela` (escuela_id)

### `lotes_importacion`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `hash_lote` | `CHAR(64)` | UNIQUE, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `usuario_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `nombre_archivo` | `VARCHAR(200)` | NOT NULL | — | — |
| `total_filas` | `INTEGER` | NOT NULL | — | — |
| `filas_validadas` | `JSONB` | NOT NULL | — | — |
| `estado` | `VARCHAR(20)` | NOT NULL | — | — |
| `expira_en` | `TIMESTAMP` | NOT NULL | — | — |
| `confirmado_en` | `TIMESTAMP` | NULL | — | — |
| `resultado` | `JSONB` | NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `mantenimientos_correctivos`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `incidencia_id` | `UUID` | NOT NULL | `tickets_incidencia.id` | — |
| `activo_id` | `UUID` | NOT NULL | `activos.id` | — |
| `tecnico_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `acciones_realizadas` | `TEXT` | NOT NULL | — | — |
| `resultado` | `VARCHAR(20)` | NOT NULL | — | — |
| `observaciones` | `TEXT` | NULL | — | — |
| `duracion_minutos` | `INTEGER` | NOT NULL | — | — |
| `ejecutado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_mantenimientos_corr_incidencia` (incidencia_id) · `idx_mantenimientos_corr_activo` (activo_id)

### `matriculas_puesto_grupo`
- **Fuente:** `database/migrations/005_academico_analitica.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `grupo_id` | `UUID` | NOT NULL | `grupos_practica.id` | — |
| `puesto_id` | `UUID` | NOT NULL | `puestos_trabajo.id` | — |
| `codigo_estudiante` | `VARCHAR(20)` | NOT NULL | — | — |
| `nombre_estudiante` | `VARCHAR(150)` | NOT NULL | — | — |
| `asignado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `asignado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_matriculas_grupo` (grupo_id)

### `ordenes_mantenimiento_preventivo`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `activo_id` | `UUID` | NOT NULL | `activos.id` | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `programado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `tecnico_asignado_id` | `UUID` | NULL | `usuarios.id` | — |
| `fecha_programada` | `DATE` | NOT NULL | — | — |
| `checklist_plantilla` | `JSONB` | NOT NULL | — | — |
| `estado` | `VARCHAR(20)` | NOT NULL | — | — |
| `resultado` | `VARCHAR(20)` | NULL | — | — |
| `checklist_ejecutado` | `JSONB` | NULL | — | — |
| `observaciones` | `TEXT` | NULL | — | — |
| `iniciado_en` | `TIMESTAMP` | NULL | — | — |
| `completado_en` | `TIMESTAMP` | NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_preventivos_activo_fecha` (activo_id) · `idx_preventivos_lab_estado` (laboratorio_id)

### `prestamos_kits_instrumental`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `responsable_entrega_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `receptor_identificacion` | `VARCHAR(120)` | NOT NULL | — | — |
| `receptor_nombre` | `VARCHAR(150)` | NOT NULL | — | — |
| `items_checklist` | `JSONB` | NOT NULL | — | — |
| `trazo_aceptacion_hash` | `CHAR(64)` | NOT NULL | — | — |
| `estado` | `VARCHAR(20)` | NOT NULL | — | — |
| `entregado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `devuelto_en` | `TIMESTAMP` | NULL | — | — |
| `observaciones_devolucion` | `TEXT` | NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |

**Índices:** `idx_prestamos_kits_lab` (laboratorio_id)

### `puestos_trabajo`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `codigo_puesto` | `VARCHAR(20)` | NOT NULL | — | — |
| `coordenada_x_2d` | `NUMERIC(6, 2)` | NOT NULL | — | — |
| `coordenada_y_2d` | `NUMERIC(6, 2)` | NOT NULL | — | — |
| `condicion` | `VARCHAR(30)` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `roles`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `codigo_rol` | `VARCHAR(50)` | UNIQUE, NOT NULL | — | — |
| `nombre` | `VARCHAR(100)` | NOT NULL | — | — |
| `descripcion` | `TEXT` | NULL | — | — |
| `CONSTRAINT` | `ck_roles_catalogo` | NULL | — | — |

### `schema_migrations`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `version` | `VARCHAR(64)` | PK, NOT NULL | — | — |
| `applied_at` | `TIMESTAMP` | NOT NULL | — | — |

### `sesiones_practica`
- **Fuente:** `database/migrations/005_academico_analitica.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `grupo_id` | `UUID` | NOT NULL | `grupos_practica.id` | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `tema_practica` | `VARCHAR(200)` | NOT NULL | — | — |
| `guia_practica_codigo` | `VARCHAR(60)` | NULL | — | — |
| `estado` | `VARCHAR(20)` | NOT NULL | — | — |
| `asistencias_detalle` | `JSONB` | NOT NULL | — | — |
| `incidencias_observadas` | `TEXT` | NULL | — | — |
| `abierta_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `cerrada_por_id` | `UUID` | NULL | `usuarios.id` | — |
| `abierta_en` | `TIMESTAMP` | NOT NULL | — | — |
| `cerrada_en` | `TIMESTAMP` | NULL | — | — |
| `hash_bitacora` | `CHAR(64)` | NULL | — | — |
| `version` | `INTEGER` | NOT NULL | — | — |

**Índices:** `idx_sesiones_lab_fecha` (laboratorio_id)

### `telemetria_lecturas`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `activo_id` | `UUID` | NULL | `activos.id` | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `bios_serial` | `VARCHAR(100)` | NOT NULL | — | — |
| `hardware_specs` | `JSONB` | NOT NULL | — | — |
| `red_specs` | `JSONB` | NOT NULL | — | — |
| `sistema_operativo` | `VARCHAR(120)` | NOT NULL | — | — |
| `recibido_en` | `TIMESTAMP` | NOT NULL | — | — |

**Índices:** `idx_telemetria_activo` (activo_id) · `idx_telemetria_bios` (bios_serial)

### `tickets_incidencia`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `codigo_ticket` | `VARCHAR(30)` | UNIQUE, NOT NULL | — | — |
| `activo_id` | `UUID` | NOT NULL | `activos.id` | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `reportado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `tecnico_asignado_id` | `UUID` | NULL | `usuarios.id` | — |
| `titulo_falla` | `VARCHAR(200)` | NOT NULL | — | — |
| `descripcion` | `TEXT` | NOT NULL | — | — |
| `prioridad` | `VARCHAR(20)` | NOT NULL | — | — |
| `estado` | `VARCHAR(30)` | NOT NULL | — | — |
| `evidencia_fotografica_url` | `TEXT` | NULL | — | — |
| `fecha_creacion` | `TIMESTAMP` | NOT NULL | — | — |
| `fecha_resolucion` | `TIMESTAMP` | NULL | — | — |

**Índices:** `idx_tickets_estado` (estado) · `idx_tickets_lab` (laboratorio_id) · `idx_tickets_activo_abiertos` (activo_id) · `idx_tickets_resueltas_cierre_tacito` (fecha_resolucion)

### `tipos_laboratorio`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `codigo` | `VARCHAR(20)` | PK, NOT NULL | — | — |
| `nombre` | `VARCHAR(80)` | NOT NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |

### `tokens_ingesta`
- **Fuente:** `database/migrations/003_activos.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `hash_token` | `CHAR(64)` | UNIQUE, NOT NULL | — | — |
| `descripcion` | `VARCHAR(120)` | NOT NULL | — | — |
| `creado_por_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `revocado_en` | `TIMESTAMP` | NULL | — | — |

### `usuario_roles`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `usuario_id` | `UUID` | PK, NOT NULL | `usuarios.id` | — |
| `rol_id` | `UUID` | PK, NOT NULL | `roles.id` | — |
| `facultad_id` | `UUID` | NULL | `facultades.id` | — |
| `laboratorio_id` | `UUID` | NULL | `laboratorios.id` | — |

### `usuarios`
- **Fuente:** `database/migrations/001_initial_schema.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `email` | `VARCHAR(120)` | UNIQUE, NOT NULL | — | — |
| `password_hash` | `VARCHAR(255)` | NOT NULL | — | — |
| `nombre_completo` | `VARCHAR(150)` | NOT NULL | — | — |
| `dni` | `VARCHAR(15)` | UNIQUE, NOT NULL | — | — |
| `codigo_universitario` | `VARCHAR(20)` | NULL | — | — |
| `esta_activo` | `BOOLEAN` | NOT NULL | — | — |
| `ultimo_acceso` | `TIMESTAMP` | NULL | — | — |
| `creado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `actualizado_en` | `TIMESTAMP` | NOT NULL | — | — |
| `estado_cuenta` | `VARCHAR(20)` | NOT NULL | — | — |

### `verificaciones_epp_practica`
- **Fuente:** `database/migrations/004_soporte_mantenimiento_sst.sql` · **RLS:** No configurado

| Columna | Tipo | Restricciones | Relación FK | Descripción |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | PK, NOT NULL | — | — |
| `laboratorio_id` | `UUID` | NOT NULL | `laboratorios.id` | — |
| `sesion_referencia` | `VARCHAR(80)` | NOT NULL | — | — |
| `responsable_id` | `UUID` | NOT NULL | `usuarios.id` | — |
| `epp_exigido` | `JSONB` | NOT NULL | — | — |
| `conformidad_total` | `BOOLEAN` | NOT NULL | — | — |
| `observaciones` | `TEXT` | NULL | — | — |
| `registrado_en` | `TIMESTAMP` | NOT NULL | — | — |
