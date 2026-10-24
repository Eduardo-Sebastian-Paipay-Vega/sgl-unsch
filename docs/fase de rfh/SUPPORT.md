# Sistema de Gestión de Activos TI de los Laboratorios de la Universidad Nacional de San Cristóbal de Huamanga

> **Documento técnico integral — Arquitectura de Software (IS-488)**  
> **Versión:** 3.0 (propuesta académica)  
> **Fecha de corte:** 23 de octubre de 2026  
> **Fecha objetivo de entrega:** 9–14 de noviembre de 2026  
> **Docente consignado en documento base:** Mg. Ing. Richard Zapata Casaverde  
> **Estudiante consignado en documento base:** Steve Smith Ovalle Luyo  
> **Estado:** diseño y plan de implementación; no equivale a un sistema ya ejecutado.

## Control editorial y procedencia

Este archivo integra el documento original entregado, su revisión arquitectónica y una investigación documental de laboratorios de la UNSCH. Las tablas de requerimientos y los objetivos no funcionales proceden del documento original; las elecciones NestJS, tres microservicios, cronograma acelerado y prototipo RAG son **propuestas de implementación**. Los registros de laboratorios provienen de fuentes institucionales históricas y **no constituyen inventario físico vigente**.

**Corrección necesaria del documento original:** desde la sección 3.2 se describían incidencias de transporte público, una PWA ciudadana, GPS y una infraestructura de AWS distinta del dominio del inventario de activos. Se sustituyen esas referencias por un modelo exclusivo de activos de laboratorios universitarios.

---

## 1. Resumen ejecutivo y delimitación

Se propone una plataforma web responsive para inventariar y localizar equipos de laboratorio, registrar incidencias, organizar mantenimientos, conservar evidencia y consultar indicadores por facultad, escuela y laboratorio. El modelo jerárquico obligatorio es Universidad → Facultad → Escuela Profesional → Laboratorio → Activo TI.

Se mantiene la intención del documento original: microservicios moderados, contenedores, observabilidad, PostgreSQL, automatización y documentación arquitectónica. Se sustituye el contenido ajeno al dominio institucional que aparece desde la sección 3.2 de la versión recibida (incidencias de transporte urbano, ciudadanos, mapas y motor NLP de reportes de transporte).

Restricción temporal: desde el viernes 23 de octubre hasta la segunda semana de noviembre existen alrededor de tres semanas. Por lo tanto, se propone un MVP verificable con evidencias técnicas, no una plataforma productiva completa con quince integraciones cloud.

### 1.1 Objetivo general

Diseñar, implementar y evaluar un piloto funcional de gestión de activos tecnológicos de laboratorios UNSCH, con arquitectura distribuida documentada, seguridad basada en roles, procesamiento asíncrono, observabilidad y automatización de despliegue.

### 1.2 Objetivos medibles del piloto

Registrar la jerarquía organizacional, responsables y un conjunto controlado de activos con código único y QR.

Ejecutar el flujo incidencia → asignación → diagnóstico → mantenimiento/cierre con historial auditable.

Exponer endpoints documentados en OpenAPI y validar autenticación, permisos, idempotencia y concurrencia.

Desplegar los servicios con Docker Compose y demostrar, como mínimo, un despliegue reproducible en k3d.

Demostrar una tarea asíncrona con RabbitMQ, caché de consultas con Redis y actualización de dashboard en tiempo real.

Mostrar métricas/logs y completar ejecución de prueba k6 nominal; registrar limitaciones honestamente.

Entregar SDD, ADR, diagramas C4, guía de instalación, pruebas y una demostración reproducible.

## 2. Requerimientos del documento base

Se preservan los códigos y descripciones originales. Su inclusión no implica que todos estén implementados antes del 14 de noviembre: la priorización de entrega aparece en la sección 5.

### 2.1 Requerimientos funcionales (RF-001 a RF-040)

| Código | Proceso | Requerimiento |
| --- | --- | --- |
| RF-001 | Autenticación | El sistema deberá permitir el inicio y cierre de sesión de usuarios autorizados. |
| RF-002 | Roles | El sistema deberá gestionar permisos según el rol asignado. |
| RF-003 | Facultades | El administrador deberá registrar y gestionar las facultades de la universidad. |
| RF-004 | Escuelas | El sistema deberá registrar las escuelas profesionales asociadas a cada facultad. |
| RF-005 | Laboratorios | El sistema deberá registrar los laboratorios asociados a cada escuela profesional. |
| RF-006 | Responsables | El sistema deberá asignar uno o más responsables a cada laboratorio. |
| RF-007 | Activos TI | El sistema deberá registrar los activos TI existentes en cada laboratorio. |
| RF-008 | Identificación | Cada activo deberá contar con un identificador único. |
| RF-009 | Código institucional | El sistema deberá generar un código legible asociado al activo. |
| RF-010 | Código QR | El sistema deberá generar un código QR que permita acceder a la ficha digital del activo. |
| RF-011 | Categorías | El sistema deberá clasificar activos como computadoras, laptops, servidores, monitores, proyectores, switches, routers, access points, impresoras, UPS, periféricos u otros. |
| RF-012 | Características | El sistema deberá registrar marca, modelo, serie, especificaciones y observaciones del activo. |
| RF-013 | Ubicación | El sistema deberá registrar facultad, escuela, laboratorio y posición física del activo. |
| RF-014 | Estado | El sistema deberá gestionar el estado operativo de cada activo. |
| RF-015 | Consulta | Los usuarios autorizados deberán consultar la ficha de un activo. |
| RF-016 | Búsqueda | El sistema deberá buscar activos por código, serie, laboratorio, categoría o estado. |
| RF-017 | Filtrado | El sistema deberá permitir filtros por facultad, escuela, laboratorio, categoría, estado y periodo. |
| RF-018 | Incidencia | El sistema deberá registrar fallas asociadas a un activo TI. |
| RF-019 | Tipo de falla | Las fallas podrán clasificarse como hardware, software, red, energía, periféricos u otras categorías configuradas. |
| RF-020 | Evidencias | El sistema deberá permitir adjuntar fotografías o documentos a una incidencia o mantenimiento. |
| RF-021 | Código de incidencia | Cada incidencia deberá contar con un identificador único. |
| RF-022 | Prioridad | El sistema deberá determinar una prioridad operativa mediante impacto y urgencia. |
| RF-023 | Asignación | El responsable podrá asignar una incidencia a un técnico. |
| RF-024 | Diagnóstico | El técnico deberá registrar el diagnóstico realizado. |
| RF-025 | Mantenimiento correctivo | El sistema deberá registrar las acciones ejecutadas para resolver una falla. |
| RF-026 | Mantenimiento preventivo | El sistema deberá permitir programar mantenimientos preventivos. |
| RF-027 | Próximo mantenimiento | El sistema deberá calcular la próxima fecha de mantenimiento según la periodicidad configurada. |
| RF-028 | Alertas | El sistema deberá identificar mantenimientos próximos y vencidos. |
| RF-029 | Repuestos | El técnico deberá poder registrar repuestos o componentes utilizados. |
| RF-030 | Estados de incidencia | El sistema deberá controlar las transiciones del ciclo de atención. |
| RF-031 | Historial | El sistema deberá conservar el historial de incidencias, mantenimientos y cambios de estado. |
| RF-032 | Fallas recurrentes | El sistema deberá identificar activos con recurrencia de fallas dentro de un periodo configurable. |
| RF-033 | Dashboard | El sistema deberá presentar indicadores generales y por facultad, escuela y laboratorio. |
| RF-034 | Reportes | El sistema deberá generar reportes de activos, incidencias y mantenimientos. |
| RF-035 | Exportación | Los reportes autorizados podrán exportarse en CSV o Excel. |
| RF-036 | Realtime | Los cambios relevantes de incidencias y estados podrán reflejarse en tiempo real en el dashboard. |
| RF-037 | Auditoría | El sistema deberá registrar operaciones críticas realizadas por los usuarios. |
| RF-038 | Idempotencia | El sistema deberá evitar registros duplicados ocasionados por reintentos de una misma solicitud. |
| RF-039 | Concurrencia | El sistema deberá detectar actualizaciones simultáneas incompatibles. |
| RF-040 | Health Check | Los servicios deberán proporcionar mecanismos para comprobar su estado. |

### 2.2 Requerimientos no funcionales (RNF-001 a RNF-024)

| Código | Categoría | Requisito |
| --- | --- | --- |
| RNF-001 | Usabilidad | La interfaz deberá ser clara y comprensible para los usuarios institucionales. |
| RNF-002 | Responsividad | La aplicación deberá funcionar en computadoras, tablets y teléfonos móviles. |
| RNF-003 | Rendimiento | El 95 % de las solicitudes principales deberá responder en un tiempo no mayor de 2 segundos durante la carga nominal del piloto. |
| RNF-004 | Confiabilidad | La tasa de solicitudes HTTP fallidas deberá mantenerse por debajo del 1 % durante las pruebas nominales. |
| RNF-005 | Concurrencia | Se evaluará el sistema inicialmente con 50 usuarios virtuales concurrentes mediante k6. |
| RNF-006 | Estrés | Se realizarán pruebas progresivas de hasta 100–200 usuarios virtuales para determinar los límites del piloto. |
| RNF-007 | Disponibilidad | El sistema tendrá como objetivo una disponibilidad de al menos 99 % durante el periodo controlado de evaluación. |
| RNF-008 | Escalabilidad | La arquitectura deberá soportar la incorporación de nuevas facultades, escuelas, laboratorios y activos sin rediseño estructural. |
| RNF-009 | Seguridad | Todo tráfico externo deberá utilizar HTTPS. |
| RNF-010 | Autorización | El acceso deberá controlarse mediante roles y permisos. |
| RNF-011 | Integridad | Los registros históricos no podrán modificarse sin autorización. |
| RNF-012 | Trazabilidad | Las operaciones críticas deberán registrar usuario, fecha, acción y entidad afectada. |
| RNF-013 | Observabilidad | Los servicios deberán generar métricas, logs y estados de salud. |
| RNF-014 | Balanceo | La arquitectura deberá admitir distribución de tráfico entre varias instancias de servicio. |
| RNF-015 | Contenedores | Los servicios deberán ser empaquetables mediante Docker. |
| RNF-016 | Orquestación | La arquitectura piloto podrá ejecutarse mediante Kubernetes ligero. |
| RNF-017 | Base de datos | PostgreSQL deberá utilizar índices y consultas optimizadas para los principales criterios de búsqueda. |
| RNF-018 | Cache | Las consultas de catálogos y datos de lectura frecuente podrán utilizar cache distribuida. |
| RNF-019 | Mensajería | Los procesos asíncronos podrán utilizar una cola de mensajes. |
| RNF-020 | Portabilidad | Los servicios deberán poder ejecutarse localmente y migrarse posteriormente a infraestructura cloud. |
| RNF-021 | CI/CD | La construcción, pruebas y despliegue deberán automatizarse mediante GitHub Actions cuando corresponda. |
| RNF-022 | IaC | La infraestructura deberá documentarse y automatizarse mediante Infrastructure as Code en los componentes seleccionados. |
| RNF-023 | Documentación | El proyecto deberá contar con SDD, ADR, documentación API y diagramas arquitectónicos. |
| RNF-024 | Costos | El piloto priorizará herramientas gratuitas, open source y servicios de bajo costo. |

## 3. Arquitectura de referencia seleccionada

Estilo: microservicios moderados con un repositorio monorepo TypeScript y tres servicios de negocio desplegables. NestJS se recomienda como implementación de Node.js por modularidad, validación y OpenAPI; es una decisión propuesta que amplía el stack genérico del original.

| Capa | Elección para el MVP | Justificación |
| --- | --- | --- |
| Web | Next.js + TypeScript + Tailwind | Una única interfaz responsive para todos los roles. |
| API y contratos | NestJS REST + OpenAPI | DTO validados, Swagger, separación por módulos. |
| Servicio A | Identidad y estructura / activos | Universidad, facultad, escuela, laboratorio, responsables y activos. |
| Servicio B | Incidencias y mantenimiento | Estados, prioridad, asignaciones, historial y actividades. |
| Servicio C | Consultas y reportes | Dashboard, agregaciones, exportación y lecturas frecuentes. |
| Persistencia | PostgreSQL único con esquemas lógicos por servicio | Reduce complejidad; cada servicio es dueño de sus tablas y no se realizan escrituras cruzadas. |
| Tiempo real | Supabase Realtime / Broadcast opcional | Actualizaciones relevantes del dashboard con control de acceso. |
| Mensajería | RabbitMQ | Desacoplar avisos y trabajos como generación de reportes. |
| Caché | Redis | Cache-aside de catálogos e indicadores con invalidación tras cambios. |
| Ficheros | Supabase Storage o compatible S3 | Evidencia privada con URL temporal. |
| Infraestructura | Docker Compose + k3d/Kubernetes | Local primero, manifiestos reproducibles. |
| Observabilidad | Health endpoints, logs JSON, Prometheus + Grafana | Trazabilidad de errores y medición de recursos. |
| Entrega continua | GitHub Actions | Lint, build, tests, imágenes y validación de despliegue. |
| IaC | Terraform solo si se provisiona cloud; Helm/manifiestos en local | No simular recursos cloud que no se utilizan. |

### 3.1 Flujo técnico de referencia

Navegador → HTTPS/Cloudflare (si está desplegado) → Ingress → API de servicios → PostgreSQL. Los servicios emiten eventos hacia RabbitMQ; los consumidores generan notificaciones y actualizan proyecciones. Redis acelera consultas no críticas. El dashboard consume API autorizada y eventos Realtime; ninguna conexión del cliente debe exponer credenciales privilegiadas.

### 3.2 Límites de datos y consistencia

Esquemas lógicos aislados para identidad/inventario, mantenimiento y lectura; contratos de API versionados.

Transacciones locales en PostgreSQL; patrón outbox recomendado al emitir eventos críticos para evitar pérdida entre BD y cola.

Idempotency-Key en operaciones relevantes y control de versión (optimistic locking) para actualizaciones concurrentes.

Auditoría append-only lógica de cambios críticos; permisos revisados por servidor.

Backups y una prueba de restauración antes de la presentación; datos de demostración, sin información personal no autorizada.

## 4. Evaluación de las 15 tecnologías solicitadas

| Tema | Decisión al 14/11 | Prueba/alcance |
| --- | --- | --- |
| 1. Microservicios | IMPLEMENTAR | 3 servicios moderados; API REST y contrato OpenAPI. |
| 2. IaC | PARCIAL | Manifiestos K8s/Helm; Terraform solo para recursos cloud reales. |
| 3. Kubernetes | DEMOSTRAR | Cluster k3d; deployment, service, ingress y health probes. |
| 4. Serverless / Observabilidad | OBSERVABILIDAD SÍ; serverless OPCIONAL | Métricas, logs, panel; una función programada si queda tiempo. |
| 5. Colas | IMPLEMENTAR | RabbitMQ, consumidor idempotente, reintentos y cola de errores. |
| 6. Cache | IMPLEMENTAR | Redis cache-aside para catálogos; TTL e invalidación. |
| 7. BD escalable | IMPLEMENTAR BASE | PostgreSQL con índices, EXPLAIN y pool de conexiones; no cluster multi-región. |
| 8. CI/CD | IMPLEMENTAR | GitHub Actions lint/test/build y despliegue demo. |
| 9. SDD | OBLIGATORIO | C4, ADR, endpoints, modelo y despliegue. |
| 10. RAG / IA | PROTOTIPO CONDICIONAL | Buscador documental con citas sobre manuales de equipos; no diagnóstico autónomo. |
| 11. Google Cloud | EVALUAR | Cloud Run / GKE / Cloud SQL como ruta alternativa. |
| 12. AWS | EVALUAR | ECS/EKS / RDS / Lambda como ruta alternativa. |
| 13. Cloudflare | OPCIONAL RECOMENDADO | DNS/HTTPS/Tunnel con dominio y permisos. |
| 14. Azure | EVALUAR | Container Apps/AKS / Azure Database for PostgreSQL. |
| 15. Realtime proveedores | ELEGIR UNO | Supabase Realtime sobre PostgreSQL; Neon o Firebase como alternativas, Informix no es necesario. |

No utilizar al mismo tiempo Supabase, Neon, Firebase e Informix como bases operativas. Elegir un PostgreSQL principal; Supabase incluye servicios adicionales útiles para el piloto. La elección definitiva depende de disponibilidad, privacidad, conectividad y presupuesto institucional.

## 5. Plan acelerado por fases: 23 de octubre a 14 de noviembre

| Fase | Fechas | Entregables y puerta de salida |
| --- | --- | --- |
| F0 — Saneamiento y API-First | 23–25 oct. | Corregir documento y C4; actores, prioridades RF; esquema ER, contratos OpenAPI; riesgos y ADR-001. |
| F1 — Base técnica y seguridad | 26–28 oct. | Monorepo; frontend y 3 servicios; Docker Compose; PostgreSQL; migraciones; login/roles; CI básico. |
| F2 — Inventario y códigos QR | 29 oct.–1 nov. | Jerarquía, responsables, CRUD de activos, estados/ubicación, filtros y ficha QR; tests de integración. |
| F3 — Incidencias y mantenimiento | 2–5 nov. | Crear/asignar/cerrar incidencias, diagnósticos, mantenimiento preventivo/correctivo, historial, evidencias. |
| F4 — Distribuidos, despliegue y métricas | 6–8 nov. | RabbitMQ, Redis, dashboard básico, Realtime, k3d, health checks, panel mínimo de observabilidad. |
| F5 — Pruebas, SDD y defensa | 9–11 nov. | k6 nominal, evidencia de CI/CD, auditoría de seguridad, SDD/ADR/C4 actualizado y manual. |
| Reserva — Correcciones y entrega | 12–14 nov. | Corregir bloqueantes, grabar demo, entregar repositorio, documentación y matriz de pruebas. |

### 5.1 Prioridad funcional

Imprescindible (P0): RF-001 a RF-017, RF-018, RF-021 a RF-026, RF-030, RF-031, RF-033, RF-037, RF-040, con alcance acotado pero demostrable. Muy deseable (P1): RF-020, RF-027, RF-028, RF-034 a RF-036, RF-038 y RF-039. Extensiones (P2): RF-029 y RF-032 en su versión más completa, RAG e integraciones multi-nube. La priorización es una propuesta nueva, no proviene literalmente del documento original.

### 5.2 Criterios de aceptación para la presentación

Un administrador crea escuela, laboratorio, responsable y un activo; genera QR y recupera su ficha desde navegador.

El responsable reporta una incidencia; un técnico registra diagnóstico y la cierra; queda historial verificable.

Un usuario de otra escuela no puede modificar activos fuera de su ámbito (prueba RBAC negativa).

Los servicios se levantan desde instrucciones documentadas y responden a health checks.

Un evento llega a RabbitMQ y se procesa una sola vez de forma efectiva frente a reintentos; una consulta muestra uso/invalidation de Redis.

Un cambio se refleja en la vista de dashboard sin recargar (si se implementa Realtime).

GitHub Actions pasa pruebas, y k6 muestra resultados con percentiles y errores; no afirmar SLA no alcanzados.

SDD incluye C4 (contexto, contenedores, componentes), matriz RF→implementación→prueba, ADR, amenazas y capturas.

## 6. Diseño de dominio mínimo

| Entidad | Campos mínimos recomendados |
| --- | --- |
| Facultad / Escuela / Laboratorio | id, nombre, código, parent_id, estado |
| Usuario / Rol / Asignación | id, identidad, rol, ámbito, active, timestamps |
| Activo | id UUID, código institucional, serie, categoría, modelo, ubicación, estado, version |
| Incidencia | id, activo_id, tipo, impacto, urgencia, prioridad, estado, técnico, timestamps |
| Mantenimiento | id, activo_id, incidencia_id?, tipo, fecha, descripción, responsable |
| Evidencia | id, entidad, referencia objeto, MIME, tamaño, owner, created_at |
| Auditoría | id, actor, acción, entidad, entidad_id, before/after minimizados, fecha |

### 6.1 Endpoints de referencia

POST /auth/login · GET/POST /facultades · GET/POST /escuelas · GET/POST /laboratorios · GET/POST /activos · GET /activos/{id} · GET /activos/{id}/qr · GET/POST /incidencias · PATCH /incidencias/{id}/asignacion · PATCH /incidencias/{id}/estado · POST /mantenimientos · GET /dashboard/resumen · GET /health. Definir request/response/error en OpenAPI antes de implementar; son rutas propuestas.

## 7. RAG e IA: alcance académico realizable

Caso de uso propuesto: asistente de consulta sobre manuales de mantenimiento, fichas técnicas autorizadas y procedimientos TI, respondiendo con citas al documento consultado. La información se indexa con fragmentos, embeddings y pgvector; los documentos permanecen privados y se respeta el rol del usuario.

Pipeline: documentos aprobados → extracción y segmentación → embeddings → pgvector → recuperación filtrada por permisos → respuesta con referencias → registro de consultas. No se entrenan modelos propios. No inventar manuales ni permitir que la IA cambie estados de activos o diagnostique fallos de modo automático. Si no hay documentos confiables, excluir el módulo de la demo y explicar el diseño en el SDD.

## 8. Estrategia cloud y costos

Preferencia: entorno local en Docker Compose y k3d; PostgreSQL administrado/Supabase solo si el despliegue y políticas de datos lo permiten; Cloudflare para HTTPS y exposición controlada si se dispone de dominio. No desplegar AWS, Azure y GCP simultáneamente. Un despliegue en una sola nube se evalúa como ampliación posterior con costos, límites gratuitos, cuotas y facturación comprobados antes de habilitar recursos.

| Proveedor | Opción futura | Reserva arquitectónica |
| --- | --- | --- |
| Google Cloud | Cloud Run, Cloud SQL, GKE | Cloud Run no sustituye a Kubernetes; elegir según objetivo. |
| AWS | ECS/Fargate o EKS, RDS, Lambda | EKS puede ser demasiado costoso/complejo para este plazo. |
| Azure | Container Apps o AKS, Azure Database for PostgreSQL | AKS solo si hay necesidad clara de K8s administrado. |
| Cloudflare | DNS, TLS, WAF/Tunnel opcional | Tunnel necesita dominio/configuración; no reemplaza autorización. |
| Supabase | PostgreSQL, Storage, Auth o Realtime | Seleccionar servicios sin duplicar mecanismos de identidad. |

## 9. Plan de pruebas y evaluación

| Dimensión | Instrumento | Evidencia |
| --- | --- | --- |
| Funcionales | Test E2E manual y automatizado | Matriz RF y casos aprobado/fallido. |
| API y seguridad | Supertest, controles RBAC, validación DTO | 403 fuera de ámbito; errores consistentes. |
| Carga | k6: smoke 5 VUs, load 50, stress hasta 100–200 | p95, error rate, throughput y saturación. |
| Disponibilidad | Health/readiness, pruebas controladas | Reporte de periodo medido, no promesas ficticias. |
| Colas | Reintentos y consumidor idempotente | Prueba de evento duplicado y DLQ. |
| Caché | Comparación con/sin cache | Tiempo, aciertos e invalidación. |
| Kubernetes | Rollout, readiness y reinicio de pod | Manifiestos y captura de estado. |
| Calidad | ESLint, tests, build, auditoría dependencias | Ejecución reproducible en GitHub Actions. |

Metas originales: p95 ≤2 s en carga nominal, HTTP fallidas <1%, evaluación de 50 VUs, estrés progresivo 100–200 VUs y 99% como objetivo durante periodo de evaluación. Son criterios a medir, no resultados garantizados.

## 10. SDD, ADR y estructura de repositorio

docs/SDD.md: contexto, alcance, requisitos, decisiones, atributos de calidad, modelo de dominio, topología y seguridad.

docs/adr/ADR-001-stack.md; ADR-002-servicios.md; ADR-003-datos.md; ADR-004-eventos.md; ADR-005-realtime.md.

docs/c4/: nivel 1 Contexto, nivel 2 Contenedores, nivel 3 Componentes (rediseñados para TI de laboratorio).

apps/web; apps/api-activos; apps/api-mantenimiento; apps/api-reportes; packages/contracts; infra/docker; infra/k8s; infra/terraform (si aplica); tests/; docs/.

README.md: instalar, ejecutar, probar, desplegar, datos demo, URLs locales, limitaciones y fecha de corte.

## 11. Riesgos y recortes controlados

| Riesgo | Medida concreta |
| --- | --- |
| Plazo de 3 semanas | Congelar MVP el 1 de noviembre; no añadir features después del 8. |
| RAM / herramientas pesadas | Usar Compose para desarrollo; levantar k3d/Prometheus solamente en la validación. |
| Fugas de datos | Datos sintéticos, variables de entorno, secretos fuera de git, Storage privado. |
| Crecimiento de integración | No crear cuatro proveedores de autenticación ni dos bases principales. |
| RAG sin documentos fiables | Mantener como diseño documentado; no obligar entrega de chatbot. |
| Costos en cloud | Alertas de presupuesto y apagado de recursos después de demo. |
| Errores de eventos | Outbox, reintentos y DLQ donde sea técnicamente viable. |
| Arquitectura incoherente | Reemplazar diagramas AWS/transporte por diagramas del dominio UNSCH. |

## 12. Entrega académica: checklist final

Repositorio Git con tag de entrega y README utilizable.

Demostración de inventario QR, incidencia, mantenimiento, trazabilidad y dashboard.

SDD completo, 5 ADR, tres niveles C4 y esquema entidad-relación.

Contratos OpenAPI y colección de pruebas de API.

Docker Compose y, si viable, manifiestos de k3d.

Evidencia de GitHub Actions, colas, caché, métricas y k6.

Reporte de alcance: implementado / parcial / no implementado, sin ocultar pendientes.

Opcional: prototipo RAG con documentos autorizados y respuesta citada.

### Referencias técnicas de consulta

k3d: https://k3d.io/stable/

Supabase Realtime: https://supabase.com/docs/guides/realtime

Supabase Broadcast: https://supabase.com/docs/guides/realtime/subscribing-to-database-changes

Neon pgvector: https://neon.com/docs/extensions/pgvector

Cloudflare Tunnel: https://developers.cloudflare.com/tunnel/get-started/

Nota editorial: esta revisión se basa en el documento entregado y propone una ejecución ajustada al 14/11/2026. Los datos de usuario y docente permanecen según portada original; confirmar antes de presentación.

## 13. Investigación institucional sobre laboratorios e infraestructura IoT

Fecha de corte de búsqueda: 23 de octubre de 2026. Esta sección reúne evidencias públicas para delimitar el piloto. No equivale a un levantamiento de inventario físico ni confirma la operación actual de cada ambiente.

### 13.1 Hallazgo y nivel de evidencia

No se encontró una fuente institucional pública que identifique inequívocamente un laboratorio en funcionamiento con el nombre específico de “Laboratorio IoT de la UNSCH”. Sí se localizaron laboratorios de cómputo, un laboratorio de control y automatización, referencias institucionales a proyectos IoT y documentación de infraestructura de redes. Debe distinguirse entre existencia documentada históricamente, planificación de adquisiciones y estado operativo actual.

### 13.2 Ambientes identificados en documentación de licenciamiento

| Código | Denominación publicada | Interpretación para el piloto |
| --- | --- | --- |
| LA18 | Laboratorio de Cómputo Informática | Candidato para inventario de PC, periféricos y red |
| LA19 | Laboratorio de Cómputo Informática | Candidato para inventario de PC, periféricos y red |
| LA20 | Laboratorio de Cómputo Informática | Candidato para inventario de PC, periféricos y red |
| LA30 | Laboratorio de Control y Automatización de Procesos | Candidato para evaluar equipos especializados; confirmar uso IoT |
| LA54 | Laboratorio de Computación e Informática | Candidato adicional; validar escuela y ubicación |

Fuente institucional histórica: https://enlinea.unsch.edu.pe/licenciamiento/ (Indicadores 20 y 28; relación de laboratorios LA18, LA19, LA20, LA30 y LA54). La fecha de dicho catálogo no debe interpretarse como inventario vigente de 2026.

### 13.3 Evidencias recientes y alcance

### Infraestructura de Escuela Profesional de Ingeniería de Sistemas

El portal de Plan Anual de Contrataciones registra un servicio de instalación de tres redes LAN para conexión de 75 computadoras en tres laboratorios de Ingeniería de Sistemas. Se trata de una previsión contractual; confirmar ejecución, actas y equipamiento en campo.

Consulta: https://enlinea2.unsch.edu.pe/new_transparencia/pac-plan-anual-de-contrataciones-2/

### Oficina de Tecnologías de la Información (OTI)

El portal institucional de Infraestructura y Redes informa administración de servidores, LAN/WAN, Wi-Fi, monitoreo, backups y uso de tecnologías como Docker, Kubernetes, Cloudflare, Prometheus, Grafana, PostgreSQL, Redis y GitHub Actions. Estas referencias prueban capacidades declaradas de la OTI, no su adopción automática en los laboratorios.

Consulta: https://intranet-sso.unsch.edu.pe/services/infraestructura-redes

### Plan Estratégico Institucional 2025–2030

El PEI incluye el incremento de conectividad digital e Internet de las Cosas (IoT) como tendencia tecnológica. No demuestra, por sí solo, un laboratorio IoT operativo.

Consulta: https://enlinea2.unsch.edu.pe/new_transparencia/wp-content/uploads/2025/06/PEI-UNSCH-2025-2030.pdf

### Actividad de investigación sobre IoT

Una publicación del Vicerrectorado de Investigación alude a proyecto de investigación con IoT e inteligencia artificial. Corresponde confirmar responsables, instalaciones y resultados antes de incorporarlo como laboratorio físico.

Consulta: https://www.facebook.com/investigacionunsch/

### 13.4 Datos pendientes de verificación

Nombre oficial y escuela responsable de cada laboratorio; bloque, pabellón, piso y número de ambiente.

Cantidad real de computadoras, servidores, switches, routers, access points, UPS, sensores, controladores y microcontroladores.

Serie, marca, modelo, etiqueta patrimonial, estado, responsable y conectividad de cada equipo.

Presencia de dispositivos IoT: ESP32, Arduino, Raspberry Pi, sensores, gateways, protocolos MQTT u otros; confirmar sin presuponer.

Actas de entrega, inventario patrimonial, recepción de adquisiciones y autorizaciones institucionales para observación del laboratorio.

### 13.5 Estrategia de selección de laboratorios piloto

Elegir inicialmente un laboratorio de cómputo de Ingeniería de Sistemas con autorización de acceso, inventario verificable y un responsable asignado. Incorporar un segundo ambiente solo cuando existan datos confiables. Diseñar el modelo de datos para activos TI convencionales e IoT, pero registrar dispositivos IoT únicamente si se constata su existencia. Evitar afirmar el número total de laboratorios activos en 2026 sin confirmación oficial.

### 13.6 Incorporación al cronograma antes de la entrega

23–25 de octubre: incorporar este anexo y depurar afirmaciones sin fuente.

26–30 de octubre: solicitar al responsable de Ingeniería de Sistemas y a la OTI el inventario, planos y acceso al laboratorio piloto.

31 de octubre–5 de noviembre: levantar una muestra autorizada de activos y registrar fotografías/códigos de prueba.

6–11 de noviembre: validar trazabilidad QR, incidencias y reportes con datos piloto; documentar limitaciones.

12–14 de noviembre: cerrar el SDD y presentar evidencias, matriz de requisitos y demostración.

**NOTA DE INTEGRIDAD DOCUMENTAL: “Laboratorio IoT” se trata aquí como hipótesis a comprobar y no como denominación oficial demostrada. La documentación original del proyecto contiene secciones de transporte urbano no pertinentes; usar la arquitectura revisada de este documento como versión de trabajo para la entrega.**

 
---

## 14. Diseño arquitectónico detallado (propuesta de implementación)

### 14.1 Principios y restricciones

- **Dominio prioritario:** jerarquía UNSCH → facultad → escuela profesional → laboratorio → activo TI. Una incidencia pertenece a un activo; un mantenimiento puede corresponder o no a una incidencia.
- **API-First:** publicar contrato OpenAPI con DTO, restricciones, errores, permisos y ejemplos antes de programar cada caso de uso.
- **Seguridad por diseño:** todas las operaciones sensibles verifican identidad, rol y ámbito organizacional en el servidor, nunca solo en el frontend.
- **Microservicios moderados:** tres unidades desplegables; no se descompone cada CRUD en un servicio separado.
- **Propiedad de datos:** cada servicio escribe únicamente sus propias entidades. Un solo servidor PostgreSQL en el piloto no implica permiso general de escritura a todas las tablas.
- **Portabilidad:** Docker Compose para desarrollo; manifiestos Kubernetes para la demostración; cualquier nube queda como evolución documentada.
- **Evitar infraestructura ficticia:** Terraform se ejecuta únicamente contra recursos realmente provisionados, no como archivos vacíos destinados a cumplir una rúbrica.

### 14.2 Contexto del sistema (C4 nivel 1)

```mermaid
flowchart LR
  Admin[Administrador general] --> Sistema[Sistema de Gestión de Activos TI]
  Responsable[Responsable de laboratorio] --> Sistema
  Tecnico[Técnico de soporte] --> Sistema
  Coordinador[Responsable de facultad o escuela] --> Sistema
  Sistema --> Storage[Almacenamiento de evidencias]
  Sistema --> Mail[Servicio de avisos opcional]
```

**Flujos principales:** alta de laboratorios y responsables, alta de activos con QR, consulta y búsqueda, registro de incidencia, asignación técnica, diagnóstico, mantenimiento, auditoría, estadísticas y exportaciones.

### 14.3 Contenedores (C4 nivel 2)

```mermaid
flowchart TB
  UI[Next.js Web] --> API1[API Activos / Identidad]
  UI --> API2[API Incidencias / Mantenimiento]
  UI --> API3[API Consultas / Reportes]
  API1 --> PG[(PostgreSQL)]
  API2 --> PG
  API3 --> PG
  API1 --> Redis[(Redis)]
  API3 --> Redis
  API2 --> MQ[(RabbitMQ)]
  MQ --> Worker[Consumidor de eventos]
  Worker --> PG
  API2 --> Files[Storage privado]
  API1 --> Telemetry[Logs y métricas]
  API2 --> Telemetry
  API3 --> Telemetry
  Telemetry --> Grafana[Prometheus / Grafana]
```

**Criterio:** servicios independientes en compilación y despliegue, con contratos compartidos y propiedad lógica de tablas; las comunicaciones síncronas entre servicios deben ser pocas y estar justificadas. La conexión del dashboard al sistema de tiempo real requiere un mecanismo de autorización consistente y sólo publica eventos sin información confidencial.

### 14.4 Componentes backend (C4 nivel 3)

**Servicio de activos:** controlador REST → validador DTO → aplicación de casos de uso → políticas RBAC/ABAC → repositorio de activos → PostgreSQL; módulo QR sólo construye URL con identificador opaco y no expone datos sensibles.

**Servicio de mantenimiento:** controlador REST → motor de transiciones → cálculo de prioridad → gestor de asignación → registro de diagnóstico → repositorios de incidencias, mantenimientos y auditoría → outbox → publicador RabbitMQ.

**Servicio de consultas:** endpoints filtrados por ámbito → consultas optimizadas o proyecciones → Redis (cache-aside) → respuestas y exportación asíncrona si resulta necesario.

### 14.5 Estados y reglas de transición de incidencias

Modelo propuesto, sujeto a validación académica con el responsable de laboratorio:

| Estado origen | Acción | Estado destino | Restricción |
|---|---|---|---|
| Registrada | Validar y asignar | Asignada | Técnico habilitado y activo accesible |
| Asignada | Iniciar diagnóstico | En diagnóstico | Técnico asignado |
| En diagnóstico | Empezar corrección | En atención | Diagnóstico documentado |
| En atención | Registrar resolución | Resuelta | Acciones registradas |
| Resuelta | Validar cierre | Cerrada | Responsable autorizado |
| Registrada / Asignada | Cancelar justificadamente | Cancelada | Motivo obligatorio y trazabilidad |

Se prohíben transiciones no declaradas; cada transición deja registro con actor, fecha, estado previo y nuevo estado. Un cierre no elimina el historial.

## 15. Modelo de datos lógico y diseño de persistencia

### 15.1 Relaciones clave

```mermaid
 erDiagram
  FACULTAD ||--o{ ESCUELA : contiene
  ESCUELA ||--o{ LABORATORIO : contiene
  LABORATORIO ||--o{ ACTIVO : alberga
  LABORATORIO ||--o{ RESPONSABLE_LAB : asigna
  USUARIO ||--o{ RESPONSABLE_LAB : ejerce
  ACTIVO ||--o{ INCIDENCIA : presenta
  ACTIVO ||--o{ MANTENIMIENTO : recibe
  INCIDENCIA o|--o{ MANTENIMIENTO : motiva
  INCIDENCIA ||--o{ EVIDENCIA : adjunta
  ACTIVO ||--o{ HISTORIAL_ACTIVO : genera
```

### 15.2 Campos, restricciones e índices

| Tabla | Campos esenciales | Reglas e índices sugeridos |
|---|---|---|
| `facultades` | `id`, `codigo`, `nombre`, `activo` | `codigo` único |
| `escuelas` | `id`, `facultad_id`, `codigo`, `nombre` | FK e índice `facultad_id`; unicidad contextual |
| `laboratorios` | `id`, `escuela_id`, `codigo`, `nombre`, `ubicacion`, `activo` | índice `escuela_id`; restricciones de ámbito |
| `usuarios` | `id`, `correo`, `password_hash` o `external_subject`, `activo` | correo único; jamás guardar contraseña sin hash |
| `roles_asignados` | `usuario_id`, `rol`, `ambito_tipo`, `ambito_id` | unicidad de asignación; permisos evaluados en API |
| `activos` | `id`, `codigo`, `categoria`, `marca`, `modelo`, `serie`, `laboratorio_id`, `estado`, `version` | código único; índice compuesto de laboratorio/estado; índice selectivo de serie |
| `incidencias` | `id`, `codigo`, `activo_id`, `tipo`, `impacto`, `urgencia`, `prioridad`, `estado`, `tecnico_id`, `version` | código único; índices de estado, técnico, activo y fecha |
| `mantenimientos` | `id`, `activo_id`, `incidencia_id`, `tipo`, `fecha`, `proxima_fecha`, `resultado` | índice `activo_id, fecha` |
| `evidencias` | `id`, `owner_type`, `owner_id`, `storage_key`, `mime`, `bytes` | metadatos en BD; archivos fuera de BD |
| `auditoria` | `id`, `actor_id`, `accion`, `entidad`, `entidad_id`, `timestamp`, `detalle` | escritura controlada, política de retención |
| `outbox_eventos` | `id`, `tipo`, `payload`, `fecha`, `publicado_en`, `intentos` | publicación fiable; no incluir secretos |

### 15.3 Reglas de escalabilidad y consistencia

1. Migraciones versionadas en Git; una migración reversible o documentada por cambio de esquema.
2. `EXPLAIN (ANALYZE, BUFFERS)` para búsquedas dominantes con volumen de prueba, registrando evidencia.
3. Paginación en listados; nunca devolver todo el inventario sin límites.
4. Control de concurrencia optimista mediante columna `version`, condición en la actualización y respuesta HTTP `409 Conflict` ante un cambio incompatible.
5. `Idempotency-Key` para operaciones sensibles repetibles; almacenar la clave y resultado por periodo limitado para evitar duplicaciones.
6. Backups automáticos y **prueba real de restauración**, no sólo generación del archivo.
7. Redis **no es** la fuente de verdad; nunca perder consistencia por depender de un valor cacheado.

## 16. Contratos API-First y matriz de endpoints

Los siguientes contratos son un diseño propuesto, no endpoints cuya implementación esté confirmada.

| Método | Ruta | Propósito | Roles base | RF |
|---|---|---|---|---|
| POST | `/api/v1/auth/login` | Autenticar | Público controlado | RF-001 |
| GET/POST | `/api/v1/facultades` | Listar/crear facultades | Consulta/admin | RF-003 |
| GET/POST | `/api/v1/escuelas` | Listar/crear escuelas | Consulta/admin | RF-004 |
| GET/POST | `/api/v1/laboratorios` | Listar/crear laboratorios | Consulta/admin | RF-005 |
| POST | `/api/v1/laboratorios/{id}/responsables` | Asignar responsable | Admin | RF-006 |
| GET/POST | `/api/v1/activos` | Buscar/crear activos | Consulta/responsable | RF-007, RF-016, RF-017 |
| GET | `/api/v1/activos/{id}` | Ficha digital | Usuario con ámbito | RF-015 |
| GET | `/api/v1/activos/{id}/qr` | QR de ficha | Usuario con ámbito | RF-010 |
| PATCH | `/api/v1/activos/{id}` | Actualizar estado y datos | Responsable/admin | RF-014, RF-039 |
| GET/POST | `/api/v1/incidencias` | Consultar/registrar fallas | Usuario autorizado | RF-018 |
| PATCH | `/api/v1/incidencias/{id}/asignacion` | Asignar técnico | Responsable/admin | RF-023 |
| PATCH | `/api/v1/incidencias/{id}/diagnostico` | Diagnóstico | Técnico asignado | RF-024 |
| PATCH | `/api/v1/incidencias/{id}/estado` | Transición del flujo | Según regla | RF-030 |
| GET/POST | `/api/v1/mantenimientos` | Registro y planificación | Responsable/técnico | RF-025, RF-026 |
| POST | `/api/v1/evidencias` | Solicitar carga segura | Usuario autorizado | RF-020 |
| GET | `/api/v1/activos/{id}/historial` | Historial | Usuario con ámbito | RF-031 |
| GET | `/api/v1/dashboard` | Indicadores | Usuario con ámbito | RF-033 |
| GET | `/api/v1/reportes/activos` | Exportar CSV/Excel | Usuario autorizado | RF-034, RF-035 |
| GET | `/health/live` y `/health/ready` | Sondas | Infraestructura | RF-040 |

**Formato común:** JSON UTF-8; UUID en recursos; timestamps UTC ISO 8601; filtros `page`, `limit`, `sort`, `laboratorioId`, `estado`; errores consistentes `{code, message, traceId, details}`. En errores de validación devolver 400/422 según contrato; 401 para no autenticado; 403 para falta de permisos; 404 para recurso no visible; 409 para conflicto de concurrencia.

**Ejemplo de operación de creación de activo (ilustrativo):**

```json
{
  "codigo": "UNSCH-LAB-DEMO-001",
  "categoria": "COMPUTADORA",
  "marca": "Ejemplo",
  "modelo": "Equipo de prueba",
  "serie": "DEMO-0001",
  "laboratorioId": "00000000-0000-4000-8000-000000000001",
  "estado": "OPERATIVO"
}
```

**El QR no debe contener credenciales** ni una ruta que eluda el login. Debe contener una URL a la ficha pública limitada o a un punto de acceso autenticado según la política institucional.

## 17. Procesamiento distribuido, tiempo real e IA

### 17.1 RabbitMQ y patrones de mensajería

| Evento | Productor | Consumidor | Efecto esperado |
|---|---|---|---|
| `incidencia.creada.v1` | Servicio de mantenimiento | Notificaciones / proyecciones | Actualizar indicadores y avisar según autorización |
| `incidencia.asignada.v1` | Servicio de mantenimiento | Notificaciones | Aviso a técnico |
| `incidencia.cerrada.v1` | Servicio de mantenimiento | Reportes | Recalcular estadísticas |
| `mantenimiento.proximo.v1` | Job programado | Notificaciones | Alertar mantenimiento próximo |

Semántica recomendada: **al menos una entrega** con consumidor idempotente, identificador único de evento, backoff, límite de reintentos y Dead Letter Queue. No afirmar semántica exactamente-una-entrega del broker.

### 17.2 Redis

- Estrategia `cache-aside`; claves con prefijo y versión (`catalogos:categorias:v1`).
- Cachear catálogos e indicadores agregados; no secretos ni respuestas con permisos mezclados.
- Definir TTL y invalidación tras modificaciones de activos o laboratorios.
- Comparar tiempos de consultas con y sin caché y medir hit/miss en la demostración.

### 17.3 Tiempo real

Para el MVP se propone un mecanismo único: Supabase Realtime o WebSocket/SSE desde backend, tras una prueba de integración. Eventos candidatos: incidencia registrada, estado actualizado, nuevo mantenimiento vencido. El cliente se suscribe solamente a canales autorizados. No exponer tablas completas mediante publicaciones sin políticas de acceso.

### 17.4 Prototipo RAG (fase opcional)

**Pregunta útil:** «¿Qué procedimiento indica el manual de mantenimiento para un UPS del laboratorio seleccionado?». Se responde exclusivamente con documentos autorizados y citas a archivo/sección.

Flujo: carga y aprobación de documentos → extracción de texto → división en fragmentos → embeddings → índice `pgvector` en PostgreSQL → búsqueda filtrada por permisos → generación de respuesta con fuentes → evaluación humana.

Criterios de calidad: fundamentación en fragmentos recuperados, abstención cuando no haya evidencia, no usar documentos confidenciales sin autorización, no delegar decisiones de baja patrimonial ni diagnóstico técnico final al modelo. Si no se implementa, conservarlo como diseño de evolución y declarar «no implementado».

## 18. Seguridad, despliegue y operación

### 18.1 Controles mínimos

- HTTPS en toda exposición pública; entornos locales limitados al equipo o red de pruebas.
- JWT firmado y con expiración corta, o servicio de autenticación administrado seleccionado; no mezclar dos mecanismos sin justificación.
- Contraseñas con algoritmo moderno de hash y sal cuando se gestiona autenticación propia.
- Validación y autorización en servidor; restricciones por facultad/escuela/laboratorio.
- Archivos adjuntos privados, límites MIME/tamaño, validación de formato y URL temporal.
- Secretos en variables protegidas/secret manager, nunca en Git ni Dockerfile.
- Limitación de solicitudes y auditoría de acciones críticas; evitar registrar tokens, contraseñas o documentos sensibles en logs.
- Dependencias auditadas y políticas de respaldo y restauración verificadas.

### 18.2 Kubernetes demostrable

Crear `Deployment`, `Service`, `ConfigMap` y `Ingress` según el controlador compatible con la distribución elegida; `Secret` gestionado sin publicarlo al repositorio. Configurar `readinessProbe` y `livenessProbe`, límites/solicitudes de recursos y rollout de actualización. k3d local demuestra conceptos de orquestación sin prometer alta disponibilidad institucional.

### 18.3 CI/CD

```mermaid
flowchart LR
 A[Commit / Pull Request] --> B[Lint + typecheck]
 B --> C[Unit tests]
 C --> D[Integration tests]
 D --> E[Build Next / Nest]
 E --> F[Docker image]
 F --> G[Escaneo y validación]
 G --> H[Deploy demo autorizado]
```

Se requiere evidencia de un workflow verde, restricciones sobre la rama principal y procedimiento de rollback documentado. El deploy automático sólo se habilita en un entorno de demostración y con credenciales seguras.

### 18.4 Observabilidad

Tres señales: logs JSON con `traceId`, métricas HTTP (latencia, errores, solicitudes) y trazas distribuidas opcionales. Prometheus recopila métricas; Grafana muestra disponibilidad de servicios, errores, p95, estado de cola y carga básica. Un dashboard sin fuentes reales no cuenta como observabilidad implementada.

## 19. Plan de validación y trazabilidad

### 19.1 Criterios técnicos

| Elemento | Criterio | Evidencia requerida |
|---|---|---|
| Seguridad | Cambio fuera de ámbito devuelve 403 | Prueba automatizada y log anonimizado |
| QR | Un activo recupera su ficha correcta | Captura de QR y navegación |
| Concurrencia | Dos actualizaciones incompatibles no pisan datos | Prueba con `version` y 409 |
| Idempotencia | Reintento con la misma clave no duplica | Registro y consulta en BD |
| RabbitMQ | Mensaje duplicado no duplica el efecto | Evidencia consumidor/evento |
| Redis | Cache y su invalidación observables | Métricas hit/miss y tiempos |
| K8s | Replica reiniciada supera readiness | `kubectl get pods` y logs |
| CI/CD | Build/tests reproducibles | Workflow y commit identificable |
| Carga nominal | p95 ≤ 2 s y fallos HTTP < 1 % con 50 VUs | Informe k6; si falla, reportarlo |
| Estrés | Evaluación progresiva 100–200 VUs | Umbral de saturación y limitaciones |
| Disponibilidad | Objetivo ≥ 99 % en periodo medido | Ventana y método de cálculo |

### 19.2 Política de seguimiento de requisitos

Mantener `docs/trazabilidad-rf.md` con columnas: código RF, historia/caso de uso, servicio, endpoint, pantalla, test, estado (`pendiente`, `en desarrollo`, `validado`, `bloqueado`) y evidencia. El hecho de conservar los 40 requisitos en el documento **no acredita** su implementación.

## 20. Investigación IoT en la UNSCH: evidencia y límites

### 20.1 Hallazgo complementario de investigación (2026)

El repositorio institucional incluye la tesis de **Elizabeth Ximena Choccña Chillcce**, *Variabilidad espacio-temporal de tormentas en la ciudad de Ayacucho durante el verano austral 2026 mediante pluviómetros IoT* (UNSCH, 2026). Su resumen registra una **red de diez pluviómetros IoT** con Arduino/NodeMCU ESP8266 y transmisión hacia Adafruit IO. Es evidencia de investigación IoT vinculada a la universidad, **no prueba que exista un laboratorio institucional IoT con nombre y ubicación determinados**.

Fuente: https://repositorio.unsch.edu.pe/items/7a2add41-9838-44f5-94f5-535e54f35f25

### 20.2 Evidencia institucional y lo que permite afirmar

| Fuente | Afirmación sustentada | Lo que NO acredita |
|---|---|---|
| Catálogo UNSCH de licenciamiento | Listados históricos LA18, LA19, LA20, LA30 y LA54 | Cantidad actual de equipos, ubicación física vigente, existencia de Laboratorio IoT oficial |
| Plan Anual de Contrataciones | Previsión de tres redes LAN para 75 computadoras en tres laboratorios de Ingeniería de Sistemas | Que la adquisición/instalación haya culminado y opere |
| Repositorio UNSCH (2026) | Investigación que usa diez pluviómetros IoT | Que estén dentro de un laboratorio universitario específico |
| Oficina TI / documentación universitaria | Referencias a capacidades institucionales de infraestructura | Inventario actualizado de una dependencia sin visita o constancia formal |

Referencias institucionales: https://enlinea.unsch.edu.pe/licenciamiento/ ; https://enlinea2.unsch.edu.pe/new_transparencia/pac-plan-anual-de-contrataciones-2/ ; https://intranet-sso.unsch.edu.pe/services/infraestructura-redes .

### 20.3 Protocolo de levantamiento de inventario (a ejecutar con autorización)

1. Oficio al director de Escuela y al responsable del laboratorio con objetivo, periodo y uso limitado de datos.
2. Constancia del nombre oficial, código, dependencia, pabellón, ambiente y responsable.
3. Verificación de inventario patrimonial y actas de recepción, sin reproducir datos privados de terceros.
4. Levantamiento autorizado por tipo: PC, laptop, monitor, router, switch, AP, UPS, servidores, impresoras, proyectores, sensores, controladores, ESP32, Arduino o Raspberry Pi (estos últimos **solo si se comprueba su existencia**).
5. Registro de código existente, serie, marca/modelo, estado, ubicación y fotografía autorizada; generar identificador interno único separado del código patrimonial.
6. Validación del listado con el responsable y firma/aceptación de cierre del piloto.

**Plantilla mínima de inventario:**

| Laboratorio | Activo | Código patrimonial (si autorizado) | ID sistema | Categoría | Estado | Ubicación | Responsable | Fuente de verificación |
|---|---|---|---|---|---|---|---|---|
| Ejemplo no real | Equipo de prueba | No aplica | DEMO-001 | Computadora | Operativo | Puesto 01 | Usuario ficticio | Datos sintéticos |

### 20.4 Regla de selección de piloto

Se prioriza un laboratorio con autorización, un responsable identificado, equipos inventariables y posibilidad de validar al menos un flujo real. Si se verifica formalmente un laboratorio con recursos IoT, añadir categorías y atributos especializados sin alterar el núcleo de activos; si no, usar el laboratorio de cómputo y dejar IoT como ampliación futura.

## 21. Plan de trabajo diario y control de entregables

| Fecha | Trabajo previsto | Entrega verificable |
|---|---|---|
| 23–25 oct. | Auditoría del documento, SDD inicial, alcance, contratos, investigación | RF/RNF trazados, ADR y OpenAPI borrador |
| 26 oct. | Monorepo, repositorios y base de Docker Compose | Servicios mínimos funcionando |
| 27 oct. | PostgreSQL, migraciones y modelos de dominio | BD versionada, seeds de demostración |
| 28 oct. | Login, roles, autorización por ámbitos y CI | Pruebas de 401/403 y pipeline |
| 29–30 oct. | Facultades, escuelas, laboratorios, responsables | CRUD protegido y validado |
| 31 oct.–1 nov. | Activos, estados, búsqueda, QR | Ficha QR funcional |
| 2–3 nov. | Incidencias, prioridad y asignación | Flujo de apertura/asignación |
| 4–5 nov. | Diagnóstico, mantenimiento e historial | Flujo hasta cierre y auditoría |
| 6 nov. | RabbitMQ, consumidores y prueba de duplicados | Evento demostrable |
| 7 nov. | Redis, dashboard y Realtime según viabilidad | Estadísticas y caché validada |
| 8 nov. | k3d, métricas y paneles | Manifiestos y servicios sanos |
| 9 nov. | Pruebas funcionales y de seguridad | Matriz de resultados |
| 10 nov. | k6, cuellos de botella y correcciones | Reporte de carga real |
| 11 nov. | SDD final, C4, ADR, documentación y ensayo | Paquete candidato a entrega |
| 12–14 nov. | Reserva para bloqueantes, demostración y entrega | Tag de Git, acta técnica y limitaciones |

**Regla de recorte:** si la funcionalidad central no está cerrada al 5 de noviembre, suspender RAG, Serverless y Terraform cloud; mantener seguridad, inventario, incidencias y pruebas. No sacrificar trazabilidad para añadir tecnologías nominales.

## 22. Estructura de repositorio recomendada

```text
unsch-activos-ti/
├── apps/
│   ├── web/
│   ├── api-activos/
│   ├── api-mantenimiento/
│   └── api-reportes/
├── packages/
│   ├── contracts/
│   └── shared-types/
├── infra/
│   ├── docker/
│   ├── kubernetes/
│   └── terraform/           # solo recursos cloud realmente usados
├── docs/
│   ├── SDD.md
│   ├── trazabilidad-rf.md
│   ├── adr/
│   ├── c4/
│   ├── api/
│   ├── investigacion-unsch/
│   └── manuales/
├── tests/
│   ├── e2e/
│   ├── integration/
│   └── load/k6/
├── .github/workflows/
├── docker-compose.yml
└── README.md
```

## 23. Índice obligatorio de SDD y defensa académica

1. Portada, control de versiones y responsables.
2. Introducción, problemática y justificación institucional.
3. Objetivos, alcance y exclusiones.
4. Actores, escenarios operativos y prioridades.
5. RF/RNF y matriz de trazabilidad.
6. Arquitectura: estilos, principios, drivers de calidad y C4 niveles 1–3.
7. Decisiones ADR con alternativas y consecuencias.
8. Modelo ER, diccionario de datos y consistencia.
9. Contratos OpenAPI, estados, reglas y errores.
10. Seguridad, privacidad, auditoría y amenazas.
11. Infraestructura (Docker, K8s, cloud opcional) y estrategia de despliegue.
12. Observabilidad y runbooks (arranque, backup, restauración, incidentes).
13. CI/CD, estrategia de ramas y evidencias de automatización.
14. Pruebas (incluidos k6), resultados e incumplimientos.
15. Costos, riesgos, sostenibilidad y plan de evolución.
16. Investigación institucional e inventario piloto autorizado.
17. Capturas, anexos, acta de demostración y bibliografía.

## 24. Checklist de entrega y estado real

- [ ] Documento SDD coherente, sin texto heredado de transporte público.
- [ ] Matriz de los 40 RF y 24 RNF clasificada por implementado/parcial/pendiente.
- [ ] Código y README con procedimiento de arranque reproducible.
- [ ] Tres servicios desplegables o excepción técnica claramente justificada.
- [ ] Flujo end-to-end inventario → QR → incidencia → diagnóstico → mantenimiento → historial.
- [ ] Control de accesos positivo y negativo.
- [ ] OpenAPI publicado y probado.
- [ ] Docker Compose y demostración Kubernetes.
- [ ] Redis/RabbitMQ con pruebas verificables.
- [ ] Evidencias de métricas/logs y pipeline CI.
- [ ] k6 con resultados medidos y limitaciones.
- [ ] Identificación documental de laboratorios y autorización para piloto, si se obtiene.
- [ ] RAG marcado como implementado o prototipo/no implementado, sin confusión.
- [ ] Registro de decisiones, dificultades, alcance real y próximos pasos.

## 25. Referencias y trazabilidad de información

**Documento fuente aportado:** *Sistema de Gestión de Activos TI de los Laboratorios de la Universidad Nacional de San Cristóbal de Huamanga*, archivo Word proporcionado para Arquitectura de Software IS-488. Es la base para las tablas RF/RNF y el alcance institucional.

**Institucionales:**

- UNSCH, portal de licenciamiento y registros de laboratorios: https://enlinea.unsch.edu.pe/licenciamiento/
- UNSCH, Plan Anual de Contrataciones: https://enlinea2.unsch.edu.pe/new_transparencia/pac-plan-anual-de-contrataciones-2/
- UNSCH, información de infraestructura y redes: https://intranet-sso.unsch.edu.pe/services/infraestructura-redes
- UNSCH, repositorio institucional, tesis IoT (2026): https://repositorio.unsch.edu.pe/items/7a2add41-9838-44f5-94f5-535e54f35f25

**Técnicas (consulta para implementación, no evidencia de funcionalidades existentes):**

- Kubernetes: https://kubernetes.io/docs/home/
- k3d: https://k3d.io/stable/
- NestJS OpenAPI: https://docs.nestjs.com/openapi/introduction
- Supabase Realtime: https://supabase.com/docs/guides/realtime
- RabbitMQ: https://www.rabbitmq.com/docs
- Redis: https://redis.io/docs/latest/
- Terraform: https://developer.hashicorp.com/terraform/docs
- GitHub Actions: https://docs.github.com/en/actions
- OpenTelemetry: https://opentelemetry.io/docs/
- k6: https://grafana.com/docs/k6/latest/

**Advertencia metodológica final:** este es un **documento de diseño y planificación**, no un informe de despliegue ejecutado. Los códigos de laboratorio del catálogo histórico no certifican su disponibilidad en octubre de 2026; la tesis IoT no prueba la existencia de un «Laboratorio IoT» formal. Toda cifra de rendimiento y cumplimiento deberá medirse y citarse con fecha, entorno, carga y evidencia antes de la presentación.
