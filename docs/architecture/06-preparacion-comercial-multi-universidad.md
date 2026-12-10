# SGL — Especificación Arquitectónica para Comercialización y Despliegue Multi-Universidad

**Identificador:** SGL-ARC-COM-2026-001  
**Versión:** 1.0.0  
**Fecha:** 25 de octubre de 2026  
**Sistema:** Sistema de Gestión de Laboratorios Universitarios (SGL Enterprise)  
**Propósito:** Definir los estándares de ingeniería necesarios para comercializar, instalar y operar el software en distintas universidades sin bifurcar la base de código.

---

## 1. Filosofía de Producto: De Sistema Dedicado a Plataforma Universitaria

Para que SGL sea comercializable en el sistema universitario (público y privado), la arquitectura debe garantizar que **una misma base de código** pueda operar en diferentes entornos institucionales mediante **configuración declarativa**, respetando los estándares de seguridad, soberanía de datos y marcos normativos (Ley N.º 30220, Ley N.º 29733, DS N.º 016-2024-JUS, Ley N.º 32069 de Contrataciones del Estado, y estándares OWASP ASVS 5.0).

---

## 2. Estrategias de Aislamiento Institucional de Datos (Modelos de Tenancy)

Para la comercialización universitaria se definen dos modelos de despliegue soportados por la arquitectura:

```
MODELO A: Instancia Dedicada (Single-Tenant On-Premise / Private Cloud)
Recomendado para universidades públicas grandes (como UNSCH, UNI, UNMSM) con Data Center propio.
┌─────────────────────────────────┐     ┌─────────────────────────────────┐
│        UNIVERSIDAD A            │     │        UNIVERSIDAD B            │
│  ┌────────────┐ ┌─────────────┐ │     │  ┌────────────┐ ┌─────────────┐ │
│  │  SGL-Web   │ │   SGL-API   │ │     │  │  SGL-Web   │ │   SGL-API   │ │
│  └──────┬─────┘ └──────┬──────┘ │     │  └──────┬─────┘ └──────┬──────┘ │
│         └───────┬──────┘        │     │         └───────┬──────┘        │
│                 ▼               │     │                 ▼               │
│        [ PostgreSQL 16 ]        │     │        [ PostgreSQL 16 ]        │
└─────────────────────────────────┘     └─────────────────────────────────┘

MODELO B: Multi-Tenant Lógico (Shared Database con Row-Level Tenancy)
Recomendado para oferta SaaS a institutos y universidades medianas/pequeñas.
┌────────────────────────────────────────────────────────────────────────┐
│  Contenedor SGL-API con Tenant Context Middleware                      │
│  Identificación de Tenant vía Subdominio o Cabecera (X-Tenant-Id)      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Todas las consultas inyectan:
                                    ▼ WHERE tenant_id = :currentTenantId
┌────────────────────────────────────────────────────────────────────────┐
│  PostgreSQL 16 con Row Level Security (RLS)                            │
└────────────────────────────────────────────────────────────────────────┘
```

* **Fase Actual:** El sistema se entrega en **Modelo A (Instancia Dedicada)** con aislamiento absoluto a nivel de base de datos e infraestructura.
* **Evolución Preparada:** Todas las tablas y contratos prevén la incorporación del identificador de institución (`institucion_id`) para habilitar el **Modelo B (SaaS)** sin reescribir la capa de negocio.

---

## 3. Autenticación y Autorización Flexible (RBAC Dinámico)

1. **Jerarquía Orgánica Parametrizable:**
   * La UNSCH utiliza `Facultades` y `Escuelas`. Otras universidades emplean `Departamentos Académicos`, `Carreras` o `Facultades y Programas`.
   * El módulo `identity` abstrae esta jerarquía mediante unidades organizacionales con tipos configurables (`NIVEL_1: Facultad/Departamento`, `NIVEL_2: Escuela/Carrera`, `NIVEL_3: Laboratorio`).
2. **Federación de Identidad:**
   * Soporte para inicio de sesión local (usuario/contraseña con hash Argon2) y conectores previstos para SSO institucional:
     * Google Workspace for Education (OAuth2 / OIDC).
     * Microsoft 365 / Azure AD.
     * LDAP / Active Directory on-premise.

---

## 4. Auditoría Inmutable y Cumplimiento Normativo

* **Ley N.º 29733 y D.S. N.º 016-2024-JUS (Protección de Datos Personales):**
  * Todo acceso y mutación sobre datos personales sensibles o patrimoniales genera un registro inmutable en `auditoria_eventos`.
  * La consulta pública mediante códigos QR en activos nunca revela nombres de alumnos, DNIs ni costos de adquisición institucionales.
* **Trazabilidad WORM:** La tabla de auditoría en PostgreSQL impide comandos `UPDATE` y `DELETE` mediante políticas de base de datos.

---

## 5. Exportación de Informes y Dossiers Académicos

* **Formatos Obligatorios:** Exportación de inventarios y métricas en **Excel (.xlsx)** y **PDF vectorial** con membrete oficial configurable de la universidad.
* **Acreditación Universitaria (SUNEDU / ICACIT / SINEACE):**
  * Dossier foliado digitalmente con horas de uso de laboratorios por asignatura, tasa de fallas y disponibilidad de equipamiento.

---

## 6. Seguridad de Secretos y Gestión de Entornos

* **Variables de Entorno Seguras:**
  * Prohibición absoluta de credenciales o secretos en el código fuente.
  * Archivo `.env.example` documentado con todas las variables requeridas.
  * En producción, los secretos se inyectan mediante Docker Secrets o gestor de secretos (Vault / AWS Secrets Manager).

---

## 7. Estrategia de Mantenimiento, Backups y Migraciones

1. **Migraciones Continuas sin Caída de Servicio (Zero-Downtime Migrations):**
   * Migraciones hacia adelante en `database/migrations/`.
   * Prohibición de alterar migraciones ya aplicadas.
   * Estrategia *Expand & Contract* para cambios de esquema incompatibles.
2. **Plan de Respaldo y Restauración Probada:**
   * Dump diario automatizado con compresión Zstandard.
   * RTO < 2 horas, RPO < 24 horas.
   * Procedimiento documentado de restauración en entorno de contingencia.

---

## 8. Automatización de Instalación y Despliegue

* **Instalación con un solo comando:**
  ```bash
  # Despliegue institucional con Docker Compose
  docker compose -f infra/docker/docker-compose.yml up -d
  ```
* **Verificación de Salud:** Endpoints `/api/v1/health` (backend) y `/api/health` (frontend) para monitoreo en vivo por la oficina de TI de la universidad cliente.
