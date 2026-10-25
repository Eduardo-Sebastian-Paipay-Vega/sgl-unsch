# SGL-UNSCH — Arquitectura de Base de Datos y Persistencia

**Identificador:** SGL-UNSCH-DB-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Motor de Persistencia:** PostgreSQL 16 (Caché y Colas en Redis 7)  

---

## 1. Convenciones y Estándares de Diseño

1. **Nomenclatura Canónica:**
   * **Nombres de tablas:** En minúsculas, plurales y en español institucional (`usuarios`, `activos`, `laboratorios`, `tickets_incidencia`).
   * **Nombres de columnas:** En minúsculas con snake_case (`codigo_patrimonial`, `estado_condicion`, `fecha_creacion`).
   * **Claves Primarias (PK):** Nombradas simplemente `id` con tipo `UUID` (v4/v7) para garantizar unicidad global sin riesgo de enumeración predictiva.
   * **Claves Foráneas (FK):** Nombradas con el singular de la tabla foránea seguido de `_id` (ej. `facultad_id`, `laboratorio_id`, `usuario_id`).
2. **Campos de Trazabilidad Universales:**
   Toda tabla mutable incluye:
   * `creado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL`
   * `actualizado_en TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL`
   * `creado_por_id UUID REFERENCES usuarios(id)`
   * `version_registro INTEGER DEFAULT 1 NOT NULL` (para concurrencia optimista)
3. **Uso de JSONB:**
   * La columna `especificaciones_tecnicas JSONB` en `activos` almacena detalles variables de hardware o instrumental científico (procesador, memoria RAM, longitud de onda en espectrómetros, precisión de balanzas) sin necesidad de desnormalizar en cientos de columnas nulas.
4. **Registro Inmutable Append-Only (Ley N.º 29733):**
   * La tabla `auditoria_eventos` es de solo inserción (**WORM: Write Once, Read Many**). No se permite `UPDATE` ni `DELETE` sobre sus registros mediante restricciones de privilegios de PostgreSQL.

---

## 2. Mapa Entidad-Relación de Núcleo (Esquema Canónico)

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│   facultades    │◀──────┤    escuelas     │◀──────┤  laboratorios   │
│-----------------│ 1   N │-----------------│ 1   N │-----------------│
│ id (PK UUID)    │       │ id (PK UUID)    │       │ id (PK UUID)    │
│ codigo_oficial  │       │ facultad_id(FK) │       │ escuela_id(FK)  │
│ nombre          │       │ nombre          │       │ codigo_sala     │
└─────────────────┘       └─────────────────┘       │ nombre_lab      │
                                                    └────────┬────────┘
                                                             │ 1
                                                             │
                                                             │ N
┌─────────────────┐       ┌─────────────────┐       ┌────────▼────────┐
│  puestos_trabajo│◀──────┤     activos     │◀──────┤tickets_incidencia
│-----------------│ 1   1 │-----------------│ 1   N │-----------------│
│ id (PK UUID)    │       │ id (PK UUID)    │       │ id (PK UUID)    │
│ laboratorio_id  │       │ laboratorio_id  │       │ activo_id(FK)   │
│ codigo_puesto   │       │ puesto_id(FK)   │       │ reportado_por_id│
│ coordenada_x_2d │       │ codigo_patrim   │       │ titulo_falla    │
│ coordenada_y_2d │       │ condicion_tec   │       │ estado_ticket   │
│ estado_puesto   │       │ specs (JSONB)   │       │ prioridad       │
└─────────────────┘       └─────────────────┘       └─────────────────┘
```

---

## 3. Estrategia de Migraciones Versionadas

1. **Ubicación Canónica Única:**
   * Todo script de migración reside en `database/migrations/`.
   * Formato de archivo: `[ORDEN]_[DESCRIPCION].sql` (ejemplo: `001_initial_schema.sql`, `002_create_assets_and_qr.sql`).
2. **Reglas Inquebrantables de Migración:**
   * **Prohibido modificar migraciones ya aplicadas:** Cualquier corrección o ajuste se realiza mediante una migración subsiguiente hacia adelante.
   * **Transaccionales:** Cada archivo de migración se ejecuta dentro de un bloque `BEGIN; ... COMMIT;`. Si un comando falla, se ejecuta un `ROLLBACK` completo automático sin dejar la base de datos en estado inconsistente.
   * **Tabla de Control:** PostgreSQL mantiene la tabla de control `schema_migrations (version VARCHAR PRIMARY KEY, applied_at TIMESTAMPTZ)` para registrar los scripts ejecutados.

---

## 4. Política de Seeds (Datos Iniciales)

Se diferencian tres tipos de datos:
* **Seeds Institucionales de Configuración (`database/seeds/01_catalogo_institucional.sql`):**
  * Las 10 Facultades y 28 Escuelas Oficiales de la UNSCH.
  * Catálogo de Roles Institucionales (`ADMIN_GENERAL_OTIC`, `DECANO_FACULTAD`, `DIRECTOR_ESCUELA`, etc.).
  * Catálogo de Tipos de Bienes según Directiva MEF N.º 0006-2021-EF/54.01.
* **Seeds de Desarrollo y Pruebas (`database/seeds/02_laboratorios_piloto.sql`):**
  * Laboratorios piloto de prueba: LA-18 (Sistemas) y LA-30 (Redes) con 30 puestos cada uno.
  * Usuarios de prueba para cada rol con contraseñas hash locales seguras para desarrollo.

---

## 5. Respaldo y Recuperación ante Desastres (Disaster Recovery)

* **Periodicidad de Backups:** Backup físico diario mediante `pg_dump` con compresión Zstandard, ejecutado a las 02:00 AM hora de Perú (UTC-5).
* **Retención:** 30 días de respaldos diarios locales y transferencia cifrada semanal a almacenamiento secundario de la OTIC-UNSCH.
* **Prueba de Recuperación Semestral:** El equipo de infraestructura debe restaurar una copia en el entorno de staging para certificar que el RTO (Recovery Time Objective) es menor a 2 horas y el RPO (Recovery Point Objective) menor a 24 horas.
