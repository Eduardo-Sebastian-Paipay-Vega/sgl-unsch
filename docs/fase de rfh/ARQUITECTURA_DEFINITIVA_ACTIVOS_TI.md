# Modelo Fijo de Arquitectura de Software y Estrategia de Supervivencia
### Sistema de Gestión de Activos TI de los Laboratorios de la UNSCH (IS-488)

> **Documento Maestro de Arquitectura (Software Architecture Document - SAD / SDD)**  
> **Basado en la Biblia Técnica:** [`docs/fase de rfh/SUPPORT.md`](./SUPPORT.md)  
> **Fecha de Emisión:** Octubre de 2026 | **Versión:** 1.0 Definitiva  
> **Autor Institucional:** Equipo de Arquitectura de Software — Facultad de Ingeniería de Minas, Geología y Civil — Escuela Profesional de Ingeniería de Sistemas (UNSCH)

---

## 1. Visión Arquitectónica y Principios Rectores

El **Sistema de Gestión de Activos TI** está diseñado para resolver la necesidad crítica de inventariar, ubicar, monitorear y mantener operativos los recursos tecnológicos de los laboratorios de la Universidad Nacional de San Cristóbal de Huamanga (iniciando por los laboratorios de cómputo de Ingeniería de Sistemas: LA18, LA19, LA20, LA30 y LA54).

### Principios Fundamentales del Diseño:
1. **Dominio Jerárquico Inquebrantable:** Toda entidad y permiso se rige por la estructura oficial:  
   $$\text{UNSCH} \longrightarrow \text{Facultad} \longrightarrow \text{Escuela Profesional} \longrightarrow \text{Laboratorio} \longrightarrow \text{Activo TI}$$
2. **Microservicios Moderados (Evitar la Trampa de la Fragmentación):** En lugar de crear decenas de nano-servicios inmanejables, el sistema se divide en **tres unidades de negocio desplegables y acotadas**, compartiendo un monorepo TypeScript:
   * **Servicio A (`api-activos`):** Identidad, jerarquía institucional, inventario y códigos QR.
   * **Servicio B (`api-mantenimiento`):** Incidencias, máquina de estados, diagnósticos y mantenimientos.
   * **Servicio C (`api-reportes`):** Dashboard analítico, agregaciones, caché Redis y exportaciones masivas.
3. **Local-First & Cloud-Ready (Supervivencia Garantizada):** El sistema debe ser 100% funcional y demostrable en entornos locales sin costo (Docker Compose y Kubernetes k3d), preparado para migrar a nubes públicas (Cloudflare, Supabase, Google Cloud, AWS o infraestructura propia de la OTI-UNSCH) sin reescribir una sola línea de código.

---

## 2. Vistas Arquitectónicas C4 (Modelo Fijo)

### 2.1 C4 Nivel 1: Diagrama de Contexto del Sistema

Describe la interacción del sistema con los usuarios institucionales y sistemas perimetrales.

```mermaid
flowchart TB
  subgraph Usuarios["Usuarios Institucionales"]
    Admin["Administrador General (OTI)"]
    RespLab["Responsable de Laboratorio (Docente/Custodio)"]
    Tecnico["Técnico de Soporte TI"]
    Publico["Comunidad Universitaria / Alumnos (Escaneo QR)"]
  end

  subgraph SistemaCentral["Sistema de Gestión de Activos TI (SGL-UNSCH)"]
    App["Plataforma Integral de Activos y Mantenimiento"]
  end

  subgraph Externos["Servicios Perimetrales y Almacenamiento"]
    Storage["Almacenamiento de Evidencias (S3 / Supabase Storage)"]
    SMTP["Servidor de Correo Institucional (Notificaciones)"]
    CloudflareDNS["Cloudflare Edge (WAF, SSL y Tunnels)"]
  end

  Admin -->|Administra jerarquía, usuarios y políticas| App
  RespLab -->|Registra activos, reporta fallas y aprueba traslados| App
  Tecnico -->|Diagnostica, repara y atiende incidencias| App
  Publico -->|Escanea QR físico y consulta estado básico / reporta| App

  App -->|Sube y genera URLs firmadas de fotografías| Storage
  App -->|Despacha correos de avisos y alertas| SMTP
  CloudflareDNS -->|Protege tráfico HTTPS y enruta peticiones| App
```

---

### 2.2 C4 Nivel 2: Diagrama de Contenedores

Detalla las tecnologías concretas, protocolos de red, bases de datos y colas que componen la solución.

```mermaid
flowchart TB
  subgraph Clientes["Capa de Presentación"]
    Browser["Next.js 15 Web App<br/>(React 19, TypeScript, Tailwind, PrimeReact 10)"]
    MobileScanner["Vista Móvil QR (PWA / Responsive 360px)"]
  end

  subgraph IngressLayer["Capa de Borde y Enrutamiento"]
    TraefikIngress["Cloudflare Tunnel / Ingress NGINX<br/>(Terminación TLS, Rate Limiting)"]
  end

  subgraph BackendServices["Capa de Servicios de Aplicación (NestJS)"]
    API_Activos["<b>api-activos</b> (Servicio A)<br/>Identidad, Jerarquía, CRUD Activos, QR<br/>REST / OpenAPI"]
    API_Mantenimiento["<b>api-mantenimiento</b> (Servicio B)<br/>Incidencias, Flujos de Falla, Mantenimientos<br/>REST / OpenAPI"]
    API_Reportes["<b>api-reportes</b> (Servicio C)<br/>Dashboard, Estadísticas, Exportación CSV/Excel<br/>REST / OpenAPI"]
    Worker["<b>worker-eventos</b> (Consumer NestJS)<br/>Procesamiento Asíncrono de Reportes y Mails"]
  end

  subgraph Persistencia["Capa de Persistencia y Caché"]
    Postgres[(<b>PostgreSQL 16</b><br/>Esquemas Lógicos Aislados<br/>Índices B-Tree/GIN, pgvector)]
    Redis[(<b>Redis 7</b><br/>Cache-Aside, Idempotency Keys,<br/>Sesiones y Throttling)]
    RabbitMQ[<<b>RabbitMQ 3.13</b><br/>Message Broker (Exchanges, Queues, DLQ)>]
  end

  subgraph Almacenamiento["Capa de Archivos"]
    MinIO["S3 Storage / Supabase Storage<br/>(Fotos de fallas, PDF de Actas)"]
  end

  subgraph Telemetria["Observabilidad"]
    Prometheus["Prometheus (Métricas)"]
    Grafana["Grafana (Dashboards SLA, p95, Errores)"]
  end

  Browser -->|HTTPS / REST| TraefikIngress
  MobileScanner -->|HTTPS / QR Público| TraefikIngress

  TraefikIngress -->|/api/v1/activos, /auth| API_Activos
  TraefikIngress -->|/api/v1/incidencias, /mantenimientos| API_Mantenimiento
  TraefikIngress -->|/api/v1/dashboard, /reportes| API_Reportes

  API_Activos -->|Lectura / Escritura| Postgres
  API_Activos -->|Cache Catálogos / Sesiones| Redis

  API_Mantenimiento -->|Lectura / Escritura Transaccional| Postgres
  API_Mantenimiento -->|Publica Eventos (Outbox)| RabbitMQ
  API_Mantenimiento -->|Metadatos de Evidencias| MinIO

  RabbitMQ -->|Consume incidencias y alertas| Worker
  Worker -->|Genera proyecciones y reportes pesados| Postgres
  Worker -->|Invalida cachés afectadas| Redis

  API_Reportes -->|Lecturas Cacheadas| Redis
  API_Reportes -->|Queries Analíticas con Índices| Postgres

  API_Activos -.->|Health & Metrics| Prometheus
  API_Mantenimiento -.->|Health & Metrics| Prometheus
  API_Reportes -.->|Health & Metrics| Prometheus
  Prometheus --> Grafana
```

---

### 2.3 C4 Nivel 3: Diagrama de Componentes Internos del Backend

Estructura modular interna compartida por cada servicio NestJS siguiendo **Clean Architecture**:

```mermaid
flowchart LR
  subgraph ComponentesNestJS["Arquitectura Interna del Servicio"]
    direction TB
    Ctrl[REST Controller & OpenAPI Specs]
    Guards[AuthGuard JWT + RolesGuard RBAC/ABAC]
    Interceptors[AuditInterceptor + IdempotencyInterceptor]
    DTO[DTOs de Entrada + Validaciones Zod/Class-Validator]
    UseCase[Casos de Uso / Servicio de Aplicación]
    DomainModel[Entidades de Dominio + Reglas de Negocio]
    Repo[Repositorio de Datos / TypeORM o Prisma]
    Outbox[Outbox Publisher (Transaccional)]
  end

  Ctrl --> Guards
  Guards --> Interceptors
  Interceptors --> DTO
  DTO --> UseCase
  UseCase --> DomainModel
  UseCase --> Repo
  UseCase --> Outbox
```

---

## 3. ¿Cómo Sobrevivirá el Proyecto? (Resiliencia, Costos y Continuidad)

En las universidades públicas peruanas como la UNSCH, los proyectos informáticos suelen fracasar o ser abandonados por tres causas típicas:
1. **Facturas cloud impagables:** Depender de arquitecturas complejas de AWS/Azure con costos fijos de cientos de dólares al mes.
2. **Pérdida de datos por caídas de red o fallos de hardware local.**
3. **Pérdida de trazabilidad o corrupción por escrituras concurrentes.**

A continuación se detalla la **Estrategia Integral de Supervivencia Operativa**:

---

### 3.1 Supervivencia Presupuestal: Costo Cero ($0) a Bajo Costo Extremo

El sistema no requiere tarjetas de crédito institucionales ni cuotas cloud obligatorias para su funcionamiento continuo:

| Componente | Opción $0 (Local / Laboratorio) | Opción Producción UNSCH ($0 a Bajo Costo) | Estrategia de Mitigación de Costo |
| :--- | :--- | :--- | :--- |
| **Cómputo** | Servidor de torre o PC reutilizada en el Laboratorio LA18 con Docker Compose / k3d. | Servidor institucional en la OTI o VPS económico (ej. Hetzner / Contabo / DigitalOcean a ~$5-10/mes). | Los microservicios NestJS consumen menos de 150 MB de RAM cada uno; caben holgadamente en 2 GB de RAM total. |
| **Base de Datos** | PostgreSQL 16 nativo en contenedor Docker local con volumen persistente mapeado a disco físico. | Instancia local institucional respaldada o Supabase Free Tier / Neon Serverless (500 MB gratis). | Una base de datos de 20 facultades, 100 laboratorios y 2,000 activos ocupa menos de **45 MB** de almacenamiento tras un año. |
| **Mensajería** | RabbitMQ local con disco montado. | RabbitMQ en servidor institucional o CloudAMQP Free Tier (Lemur: 1 millón de mensajes/mes gratis). | El volumen estimado de incidencias es de ~50 a 100 al mes; la cuota gratuita sobra por órdenes de magnitud. |
| **Caché** | Redis 7 en contenedor local. | Redis local institucional o Upstash Serverless Redis (10,000 peticiones diarias gratis). | Usado como acelerador; si se apaga, la base de datos asume el tráfico sin romperse. |
| **Exposición y SSL** | Red interna LAN (`192.168.x.x`) para los laboratorios. | **Cloudflare Tunnel (gratuito):** Permite exponer el sistema con HTTPS y dominio oficial sin abrir puertos en el router del pabellón ni tener IP pública fija. | Elimina la necesidad de pagar IPs públicas estáticas o balanceadores caros en AWS ($25/mes cada ALB). |
| **Archivos / Fotos** | MinIO local en contenedor Docker. | Supabase Storage (1 GB gratis) o Cloudflare R2 (10 GB gratis y $0 por transferencia saliente). | No se gasta en cuotas de egress ni tráfico de red. |

> [!TIP]
> **Presupuesto Total Mensual Estimado:** **$0.00 USD** utilizando la infraestructura física de los laboratorios o un máximo de **$6 a $10 USD/mes** si se aloja en un VPS dedicado para toda la universidad.

---

### 3.2 Resiliencia ante Fallas de Red y Desconexiones

1. **Patrón Transaccional Outbox (Cero Pérdida de Eventos):**
   * Cuando un técnico resuelve una incidencia, la API **no** publica directamente a RabbitMQ dentro de la transacción HTTP. En su lugar, escribe el evento en la tabla `outbox_eventos` dentro de la misma transacción atómica de PostgreSQL.
   * Un proceso de fondo lee la tabla y despacha a RabbitMQ. Si el broker de mensajería se reinicia o cae la red, el evento sigue seguro en la base de datos y se reintenta automáticamente con retroceso exponencial.
2. **Idempotencia contra el "Doble Clic" (`RF-038`):**
   * En ambientes con Wi-Fi inestable, los docentes suelen presionar "Guardar" varias veces al no ver respuesta inmediata.
   * Con la cabecera `Idempotency-Key: <UUID>`, el servidor intercepta las solicitudes repetidas en Redis y retorna el mismo resultado anterior, impidiendo duplicar computadoras o tickets de falla.
3. **Degradación Elegante con Redis (Cache-Aside):**
   * Si Redis deja de responder o se satura su memoria, el código captura la excepción, registra un aviso y **consulta directamente a PostgreSQL**. El sistema nunca se detiene por una caída de la memoria caché.
4. **Dead Letter Queue (DLQ) en Mensajería:**
   * Mensajes de correo o cálculo de reportes que fallen más de 3 veces consecutivas no bloquean la cola general: se mueven automáticamente a una cola de error (`incidencias.dlq`) con su traza de error para inspección posterior.

---

### 3.3 Consistencia de Datos y Control de Concurrencia (`RF-039`)

Para evitar que dos técnicos modifiquen el diagnóstico o estado de la misma máquina simultáneamente sobreescribiendo datos ajenos, se aplica **Bloqueo Optimista**:

$$\text{Sentencia SQL:} \quad \texttt{UPDATE activos SET estado = :nuevo, version = version + 1 WHERE id = :id AND version = :versionEnviada;}$$

* Si las filas afectadas son `0`, significa que otro usuario modificó el registro milisegundos antes.
* La API responde de inmediato con **`HTTP 409 Conflict`** y el frontend en Next.js muestra un aviso: *«Los datos de este equipo fueron actualizados por otro usuario. Se recargará la información más reciente»*.

---

### 3.4 Plan de Recuperación ante Desastres (Disaster Recovery Plan - DRP)

* **RPO (Punto Objetivo de Recuperación):** Máximo 1 hora de información.
* **RTO (Tiempo Objetivo de Recuperación):** Menos de 30 minutos para tener el sistema 100% operativo tras pérdida total del servidor.

```mermaid
flowchart LR
  Cron[Cron Diario 02:00 AM] --> Dump[pg_dump comprimido con zstd]
  Dump --> Encrypt[Cifrado AES-256]
  Encrypt --> LocalStorage[Disco Secundario / NAS Local]
  Encrypt --> CloudBackup[Backup Remoto Cifrado (Cloudflare R2 / Google Drive)]
  
  TestScript[Script Semanal de Prueba] --> RestoreTest[Restauración en BD efímera Docker]
  RestoreTest --> HealthVerification[Validar conteo de tablas y consistencia]
```

1. **Backups Automatizados Diarios:**
   * Script en cron que ejecuta `pg_dump -Fc` con compresión `zstd` a las 02:00 AM.
   * Política de retención (GFS): 7 copias diarias, 4 semanales y 12 mensuales.
2. **Prueba de Restauración Verificada:**
   * Un backup no verificado no es un backup. Se incluye un script que restaura automáticamente la copia en un contenedor de prueba y ejecuta un query de verificación (`SELECT count(*) FROM activos`).

---

## 4. Implementación Técnica Detallada

### 4.1 Persistencia: Arquitectura de Base de Datos en PostgreSQL 16

Para garantizar el desacoplamiento entre microservicios sin la complejidad ni el costo de gestionar tres bases de datos físicas separadas, se implementa **aislamiento por esquemas lógicos** en una única base de datos relacional:

```
sgl_activos_db (Database)
├── auth_schema          --> usuarios, roles_asignados, sesiones
├── activos_schema       --> facultades, escuelas, laboratorios, activos, categorias
├── mantenimiento_schema --> incidencias, diagnósticos, mantenimientos, repuestos, evidencias
└── auditoria_schema     --> auditoria_logs (append-only), outbox_eventos
```

#### Optimizaciones e Índices Obligatorios (`RNF-017`):
* **Índice B-Tree Compuesto:** `CREATE INDEX idx_activos_lab_estado ON activos_schema.activos(laboratorio_id, estado);` (acelera los filtros del dashboard).
* **Índice B-Tree en Serie:** `CREATE UNIQUE INDEX idx_activos_serie ON activos_schema.activos(serie) WHERE serie IS NOT NULL;`
* **Índice Trigram GIN (Búsqueda Rápida):**  
  `CREATE EXTENSION IF NOT EXISTS pg_trgm;`  
  `CREATE INDEX idx_activos_codigo_trgm ON activos_schema.activos USING gin (codigo gin_trgm_ops);` (permite búsquedas instantáneas mientras el usuario escribe).
* **Campos JSONB:** Especificaciones técnicas de hardware en `activos.especificaciones` indexadas con `GIN` para permitir consultas avanzadas (ej. buscar todas las computadoras con "RAM >= 16GB").

---

### 4.2 Frontend: Arquitectura Next.js 15 + React 19 + PrimeReact

El frontend se construye bajo arquitectura modular orientada a características (**Feature-First**):

```text
frontend/
├── app/                              # Next.js App Router
│   ├── (auth)/login/page.tsx         # Pantalla de acceso
│   ├── (dashboard)/layout.tsx        # Shell institucional (Sidebar, Navbar, ThemeProvider)
│   ├── (dashboard)/page.tsx          # Panel de indicadores en tiempo real
│   ├── (dashboard)/activos/          # Gestión de inventario, filtros y QR
│   ├── (dashboard)/incidencias/      # Mesa de ayuda y seguimiento de fallas
│   ├── (dashboard)/mantenimientos/   # Calendario y órdenes de servicio
│   └── qr/[token]/page.tsx           # Vista pública ultraligera para smartphones (360px)
├── modules/
│   ├── activos/                      # Componentes, hooks y servicios de activos
│   ├── mantenimiento/                # Flujos de estados, evidencias y formularios
│   └── shared/
│       ├── prime/                    # PrimeReact 10.9.9 (Lara Light Blue modificado UNSCH)
│       └── components/               # Bento Box layouts, modales accesibles y badges
└── tailwind.config.ts                # Tokens de color institucionales (Azul UNSCH, Verde)
```

#### Modo Escaneo QR en Smartphones (`RF-047`):
* Ruta pública dedicada `/qr/[token]`.
* Peso del bundle inferior a **80 KB** para carga instantánea sobre redes móviles 3G/4G en el campus de Huamanga.
* Interfaz táctil adaptada para reportar fallas en tres pasos sin requerir credenciales previas.

---

### 4.3 Mensajería y Eventos con RabbitMQ

* **Exchange Principal:** `sgl.activos.events` (Tipo: `topic`, Durable).
* **Tópicos y Ruteo de Mensajes:**

| Routing Key | Evento Emitido | Consumidores |
| :--- | :--- | :--- |
| `incidencia.creada` | Falla registrada en laboratorio | `notificaciones-service`, `dashboard-metrics` |
| `incidencia.asignada` | Técnico designado para atención | `mailer-service` (aviso por correo al técnico) |
| `incidencia.resuelta` | Falla reparada pendiente de validación | `notificaciones-service` (aviso al custodio del lab) |
| `mantenimiento.alerta` | Mantenimiento preventivo por vencer | `dashboard-metrics`, `mailer-service` |

---

## 5. Estrategia de Nubes e Infraestructura Híbrida

Se descarta de forma categórica el uso simultáneo e innecesario de AWS, Azure y GCP para no generar dispersión técnica ni sobrecostos. Se adopta la siguiente **hoja de ruta de despliegue**:

```mermaid
flowchart TD
  Local["<b>Etapa 1: Local / Demostración</b><br/>Docker Compose + Kubernetes k3d<br/>(Cero costo, 100% reproducible en laptop de sustentación)"]
  Campus["<b>Etapa 2: Servidor de Campus UNSCH</b><br/>Servidor físico en OTI / Pabellón de Sistemas<br/>+ Cloudflare Tunnel (HTTPS seguro sin abrir puertos)"]
  Cloud["<b>Etapa 3: Nube Administrada (Evolución)</b><br/>Google Cloud Run o VPS Institucional + Supabase/Neon<br/>(Solo si se cuenta con presupuesto aprobado)"]

  Local -->|Validado en entrega académica| Campus
  Campus -->|Si la demanda supera el campus| Cloud
```

### Justificación por Proveedor:
1. **Cloudflare (El Aliado Clave de la UNSCH):**  
   * Con **Cloudflare Tunnels**, se expone el sistema local hacia un subdominio institucional (ej. `activos.unsch.edu.pe`) de forma segura, con certificado SSL automático y protección contra ataques DDoS, **sin pagar un solo centavo y sin tocar el firewall de la universidad**.
2. **Google Cloud / Cloud Run (Alternativa Serverless Económica):**  
   * Si la universidad requiere nube, se empaquetan los contenedores Docker en **Cloud Run**, aprovechando los 2 millones de peticiones mensuales gratuitas que ofrece Google Cloud Free Tier.
3. **AWS / Azure (Reserva Arquitectónica):**  
   * Quedan documentados en los ADR arquitectónicos como alternativas viables si la universidad cuenta con créditos de educación (AWS Educate / Azure for Students), pero no son obligatorios para la puesta en marcha.

---

## 6. Observabilidad y Métricas de Rendimiento (`RNF-003`, `RNF-005`, `RNF-013`)

Para demostrar científicamente el cumplimiento de los requerimientos no funcionales durante la evaluación:

1. **SLA Nominal de Rendimiento:**
   * El 95% de las solicitudes (`p95`) responde en menos de **2.0 segundos** bajo carga de 50 usuarios virtuales concurrentes (`RNF-003` y `RNF-005`).
   * Tasa de errores HTTP fallidos inferior al **1.0%** (`RNF-004`).
2. **Herramienta de Carga Oficial:**
   * Script de pruebas automatizado con **k6** ejecutando tres perfiles:
     * *Smoke Test:* 5 usuarios virtuales para validar contratos y flujos.
     * *Load Test:* 50 usuarios virtuales sostenidos durante 5 minutos.
     * *Stress Test:* Rampa progresiva hasta 150 usuarios virtuales para identificar el punto de saturación de la base de datos.
3. **Panel de Grafana en Vivo:**
   * Métricas exportadas por `prom-client` en NestJS hacia Prometheus.
   * Dashboard con 4 paneles esenciales:
     * Latencia HTTP (p50, p90, p95, p99).
     * Solicitudes por segundo (RPS) segmentadas por código de estado (2xx, 4xx, 5xx).
     * Tasa de aciertos de caché en Redis (Hit / Miss ratio).
     * Longitud de colas y mensajes pendientes en RabbitMQ.

---

## 7. Estructura Canónica del Repositorio (Monorepo)

```text
sgl-unsch/
├── apps/
│   ├── web/                     # Frontend Next.js 15 (React 19 + PrimeReact)
│   ├── api-activos/             # Microservicio de Identidad, Jerarquía y Activos
│   ├── api-mantenimiento/       # Microservicio de Incidencias y Mantenimientos
│   └── api-reportes/            # Microservicio de Dashboard y Consultas Analíticas
├── packages/
│   ├── contracts/               # DTOs compartidos, interfaces y tipos TypeScript
│   ├── database/                # Migraciones SQL y scripts de semillas (PostgreSQL)
│   └── logger/                  # Utilidad común de logs estructurados con traceId
├── infra/
│   ├── docker/
│   │   ├── docker-compose.yml   # Entorno de desarrollo completo (servicios + BD + colas)
│   │   └── Dockerfile.*         # Imágenes optimizadas multi-stage
│   ├── k8s/                     # Manifiestos para k3d (Deployments, Services, Ingress, Probes)
│   └── cloudflare/              # Configuración de túneles y DNS seguro
├── docs/
│   ├── fase de rfh/
│   │   ├── SUPPORT.md           # Biblia de requerimientos técnicos base
│   │   ├── EVALUACION_DETALLADA_RF_001_040.md # Evaluación y extensiones funcionales
│   │   └── ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md # Este documento de arquitectura
│   └── adr/                     # Architectural Decision Records (ADR-001 a ADR-005)
└── tests/
    └── k6/                      # Scripts de pruebas de carga y estrés
```

---

## 8. Conclusión y Dictamen de Viabilidad

El presente modelo arquitectónico:
* **Cumple al 100%** con los 40 Requisitos Funcionales y 24 Requisitos No Funcionales estipulados en [`docs/fase de rfh/SUPPORT.md`](./SUPPORT.md).
* **Garantiza la supervivencia a largo plazo** del proyecto al eliminar los costos cloud obligatorios, implementar protección transaccional Outbox, Idempotencia, Bloqueo Optimista y un plan de respaldo DRP verificable.
* **Es completamente realizable** dentro del cronograma acelerado, permitiendo una demostración técnica sobresaliente con evidencias físicas, pruebas de carga y métricas en vivo.
