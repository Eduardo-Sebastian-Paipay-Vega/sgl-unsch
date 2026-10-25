# SGL-UNSCH — Arquitectura Backend Institucional

**Identificador:** SGL-UNSCH-BE-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Activos TI, Instrumental y Continuidad de Laboratorios de la UNSCH (IS-488)  
**Tecnología Base:** NestJS 10.4+ (Node.js 20/24 LTS, TypeScript 5.7+), Express, PostgreSQL 16, Redis 7, OpenAPI 3.1.  

---

## 1. Principios de Diseño Backend

1. **Monolito Modular con Inyección de Dependencias:**
   * La aplicación se estructura como un único proceso Node.js dividido en módulos funcionales de dominio (`identity`, `assets`, `support`, `academic`, `analytics`, `integrity`).
   * Cada módulo encapsula sus controladores, servicios de aplicación y repositorios.
2. **Separación Estricta de Capas (Clean Architecture):**
   * **Presentación (Controllers / DTOs):** Exposición de endpoints REST bajo `/api/v1/*`, validación de payloads con decoradores `class-validator` y documentación OpenAPI con `@nestjs/swagger`.
   * **Aplicación (Use Cases / Services):** Orquestación de flujos de negocio sin acoplamiento a HTTP ni a frameworks de persistencia.
   * **Dominio (Entities / Value Objects / Ports):** Definición de reglas e invariantes del negocio (AC-01 a AC-14).
   * **Infraestructura (Persistence / Adapters):** Implementación de repositorios de PostgreSQL, caché de Redis y clientes de correo/mensajería.
3. **Control de Acceso Basado en Roles y Ámbito (Dynamic RBAC):**
   * Guard global `DynamicRbacGuard` que valida no solo el rol del usuario (`ADMIN_GENERAL_OTIC`, `DECANO_FACULTAD`, `DOCENTE_UNSCH`, etc.), sino su ámbito territorial (facultad asignada, laboratorio bajo custodia o puesto específico).
4. **Idempotencia y Trazabilidad Transaccional:**
   * Interceptor `IdempotencyInterceptor` que captura cabeceras `Idempotency-Key` en mutaciones POST/PATCH/DELETE para evitar duplicidades por reintentos de red.
   * Interceptor de auditoría `AuditLogInterceptor` que registra de manera inmutable quién, cuándo, desde qué IP y qué entidad fue mutada conforme a la Ley N.º 29733.

---

## 2. Organización Estructural de Directorios (`apps/api`)

```
apps/api/
├── src/
│   ├── bootstrap/               # Inicialización del servidor, swagger y configuraciones
│   ├── common/                  # Infraestructura transversal
│   │   ├── decorators/          # @Roles(), @CurrentScope(), @Idempotent()
│   │   ├── filters/             # AllExceptionsFilter, HttpExceptionFilter
│   │   ├── guards/              # JwtAuthGuard, DynamicRbacGuard
│   │   ├── interceptors/        # AuditLogInterceptor, TransformInterceptor, IdempotencyInterceptor
│   │   └── pipes/               # ZodValidationPipe, ParseUuidPipe
│   ├── config/                  # Validación de variables de entorno con Joi / Zod
│   ├── database/                # Conexión a PostgreSQL 16 y DataSource de migraciones
│   ├── modules/                 # Los 6 módulos troncales de dominio
│   │   ├── identity/            # M1: Usuarios, Roles, Facultades, Escuelas
│   │   │   ├── presentation/    # AuthController, UserController, RolesController
│   │   │   ├── application/     # LoginUseCase, CreateUserUseCase
│   │   │   ├── domain/          # UserEntity, RoleScopeValueObject, IUserRepository
│   │   │   ├── infrastructure/  # PostgresUserRepository, JwtTokenAdapter
│   │   │   └── identity.module.ts
│   │   ├── assets/              # M2: Inventario, Hardware, Software, QR, Bajas
│   │   │   ├── presentation/    # AssetsController, QrController, TransfersController
│   │   │   ├── application/     # RegisterAssetUseCase, TransferAssetUseCase
│   │   │   ├── domain/          # AssetEntity, AssetConditionEnum, IAssetRepository
│   │   │   ├── infrastructure/  # PostgresAssetRepository, QrCodeGeneratorAdapter
│   │   │   └── assets.module.ts
│   │   ├── support/             # M3: Incidencias, Mantenimiento, SST, Préstamos
│   │   │   ├── presentation/    # IncidentsController, MaintenanceController, SstController
│   │   │   ├── application/     # CreateTicketUseCase, RecordDiagnosticUseCase
│   │   │   ├── domain/          # IncidentTicketEntity, MaintenanceOrderEntity
│   │   │   ├── infrastructure/  # PostgresIncidentRepository, SstProtocolAdapter
│   │   │   └── support.module.ts
│   │   ├── academic/            # M6: Puestos de Trabajo, Sesiones, Asistencia
│   │   │   ├── presentation/    # AcademicController, SeatsController, ReadinessController
│   │   │   ├── application/     # VerifyLabReadinessUseCase, AssignSeatUseCase
│   │   │   ├── domain/          # WorkstationEntity, LabSessionEntity
│   │   │   ├── infrastructure/  # PostgresAcademicRepository, Layout2dAdapter
│   │   │   └── academic.module.ts
│   │   ├── analytics/           # M4: KPIs, TCO, Acreditación ICACIT, Telemetría IoT
│   │   │   ├── presentation/    # AnalyticsController, QualityDossierController
│   │   │   ├── application/     # CalculateTcoUseCase, GenerateIcacitReportUseCase
│   │   │   ├── domain/          # MetricSnapshotEntity, IAnalyticsRepository
│   │   │   ├── infrastructure/  # PostgresAnalyticsRepository, TelemetryIngestionAdapter
│   │   │   └── analytics.module.ts
│   │   ├── integrity/           # M5: Auditoría Inmutable, Health Checks, Idempotencia
│   │   │   ├── presentation/    # HealthController, AuditQueryController
│   │   │   ├── application/     # RecordAuditLogUseCase, CheckSystemHealthUseCase
│   │   │   ├── domain/          # AuditLogEntry, SystemHealthStatus
│   │   │   ├── infrastructure/  # PostgresAuditLogRepository, RedisIdempotencyStore
│   │   │   └── integrity.module.ts
│   ├── app.module.ts            # Módulo raíz que compone e inyecta los 6 módulos
│   └── main.ts                  # Punto de entrada de la aplicación
├── test/                        # Pruebas e2e e integración de módulos
├── tsconfig.json
├── nest-cli.json
└── package.json
```

---

## 3. Manejo de Errores y Códigos HTTP Estandarizados

Todo error emitido por la API se formatea mediante `HttpExceptionFilter` siguiendo el contrato `ApiErrorResponse` (`packages/contracts`):

```json
{
  "statusCode": 404,
  "timestamp": "2026-10-25T18:00:00.000Z",
  "path": "/api/v1/assets/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "error": "AssetNotFoundException",
  "message": "El activo con código patrimonial especificado no fue encontrado en el laboratorio LA-18",
  "correlationId": "req-18a7-9f4c"
}
```

* **400 Bad Request:** Payload malformado o violación de reglas de validación de campos.
* **401 Unauthorized:** Token JWT ausente, expirado o con firma institucional inválida.
* **403 Forbidden:** El usuario no cuenta con el rol o ámbito requerido (ejemplo: un docente intentando dar de baja un activo).
* **404 Not Found:** Recurso no existe o no pertenece al laboratorio del ámbito consultado.
* **409 Conflict:** Violación de concurrencia optimista (`ETag` desactualizado) o activo ya reservado en ese intervalo.
* **422 Unprocessable Entity:** Violación de invariante de negocio (ejemplo: intentar marcar como `OPERATIVO` un activo cuyo mantenimiento fue `FALLIDO` - CR-02).
* **500 Internal Server Error:** Excepción no controlada (con stack trace oculto en producción).

---

## 4. Guía para Incorporar un Nuevo Endpoint en el Backend

1. **Definir DTOs:** Crear el Request DTO y Response DTO en `packages/contracts` con tipado estricto.
2. **Definir Caso de Uso:** Implementar el servicio en `modules/[modulo]/application/[caso-de-uso].ts`.
3. **Exponer en Controlador:** Agregar el método con decoradores `@Post()`, `@Get()`, `@Roles()`, `@ApiOperation()`, `@ApiResponse()`.
4. **Verificar Compilación:** Ejecutar `pnpm --filter @sgl-unsch/api build` y corroborar en Swagger (`http://localhost:3001/api/docs`).
