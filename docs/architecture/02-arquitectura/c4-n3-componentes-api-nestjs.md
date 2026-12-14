# C4 Nivel 3 — Componentes Internos de la API NestJS Transitoria (*Strangler Fig*)

**Versión:** 2.0  
**Fecha de actualización:** 2026-12-14  
**Nivel:** C4 Nivel 3 (Componentes Backend Transitorio)  
**Audiencia:** Desarrolladores Backend, Tech Leads, QA  
**Artefactos:** [`c4-n3-componentes-api-nestjs.drawio`](c4-n3-componentes-api-nestjs.drawio) · [`c4-n3-componentes-api-nestjs.svg`](c4-n3-componentes-api-nestjs.svg) · [`c4-n3-componentes-api-nestjs.png`](../07-exportaciones/c4-n3-componentes-api-nestjs.png)

## 1. Rol en la Transición `ADR-006`

Bajo la decisión arquitectónica `ADR-006`, `apps/api` (NestJS 10 + Express dentro de Cloudflare Containers) deja de ser el destino permanente del sistema y actúa como **origen transitorio *Strangler Fig*** hasta su retiro programado en la Ola `M8`:

* **Inventario actual:** `28` archivos de controlador (`30` clases `@Controller`, `169` endpoints registrados en `openapi.v1.json`).
* **Estado de migración:** `135` endpoints existen exclusivamente en NestJS; `32` cuentan con manejador homónimo en Workers (`19` simplificados); `2` (`landing-media` público) ya se atienden directo en Edge R2; `IntegrityModule` y `HealthModule` operan en paridad diferencial con `integrity-worker` (`M1`, `CHG-0013`).
* **Capas internas:** Pipeline transversal (`common/`: `SessionAuthGuard`, `DynamicRbacGuard`, `CsrfGuard`, `TenantContextInterceptor`, `HttpExceptionFilter`), 7 módulos (`IdentityModule`, `AssetsModule`, `SupportModule`, `AnalyticsModule`, `AcademicModule`, `IntegrityModule` `@Global`, `HealthModule`) e infraestructura (`DatabaseModule`, `SessionModule`/`RedisModule`, `StorageModule`, `LoggingModule`).
