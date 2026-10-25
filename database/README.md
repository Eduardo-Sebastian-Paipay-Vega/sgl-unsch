# SGL-UNSCH — Estructura de Persistencia y Migraciones

Este directorio almacena la fuente canónica de esquemas y migraciones para la base de datos PostgreSQL 16 del Sistema de Gestión de Laboratorios de la UNSCH.

## Estructura
* `migrations/`: Scripts DDL transaccionales ordenados secuencialmente (`001_initial_schema.sql`, etc.).
* `seeds/`: Datos maestros institucionales (facultades, escuelas, roles oficiales).

## Ejecución de Migraciones
Para ejecutar o verificar migraciones pendientes:
```bash
pnpm db:migrate
```
