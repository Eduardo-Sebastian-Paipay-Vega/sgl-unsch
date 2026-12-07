# Catálogo Completo de Rutas, Endpoints y Errores — SGL-UNSCH — Sistema de Gestión Integral de Laboratorios (UNSCH)

Fuente única de verdad generada desde `docs/arquitectura/routes-map.json`. Última actualización: **2026-11-30**.

---

## 1. Arquitectura de Servicios y Flujo

```mermaid
flowchart LR
    subgraph FE["Frontend"]
        FE_PUB["Portal público: landing / y ficha QR /qr/[codigo]"]
        FE_APP["Sistema interno RBAC (dashboard, M1–M6)"]
        FE_SYS["Pantallas de error y estado (system)"]
        FE_MOB["Inventario móvil offline-first (R2)"]
        CL_AGT["Agente de telemetría por PC (RF-056)"]
        CL_IOT["Sensores IoT ambientales (RF-089, R2)"]
        CL_SIS["Sistemas institucionales (RF-077, R2)"]
    end
    subgraph BE["Backend y Tiempo Real"]
        PX["Nginx TLS *.unsch.edu.pe (reverse proxy)"]
        BE_API["API REST NestJS 10, monolito modular /api/v1"]
        BE_HLT["Sondas /health/live y /health/ready"]
        BE_WS["Gateway WebSocket /ws/v1 (R2)"]
        BE_WRK["Workers: notificaciones (RF-044) y alertas (RF-028)"]
    end
    subgraph DB["Persistencia"]
        DB_PG[("PostgreSQL 16 (SQL plano, database/migrations)")]
        DB_RD[("Redis 7: sesiones, revocación, rate limit, idempotencia (sin cliente aún)")]
    end
    FE --> BE
    BE --> DB
```

---

## 2. Rutas del Frontend

### 2.1. Portal Público / Landing
| Ruta URL | Módulo | RF | Roles RBAC | Estado | Archivo | Propósito |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `/` | portal-publico | — | publico | IMPLEMENTED | `apps/web/src/app/page.tsx` | Landing pública UNSCH Labs (modules/landing) · MVP |
| `/qr/[codigo]` | M2 assets | RF-047, RF-059 | publico | STUB | `apps/web/src/app/qr/[codigo]/page.tsx` | Ficha pública QR sin sesión + acceso al reporte guiado de fallas · CU-ACT-47, CU-MNT-59 · MVP · DTO de campos cerrados, 60 consultas/min por IP (RN-ACT-32..34) |

### 2.2. Autenticación y Activación
| Ruta URL | Módulo | RF | Roles RBAC | Estado | Archivo | Propósito |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `/login` | M1 identity | RF-001 | publico | STUB | `apps/web/src/app/(auth)/login/page.tsx` | Inicio de sesión institucional (cookie HttpOnly, bloqueo tras 5 intentos) · CU-AUT-01 · MVP · formulario sin envío (soporta ?returnUrl=) |

### 2.3. Terminales Especiales (Kiosco / Offline)
| Ruta URL | Módulo | RF | Roles RBAC | Estado | Archivo | Propósito |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `/inventario-movil` | M2 assets | RF-065 | TECNICO, RESPONSABLE_LAB | STUB | `apps/web/src/app/(terminal)/inventario-movil/page.tsx` | Modo móvil offline-first para inventario y conciliación · CU-INV-65 · R2 |

### 2.4. Sistema Interno (por Módulo y RBAC)
| Ruta URL | Módulo | RF | Roles RBAC | Estado | Archivo | Propósito |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `/organizacion` | M1 identity | RF-003, RF-004, RF-005, RF-006 | ADMIN | STUB | `apps/web/src/app/(dashboard)/organizacion/page.tsx` | Estructura organizacional: pestañas Facultades, Escuelas, Laboratorios, Custodios · CU-ORG-03, CU-ORG-04, CU-ORG-05, CU-ORG-06 · MVP |
| `/usuarios` | M1 identity | RF-051, RF-002 | ADMIN | STUB | `apps/web/src/app/(dashboard)/usuarios/page.tsx` | Usuarios, cuentas, roles y ámbitos · CU-SEG-51, CU-AUT-02 · MVP |
| `/laboratorios` | M1 identity | RF-005 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/laboratorios/page.tsx` | Directorio de laboratorios (acceso a mapa y estaciones) · CU-ORG-05 · MVP · solapa con /organizacion?tab=laboratorios |
| `/activos` | M2 assets | RF-016, RF-017 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/activos/page.tsx` | Inventario: búsqueda multicriterio y filtrado jerárquico · CU-ACT-16, CU-ACT-17 · MVP |
| `/activos/nuevo` | M2 assets | RF-007, RF-008, RF-009, RF-011, RF-012, RF-013, RF-060, RF-046 | RESPONSABLE_LAB, ADMIN | STUB | `apps/web/src/app/(dashboard)/activos/nuevo/page.tsx` | Alta de activo (UUID, código institucional, categoría, ficha técnica, ubicación, tipificación) · CU-ACT-07, CU-ACT-08, CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-ACT-60, CU-ACT-46 · MVP |
| `/activos/[id]` | M2 assets | RF-015, RF-014, RF-010, RF-031, RF-064, RF-057, RF-074 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/activos/[id]/page.tsx` | Ficha del activo: pestañas Resumen, Estado (3 ejes), QR, Historial; R2/R3: Pasaporte, Componentes, Topología · CU-ACT-15, CU-ACT-14, CU-ACT-10, CU-ANL-31, CU-ACT-64, CU-ACT-57, CU-ACT-74 · MVP |
| `/activos/[id]/editar` | M2 assets | RF-009, RF-011, RF-012, RF-013, RF-039 | RESPONSABLE_LAB, ADMIN | STUB | `apps/web/src/app/(dashboard)/activos/[id]/editar/page.tsx` | Edición de activo con concurrencia optimista (If-Match) · CU-ACT-09, CU-ACT-11, CU-ACT-12, CU-ACT-13, CU-SEG-39 · MVP |
| `/activos/importar` | M2 assets | RF-041 | RESPONSABLE_LAB, ADMIN | STUB | `apps/web/src/app/(dashboard)/activos/importar/page.tsx` | Carga masiva: subir → prevalidar sin escritura → confirmar con hash · CU-ACT-41 · MVP |
| `/activos/conciliacion` | M2 assets | RF-069, RF-049 | ADMIN | STUB | `apps/web/src/app/(dashboard)/activos/conciliacion/page.tsx` | Reconciliación patrimonial MEF; R2: conteo físico por laboratorio · CU-INV-69, CU-INV-49 · MVP · al habilitar RF-049 (R2) ampliar a RESPONSABLE_LAB |
| `/activos/movimientos` | M2 assets | RF-042, RF-043, RF-048 | RESPONSABLE_LAB, ADMIN | STUB | `apps/web/src/app/(dashboard)/activos/movimientos/page.tsx` | Traslados con transferencia de custodia, bajas en tres etapas, préstamos · CU-ACT-42, CU-ACT-43, CU-ACT-48 · R2 |
| `/contratos-licencias` | M2 assets | RF-066, RF-067 | ADMIN, TECNICO | STUB | `apps/web/src/app/(dashboard)/contratos-licencias/page.tsx` | Garantías, proveedores, contratos y licencias de software · CU-ACT-66, CU-ACT-67 · R2 |
| `/insumos` | M2 assets | RF-078, RF-081, RF-086 | RESPONSABLE_LAB | STUB | `apps/web/src/app/(dashboard)/insumos/page.tsx` | Kardex de consumibles; R2: residuos RESPEL/RAEE y cadena de custodia de muestras · CU-ACT-78, CU-ACT-81, CU-ACT-86 · MVP · RF-086 lo ejecuta «Analista de Laboratorio» (rol no canónico) |
| `/laboratorios/[id]/estaciones` | M2 assets | RF-056, RF-053 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/laboratorios/[id]/estaciones/page.tsx` | Estaciones de trabajo y telemetría por computadora · CU-ACT-56, CU-ACT-53 · MVP |
| `/incidencias` | M3 support | RF-018, RF-019, RF-021, RF-022, RF-030 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/incidencias/page.tsx` | Bandeja de incidencias: registro, categorización, código, triaje y estados · CU-INC-18, CU-INC-19, CU-INC-21, CU-INC-22, CU-INC-30 · MVP · muestra «Todo al día» sin consultar la API |
| `/incidencias/[id]` | M3 support | RF-023, RF-024, RF-025, RF-020, RF-029, RF-045 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/incidencias/[id]/page.tsx` | Detalle: asignar, diagnosticar, mantenimiento correctivo; R2/R3: evidencias, repuestos, conformidad · CU-INC-23, CU-INC-24, CU-MAN-25, CU-EVI-20, CU-MNT-29, CU-MNT-45 · MVP |
| `/mantenimientos` | M3 support | RF-026, RF-050, RF-027, RF-028 | RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/mantenimientos/page.tsx` | Plan y calendario preventivo, ejecución; R2: próximo mantenimiento y alertas · CU-MNT-26, CU-MAN-50, CU-MNT-27, CU-MNT-28 · MVP |
| `/sst` | M3 support | RF-080, RF-082 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/sst/page.tsx` | Seguridad de laboratorio: MSDS, EPP e inspección de dispositivos de emergencia · CU-SOP-80, CU-SOP-82 · MVP |
| `/prestamos-instrumental` | M3 support | RF-084 | TECNICO, RESPONSABLE_LAB | STUB | `apps/web/src/app/(dashboard)/prestamos-instrumental/page.tsx` | Préstamo de kits de instrumental con checklist y firma táctil · CU-SOP-84 · MVP |
| `/metrologia` | M3 support | RF-061, RF-075 | ADMIN, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/metrologia/page.tsx` | Calibración y certificados metrológicos ISO/IEC 17025 · CU-MNT-61, CU-MNT-75 · R2 · actor «Responsable de Metrología» no canónico |
| `/almacen-repuestos` | M3 support | RF-068 | ADMIN, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/almacen-repuestos/page.tsx` | Existencias, reservas y despacho de repuestos · CU-MNT-68 · R2 · actor «Encargado de Almacén» no canónico |
| `/base-conocimientos` | M3 support | RF-073 | ADMIN, TECNICO | STUB | `apps/web/src/app/(dashboard)/base-conocimientos/page.tsx` | Base de conocimientos y autoservicio de diagnóstico · CU-MNT-73 · R2 · docentes sin cuenta mientras P-03 siga abierta |
| `/inicio` | M4 analytics | RF-033, RF-036 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/inicio/page.tsx` | Dashboard operativo por laboratorio; R2: tiempo real vía WebSocket · CU-ANL-33, CU-ANL-36 · MVP |
| `/laboratorios/[id]/mapa` | M4 analytics | RF-058 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/laboratorios/[id]/mapa/page.tsx` | Mapa 2D interactivo del laboratorio · CU-ANL-58 · MVP |
| `/reportes` | M4 analytics | RF-034, RF-035 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/reportes/page.tsx` | Reportes estructurados y exportación CSV/XLSX · CU-ANL-34, CU-ANL-35 · R2 |
| `/analitica` | M4 analytics | RF-070, RF-071, RF-032, RF-072 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/analitica/page.tsx` | Riesgo y economía: TCO, matriz de riesgos, fallas recurrentes, anomalías · CU-REP-70, CU-REP-71, CU-ANL-32, CU-REP-72 · R2 · actor «Director de Escuela» no canónico |
| `/acreditacion` | M4 analytics | RF-087, RF-088 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/acreditacion/page.tsx` | Dossier SUNEDU / ICACIT; R2: encuestas post-práctica · CU-ANA-87, CU-ANA-88 · MVP |
| `/monitoreo-ambiental` | M4 analytics | RF-089 | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | STUB | `apps/web/src/app/(dashboard)/monitoreo-ambiental/page.tsx` | Condiciones ambientales y sensores IoT · CU-ANA-89 · R2 |
| `/auditoria` | M5 integrity | RF-037 | ADMIN | STUB | `apps/web/src/app/(dashboard)/auditoria/page.tsx` | Visor de pistas de auditoría inmutables · CU-SEG-37 · MVP |
| `/auditoria/consistencia` | M4 analytics | RF-052 | ADMIN | STUB | `apps/web/src/app/(dashboard)/auditoria/consistencia/page.tsx` | Auditoría automatizada de consistencia (solo lectura) · CU-AUD-52 · R2 |
| `/practicas` | M6 academic | RF-054, RF-055, RF-079 | ADMIN, RESPONSABLE_LAB | STUB | `apps/web/src/app/(dashboard)/practicas/page.tsx` | Prácticas: pestañas Grupos y puestos, Asistencia, Despacho de insumos · CU-ACA-54, CU-ACA-55, CU-ACA-79 · MVP · actor Docente sin cuenta (PM-01/P-03) |
| `/reservas` | M6 academic | RF-062, RF-063, RF-076 | ADMIN, RESPONSABLE_LAB | STUB | `apps/web/src/app/(dashboard)/reservas/page.tsx` | Calendario y reservas, verificación previa, contingencias · CU-ACA-62, CU-ACA-63, CU-ACA-76 · R2 |
| `/open-lab` | M6 academic | RF-083 | DIFERIDO:RF-083/DP-02 | STUB | `apps/web/src/app/(dashboard)/open-lab/page.tsx` | Portal estudiante: estaciones libres y turnos Open Lab · CU-ACA-83 · R2 |
| `/bitacora-investigacion` | M6 academic | RF-085 | ADMIN, RESPONSABLE_LAB | STUB | `apps/web/src/app/(dashboard)/bitacora-investigacion/page.tsx` | Bitácora de corridas en equipos de alta gama · CU-ACA-85 · R2 |

### 2.5. Pantallas de Error y Estado del Sistema
| Ruta URL | Módulo | RF | Roles RBAC | Estado | Archivo | Propósito |
| :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| `/400` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/400/page.tsx` | Solicitud inválida (ValidationPipe) · MVP |
| `/401` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/401/page.tsx` | Sesión expirada / no autenticado (?returnUrl=) · MVP |
| `/403` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/403/page.tsx` | Acceso restringido por RBAC o ámbito (no cierra sesión) · MVP |
| `/404` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/not-found.tsx` | Recurso o ruta no encontrada · MVP · servida por el boundary not-found.tsx; no hay carpeta /404 |
| `/429` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/429/page.tsx` | Demasiadas solicitudes (?retryAfter=) · MVP |
| `/500` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/next.config.ts` | Error interno con traceId · MVP · rewrite en next.config.ts hacia /error/500 |
| `/error/500` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/error/500/page.tsx` | Error interno con traceId · MVP |
| `/502` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/502/page.tsx` | Puerta de enlace incorrecta (proxy) · MVP |
| `/503` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/next.config.ts` | Servicio no disponible · MVP · rewrite en next.config.ts hacia /mantenimiento |
| `/mantenimiento` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/mantenimiento/page.tsx` | Mantenimiento programado / 503 · MVP |
| `/504` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/504/page.tsx` | Tiempo de espera agotado · MVP |
| `/offline` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/offline/page.tsx` | Sin conexión de red · MVP |
| `/estados-sistema` | sistema-errores | — | publico | IMPLEMENTED | `apps/web/src/app/(system)/estados-sistema/page.tsx` | Catálogo de demostración de pantallas de estado · MVP · restringir a desarrollo o ADMIN antes de producción |

---

## 3. Endpoints Backend REST y WebSockets

| Método | Ruta API | Servicio / Router | Auth | Permisos | RF | Estado | Archivo |
| :---: | :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| `GET` | `/api/docs` | api (NestJS) / swagger | public | — | — | IMPLEMENTED | `apps/api/src/main.ts` |
| `GET` | `/api/health` | web (Next.js) / web route handler | public | — | RF-040 | SIMULATED | `apps/web/src/app/api/health/route.ts` |
| `POST` | `/api/v1/academic/attendance` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-055 | DEPRECATED | `apps/api/src/modules/academic/academic.controller.ts` |
| `GET` | `/api/v1/academic/labs/:labId/seats` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-054 | DEPRECATED | `apps/api/src/modules/academic/academic.controller.ts` |
| `GET` | `/api/v1/academic/readiness/:sessionId` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-063 | DEPRECATED | `apps/api/src/modules/academic/academic.controller.ts` |
| `POST` | `/api/v1/academic/seats/assign` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-054 | DEPRECATED | `apps/api/src/modules/academic/academic.controller.ts` |
| `POST` | `/api/v1/academico/contingencias/buscar-alternativas` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-076 | PLANNED | — |
| `GET` | `/api/v1/academico/grupos` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-054 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `POST` | `/api/v1/academico/grupos/{id}/matriculas` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-054 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `GET` | `/api/v1/academico/laboratorios/{id}/puestos` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-054 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `GET` | `/api/v1/academico/reservas` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | RF-062 | PLANNED | — |
| `POST` | `/api/v1/academico/reservas` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-062 | PLANNED | — |
| `GET` | `/api/v1/academico/sesiones` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-055, RF-079 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `POST` | `/api/v1/academico/sesiones/{id}/auditar-preparacion` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-063 | PLANNED | — |
| `POST` | `/api/v1/academico/sesiones/{id}/despacho-insumos` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-079 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `GET` | `/api/v1/academico/sesiones/{id}/preparacion` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-063 | PLANNED | — |
| `POST` | `/api/v1/academico/sesiones/abrir` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-055 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `POST` | `/api/v1/academico/sesiones/cerrar` | api (NestJS) / academic | jwt | ADMIN, RESPONSABLE_LAB | RF-055 | IMPLEMENTED | `apps/api/src/modules/academic/presentation/academico.controller.ts` |
| `GET` | `/api/v1/activos` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-016, RF-017 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `POST` | `/api/v1/activos` | api (NestJS) / assets | jwt | RESPONSABLE_LAB, ADMIN | RF-007, RF-009 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `GET` | `/api/v1/activos/{id}` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-015, RF-008 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `PATCH` | `/api/v1/activos/{id}` | api (NestJS) / assets | jwt | RESPONSABLE_LAB, ADMIN | RF-009, RF-012, RF-039 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `POST` | `/api/v1/activos/{id}/baja/autorizar` | api (NestJS) / assets/bajas | jwt | ADMIN | RF-043 | PLANNED | — |
| `POST` | `/api/v1/activos/{id}/baja/dictamen` | api (NestJS) / assets/bajas | jwt | TECNICO | RF-043 | PLANNED | — |
| `POST` | `/api/v1/activos/{id}/baja/solicitar` | api (NestJS) / assets/bajas | jwt | RESPONSABLE_LAB | RF-043 | PLANNED | — |
| `GET` | `/api/v1/activos/{id}/componentes` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-057 | PLANNED | — |
| `POST` | `/api/v1/activos/{id}/componentes` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-057 | PLANNED | — |
| `PATCH` | `/api/v1/activos/{id}/estado` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-014 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `POST` | `/api/v1/activos/{id}/garantias` | api (NestJS) / assets | jwt | ADMIN, TECNICO | RF-066 | PLANNED | — |
| `GET` | `/api/v1/activos/{id}/historial` | api (NestJS) / analytics/historial | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-031 | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/analytics.controller.ts` |
| `GET` | `/api/v1/activos/{id}/pasaporte-digital` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-064 | PLANNED | — |
| `GET` | `/api/v1/activos/{id}/qr` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-010 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `PATCH` | `/api/v1/activos/{id}/ubicacion` | api (NestJS) / assets | jwt | RESPONSABLE_LAB, ADMIN | RF-013 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `POST` | `/api/v1/activos/importar/confirmar` | api (NestJS) / assets/importacion | jwt | RESPONSABLE_LAB, ADMIN | RF-041 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `GET` | `/api/v1/activos/importar/plantilla` | api (NestJS) / assets/importacion | jwt | ADMIN, RESPONSABLE_LAB | RF-041 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `POST` | `/api/v1/activos/importar/prevalidar` | api (NestJS) / assets/importacion | jwt | RESPONSABLE_LAB, ADMIN | RF-041 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/activos.controller.ts` |
| `PATCH` | `/api/v1/activos/traslados/{id}/aprobar` | api (NestJS) / assets/traslados | jwt | ADMIN | RF-042 | PLANNED | — |
| `PATCH` | `/api/v1/activos/traslados/{id}/cancelar` | api (NestJS) / assets/traslados | jwt | RESPONSABLE_LAB, ADMIN | RF-042 | PLANNED | — |
| `PATCH` | `/api/v1/activos/traslados/{id}/recibir` | api (NestJS) / assets/traslados | jwt | RESPONSABLE_LAB, ADMIN | RF-042 | PLANNED | — |
| `POST` | `/api/v1/activos/traslados/solicitar` | api (NestJS) / assets/traslados | jwt | RESPONSABLE_LAB, ADMIN | RF-042 | PLANNED | — |
| `GET` | `/api/v1/analitica/fallas-recurrentes` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-032 | PLANNED | — |
| `POST` | `/api/v1/analitica/riesgos/evaluar-impacto` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-071 | PLANNED | — |
| `GET` | `/api/v1/analitica/tco/{id}` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-070 | PLANNED | — |
| `GET` | `/api/v1/analytics/dashboard` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-033 | DEPRECATED | `apps/api/src/modules/analytics/analytics.controller.ts` |
| `GET` | `/api/v1/analytics/icacit-dossier` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-087 | DEPRECATED | `apps/api/src/modules/analytics/analytics.controller.ts` |
| `GET` | `/api/v1/analytics/reliability` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | — | DEPRECATED | `apps/api/src/modules/analytics/analytics.controller.ts` |
| `GET` | `/api/v1/analytics/tco/:labId` | api (NestJS) / analytics | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-070 | DEPRECATED | `apps/api/src/modules/analytics/analytics.controller.ts` |
| `GET` | `/api/v1/assets` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-016, RF-017 | DEPRECATED | `apps/api/src/modules/assets/assets.controller.ts` |
| `POST` | `/api/v1/assets` | api (NestJS) / assets | jwt | RESPONSABLE_LAB, ADMIN | RF-007 | DEPRECATED | `apps/api/src/modules/assets/assets.controller.ts` |
| `GET` | `/api/v1/assets/:id` | api (NestJS) / assets | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-015, RF-008 | DEPRECATED | `apps/api/src/modules/assets/assets.controller.ts` |
| `GET` | `/api/v1/assets/public/qr/:qrCode` | api (NestJS) / assets | public | — | RF-047 | DEPRECATED | `apps/api/src/modules/assets/assets.controller.ts` |
| `POST` | `/api/v1/assets/transfers` | api (NestJS) / assets | jwt | RESPONSABLE_LAB, ADMIN | RF-042 | DEPRECATED | `apps/api/src/modules/assets/assets.controller.ts` |
| `GET` | `/api/v1/auditoria/consistencia` | api (NestJS) / analytics/consistencia | jwt | ADMIN | RF-052 | PLANNED | — |
| `POST` | `/api/v1/auditoria/consistencia/ejecutar` | api (NestJS) / analytics/consistencia | jwt | ADMIN | RF-052 | PLANNED | — |
| `POST` | `/api/v1/auth/login` | api (NestJS) / identity/auth | public | — | RF-001 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/auth.controller.ts` |
| `POST` | `/api/v1/auth/logout` | api (NestJS) / identity/auth | jwt | publico | RF-001 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/auth.controller.ts` |
| `GET` | `/api/v1/auth/me` | api (NestJS) / identity/auth | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-001, RF-002 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/auth.controller.ts` |
| `GET` | `/api/v1/auth/profile/:id` | api (NestJS) / identity/auth | jwt | ADMIN | RF-051 | DEPRECATED | `apps/api/src/modules/identity/identity.controller.ts` |
| `GET` | `/api/v1/bajas` | api (NestJS) / assets/bajas | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-043 | PLANNED | — |
| `POST` | `/api/v1/calidad/acreditacion/dossier` | api (NestJS) / analytics/calidad | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-087 | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/analytics.controller.ts` |
| `GET` | `/api/v1/calidad/acreditacion/dossiers` | api (NestJS) / analytics/calidad | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-087 | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/analytics.controller.ts` |
| `POST` | `/api/v1/calidad/encuestas-post-practica` | api (NestJS) / analytics/calidad | jwt | ADMIN, RESPONSABLE_LAB | RF-088 | PLANNED | — |
| `GET` | `/api/v1/catalogos/categorias` | api (NestJS) / assets/catalogos | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-011 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/catalogos-config.controller.ts` |
| `GET` | `/api/v1/catalogos/marcas` | api (NestJS) / assets/catalogos | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-046 | PLANNED | — |
| `GET` | `/api/v1/catalogos/modelos` | api (NestJS) / assets/catalogos | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-046 | PLANNED | — |
| `GET` | `/api/v1/configuracion/tipos-laboratorio` | api (NestJS) / assets/configuracion | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-060 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/catalogos-config.controller.ts` |
| `POST` | `/api/v1/configuracion/tipos-laboratorio` | api (NestJS) / assets/configuracion | jwt | ADMIN | RF-060 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/catalogos-config.controller.ts` |
| `GET` | `/api/v1/conocimiento/articulos` | api (NestJS) / support/conocimiento | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-073 | PLANNED | — |
| `POST` | `/api/v1/conocimiento/articulos` | api (NestJS) / support/conocimiento | jwt | ADMIN, TECNICO | RF-073 | PLANNED | — |
| `GET` | `/api/v1/dashboard/resumen` | api (NestJS) / analytics/dashboard | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-033 | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/analytics.controller.ts` |
| `GET` | `/api/v1/escuelas` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-004 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `POST` | `/api/v1/escuelas` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-004 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `PATCH` | `/api/v1/escuelas/{id}` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-004, RF-039 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `PATCH` | `/api/v1/estaciones/{id}/componentes` | api (NestJS) / assets/estaciones | jwt | RESPONSABLE_LAB, ADMIN | RF-053 | PLANNED | — |
| `GET` | `/api/v1/estaciones/{id}/telemetria` | api (NestJS) / assets/telemetria | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-056 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `GET` | `/api/v1/estudiantes/open-lab/disponibilidad` | api (NestJS) / academic/open-lab | jwt | DIFERIDO:RF-083/DP-02 | RF-083 | PLANNED | — |
| `POST` | `/api/v1/estudiantes/open-lab/reservar` | api (NestJS) / academic/open-lab | jwt | DIFERIDO:RF-083/DP-02 | RF-083 | PLANNED | — |
| `POST` | `/api/v1/evidencias` | api (NestJS) / support/evidencias | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-020 | PLANNED | — |
| `GET` | `/api/v1/exportacion/{recurso}` | api (NestJS) / analytics/exportacion | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-035 | PLANNED | — |
| `GET` | `/api/v1/facultades` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-003 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `POST` | `/api/v1/facultades` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-003 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `PATCH` | `/api/v1/facultades/{id}` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-003, RF-039 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `GET` | `/api/v1/garantias` | api (NestJS) / assets/garantias | jwt | ADMIN, TECNICO | RF-066 | PLANNED | — |
| `GET` | `/api/v1/gestion-ambiental/residuos` | api (NestJS) / assets/ambiental | jwt | ADMIN, RESPONSABLE_LAB | RF-081 | PLANNED | — |
| `POST` | `/api/v1/gestion-ambiental/residuos/registro` | api (NestJS) / assets/ambiental | jwt | RESPONSABLE_LAB | RF-081 | PLANNED | — |
| `GET` | `/api/v1/health` | api (NestJS) / health | public | — | RF-040 | DEPRECATED | `apps/api/src/modules/health/health.controller.ts` |
| `GET` | `/api/v1/incidencias` | api (NestJS) / support/incidencias | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-018, RF-030 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `POST` | `/api/v1/incidencias` | api (NestJS) / support/incidencias | jwt | RESPONSABLE_LAB, TECNICO | RF-018, RF-019, RF-021, RF-022 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `GET` | `/api/v1/incidencias/{id}` | api (NestJS) / support/incidencias | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-018, RF-023, RF-024, RF-025, RF-030 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `PATCH` | `/api/v1/incidencias/{id}/asignacion` | api (NestJS) / support/incidencias | jwt | RESPONSABLE_LAB, ADMIN | RF-023 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `PATCH` | `/api/v1/incidencias/{id}/conformidad` | api (NestJS) / support/incidencias | jwt | RESPONSABLE_LAB | RF-045 | PLANNED | — |
| `PATCH` | `/api/v1/incidencias/{id}/diagnostico` | api (NestJS) / support/incidencias | jwt | TECNICO | RF-024 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `PATCH` | `/api/v1/incidencias/{id}/estado` | api (NestJS) / support/incidencias | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-030 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `POST` | `/api/v1/incidencias/reporte-guiado` | api (NestJS) / support/publico | jwt | RESPONSABLE_LAB, TECNICO | RF-059 | IMPLEMENTED | `apps/api/src/modules/support/presentation/incidencias.controller.ts` |
| `GET` | `/api/v1/incidents` | api (NestJS) / support/incidents | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-018, RF-030 | DEPRECATED | `apps/api/src/modules/support/support.controller.ts` |
| `POST` | `/api/v1/incidents` | api (NestJS) / support/incidents | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-018 | DEPRECATED | `apps/api/src/modules/support/support.controller.ts` |
| `POST` | `/api/v1/incidents/diagnostics` | api (NestJS) / support/incidents | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-024 | DEPRECATED | `apps/api/src/modules/support/support.controller.ts` |
| `POST` | `/api/v1/incidents/loans/kits` | api (NestJS) / support/incidents | jwt | TECNICO, RESPONSABLE_LAB | RF-084 | DEPRECATED | `apps/api/src/modules/support/support.controller.ts` |
| `POST` | `/api/v1/incidents/maintenance/corrective` | api (NestJS) / support/incidents | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-025 | DEPRECATED | `apps/api/src/modules/support/support.controller.ts` |
| `POST` | `/api/v1/instrumentos/{id}/calibraciones` | api (NestJS) / support/metrologia | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-061 | PLANNED | — |
| `POST` | `/api/v1/integracion/academica/sincronizar` | api (NestJS) / identity/integracion | api-key | token-de-maquina | RF-077 | PLANNED | — |
| `GET` | `/api/v1/integrity/audit-logs` | api (NestJS) / integrity | jwt | ADMIN | RF-037 | IMPLEMENTED | `apps/api/src/modules/integrity/integrity.controller.ts` |
| `GET` | `/api/v1/integrity/audit-logs/{id}` | api (NestJS) / integrity | jwt | ADMIN | RF-037 | IMPLEMENTED | `apps/api/src/modules/integrity/integrity.controller.ts` |
| `GET` | `/api/v1/inventario/jornadas` | api (NestJS) / assets/inventario | jwt | ADMIN, RESPONSABLE_LAB | RF-049 | PLANNED | — |
| `POST` | `/api/v1/inventario/jornadas` | api (NestJS) / assets/inventario | jwt | RESPONSABLE_LAB, ADMIN | RF-049 | PLANNED | — |
| `POST` | `/api/v1/inventario/jornadas/{id}/escanear` | api (NestJS) / assets/inventario | jwt | RESPONSABLE_LAB, ADMIN | RF-049 | PLANNED | — |
| `GET` | `/api/v1/inventario/paquete-offline/{labId}` | api (NestJS) / assets/inventario | jwt | TECNICO, RESPONSABLE_LAB | RF-065 | PLANNED | — |
| `POST` | `/api/v1/inventario/sincronizar-lote-offline` | api (NestJS) / assets/inventario | jwt | TECNICO, RESPONSABLE_LAB | RF-065 | PLANNED | — |
| `GET` | `/api/v1/investigacion/corridas-experimentales` | api (NestJS) / academic/investigacion | jwt | ADMIN, RESPONSABLE_LAB | RF-085 | PLANNED | — |
| `POST` | `/api/v1/investigacion/corridas-experimentales` | api (NestJS) / academic/investigacion | jwt | ADMIN, RESPONSABLE_LAB | RF-085 | PLANNED | — |
| `GET` | `/api/v1/iot/telemetria-ambiental/alertas` | api (NestJS) / analytics/iot | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-089 | PLANNED | — |
| `POST` | `/api/v1/iot/telemetria-ambiental/ingesta` | api (NestJS) / analytics/iot | api-key | token-de-maquina | RF-089 | PLANNED | — |
| `GET` | `/api/v1/iot/telemetria-ambiental/lecturas/{labId}` | api (NestJS) / analytics/iot | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-089 | PLANNED | — |
| `GET` | `/api/v1/laboratorios` | api (NestJS) / identity/organizacion | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-005 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `POST` | `/api/v1/laboratorios` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-005 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `GET` | `/api/v1/laboratorios/{id}` | api (NestJS) / identity/organizacion | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-005 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `PATCH` | `/api/v1/laboratorios/{id}` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-005, RF-039 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `GET` | `/api/v1/laboratorios/{id}/estaciones` | api (NestJS) / assets/estaciones | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-053, RF-056 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `POST` | `/api/v1/laboratorios/{id}/estaciones` | api (NestJS) / assets/estaciones | jwt | RESPONSABLE_LAB, ADMIN | RF-053 | PLANNED | — |
| `GET` | `/api/v1/laboratorios/{id}/layout` | api (NestJS) / analytics/layout | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-058 | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/analytics.controller.ts` |
| `PUT` | `/api/v1/laboratorios/{id}/layout` | api (NestJS) / analytics/layout | jwt | RESPONSABLE_LAB, ADMIN | RF-058 | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/analytics.controller.ts` |
| `GET` | `/api/v1/laboratorios/{id}/responsables` | api (NestJS) / identity/organizacion | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | RF-006 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `POST` | `/api/v1/laboratorios/{id}/responsables` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-006 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `DELETE` | `/api/v1/laboratorios/{id}/responsables/{usuarioId}` | api (NestJS) / identity/organizacion | jwt | ADMIN | RF-006 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/organizacion.controller.ts` |
| `POST` | `/api/v1/laboratorios/muestras/custodia` | api (NestJS) / assets/muestras | jwt | ADMIN, RESPONSABLE_LAB | RF-086 | PLANNED | — |
| `GET` | `/api/v1/mantenimiento/repuestos` | api (NestJS) / support/repuestos | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-068 | PLANNED | — |
| `POST` | `/api/v1/mantenimiento/repuestos/despacho` | api (NestJS) / support/repuestos | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-068 | PLANNED | — |
| `POST` | `/api/v1/mantenimientos` | api (NestJS) / support/mantenimientos | jwt | TECNICO | RF-025 | IMPLEMENTED | `apps/api/src/modules/support/presentation/mantenimientos.controller.ts` |
| `POST` | `/api/v1/mantenimientos/{id}/repuestos` | api (NestJS) / support/mantenimientos | jwt | TECNICO | RF-029 | PLANNED | — |
| `GET` | `/api/v1/mantenimientos/alertas` | api (NestJS) / support/mantenimientos | jwt | RESPONSABLE_LAB, TECNICO | RF-028 | PLANNED | — |
| `GET` | `/api/v1/mantenimientos/preventivos` | api (NestJS) / support/mantenimientos | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-026, RF-050, RF-027 | IMPLEMENTED | `apps/api/src/modules/support/presentation/mantenimientos.controller.ts` |
| `POST` | `/api/v1/mantenimientos/preventivos/{id}/ejecutar` | api (NestJS) / support/mantenimientos | jwt | ADMIN, TECNICO | RF-050 | IMPLEMENTED | `apps/api/src/modules/support/presentation/mantenimientos.controller.ts` |
| `POST` | `/api/v1/mantenimientos/preventivos/{id}/iniciar` | api (NestJS) / support/mantenimientos | jwt | ADMIN, TECNICO | RF-050 | IMPLEMENTED | `apps/api/src/modules/support/presentation/mantenimientos.controller.ts` |
| `POST` | `/api/v1/mantenimientos/programacion` | api (NestJS) / support/mantenimientos | jwt | RESPONSABLE_LAB | RF-026 | IMPLEMENTED | `apps/api/src/modules/support/presentation/mantenimientos.controller.ts` |
| `GET` | `/api/v1/materiales/insumos` | api (NestJS) / assets/materiales | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | RF-078 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `GET` | `/api/v1/materiales/kardex` | api (NestJS) / assets/materiales | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | RF-078 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `POST` | `/api/v1/materiales/kardex/movimiento` | api (NestJS) / assets/materiales | jwt | RESPONSABLE_LAB | RF-078 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `GET` | `/api/v1/metrologia/calibraciones` | api (NestJS) / support/metrologia | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-061, RF-075 | PLANNED | — |
| `POST` | `/api/v1/metrologia/certificados` | api (NestJS) / support/metrologia | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-075 | PLANNED | — |
| `GET` | `/api/v1/muestras/custodia` | api (NestJS) / assets/muestras | jwt | ADMIN, RESPONSABLE_LAB | RF-086 | PLANNED | — |
| `POST` | `/api/v1/patrimonio/conciliacion-mef` | api (NestJS) / assets/patrimonio | jwt | ADMIN | RF-069 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `GET` | `/api/v1/patrimonio/conciliaciones` | api (NestJS) / assets/patrimonio | jwt | ADMIN | RF-069, RF-049 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `GET` | `/api/v1/prestamos` | api (NestJS) / assets/prestamos | jwt | ADMIN, RESPONSABLE_LAB | RF-048 | PLANNED | — |
| `POST` | `/api/v1/prestamos` | api (NestJS) / assets/prestamos | jwt | RESPONSABLE_LAB, ADMIN | RF-048 | PLANNED | — |
| `PATCH` | `/api/v1/prestamos/{id}/devolucion` | api (NestJS) / assets/prestamos | jwt | RESPONSABLE_LAB, ADMIN | RF-048 | PLANNED | — |
| `GET` | `/api/v1/prestamos/kits` | api (NestJS) / support/prestamos-instrumental | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-084 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `PATCH` | `/api/v1/prestamos/kits/{id}/devolucion` | api (NestJS) / support/prestamos-instrumental | jwt | RESPONSABLE_LAB, TECNICO | RF-084 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `POST` | `/api/v1/prestamos/kits/despacho-checklist` | api (NestJS) / support/prestamos-instrumental | jwt | TECNICO, RESPONSABLE_LAB | RF-084 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `GET` | `/api/v1/public/activos/qr/{token}` | api (NestJS) / assets/publico | public | — | RF-047 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/public-qr.controller.ts` |
| `GET` | `/api/v1/public/estadisticas` | api (NestJS) / analytics/publico | public | — | — | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/public-portal.controller.ts` |
| `GET` | `/api/v1/public/laboratorios` | api (NestJS) / analytics/publico | public | — | — | IMPLEMENTED | `apps/api/src/modules/analytics/presentation/public-portal.controller.ts` |
| `GET` | `/api/v1/reportes/{tipo}` | api (NestJS) / analytics/reportes | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-034 | PLANNED | — |
| `GET` | `/api/v1/software/licencias` | api (NestJS) / assets/licencias | jwt | ADMIN, TECNICO | RF-067 | PLANNED | — |
| `POST` | `/api/v1/software/licencias/{id}/asignar` | api (NestJS) / assets/licencias | jwt | ADMIN, TECNICO | RF-067 | PLANNED | — |
| `GET` | `/api/v1/sst/dispositivos-emergencia` | api (NestJS) / support/sst | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-082 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `GET` | `/api/v1/sst/hojas-seguridad` | api (NestJS) / support/sst | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-080 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `POST` | `/api/v1/sst/inspecciones-dispositivos` | api (NestJS) / support/sst | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-082 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `GET` | `/api/v1/sst/verificaciones-epp` | api (NestJS) / support/sst | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-080 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `POST` | `/api/v1/sst/verificaciones-epp` | api (NestJS) / support/sst | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-080 | IMPLEMENTED | `apps/api/src/modules/support/presentation/sst-kits.controller.ts` |
| `POST` | `/api/v1/telemetria/analizar-anomalias` | api (NestJS) / analytics/telemetria | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-072 | PLANNED | — |
| `POST` | `/api/v1/telemetria/ingesta` | api (NestJS) / assets/telemetria | api-key | token-de-maquina | RF-056 | IMPLEMENTED | `apps/api/src/modules/assets/presentation/operaciones-activos.controller.ts` |
| `GET` | `/api/v1/topologia/dependencias` | api (NestJS) / assets/topologia | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO | RF-074 | PLANNED | — |
| `POST` | `/api/v1/topologia/dependencias` | api (NestJS) / assets/topologia | jwt | ADMIN, RESPONSABLE_LAB, TECNICO | RF-074 | PLANNED | — |
| `GET` | `/api/v1/traslados` | api (NestJS) / assets/traslados | jwt | ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB | RF-042 | PLANNED | — |
| `GET` | `/api/v1/traslados/{id}/papeleta` | api (NestJS) / assets/traslados | jwt | ADMIN, RESPONSABLE_LAB | RF-042 | PLANNED | — |
| `GET` | `/api/v1/usuarios` | api (NestJS) / identity/usuarios | jwt | ADMIN | RF-051, RF-002 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/usuarios.controller.ts` |
| `POST` | `/api/v1/usuarios` | api (NestJS) / identity/usuarios | jwt | ADMIN | RF-051 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/usuarios.controller.ts` |
| `GET` | `/api/v1/usuarios/{id}` | api (NestJS) / identity/usuarios | jwt | ADMIN | RF-051, RF-002 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/usuarios.controller.ts` |
| `PATCH` | `/api/v1/usuarios/{id}` | api (NestJS) / identity/usuarios | jwt | ADMIN | RF-051, RF-002, RF-039 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/usuarios.controller.ts` |
| `PATCH` | `/api/v1/usuarios/{id}/estado` | api (NestJS) / identity/usuarios | jwt | ADMIN | RF-051 | IMPLEMENTED | `apps/api/src/modules/identity/presentation/usuarios.controller.ts` |
| `GET` | `/health/live` | api (NestJS) / health | public | — | RF-040 | IMPLEMENTED | `apps/api/src/modules/health/health.controller.ts` |
| `GET` | `/health/ready` | api (NestJS) / health | public | — | RF-040 | IMPLEMENTED | `apps/api/src/modules/health/health.controller.ts` |

### WebSockets / Tiempo Real
| Ruta WS | Servicio | Protocolo Auth | Eventos | Archivo |
| :--- | :--- | :---: | :--- | :--- |
| `/ws/v1/laboratorios/{id}` | api (gateway NestJS) | jwt en el handshake (cookie de sesión) | Cambio de estado de activo, Incidencia creada, Alerta de mantenimiento | — |

---

## 4. Contrato de Errores, Interceptores y Logs de Auditoría

- **Sobre HTTP canónico:** `Éxito: { success: true, data, timestamp } (TransformInterceptor). Error RFC 9457 (application/problem+json): { type, title, status, detail, instance, code, statusCode, message, path, correlationId, timestamp } (HttpExceptionFilter, decisión PM-03 resuelta en F2).`
- **Correlation ID:** `X-Correlation-Id gestionado por pino-http (correlation-id.ts), devuelto en respuesta, logs y Problem Details; apiFetch acepta x-correlation-id o x-request-id.`
- **Control de versión cliente:** `apiFetch envía X-App-Version (admitida por CORS) y abre ForceUpdateGate si la respuesta trae X-Min-App-Version (expuesta por CORS). La API todavía no emite X-Min-App-Version.`
- **Sanitización PII en logs:** AuditLogInterceptor eliminado en F2 (C-17); safeUrl elimina query strings (?q=) y enmascara tokens QR; pino redacta Authorization, Cookie, X-CSRF-Token, password y token. Ley 29733 y D.S. 016-2024-JUS.
- **Auditoría inmutable:** RF-037 implementado a nivel de esquema en auditoria_eventos (WORM mediante triggers fn_bloquear_mutacion() en 002_identidad_integridad.sql), separado de eventos_dominio (C-13). Escritura atómica dentro de db.transaction().execute(...) en F4.

### Boundaries Detectados en Frontend
- **error**: `apps/web/src/app/error.tsx`
- **global-error**: `apps/web/src/app/global-error.tsx`
- **loading**: `apps/web/src/app/loading.tsx`
- **not-found**: `apps/web/src/app/not-found.tsx`
- **error**: `apps/web/src/app/(dashboard)/error.tsx`
- **loading**: `apps/web/src/app/(dashboard)/loading.tsx`

---

## 5. Discrepancias y Hallazgos de Enrutamiento

- **API-LANG-DRIFT:** [RESUELTO] Los 22 endpoints del código usan inglés (/assets, /incidents, /academic, /analytics, /integrity, /auth/profile) y las fichas fijan español (/activos, /incidencias, /academico, /analitica, /auditoria, /usuarios). Solo POST /api/v1/auth/login coincide. Por precedencia mandan las fichas: renombrar controladores antes de implementar servicios (cada endpoint de código lleva replacedBy).
- **RBAC-OPEN:** [RESUELTO] Ningún controlador usa @Roles y no hay estrategia JWT que llene request.user (RF-001, F4): DynamicRbacGuard deja pasar las rutas sin @Roles. Ya usa los 4 roles canónicos, sin atajo para ADMIN, y valida el ámbito de laboratorio. Al llegar la autenticación pasa a denegar por defecto (SDD M1/M5).
- **RBAC-ROLES-PM-01:** RESUELTA (2026-11-24, F2): contracts (UserRole), seed y DynamicRbacGuard usan solo ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB y TECNICO; la matriz rol × operación (docs/requirements/matriz-rol-operacion.md) fija los permisos (P-03, provisional).
- **SWAGGER-RF-MISLABEL:** [RESUELTO] Los @ApiOperation citan la numeración de la matriz v1.0: profile RF-003 (→RF-051), assets list RF-015 (→RF-016/017), assets/:id RF-009 (→RF-015), public/qr RF-011 (→RF-047), transfers RF-013 (→RF-042), incidents list RF-025 (→RF-018/030), diagnostics RF-020 (→RF-024), corrective RF-021 (→RF-025), loans/kits RF-029 (→RF-084), seats RF-058 (→RF-054), readiness RF-062 (→RF-063), tco RF-035 (→RF-070), icacit-dossier RF-036 (→RF-087), reliability RF-034 (sin equivalente).
- **CORS-HEADERS:** RESUELTA (2026-11-22): enableCors admite X-App-Version, X-Correlation-Id y X-Request-Id, y expone Retry-After, X-Min-App-Version, X-Correlation-Id, X-Request-Id y ETag. Antes el preflight rechazaba X-App-Version cuando la API estaba en otro origen y el cliente no podía leer esas cabeceras.
- **ERROR-ENVELOPE:** RESUELTA (2026-11-24, F2): PM-03 decidido por RFC 9457 (Problem Details, application/problem+json) con type, title, status, detail, instance y code; conserva statusCode, message, path y correlationId para apiFetch.
- **CORRELATION-ID:** RESUELTA (2026-11-24, F2): pino-http asigna X-Correlation-Id (el del cliente si es seguro, o un UUID), lo devuelve en la respuesta y lo incluye en cada log y en el Problem Details.
- **PII-LOGS:** RESUELTA (2026-11-24, F2): se eliminó AuditLogInterceptor (la auditoría la escriben los servicios en la misma transacción, RN-SEG-20); los logs y errores usan safeUrl (sin query string y con el token QR oculto) y pino oculta Authorization, Cookie, X-CSRF-Token y campos password/token.
- **HEALTH-PATH:** RESUELTA (2026-11-24, F2): GET /health/live y GET /health/ready fuera de /api/v1 (exclude en setGlobalPrefix) con 200/503 reales contra PostgreSQL y Redis; /api/v1/health resume el mismo estado. El /api/health de la web sigue siendo la sonda propia de Next.
- **FE-ROUTE-COLLISION:** PLAN_MAESTRO §V.3 propone /mantenimiento para el plan preventivo, pero /mantenimiento ya es la pantalla 503 a la que redirige apiFetch. Este mapa usa /mantenimientos (plural, convención de colecciones); actualizar §V.3.
- **SYSTEM-ALIASES:** RESUELTA (2026-11-23): /404 la sirve not-found.tsx; /500 → /error/500 y /503 → /mantenimiento son rewrites de next.config.ts.
- **DEMO-ROUTE-EXPOSED:** /estados-sistema (catálogo de demostración) es accesible sin sesión en todos los entornos.
- **SWAGGER-PUBLIC:** RESUELTA (2026-11-24, F2): Swagger UI solo se monta fuera de producción; el contrato OpenAPI se exporta como artefacto del CI (pnpm --filter @sgl-unsch/api openapi:export).
- **NO-FRONTEND-GUARD:** No existe middleware.ts: las rutas internas no verifican sesión ni rol, y el menú del layout (dashboard) no filtra por RBAC.
- **SCOPE-JSON-DRIFT:** scope.json solo lista / como público; /qr/[codigo] (pública, RF-047/059) no está en publicRoutes ni en excludedRoutes, y excludedRoutes no incluye las nuevas rutas internas (/inicio, /organizacion, /usuarios, /mantenimientos, /sst…). Decidir si la ficha QR la gobierna landing-design-guardian.
- **QR-PARAM-SEMANTICS:** La pantalla propuesta es /qr/[codigo], pero la API pública usa {token} (tokenPublico, RF-047). Si el QR codifica el código patrimonial, el token no aporta protección; alinear el parámetro a token.
- **LAB-SCREEN-OVERLAP:** /laboratorios (existente, en el menú) no está en §V.3 y solapa con la pestaña Laboratorios de /organizacion. Se conserva como directorio y padre de /laboratorios/[id]/mapa y /estaciones.
- **ANALITICA-REASSIGNED:** /analitica (existente) no figura en §V.3; se asigna a la pantalla «Riesgo y economía» de M4 (R2) y los reportes van a /reportes.
- **MISLEADING-EMPTY:** RESUELTA (Frontend-First): /incidencias monta la vista completa con adaptador local; pendiente de conectar a GET /api/v1/incidencias en F4.
- **READ-ENDPOINTS-MISSING:** CONTRATOS COMPLETADOS (2026-11-30): se incorporaron 52 endpoints GET/PATCH operativos en routes-map.json y en docs/backend/ para todas las pantallas M1-M6; pendientes de codificación en apps/api durante F4.
- **LATENT-PARAM-SHADOWING:** Segmentos estáticos en la posición de {id}: /activos/importar|traslados frente a /activos/{id}/…, /mantenimientos/programacion|alertas|preventivos frente a /mantenimientos/{id}/…, /laboratorios/muestras/custodia frente a /laboratorios/{id}/…, /academico/sesiones/abrir|cerrar frente a /academico/sesiones/{id}/…. Declarar las rutas estáticas antes que las dinámicas en Nest y validar {id} con ParseUUIDPipe; mejor mover /laboratorios/muestras a /muestras.
- **API-NAMING-INCONSISTENT:** Prefijo singular /mantenimiento/repuestos (RF-068) frente a /mantenimientos; /dashboard y /public en inglés dentro de una API en español; /academico/sesiones/cerrar sin {id} (RF-055); rutas relativas en RF-042 y RF-043.
- **WS-UNDEFINED:** RF-036 fija WSS /ws/v1/laboratorios/{id} y canal lab_{laboratorio_id} (Socket.IO por salas), dos modelos distintos (ruta por laboratorio frente a sala). No hay nombres de evento, gateway ni dependencia @nestjs/websockets; fallback SSE pendiente (DP-01).
- **NO-RATE-LIMIT:** RESUELTA (2026-11-24, F2): ThrottlerGuard global (THROTTLE_LIMIT por THROTTLE_TTL_MS, por IP, en memoria del proceso). Los límites específicos de RF-001 (5 intentos) y RF-047 (60/min) se fijan con @Throttle en sus controladores (F4); con varias réplicas el almacén pasa a Redis.
- **MISSING-LOGOUT:** [RESUELTO] RF-001 exige POST /api/v1/auth/logout con revocación en Redis; no existe en el código.
- **FICHA-ORM-REFERENCE:** RF-037 cita «Interceptores automáticos de TypeORM / Prisma» como API, pero el proyecto no usa ORM (SQL plano).
- **SDD-MISSING:** RESUELTA (2026-11-25): redactados los 4 SDDs de la Fase F3 en docs/architecture/sdd/ (SDD-M1-M5-identity-integrity.md, SDD-M2-assets.md, SDD-M3-support.md, SDD-M4-M6-analytics-academic.md) junto con las migraciones SQL 002 a 005.
- **DOCS-FOLDER-SPLIT:** Este mapa vive en docs/arquitectura/ (pedido explícito) mientras la documentación de arquitectura está en docs/architecture/ (toolkit.config paths.docs_dir). Unificar la carpeta o enlazar desde docs/architecture/.
- **EXTRACTOR-LIMITS:** autopilot rutas extraer no aplica setGlobalPrefix de Nest (emite /assets/ en vez de /api/v1/assets) y no detecta Swagger ni route handlers de Next. Las rutas se normalizaron a mano: un nuevo extraer --merge volverá a añadir las variantes crudas hasta que el CLI lo soporte.
- **MATRIZ-V1-OBSOLETA:** docs/requirements/matriz-rf-arquitectura.md v1.0 no se usó: sus nombres de RF no coinciden con las fichas desde RF-003.
- **ADAPTER-API-DRIFT:** Los 18 adaptadores Frontend-First en apps/web/src/modules/*/adapters/ mezclan rutas en inglés (/assets/*, /incidents/*, /academic/*, /analytics/*) y algunas variantes no registradas (/laboratorios/{id}/summary, /usuarios/{id}/reset-password) respecto a las rutas canónicas en español de routes-map.json.
- **ADAPTER-RULE-VIOLATION:** Tres rutas usadas en adaptadores FE violan reglas de negocio y quedan EXCLUIDAS del contrato backend: POST /api/v1/analytics/consistency/repair (viola RF-052 solo lectura), POST /api/v1/public/incidents/report (viola P-02/RF-059 que exige sesión activa en /incidencias/reporte-guiado) y POST /api/v1/assets/workstations/:id/command (sin RF).
- **BACKEND-SKELETON-DRIFT:** [RESUELTO] apps/api/src/modules/ conserva los 21 stubs en inglés con NotImplementedException mientras F3 (4 SDDs + migraciones 001..005) y las 47 pantallas FE ya existen. Plan de migración y capas documentado en docs/backend/modulos/m1..m6.md.
