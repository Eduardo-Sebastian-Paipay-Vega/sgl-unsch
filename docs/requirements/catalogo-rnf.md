# Catálogo de requisitos no funcionales (RNF) — SGL-UNSCH

**Identificador:** SGL-UNSCH-REQ-RNF-001
**Versión:** 1.0.0
**Fecha:** 23 de noviembre de 2026
**Paquete de trabajo:** WP-5 de [`PLAN_CIERRE_F1_REQUISITOS.md`](../plan/PLAN_CIERRE_F1_REQUISITOS.md) (tarea F1-07)
**Modelo de calidad:** ISO/IEC 25010:2023
**Cierra:** conflicto C-27 y hallazgo HN-02 ([`conciliacion-conflictos.md`](conciliacion-conflictos.md))

## 1. Por qué este catálogo

Las fichas citaban 14 identificadores `RNF-01` a `RNF-18` con 121 redacciones distintas: `RNF-01` significaba «< 500 ms» en RF-033, «< 200 ms» en RF-040 e «integridad referencial» en RF-003. Un identificador no podía trazarse a una prueba.

Este catálogo define cada RNF **por su significado**, con un identificador estable por característica de calidad, y la sección 6.2 de las 89 fichas se renumeró con la tabla de la sección 5.

## 2. Reglas

1. **Un identificador, un significado.** El prefijo indica la característica: `REN` eficiencia de desempeño, `SEG` seguridad, `INT` integridad de datos, `FIA` fiabilidad, `MAN` mantenibilidad, `COM` compatibilidad y `USA` capacidad de interacción.
2. **Umbral por defecto y umbral de la ficha.** El umbral del catálogo rige para toda ficha que cita el RNF. Si la ficha fija otro, se escribe en la propia línea («umbral en esta ficha: 300 ms») y prevalece para esa ficha. Si una regla de negocio de la ficha fija un umbral más estricto, prevalece la regla.
3. **Provisional y firme.** Los umbrales de tiempo y capacidad son **provisionales** hasta medirlos en F5 con el entorno indicado (C-27). Si la medición obliga a cambiarlos, se cambian aquí por control de cambios, no en cada ficha.
4. **Entorno de medición.** Salvo que se indique otro, los tiempos se miden en el servidor de referencia de ADR-002 §5, sin la red del cliente.
5. **Verificación.** Toda referencia `RNF-*` de las fichas debe existir en este catálogo; `scripts/requirements/check-matriz.mjs` lo comprueba.

## 3. Resumen

| Característica (ISO/IEC 25010) | RNF | Fichas que los citan |
|---|---|---:|
| Eficiencia de desempeño | RNF-REN-01, RNF-REN-02, RNF-REN-03, RNF-REN-04, RNF-REN-05, RNF-REN-06, RNF-REN-07, RNF-REN-08, RNF-REN-09, RNF-REN-10 | 32 |
| Seguridad | RNF-SEG-01, RNF-SEG-02, RNF-SEG-03, RNF-SEG-04, RNF-SEG-05, RNF-SEG-06, RNF-INT-01, RNF-INT-04 | 72 |
| Fiabilidad | RNF-INT-02, RNF-INT-03, RNF-INT-05, RNF-FIA-01, RNF-FIA-02, RNF-FIA-03, RNF-FIA-04 | 38 |
| Mantenibilidad | RNF-MAN-01, RNF-MAN-02 | 5 |
| Compatibilidad | RNF-COM-01 | 1 |
| Capacidad de interacción | RNF-USA-01, RNF-USA-02, RNF-USA-03, RNF-USA-04, RNF-USA-05 | 10 |

## 4. Catálogo

### Eficiencia de desempeño

#### RNF-REN-01 — Latencia de operaciones de escritura

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Tiempo de respuesta de una operación que crea o modifica datos, incluida su transacción y auditoría. |
| Métrica | Tiempo de respuesta HTTP |
| Umbral por defecto | ≤ 500 ms |
| Percentil | p95 |
| Entorno de medición | Servidor de referencia de ADR-002 §5 (4 vCPU, 8 GB), base con 10.000 activos y 50 laboratorios, 20 usuarios concurrentes; medido en el servidor, sin la red del cliente |
| Método de verificación | Prueba de carga k6 por endpoint en F5 |
| Estado | Provisional |
| Fichas (5) | 048, 054, 055, 056, 059 |

#### RNF-REN-02 — Latencia de consultas de lectura

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Tiempo de respuesta de una consulta de un recurso o de un agregado acotado sin caché. |
| Métrica | Tiempo de respuesta HTTP |
| Umbral por defecto | ≤ 300 ms |
| Percentil | p95 |
| Entorno de medición | Servidor de referencia de ADR-002 §5 (4 vCPU, 8 GB), base con 10.000 activos y 50 laboratorios, 20 usuarios concurrentes; medido en el servidor, sin la red del cliente |
| Método de verificación | Prueba de carga k6 por endpoint en F5 |
| Estado | Provisional |
| Fichas (7) | 026, 028, 029, 031, 032, 033, 057 |

#### RNF-REN-03 — Latencia de búsquedas y listados

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Tiempo de respuesta de búsquedas, filtros y listados paginados (página de hasta 50 filas). |
| Métrica | Tiempo de respuesta HTTP |
| Umbral por defecto | ≤ 2 s |
| Percentil | p95 |
| Entorno de medición | Servidor de referencia de ADR-002 §5 (4 vCPU, 8 GB), base con 10.000 activos y 50 laboratorios, 20 usuarios concurrentes; medido en el servidor, sin la red del cliente |
| Método de verificación | Prueba de carga k6 con filtros combinados en F5 |
| Estado | Provisional |
| Fichas (2) | 016, 017 |

#### RNF-REN-04 — Latencia de respuestas en memoria o caché

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Tiempo de respuesta de operaciones servidas desde caché o resueltas en memoria (autocompletado, validaciones, aciertos de caché). |
| Métrica | Tiempo de respuesta HTTP o del servicio |
| Umbral por defecto | ≤ 50 ms |
| Percentil | p95 |
| Entorno de medición | Servidor de referencia de ADR-002 §5 (4 vCPU, 8 GB), base con 10.000 activos y 50 laboratorios, 20 usuarios concurrentes; medido en el servidor, sin la red del cliente |
| Método de verificación | Prueba de carga k6 con caché caliente en F5 |
| Estado | Provisional |
| Fichas (4) | 027, 038, 046, 060 |

#### RNF-REN-05 — Latencia de sondas y controles de infraestructura

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Tiempo de respuesta de sondas de salud y verificaciones de infraestructura (concurrencia, idempotencia). |
| Métrica | Tiempo de respuesta HTTP |
| Umbral por defecto | ≤ 200 ms |
| Percentil | p99 |
| Entorno de medición | Servidor de referencia de ADR-002 §5 (4 vCPU, 8 GB), base con 10.000 activos y 50 laboratorios, 20 usuarios concurrentes; medido en el servidor, sin la red del cliente |
| Método de verificación | Prueba automatizada de las sondas bajo carga en F5 |
| Estado | Provisional |
| Fichas (2) | 039, 040 |

#### RNF-REN-06 — Procesos de lectura masiva

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Reportes, exportaciones, prevalidaciones y verificaciones de consistencia sobre muchos registros. |
| Métrica | Tiempo hasta el primer byte del archivo o del informe; tiempo máximo por consulta |
| Umbral por defecto | ≤ 1 s hasta iniciar la entrega para 10.000 filas; ninguna consulta supera 30 s (statement_timeout) |
| Percentil | p95 |
| Entorno de medición | Servidor de referencia de ADR-002 §5 (4 vCPU, 8 GB), base con 10.000 activos y 50 laboratorios, 20 usuarios concurrentes; medido en el servidor, sin la red del cliente |
| Método de verificación | Prueba de carga k6 con el volumen de referencia en F5 |
| Estado | Provisional |
| Fichas (4) | 034, 035, 041, 052 |

#### RNF-REN-07 — Propagación de eventos en vivo

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Tiempo entre un cambio confirmado y su llegada a los clientes suscritos (WebSocket). |
| Métrica | Retardo extremo a extremo |
| Umbral por defecto | ≤ 1 s |
| Percentil | p95 |
| Entorno de medición | Red local de la UNSCH, 50 clientes suscritos |
| Método de verificación | Prueba automatizada con marca de tiempo en emisor y receptor en F5 |
| Estado | Provisional |
| Fichas (1) | 036 |

#### RNF-REN-08 — Carga de vistas en el cliente

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · comportamiento temporal |
| Descripción | Rendimiento percibido de vistas web, en especial las públicas por QR y las interactivas (mapa 2D). |
| Métrica | Respuesta del servidor (TTFB), tamaño transferido y fotogramas por segundo |
| Umbral por defecto | TTFB ≤ 500 ms; ≤ 300 KB transferidos en vistas públicas; ≥ 60 FPS en interacción |
| Percentil | p75 |
| Entorno de medición | Móvil de gama media con red 4G simulada (Lighthouse) y escritorio de laboratorio |
| Método de verificación | Lighthouse y perfil de rendimiento del navegador en F5 |
| Estado | Provisional |
| Fichas (3) | 047, 058, 059 |

#### RNF-REN-09 — Capacidad y volumen

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · capacidad |
| Descripción | Volumen de datos y concurrencia que el sistema soporta sin degradar los umbrales de RNF-REN-01 a RNF-REN-06; incluye estructura organizacional y telemetría. |
| Métrica | Volumen y usuarios concurrentes sostenidos |
| Umbral por defecto | 10.000 activos, 500 laboratorios, 100 usuarios simultáneos; ingesta de telemetría de 1 lectura por puesto por minuto |
| Percentil | — |
| Entorno de medición | Supuestos de ADR-002 §5, a confirmar con D-12 |
| Método de verificación | Prueba de carga sostenida de 30 min en F5 |
| Estado | Provisional |
| Fichas (4) | 003, 004, 005, 089 |

#### RNF-REN-10 — Caché de consultas frecuentes

| Campo | Valor |
|---|---|
| Característica | Eficiencia de desempeño · utilización de recursos |
| Descripción | Las consultas frecuentes y los catálogos se sirven desde Redis con TTL declarado y se invalidan cuando cambian sus datos. |
| Métrica | TTL e invalidación por evento |
| Umbral por defecto | TTL ≤ 60 s salvo que la ficha fije otro; invalidación al confirmar el cambio |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Prueba de integración: un cambio invalida la entrada de caché |
| Estado | Firme |
| Fichas (5) | 011, 032, 033, 038, 046 |

### Seguridad

#### RNF-SEG-01 — Control de acceso por rol y ámbito

| Campo | Valor |
|---|---|
| Característica | Seguridad · confidencialidad |
| Descripción | Toda operación se autoriza en el backend según el rol (catálogo de PLAN_MAESTRO §VI.1) y el ámbito del usuario (facultad, laboratorio, asignación); lo no permitido se deniega por defecto con HTTP 403. |
| Métrica | Operaciones protegidas sin regla de autorización |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Pruebas e2e por rol y ámbito; revisión de guards en cada PR |
| Estado | Firme |
| Fichas (43) | 001, 002, 006, 014, 015, 016, 023, 025, 026, 029, 030, 031, 042, 043, 045, 048, 049, 050, 051, 052, 053, 054, 061, 062, 063, 064, 065, 066, 067, 068, 069, 070, 071, 072, 073, 074, 075, 076, 077, 078, 080, 082, 084 |

#### RNF-SEG-02 — Autenticación y sesión

| Campo | Valor |
|---|---|
| Característica | Seguridad · autenticidad |
| Descripción | Autenticación con sesión en cookie HttpOnly, Secure y SameSite=Strict, protección CSRF y revocación en Redis (RF-001). |
| Métrica | Endpoints protegidos sin sesión válida |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Pruebas e2e de RF-001 y escaneo OWASP ZAP en F5 |
| Estado | Firme |
| Fichas (2) | 001, 036 |

#### RNF-SEG-03 — Cifrado en tránsito

| Campo | Valor |
|---|---|
| Característica | Seguridad · confidencialidad |
| Descripción | Toda comunicación externa usa HTTPS con TLS 1.2 o superior (TLS 1.3 preferido), incluida la telemetría. |
| Métrica | Versión mínima de TLS y endpoints HTTP sin redirección |
| Umbral por defecto | TLS ≥ 1.2; 0 endpoints en HTTP plano |
| Percentil | — |
| Entorno de medición | Despliegue en la OTIC |
| Método de verificación | Escaneo testssl.sh del proxy inverso |
| Estado | Firme |
| Fichas (5) | 001, 010, 020, 056, 089 |

#### RNF-SEG-04 — Protección de archivos adjuntos

| Campo | Valor |
|---|---|
| Característica | Seguridad · integridad |
| Descripción | Los adjuntos se validan por tipo MIME real y tamaño máximo, se guardan fuera de la raíz web y se sirven con URL firmadas de corta duración. |
| Métrica | Validaciones y vigencia de URL |
| Umbral por defecto | Tipos de la lista blanca de la ficha; URL firmadas ≤ 15 min |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Pruebas de integración con archivos inválidos |
| Estado | Firme |
| Fichas (1) | 020 |

#### RNF-SEG-05 — Privacidad y minimización de datos personales

| Campo | Valor |
|---|---|
| Característica | Seguridad · confidencialidad |
| Descripción | Solo se recogen los datos personales necesarios, no se exponen en vistas públicas y se conservan mientras el activo esté de alta y 5 años después de su baja; vencido el plazo, un proceso programado los depura (P-08 provisional, Ley 29733; RN-INC-21, RN-EVI-03, RN-SEG-25). |
| Métrica | Campos personales en respuestas públicas; registros personales conservados más allá del plazo |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Revisión de DTO públicos y prueba de contrato; prueba de integración del proceso de depuración con fechas simuladas |
| Estado | Provisional (plazo de 5 años propuesto en P-08, por confirmar en la UAT de F5) |
| Fichas (6) | 018, 020, 037, 047, 059, 088 |

#### RNF-SEG-06 — Registro de eventos de seguridad

| Campo | Valor |
|---|---|
| Característica | Seguridad · responsabilidad |
| Descripción | Se registran inicios de sesión, fallos, bloqueos, denegaciones de acceso y cambios de roles, con usuario, IP, fecha y correlation-id. |
| Métrica | Eventos de seguridad sin registro |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Prueba de integración que comprueba el registro de cada tipo de evento |
| Estado | Firme |
| Fichas (1) | 051 |

#### RNF-INT-01 — Integridad referencial y de dominio

| Campo | Valor |
|---|---|
| Característica | Seguridad · integridad |
| Descripción | Las relaciones y reglas de dominio se imponen en PostgreSQL con claves foráneas, restricciones UNIQUE y CHECK; los borrados de entidades con historial son lógicos. |
| Métrica | Relaciones sin clave foránea; borrados físicos de entidades con historial |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Esquema de database/migrations |
| Método de verificación | Revisión del esquema y pruebas de integración contra PostgreSQL |
| Estado | Firme |
| Fichas (23) | 003, 004, 005, 006, 007, 008, 009, 012, 013, 014, 019, 021, 022, 024, 025, 049, 052, 053, 057, 079, 081, 086, 087 |

#### RNF-INT-04 — Inmutabilidad y trazabilidad

| Campo | Valor |
|---|---|
| Característica | Seguridad · no repudio |
| Descripción | Auditoría, historial de dominio, actas, resoluciones, certificados y bitácoras son de solo inserción: no hay endpoints ni permisos de base de datos para modificarlos o borrarlos. |
| Métrica | Operaciones UPDATE o DELETE permitidas sobre tablas inmutables |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Esquema y roles de base de datos |
| Método de verificación | Prueba que intenta UPDATE y DELETE con el rol de la aplicación |
| Estado | Firme |
| Fichas (16) | 007, 009, 018, 024, 037, 042, 043, 055, 061, 080, 081, 082, 084, 085, 086, 087 |

### Fiabilidad

#### RNF-INT-02 — Atomicidad transaccional

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · tolerancia a fallos |
| Descripción | Cada operación de negocio, con su auditoría e historial, se confirma o se revierte entera (ACID, todo-o-nada). |
| Métrica | Escrituras parciales tras un fallo inyectado |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Pruebas de integración con fallo inyectado a mitad de la transacción |
| Estado | Firme |
| Fichas (11) | 018, 023, 025, 027, 030, 037, 039, 041, 045, 050, 078 |

#### RNF-INT-03 — Control de concurrencia

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · madurez |
| Descripción | Las modificaciones concurrentes usan bloqueo optimista con la columna version (HTTP 409 ante conflicto) y las reservas de recursos escasos se serializan para evitar dobles asignaciones. |
| Métrica | Actualizaciones perdidas o dobles reservas en prueba concurrente |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Prueba con 20 clientes simultáneos sobre el mismo recurso |
| Método de verificación | Prueba de integración concurrente |
| Estado | Firme |
| Fichas (22) | 014, 021, 030, 062, 063, 064, 065, 066, 067, 068, 069, 070, 071, 072, 073, 074, 075, 076, 077, 078, 079, 083 |

#### RNF-INT-05 — Idempotencia de operaciones

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · tolerancia a fallos |
| Descripción | Las operaciones que crean o cierran registros admiten reintentos con Idempotency-Key sin duplicar efectos (RF-038). |
| Métrica | Efectos duplicados ante reintento con la misma clave |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Pruebas de integración de RF-038 |
| Estado | Firme |
| Fichas (2) | 025, 050 |

#### RNF-FIA-01 — Disponibilidad del servicio

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · disponibilidad |
| Descripción | Disponibilidad mensual del sistema medida por la sonda /health/ready. |
| Métrica | Porcentaje mensual de sondas exitosas |
| Umbral por defecto | ≥ 99 % en horario académico (lunes a sábado, 07:00 a 22:00) |
| Percentil | — |
| Entorno de medición | Producción en la OTIC |
| Método de verificación | Monitoreo externo de /health/ready cada minuto |
| Estado | Provisional (a confirmar con la OTIC) |
| Fichas (20) | 040, 062, 063, 064, 065, 066, 067, 068, 069, 070, 071, 072, 073, 074, 075, 076, 077, 079, 082, 085 |

#### RNF-FIA-02 — Procesamiento asíncrono tolerante a fallos

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · tolerancia a fallos |
| Descripción | Notificaciones, alertas y trabajos programados se ejecutan en colas BullMQ fuera de la petición, con reintentos con espera exponencial y cola de fallidos. |
| Métrica | Reintentos y trabajos perdidos |
| Umbral por defecto | 3 reintentos con espera exponencial; 0 trabajos perdidos tras reiniciar la API |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Prueba de integración que reinicia el proceso con trabajos pendientes |
| Estado | Firme |
| Fichas (2) | 028, 044 |

#### RNF-FIA-03 — Respaldo y recuperación

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · recuperabilidad |
| Descripción | Respaldo diario de PostgreSQL con copia fuera del servidor y restauración probada. |
| Métrica | RPO y RTO |
| Umbral por defecto | RPO ≤ 24 h; RTO ≤ 4 h |
| Percentil | — |
| Entorno de medición | Producción en la OTIC |
| Método de verificación | Simulacro de restauración antes del pase a producción (F6) |
| Estado | Provisional (a confirmar con la OTIC) |
| Fichas (1) | 087 |

#### RNF-FIA-04 — Resiliencia de sesiones y caché

| Campo | Valor |
|---|---|
| Característica | Fiabilidad · recuperabilidad |
| Descripción | Redis usa persistencia AOF para que la revocación de sesiones y los bloqueos sobrevivan a un reinicio. |
| Métrica | Sesiones revocadas que vuelven a ser válidas tras reiniciar Redis |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Prueba de integración con reinicio de Redis |
| Estado | Firme |
| Fichas (1) | 051 |

### Mantenibilidad

#### RNF-MAN-01 — Consultas respaldadas por índices

| Campo | Valor |
|---|---|
| Característica | Mantenibilidad · capacidad de ser modificado |
| Descripción | Toda consulta de listado, búsqueda o filtro usa índices adecuados (B-Tree, GIN para JSONB) declarados en las migraciones. |
| Métrica | Planes de ejecución con recorrido secuencial sobre tablas de más de 10.000 filas |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Base con el volumen de RNF-REN-09 |
| Método de verificación | EXPLAIN ANALYZE de las consultas de la ficha en F5 |
| Estado | Firme |
| Fichas (4) | 008, 012, 016, 017 |

#### RNF-MAN-02 — Datos semiestructurados con esquema

| Campo | Valor |
|---|---|
| Característica | Mantenibilidad · capacidad de ser modificado |
| Descripción | Las especificaciones variables por categoría se guardan en JSONB y se validan contra un esquema por categoría antes de persistir. |
| Métrica | Documentos JSONB que no cumplen su esquema |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Cualquiera |
| Método de verificación | Pruebas unitarias de validación por categoría |
| Estado | Firme |
| Fichas (1) | 060 |

### Compatibilidad

#### RNF-COM-01 — Formatos de intercambio estándar

| Campo | Valor |
|---|---|
| Característica | Compatibilidad · interoperabilidad |
| Descripción | Los archivos de intercambio usan UTF-8; CSV con punto y coma, XLSX con tipos nativos y fechas ISO 8601. |
| Métrica | Archivos que no abren correctamente en Excel y LibreOffice |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Excel 365 y LibreOffice 7 |
| Método de verificación | Prueba manual con archivos de ejemplo en F5 |
| Estado | Firme |
| Fichas (1) | 035 |

### Capacidad de interacción

#### RNF-USA-01 — Diseño adaptable

| Campo | Valor |
|---|---|
| Característica | Capacidad de interacción · adaptabilidad |
| Descripción | Las vistas se usan sin desplazamiento horizontal desde 360 px de ancho hasta escritorio, con controles táctiles de al menos 44 px. |
| Métrica | Vistas con desplazamiento horizontal o controles menores de 44 px |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | 360 px, 768 px y 1440 px |
| Método de verificación | Revisión visual y prueba automatizada de viewport en F5 |
| Estado | Firme |
| Fichas (4) | 010, 015, 047, 083 |

#### RNF-USA-02 — Accesibilidad

| Campo | Valor |
|---|---|
| Característica | Capacidad de interacción · inclusividad |
| Descripción | Las interfaces cumplen WCAG 2.1 nivel AA: contraste, foco visible, navegación por teclado y etiquetas. |
| Métrica | Infracciones graves de axe-core |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Navegadores Chrome y Firefox actuales |
| Método de verificación | axe-core en pruebas e2e y revisión manual |
| Estado | Firme |
| Fichas (1) | 013 |

#### RNF-USA-03 — Entrada eficiente

| Campo | Valor |
|---|---|
| Característica | Capacidad de interacción · operabilidad |
| Descripción | Las tareas de captura frecuente admiten teclado continuo, lector de códigos y gestos táctiles sin depender del ratón. |
| Métrica | Pasos de la tarea que exigen ratón |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Escritorio con lector de códigos y tableta |
| Método de verificación | Prueba de usabilidad con usuarios del laboratorio en F5 |
| Estado | Provisional |
| Fichas (3) | 049, 053, 058 |

#### RNF-USA-04 — Tiempo de tarea

| Campo | Valor |
|---|---|
| Característica | Capacidad de interacción · eficiencia de uso |
| Descripción | Los formularios de uso frecuente se completan rápido por un usuario entrenado. |
| Métrica | Tiempo de llenado |
| Umbral por defecto | ≤ 30 s |
| Percentil | Mediana |
| Entorno de medición | Usuario entrenado, datos a mano |
| Método de verificación | Prueba de usabilidad cronometrada en F5 |
| Estado | Provisional |
| Fichas (1) | 088 |

#### RNF-USA-05 — Formato de impresión

| Campo | Valor |
|---|---|
| Característica | Capacidad de interacción · adaptabilidad |
| Descripción | Los reportes imprimibles tienen hoja de estilo de impresión en A4 con membrete, sin cortar tablas. |
| Métrica | Reportes que no se imprimen correctamente en A4 |
| Umbral por defecto | 0 |
| Percentil | — |
| Entorno de medición | Impresión a PDF desde Chrome |
| Método de verificación | Revisión manual de cada reporte |
| Estado | Firme |
| Fichas (1) | 034 |

## 5. Tabla de renumeración

Relación entre la referencia anterior de cada ficha y el RNF nuevo. Una redacción anterior puede corresponder a dos RNF (por ejemplo, «Disponibilidad y concurrencia»).

| Ficha | Anterior | Redacción anterior | Nuevo |
|---|---|---|---|
| RF-001 | RNF-09 | Seguridad en transporte HTTPS. | RNF-SEG-03 |
| RF-001 | RNF-10 | Autorización y control de acceso. | RNF-SEG-01 |
| RF-002 | RNF-02 | Control de acceso y autorización por ámbito. | RNF-SEG-01 |
| RF-002 | RNF-10 | Autorización por roles. | RNF-SEG-01 |
| RF-003 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-003 | RNF-08 | Escalabilidad jerárquica. | RNF-REN-09 |
| RF-004 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-004 | RNF-08 | Escalabilidad jerárquica. | RNF-REN-09 |
| RF-005 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-005 | RNF-08 | Escalabilidad jerárquica. | RNF-REN-09 |
| RF-006 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-006 | RNF-10 | Autorización por roles. | RNF-SEG-01 |
| RF-007 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-007 | RNF-11 | Trazabilidad inmutable. | RNF-INT-04 |
| RF-008 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-008 | RNF-17 | Optimización de índices en base de datos. | RNF-MAN-01 |
| RF-009 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-009 | RNF-11 | Trazabilidad inmutable. | RNF-INT-04 |
| RF-010 | RNF-02 | Responsividad en dispositivos móviles. | RNF-USA-01 |
| RF-010 | RNF-09 | Seguridad HTTPS. | RNF-SEG-03 |
| RF-011 | RNF-18 | Uso de caché distribuida en consultas frecuentes. | RNF-REN-10 |
| RF-012 | RNF-01 | Integridad de datos en PostgreSQL. | RNF-INT-01 |
| RF-012 | RNF-17 | Índices GIN en columnas JSONB. | RNF-MAN-01 |
| RF-013 | RNF-01 | Integridad referencial en base de datos. | RNF-INT-01 |
| RF-013 | RNF-12 | Usabilidad de interfaces. | RNF-USA-02 |
| RF-014 | RNF-01 | Integridad referencial en base de datos PostgreSQL. | RNF-INT-01 |
| RF-014 | RNF-02 | Control de acceso y autorización por ámbito institucional. | RNF-SEG-01 |
| RF-014 | RNF-03 | Control de concurrencia mediante bloqueo optimista. | RNF-INT-03 |
| RF-015 | RNF-02 | Responsividad en pantallas móviles y escritorio. | RNF-USA-01 |
| RF-015 | RNF-10 | Autorización por roles. | RNF-SEG-01 |
| RF-016 | RNF-03 | Rendimiento con tiempo de respuesta inferior a dos segundos. | RNF-REN-03 |
| RF-016 | RNF-17 | Índices B-Tree optimizados. | RNF-MAN-01 |
| RF-017 | RNF-03 | Tiempo de respuesta en percentil 95 inferior a dos segundos. | RNF-REN-03 |
| RF-017 | RNF-17 | Consultas optimizadas con índices. | RNF-MAN-01 |
| RF-018 | RNF-01 | Integridad transaccional en PostgreSQL. | RNF-INT-02 |
| RF-018 | RNF-11 | Trazabilidad inmutable. | RNF-INT-04 |
| RF-019 | RNF-01 | Integridad de datos en PostgreSQL. | RNF-INT-01 |
| RF-020 | RNF-05 | Seguridad y control de adjuntos. | RNF-SEG-04 |
| RF-020 | RNF-09 | Seguridad HTTPS. | RNF-SEG-03 |
| RF-021 | RNF-01 | Integridad referencial en PostgreSQL. | RNF-INT-01 |
| RF-021 | RNF-04 | Resistencia ante concurrencia simultánea. | RNF-INT-03 |
| RF-022 | RNF-01 | Integridad de datos en PostgreSQL. | RNF-INT-01 |
| RF-023 | RNF-01 | Integridad transaccional en PostgreSQL. | RNF-INT-02 |
| RF-023 | RNF-10 | Autorización por roles. | RNF-SEG-01 |
| RF-024 | RNF-01 | Integridad de datos en PostgreSQL. | RNF-INT-01 |
| RF-024 | RNF-11 | Trazabilidad inmutable. | RNF-INT-04 |
| RF-025 | RNF-01 | Integridad referencial y transaccional en PostgreSQL. | RNF-INT-01 |
| RF-025 | RNF-01 | Integridad referencial y transaccional en PostgreSQL. | RNF-INT-02 |
| RF-025 | RNF-02 | Control de acceso basado en roles y asignación de tickets. | RNF-SEG-01 |
| RF-025 | RNF-04 | Idempotencia en peticiones de cierre de mantenimiento. | RNF-INT-05 |
| RF-026 | RNF-01 | Tiempo de respuesta menor a 500 ms. | RNF-REN-02 |
| RF-026 | RNF-10 | Autorización RBAC. | RNF-SEG-01 |
| RF-027 | RNF-01 | Ejecución en menos de 50 ms. | RNF-REN-04 |
| RF-027 | RNF-07 | Consistencia transaccional ACID. | RNF-INT-02 |
| RF-028 | RNF-01 | Consulta de detección en menos de 200 ms. | RNF-REN-02 |
| RF-028 | RNF-08 | Tolerancia a fallos con reintentos. | RNF-FIA-02 |
| RF-029 | RNF-01 | Tiempo de respuesta menor a 150 ms. | RNF-REN-02 |
| RF-029 | RNF-10 | Autorización por rol. | RNF-SEG-01 |
| RF-030 | RNF-01 | Integridad y consistencia de datos transaccionales. | RNF-INT-02 |
| RF-030 | RNF-02 | Control de acceso basado en roles y ámbitos. | RNF-SEG-01 |
| RF-030 | RNF-03 | Control de concurrencia optimista mediante columna version. | RNF-INT-03 |
| RF-031 | RNF-01 | Respuesta en menos de 300 ms. | RNF-REN-02 |
| RF-031 | RNF-10 | Autorización por ámbito. | RNF-SEG-01 |
| RF-032 | RNF-01 | Respuesta en menos de 400 ms. | RNF-REN-02 |
| RF-032 | RNF-09 | Uso de caché analítica en Redis. | RNF-REN-10 |
| RF-033 | RNF-01 | Respuesta en menos de 500 ms. | RNF-REN-02 |
| RF-033 | RNF-09 | Integración con Redis 7. | RNF-REN-10 |
| RF-034 | RNF-01 | Generación de reporte en menos de 1 segundo. | RNF-REN-06 |
| RF-034 | RNF-02 | Formato responsivo para impresión. | RNF-USA-05 |
| RF-035 | RNF-01 | Descarga iniciada en menos de 800 ms. | RNF-REN-06 |
| RF-035 | RNF-06 | Codificación estándar UTF-8. | RNF-COM-01 |
| RF-036 | RNF-01 | Latencia de propagación menor a 1 segundo. | RNF-REN-07 |
| RF-036 | RNF-10 | Autenticación por token. | RNF-SEG-02 |
| RF-037 | RNF-03 | Inmutabilidad de registros de auditoría. | RNF-INT-04 |
| RF-037 | RNF-07 | Consistencia transaccional ACID. | RNF-INT-02 |
| RF-038 | RNF-01 | Respuesta en menos de 50 ms en peticiones cacheadas. | RNF-REN-04 |
| RF-038 | RNF-09 | Integración con Redis. | RNF-REN-10 |
| RF-039 | RNF-07 | Consistencia transaccional ACID. | RNF-INT-02 |
| RF-039 | RNF-01 | Respuesta en menos de 100 ms. | RNF-REN-05 |
| RF-040 | RNF-01 | Respuesta en menos de 200 ms. | RNF-REN-05 |
| RF-040 | RNF-08 | Monitoreo de disponibilidad continua. | RNF-FIA-01 |
| RF-041 | RNF-01 | Prevalidación de 100 filas en menos de 2 segundos. | RNF-REN-06 |
| RF-041 | RNF-07 | Transacción ACID todo-o-nada. | RNF-INT-02 |
| RF-042 | RNF-03 | Inmutabilidad de actas de traslado. | RNF-INT-04 |
| RF-042 | RNF-10 | Autorización por ámbito. | RNF-SEG-01 |
| RF-043 | RNF-03 | Inmutabilidad de actos resolutivos. | RNF-INT-04 |
| RF-043 | RNF-10 | Autorización jerárquica. | RNF-SEG-01 |
| RF-044 | RNF-08 | Tolerancia a fallos en mensajería. | RNF-FIA-02 |
| RF-044 | RNF-01 | Desacoplamiento de la API principal. | RNF-FIA-02 |
| RF-045 | RNF-07 | Consistencia transaccional de estados. | RNF-INT-02 |
| RF-045 | RNF-10 | Autorización por custodio de sala. | RNF-SEG-01 |
| RF-046 | RNF-01 | Autocompletado en menos de 50 ms. | RNF-REN-04 |
| RF-046 | RNF-09 | Almacenamiento en caché de catálogos. | RNF-REN-10 |
| RF-047 | RNF-01 | Carga móvil en menos de 500 ms. | RNF-REN-08 |
| RF-047 | RNF-02 | Diseño responsive optimizado para 360px de ancho. | RNF-USA-01 |
| RF-048 | RNF-01 | Respuesta en menos de 200 ms. | RNF-REN-01 |
| RF-048 | RNF-10 | Autorización por custodio de sala. | RNF-SEG-01 |
| RF-049 | RNF-01 | Integridad referencial en base de datos PostgreSQL. | RNF-INT-01 |
| RF-049 | RNF-02 | Control de acceso basado en roles y ámbitos territoriales. | RNF-SEG-01 |
| RF-049 | RNF-12 | Usabilidad de interfaz para escaneo móvil y teclado continuo. | RNF-USA-03 |
| RF-050 | RNF-01 | Integridad transaccional en PostgreSQL. | RNF-INT-02 |
| RF-050 | RNF-02 | Control de acceso por roles y asignación de órdenes. | RNF-SEG-01 |
| RF-050 | RNF-04 | Idempotencia en confirmación de ejecuciones. | RNF-INT-05 |
| RF-051 | RNF-02 | Control de acceso basado en roles y ámbitos organizacionales. | RNF-SEG-01 |
| RF-051 | RNF-06 | Resiliencia en el servicio de invalidación de sesiones. | RNF-FIA-04 |
| RF-051 | RNF-08 | Observabilidad y registro de eventos de seguridad. | RNF-SEG-06 |
| RF-052 | RNF-01 | Integridad referencial y consistencia de datos en PostgreSQL. | RNF-INT-01 |
| RF-052 | RNF-02 | Control de acceso basado en roles para funciones diagnósticas. | RNF-SEG-01 |
| RF-052 | RNF-10 | Rendimiento de consultas de lectura con límites de impacto operativo. | RNF-REN-06 |
| RF-053 | RNF-01 | Integridad referencial en base de datos. | RNF-INT-01 |
| RF-053 | RNF-02 | Control de acceso por laboratorio. | RNF-SEG-01 |
| RF-053 | RNF-12 | Usabilidad en interfaz para diagramación de puestos. | RNF-USA-03 |
| RF-054 | RNF-01 | Asignación procesada en menos de 300 ms. | RNF-REN-01 |
| RF-054 | RNF-10 | Autorización por docente o jefe de práctica. | RNF-SEG-01 |
| RF-055 | RNF-01 | Registro de asistencia completado en menos de 500 ms. | RNF-REN-01 |
| RF-055 | RNF-03 | Inmutabilidad de bitácoras de sesión. | RNF-INT-04 |
| RF-056 | RNF-01 | Procesamiento de carga de telemetría en menos de 200 ms. | RNF-REN-01 |
| RF-056 | RNF-06 | Cifrado en tránsito TLS 1.3. | RNF-SEG-03 |
| RF-057 | RNF-01 | Respuesta en menos de 200 ms. | RNF-REN-02 |
| RF-057 | RNF-07 | Integridad referencial con borrado en cascada protegido. | RNF-INT-01 |
| RF-058 | RNF-01 | Renderizado a 60 FPS en el cliente. | RNF-REN-08 |
| RF-058 | RNF-02 | Interfaz adaptada a navegación táctil. | RNF-USA-03 |
| RF-059 | RNF-01 | Envío de reporte en menos de 1 segundo. | RNF-REN-01 |
| RF-059 | RNF-02 | Interfaz móvil ligera sin librerías pesadas. | RNF-REN-08 |
| RF-060 | RNF-01 | Validación de esquema en menos de 50 ms. | RNF-REN-04 |
| RF-060 | RNF-06 | Almacenamiento semiestructurado JSONB en PostgreSQL 16. | RNF-MAN-02 |
| RF-061 | RNF-03 | Inmutabilidad de certificados metrológicos. | RNF-INT-04 |
| RF-061 | RNF-10 | Autorización por responsable técnico. | RNF-SEG-01 |
| RF-062 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-062 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-062 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-063 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-063 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-063 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-064 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-064 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-064 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-065 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-065 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-065 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-066 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-066 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-066 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-067 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-067 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-067 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-068 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-068 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-068 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-069 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-069 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-069 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-070 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-070 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-070 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-071 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-071 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-071 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-072 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-072 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-072 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-073 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-073 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-073 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-074 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-074 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-074 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-075 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-075 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-075 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-076 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-076 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-076 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-077 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-FIA-01 |
| RF-077 | RNF-01 | Disponibilidad y concurrencia transaccional en reservas y operaciones. | RNF-INT-03 |
| RF-077 | RNF-04 | Seguridad y autorización basada en roles (RBAC). | RNF-SEG-01 |
| RF-078 | RNF-01 | Concurrencia y consistencia transaccional | RNF-INT-03 |
| RF-078 | RNF-01 | Concurrencia y consistencia transaccional | RNF-INT-02 |
| RF-078 | RNF-04 | Control de acceso basado en roles | RNF-SEG-01 |
| RF-079 | RNF-01 | Disponibilidad y concurrencia | RNF-FIA-01 |
| RF-079 | RNF-01 | Disponibilidad y concurrencia | RNF-INT-03 |
| RF-079 | RNF-03 | Integridad de datos académicos | RNF-INT-01 |
| RF-080 | RNF-04 | Seguridad y autorización | RNF-SEG-01 |
| RF-080 | RNF-08 | Trazabilidad legal y regulatoria | RNF-INT-04 |
| RF-081 | RNF-08 | Trazabilidad y auditoría legal | RNF-INT-04 |
| RF-081 | RNF-03 | Integridad de datos | RNF-INT-01 |
| RF-082 | RNF-01 | Disponibilidad del sistema | RNF-FIA-01 |
| RF-082 | RNF-04 | Seguridad y trazabilidad | RNF-SEG-01 |
| RF-082 | RNF-04 | Seguridad y trazabilidad | RNF-INT-04 |
| RF-083 | RNF-01 | Concurrencia de reservas | RNF-INT-03 |
| RF-083 | RNF-05 | Usabilidad y diseño adaptativo | RNF-USA-01 |
| RF-084 | RNF-04 | Seguridad y autorización | RNF-SEG-01 |
| RF-084 | RNF-08 | Trazabilidad legal | RNF-INT-04 |
| RF-085 | RNF-01 | Disponibilidad | RNF-FIA-01 |
| RF-085 | RNF-08 | Trazabilidad institucional | RNF-INT-04 |
| RF-086 | RNF-03 | Integridad de datos | RNF-INT-01 |
| RF-086 | RNF-08 | Trazabilidad regulatoria ISO 17025 | RNF-INT-04 |
| RF-087 | RNF-03 | Integridad de datos | RNF-INT-01 |
| RF-087 | RNF-07 | Respaldo y auditoría | RNF-FIA-03 |
| RF-087 | RNF-07 | Respaldo y auditoría | RNF-INT-04 |
| RF-088 | RNF-04 | Seguridad y privacidad | RNF-SEG-05 |
| RF-088 | RNF-05 | Usabilidad y tiempo de llenado menor a treinta segundos | RNF-USA-04 |
| RF-089 | RNF-01 | Capacidad de ingesta en tiempo real | RNF-REN-09 |
| RF-089 | RNF-04 | Seguridad y cifrado de tramas telemétricas | RNF-SEG-03 |
