# ADR-002: Estilo arquitectónico del MVP — monolito modular NestJS + PostgreSQL + Redis

**Estado:** **EN TRANSICIÓN — REEMPLAZADO PROGRESIVAMENTE POR [`ADR-006`](ADR-006-arquitectura-multi-modular-workers-dominio.md) (13-dic-2026, `CHG-0012`).**  
**Fecha:** 23 de noviembre de 2026  
**Decisores:** Líder de proyecto y arquitectura (aprueba) · Agente (redacta)  
**Paquete de trabajo:** WP-6 de [`PLAN_CIERRE_F1_REQUISITOS.md`](../../plan/PLAN_CIERRE_F1_REQUISITOS.md) (tarea F1-09)  
**Cierra:** conflicto C-26 y, en parte, C-14 y C-18 ([`conciliacion-conflictos.md`](../../requirements/conciliacion-conflictos.md))  
**Numeración:** ADR-001 ya corresponde al stack visual (hallazgo HN-04); el ADR de persistencia de F2-05 será ADR-003.

> [!IMPORTANT]
> **Vigencia desde el 13-dic-2026 (`ADR-006` / `CHG-0012`):** la arquitectura objetivo oficial de SGL-UNSCH es **multi-modular distribuida en Workers de dominio** (`packages/<modulo>-core` + `infra/cloudflare/workers/<modulo>`). `apps/api` (NestJS) y Redis permanecen únicamente como **origen de respaldo transitorio (*Strangler Fig*)** hasta completar las olas `O1–O6` y el retiro en `M8` de [`PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md`](../cloud-evolution/PLAN_MIGRACION_A_WORKERS_DE_DOMINIO.md). Prohibido añadir lógica nueva acoplada a NestJS/Redis fuera de núcleos portables.

---

## 1. Contexto

- El [blueprint de arquitectura](../SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md) y el [mapa modular](../01-mapa-modular.md) describen un **monolito modular** NestJS con 6 módulos de dominio (M1–M6, ver [`catalogo-modulos.md`](../../requirements/catalogo-modulos.md)).
- El código (`apps/api`) ya es un único proceso NestJS con un módulo por dominio, y el despliegue previsto es Docker Compose en servidores de la OTIC-UNSCH ([`infra/docker/docker-compose.yml`](../../../infra/docker/docker-compose.yml)).
- Sin embargo, algunas fichas dan por hecho otra infraestructura:
  - RF-040 nombra un «Orquestador K8s» como actor y pregunta por RabbitMQ (DP-01).
  - RF-044 menciona «colas de Redis/RabbitMQ».
  - El conflicto C-26 pide decidir el estilo antes de diseñar.
- **Decisión D-12** (topología y volumen reales) sigue sin respuesta de la OTIC. Este ADR declara supuestos explícitos (sección 5) y se revisa cuando llegue.

## 2. Alternativas

| | A. Monolito modular (propuesta) | B. Microservicios con RabbitMQ | C. Monolito modular + Kubernetes |
|---|---|---|---|
| Transacciones | ACID nativas en una base de datos: una auditoría en la misma transacción que el cambio (RF-037) o un traslado todo-o-nada (RF-042) no necesitan sagas | Cada servicio con su base de datos; consistencia eventual y sagas | Igual que A |
| Operación | 4 contenedores en un servidor de la OTIC | Broker, varios servicios, descubrimiento y trazas distribuidas | Clúster, *ingress*, registro de imágenes y personal que lo opere |
| Equipo | Un equipo de curso (IS-488) | Requiere equipos independientes por servicio | Requiere experiencia en K8s que no consta en el equipo |
| Escalado | Vertical, y horizontal con réplicas detrás de un proxy | Por servicio | Automático |

## 3. Decisión

1. **Estilo:** monolito modular NestJS 10 con un módulo por dominio (`identity`, `assets`, `support`, `analytics`, `academic`, `integrity`, `health`).
   - Un módulo no importa los repositorios de otro: se comunica por su servicio público o por eventos internos (`@nestjs/event-emitter`).
   - Los contratos compartidos solo viven en `packages/contracts`.
2. **Datos:** una sola base PostgreSQL 16 con esquemas o prefijos por módulo. La herramienta de acceso a datos se decide en ADR-003.
3. **Redis 7:**
   - Uso: caché, revocación de sesiones (RF-001), límite de peticiones (RF-047) y colas BullMQ para trabajos en segundo plano (exportaciones RF-035, notificaciones RF-044, procesos programados RF-028).
   - **Redis es crítico para la *readiness*** (cierra C-18): sin él no se puede comprobar la revocación de sesiones, así que `/health/ready` responde 503 si PostgreSQL **o** Redis no responden. `/health/live` solo comprueba el proceso.
4. **Idempotencia durable** (cierra la parte de arquitectura de C-14):
   - Las claves `Idempotency-Key` de operaciones patrimoniales críticas se guardan en una tabla PostgreSQL con caducidad de 24 h. Son la confirmación de carga masiva (RF-041), los traslados (RF-042) y las bajas (RF-043).
   - Redis solo actúa como caché de esa tabla. Si Redis cae, la protección se mantiene.
   - Para el resto de operaciones, Redis basta.
5. **Despliegue:** Docker Compose (`sgl-postgres`, `sgl-redis`, `sgl-api`, `sgl-web`) en un servidor de la OTIC, con un proxy inverso con TLS delante.
6. **Descartados para el MVP:** RabbitMQ, Kubernetes y microservicios. Las fichas RF-040 y RF-044 se ajustan a esta decisión en WP-3.

## 4. Criterios para reconsiderar (activación medible)

Este ADR se revisa si se cumple **cualquiera** de estas condiciones, medidas en producción o en las pruebas de carga de F5:

| Condición | Umbral | Acción a evaluar |
|---|---|---|
| Concurrencia sostenida | Más de 300 usuarios activos simultáneos durante 15 min, con el p95 de la API por encima del objetivo del catálogo de RNF | Réplicas de `sgl-api` detrás del proxy (el diseño sin estado en memoria lo permite) |
| Trabajos en segundo plano | Cola BullMQ con más de 10.000 trabajos pendientes o espera p95 de más de 5 min durante una semana | Proceso *worker* separado, y RabbitMQ solo si hace falta enrutamiento entre sistemas |
| Equipos | Dos o más equipos que despliegan módulos con calendarios distintos | Extraer el módulo con más cambios como servicio |
| Disponibilidad | La OTIC exige más del 99,5 % mensual o despliegue en más de un servidor | Orquestador (Docker Swarm o Kubernetes) |
| Multi-universidad | Más de 3 instituciones en una sola instalación ([06-preparacion-comercial](../06-preparacion-comercial-multi-universidad.md)) | Aislamiento por instancia frente a multi-tenant |

## 5. Supuestos (a confirmar con D-12)

- **Volumen:** hasta 10.000 activos, 50 laboratorios y 150 usuarios con cuenta.
- **Concurrencia:** pico de 100 usuarios simultáneos al inicio de semestre.
- **Servidor:** un solo servidor de la OTIC con al menos 4 vCPU, 8 GB de RAM y almacenamiento con respaldo diario.
- **Red:** acceso desde la red de la UNSCH. El QR público (RF-047) se publica en internet a través del proxy.

Si la OTIC da cifras mayores que estas, se revisa la sección 4 antes de aprobar.

## 6. Consecuencias

**Positivas:**
- Una sola transacción para cambio + auditoría + historial.
- Un único pipeline de build y despliegue.
- El equipo actual lo puede operar.

**Negativas y mitigaciones:**
- **Acoplamiento entre módulos.**
  - Riesgo: un módulo termina usando las tablas de otro.
  - Mitigación: la regla 3.1, revisada en cada PR, y una prueba de arquitectura (dependency-cruiser o ESLint `no-restricted-imports`) cuando F2-03 instale ESLint.
- **Fallo de componente.**
  - Riesgo: un fallo afecta a todo el proceso.
  - Mitigación: sondas de salud, reinicio `unless-stopped` y respaldos.
- **Cambios en las fichas.**
  - Qué cambia: RF-040 y RF-044 dejan de mencionar Kubernetes y RabbitMQ, y RF-038 guarda las claves críticas en PostgreSQL.
  - Cuándo: en WP-3, tras aprobarse este ADR.

## 7. Aprobación

| Rol | Nombre | Decisión | Fecha |
|---|---|---|---|
| Líder de proyecto y arquitectura | | ☐ Aceptado ☐ Rechazado ☐ Cambios | |
