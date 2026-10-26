# Acerca de SGL Enterprise 🏛️
**Sistema de Gestión Integral de Laboratorios Universitarios**  
*Plataforma Enterprise de Gestión de Activos TI, Instrumental Científico, Continuidad Operativa y Acreditación Académica.*

---

## 📌 Metadatos del Repositorio (Para la sección "About" de GitHub)

Para configurar la ficha **About** en la barra lateral del repositorio en GitHub:

* **Description (Descripción corta):**  
  > Sistema de Gestión de Laboratorios (SGL) profesional, configurable y comercializable para universidades. Monolito modular con Next.js 15, PrimeReact, Tailwind CSS, NestJS, PostgreSQL 16 y auditoría Ley 29733. Configuración inicial de referencia: UNSCH.
* **Website:** `https://sgl.unsch.edu.pe` *(o portal institucional correspondiente)*
* **Topics / Tags sugeridos:**  
  `universidad` · `gestion-laboratorios` · `patrimonio-mef` · `inventario-ti` · `nextjs-15` · `primereact` · `tailwind-css` · `lucide-react` · `nestjs` · `postgresql` · `pnpm-monorepo` · `white-label` · `sunedu` · `icacit` · `ley-29733` · `ayacucho` · `unsch`

---

## 🌟 1. Resumen Ejecutivo y Misión del Producto

**SGL Enterprise** es una plataforma de software diseñada específicamente para resolver el desafío crítico que enfrentan las universidades públicas y privadas en el Perú y Latinoamérica: **la fragmentación, obsolescencia y falta de trazabilidad en la administración de sus laboratorios de cómputo, ciencias básicas y talleres especializados**.

A diferencia de los ERPs corporativos genéricos o las hojas de cálculo aisladas, SGL está modelado conforme a la **estructura orgánica universitaria**, las directivas de control patrimonial del Estado (MEF) y los estándares de licenciamiento institucional (**SUNEDU**) y acreditación internacional (**ICACIT / ABET**).

### El Problema Universitario
1. **Pérdida de trazabilidad patrimonial:** Dificultad para conciliar inventarios físicos con registros contables (Directiva N.º 0006-2021-EF/54.01).
2. **Inactividad de puestos de trabajo:** Computadoras e instrumentos averiados sin reporte oportuno ni SLAs de mantenimiento, afectando a cientos de estudiantes por semestre.
3. **Falta de evidencia para acreditación:** Recopilación manual y tardía de horas de uso de laboratorio, aforo y hojas de vida de equipos para auditorías de calidad.
4. **Riesgos de bioseguridad y SST:** Falta de control estricto sobre hojas MSDS, reactivos químicos (Kardex/RESPEL) y protocolos de seguridad (Ley N.º 29783).

### La Solución SGL
Una plataforma unificada que digitaliza el ciclo de vida completo: desde la matrícula y asignación de puestos en sala en tiempo real, hasta la mesa de ayuda con OTIC, el control de activos con códigos QR dinámicos y la telemetría analítica para decanos y directores de escuela.

---

## 🏛️ 2. Arquitectura White-Label y Caso Insignia (UNSCH)

SGL fue concebido como un **producto comercializable y desplegable en cualquier universidad** sin requerir reprogramación del núcleo:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       SGL ENTERPRISE — NÚCLEO MODULAR                       │
│      Contratos (@sgl-unsch/contracts) · API (NestJS) · Web (Next.js 15)      │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │
        ┌──────────────────────────────┼──────────────────────────────┐
        ▼                              ▼                              ▼
┌─────────────────────────┐  ┌─────────────────────────┐  ┌─────────────────────────┐
│     Instancia UNSCH     │  │  Instancia Universidad B│  │  Instancia Universidad C│
│ (Referencia Inicial)    │  │ (Ej. Pública Regional)  │  │ (Ej. Privada Acreditada)│
│ • Verde: #00482B        │  │ • Identidad institucional│  │ • Identidad institucional│
│ • Azul: #002855         │  │ • Facultades / Escuelas │  │ • Facultades / Escuelas │
│ • Dorado: #D4AF37       │  │ • Servidores propios    │  │ • Cloud SaaS (RLS)      │
│ • Facultades: 10        │  │ • BD dedicada           │  │ • Aislamiento lógico    │
└─────────────────────────┘  └─────────────────────────┘  └─────────────────────────┘
```

* **Instancia Predeterminada (UNSCH):** Universidad Nacional de San Cristóbal de Huamanga (Ayacucho, Perú). Utiliza la paleta oficial:
  * Primario: Verde Botella Institucional (`#00482B`)
  * Secundario: Azul San Cristóbal (`#002855`)
  * Acento: Dorado Académico (`#D4AF37`)
* **Personalización en Minutos:** Mediante variables de entorno (`NEXT_PUBLIC_INSTITUTION_*`), CSS Custom Properties (`--brand-*`) e inyección dinámica con `InstitutionProvider`, cualquier universidad puede personalizar el nombre, logo, membrete y esquema cromático sin modificar una sola línea de código fuente.

---

## 🛠️ 3. Estándar Tecnológico y Principios de Diseño (ADR-001)

El producto se rige por la decisión arquitectónica formal **[ADR-001](docs/architecture/adr/ADR-001-stack-visual-primereact-tailwind.md)**:

* **Frontend Web (`apps/web`):**
  * **Framework:** Next.js 15 (React 19, TypeScript estricto, App Router).
  * **Componentes UI:** PrimeReact 10.9.9 (Lara Theme adaptado con variables CSS dinámicas).
  * **Estilos y Layouts:** Tailwind CSS para utilitarios, grillas responsivas y diseño adaptable.
  * **Iconografía:** Lucide React (vectorial, consistente y ligera).
  * **Blindaje:** Prohibición estricta de mezclar con Ant Design o librerías incompatibles.
* **Backend API (`apps/api`):**
  * **Framework:** NestJS 10 (Node.js 22 LTS, TypeScript).
  * **Patrón:** Monolito Modular con Clean Architecture y Domain-Driven Design (DDD) pragmático.
  * **Seguridad y Autorización:** Dynamic RBAC por contexto (Facultad / Escuela / Laboratorio).
  * **Documentación:** OpenAPI 3.1 interactiva con Swagger en `/api/docs`.
* **Contratos Compartidos (`packages/contracts`):**
  * DTOs y tipos TypeScript compartidos en tiempo de compilación entre frontend y backend.
* **Persistencia y Concurrencia:**
  * **Base de Datos:** PostgreSQL 16 con claves UUID v4/v7, campos JSONB para instrumental técnico multidisciplinario e índices B-tree/GIN.
  * **Caché y Colas:** Redis 7 para invalidación de sesiones y colas asíncronas.
* **Infraestructura:**
  * Monorepo gestionado por `pnpm workspaces`.
  * Contenedores Docker multi-stage y orquestación con Docker Compose v2.

---

## 📦 4. Los 6 Módulos Troncales (89 Requisitos Funcionales)

El sistema cubre de forma exhaustiva 89 Requisitos Funcionales (`RF-001` al `RF-089`):

| Módulo | Alcance Funcional | Requisitos Clave |
| :--- | :--- | :--- |
| **M1: Identidad, Gobierno y RBAC** | Autenticación institucional, gestión de usuarios, facultades, escuelas y roles dinámicos con auditoría estricta. | `RF-001` al `RF-006`, `RF-051`, `RF-077` |
| **M2: Activos TI e Instrumental** | Inventario integral con QR, conciliación con catálogo MEF, traslados, kardex de reactivos, custodia y gestión de residuos (RESPEL/RAEE). | `RF-007` al `RF-017`, `RF-041`..`043`, `RF-046`..`047`, `RF-049`, `RF-053`, `RF-057`, `RF-060`, `RF-064`..`067`, `RF-069`, `RF-078`, `RF-081`, `RF-086` |
| **M3: Mesa de Ayuda, Mantenimiento y SST** | Tickets de incidentes con OTIC, mantenimiento preventivo/correctivo, protocolos EPP (Ley 29783), hojas MSDS y préstamos seguros. | `RF-018` al `RF-032`, `RF-044`..`045`, `RF-048`, `RF-050`, `RF-059`, `RF-061`, `RF-068`, `RF-071`..`073`, `RF-075`, `RF-080`, `RF-082`, `RF-084` |
| **M4: Analítica, TCO y Acreditación** | Dashboards en tiempo real para decanos, cálculo de Costo Total de Propiedad (TCO), matrices de riesgo, telemetría IoT y reportes para ICACIT/SUNEDU. | `RF-033` al `RF-036`, `RF-056`, `RF-070`, `RF-072`, `RF-074`, `RF-087`..`089` |
| **M5: Integridad del Núcleo y Auditoría** | Pistas de auditoría inmutables (WORM), concurrencia optimista, control de idempotencia y validación de reglas de negocio AC-01 a AC-14. | `RF-037` al `RF-040`, `RF-052` |
| **M6: Prácticas Académicas y Aforo** | Matrícula por puesto de sala, layout 2D interactivo, asistencia por QR, disponibilidad de software (Lab Readiness), Open Lab y turnos de investigación. | `RF-054`..`055`, `RF-058`, `RF-062`..`063`, `RF-076`, `RF-079`, `RF-083`, `RF-085` |

---

## ⚖️ 5. Cumplimiento Normativo y Legal Peruano

SGL Enterprise fue diseñado desde el inicio para cumplir con los marcos regulatorios aplicables a universidades en el Perú:

1. **Ley N.º 29733 y D.S. N.º 016-2024-JUS (Protección de Datos Personales):**
   * Registro inmutable de consentimientos, trazabilidad de accesos (quién, cuándo y desde qué IP consultó datos personales), cifrado en reposo y en tránsito (TLS 1.3).
2. **Ley N.º 30220 (Ley Universitaria):**
   * Artículos referidos a infraestructura, equipamiento adecuado y soporte para la investigación y enseñanza de pregrado y posgrado.
3. **Directiva N.º 0006-2021-EF/54.01 (Gestión de Bienes Muebles Patrimoniales - MEF):**
   * Estructura de código patrimonial único, estados de conservación (Bueno, Regular, Malo, Chatarra) y actas de asignación en uso.
4. **Ley N.º 29783 (Seguridad y Salud en el Trabajo):**
   * Inspecciones periódicas de extintores, señalética, botiquines, duchas de emergencia y entrega de EPPs en laboratorios de alto riesgo.
5. **Criterios de Licenciamiento SUNEDU e Indicadores ICACIT:**
   * Generación automática de ratios de disponibilidad de estaciones de cómputo por estudiante matriculado y licencias de software vigentes.

---

## 🏢 6. Opciones de Despliegue y Comercialización

Para comercializarse a universidades del sistema nacional o privado, SGL ofrece dos modalidades:

* **Modalidad On-Premise Dedicada (Single-Tenant):**
  * Despliegue en centros de datos o servidores propios de la universidad.
  * Total soberanía de datos y compatibilidad con redes internas universitarias.
  * Automatización mediante Docker Compose, scripts de inicialización y respaldos `pg_dump`.
* **Modalidad Cloud SaaS (Multi-Tenant Lógico):**
  * Instancia centralizada con aislamiento estricto de datos mediante **PostgreSQL Row Level Security (RLS)** por `tenant_id`.
  * Reducción de costos de infraestructura y actualizaciones continuas sin fricción.

---

## 👥 7. Liderazgo y Gobernanza del Proyecto

* **Dirección del Proyecto y Arquitectura:**
  * **Eduardo Sebastián Paipay Vega** — Líder de Proyecto / Desarrollador Principal  
  * *Escuela Profesional de Ingeniería de Sistemas — Universidad Nacional de San Cristóbal de Huamanga*  
  * Contacto: [paipayvegabastian@gmail.com](mailto:paipayvegabastian@gmail.com)  
  * GitHub: [@Eduardo-Sebastian-Paipay-Vega](https://github.com/Eduardo-Sebastian-Paipay-Vega)
* **Licencia de Software:** MIT License — Consulta [LICENSE](LICENSE) para detalles legales.
