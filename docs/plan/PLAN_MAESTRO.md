# SGL-UNSCH — Plan Maestro de Arquitectura, Dominio, Rutas y Delimitaciones

**Identificador:** SGL-UNSCH-PM-001
**Versión:** 1.0.0 (modo auditoría · sistema vivo)
**Fecha:** 22 de noviembre de 2026
**Rama / commit auditados:** `dev` @ `ac22547` (árbol de trabajo con cambios sin confirmar)
**Estado:** PROPUESTA — no sustituye la línea base `rf-baseline-v1.0` (pendiente, Gate G1)

> [!IMPORTANT]
> **Este documento no redefine requisitos.** Por directiva de `AGENTS.md` §11.3, `/crear-plan-maestro` opera aquí solo en modo auditoría: consolida y cruza lo que ya existe. Orden de precedencia de las fuentes:
>
> 1. **Fichas RF v2.0** — [`docs/fase de rfh/fichas_rf/`](../fase%20de%20rfh/fichas_rf/) (89 fichas, fuente de nombres, prioridades, módulos y CU).
> 2. **Modelos de estado** — [`docs/requirements/modelos-estado.md`](../requirements/modelos-estado.md) (prevalece sobre cualquier ficha que lo contradiga).
> 3. **Conciliación de conflictos** — [`docs/requirements/conciliacion-conflictos.md`](../requirements/conciliacion-conflictos.md) y [`renumeracion-reglas.md`](../requirements/renumeracion-reglas.md).
> 4. **Planes** — [`PLAN_IMPLEMENTACION_SGL-UNSCH.md`](PLAN_IMPLEMENTACION_SGL-UNSCH.md) y [`PLAN_CIERRE_F1_REQUISITOS.md`](PLAN_CIERRE_F1_REQUISITOS.md).
> 5. **Arquitectura** — [`docs/architecture/`](../architecture/) y ADR-001.
>
> Todo lo que este plan llama «propuesta» (rutas de pantalla, por ejemplo) es una recomendación de diseño, no un requisito, y entra a la línea base solo por control de cambios.

---

## ⚠️ Información faltante para completar la información primaria

Lo que sigue **no se puede deducir del repositorio** y requiere decisión del área usuaria o del líder del proyecto. Las preguntas P-01 a P-09 ya están formuladas en `conciliacion-conflictos.md` §4 y no se repiten; aquí se agregan las que surgen al cruzar documentos con código.

| ID | Pregunta | Por qué bloquea | Evidencia |
|---|---|---|---|
| **PM-01** | ¿Cuál es el catálogo cerrado de roles: los **4** de las fichas (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`) o los **8** del código (`ADMIN_GENERAL_OTIC`, `DECANO_FACULTAD`, `DIRECTOR_ESCUELA`, `RESPONSABLE_LABORATORIO`, `TECNICO_SOPORTE_OTIC`, `DOCENTE_UNSCH`, `ESTUDIANTE_UNSCH`, `CONTROL_PATRIMONIAL`)? | Toda autorización (RF-002, RF-051) y el guard RBAC dependen de esto. Ligada a P-03. | RF-002 §2.1; `packages/contracts/src/identity/index.ts:5`; `database/seeds/01_catalogo_institucional.sql` |
| ~~**PM-02**~~ | **Resuelta (22-nov-2026):** `AGENTS.md` §0–§3 describía el sistema escolar Guamán Poma; se reescribió para SGL. También se alinearon la regla de navegación, `guia-lectura-proyecto`, `CODEX.md`, `GEMINI.md` y `copilot-instructions.md`; después también `sdd_rules.md` y las skills `sdd-authoring` (con su plantilla), `make-rf` y `primereact-guardian`, con sus espejos en `.claude/`. | Solo queda `make-rf/references/ejemplo_rf.md`, conservado como ejemplo de formato (lo usan las pruebas del linter) y marcado como ajeno a SGL. | `AGENTS.md` §0–§3 |
| **PM-03** | ¿Sobre de respuesta `{ success, data, error }` (código actual) o RFC 7807 para errores (F2-10 del plan)? | Contrato visible para el frontend; cambiarlo después rompe clientes. | `packages/contracts/src/common/index.ts:6`; `PLAN_IMPLEMENTACION` F2-10 |
| **PM-04** | ¿El DNI de `usuarios` se guarda en claro, cifrado o con hash? ¿Se necesita en el MVP? | Ley 29733 y D.S. 016-2024-JUS; hoy es `VARCHAR(15) UNIQUE` en claro. | `001_initial_schema.sql`, tabla `usuarios` |
| **PM-05** | ¿Un usuario puede tener el mismo rol en **varios** laboratorios? | La PK de `usuario_roles` es `(usuario_id, rol_id)`: hoy un responsable solo puede tener un laboratorio. | `001_initial_schema.sql`, tabla `usuario_roles` |
| **PM-06** | ¿Qué paleta manda? `README.md` cita verde `#00482B` y azul `#002855`; `AGENTS.md` §3 los declara reemplazados por borgoña `#4F000B`. | Ambigüedad visual para cualquier pantalla nueva. | `README.md` «White-Labeling»; `AGENTS.md` §3; commit `ac22547` |

---

## I. Estado de ramas y contexto del proyecto

| Campo | Valor verificado |
|---|---|
| Sistema | **SGL-UNSCH** — Sistema de Gestión Integral de Laboratorios (activos TI, instrumental, soporte, SST y continuidad académica) |
| Cliente / instancia de referencia | Universidad Nacional de San Cristóbal de Huamanga (UNSCH), OTIC y Unidad de Control Patrimonial |
| Propósito | Trazabilidad patrimonial de bienes de laboratorio, mesa de ayuda y mantenimiento, seguridad de laboratorio y evidencias para licenciamiento SUNEDU / acreditación ICACIT |
| Monorepo | pnpm workspaces: `apps/web` (Next.js 15.5, React 19, PrimeReact 10.9.9 styled + tema `unsch-lara.css`, Tailwind 3.4), `apps/api` (NestJS 10, Node 22), `packages/contracts` (TypeScript) |
| Persistencia | PostgreSQL 16 (`database/migrations/001_initial_schema.sql`, 1 migración), Redis 7 (declarado en `infra/docker/docker-compose.yml`, **sin cliente en la API**) |
| Despliegue objetivo | Docker Compose en servidores OTIC-UNSCH (`infra/docker/`). Sin nube pública, sin Kubernetes en el MVP (C-26, ADR-002 pendiente) |
| Rama de trabajo | `dev`, 14 commits por delante de `origin/main`, 0 por detrás |
| Rama protegida | `main` (prohibido push directo, `AGENTS.md` §4) |
| Ramas extra | `feat/landing-unsch-labs` (local) y 6 PR de Dependabot en `origin` |
| Compilación | `pnpm build` (contracts → api → web): **ver §VIII.4** |
| Fase SDLC | F1 «Cierre de Ingeniería de Requisitos» en curso; Gate G1 abierto. Bloqueantes C-01/02/03/05 cerrados en `8d80f9d`; 25 conflictos restantes en clasificación R/T/N/D |
| Alcance del MVP | 47 RF Esenciales; Release 2 = 35 Deseables; Release 3 = 7 Opcionales (`PLAN_IMPLEMENTACION` §1 y §8, pendiente de acta F1-10) |

---

## II. Matriz maestra de requisitos funcionales (RF-001 a RF-089)

Generada leyendo las 89 fichas (campos *Nombre* del encabezado `#`, *Prioridad*, *Módulo / submódulo* y actor *Principal* de §2.4). La última columna es la **persistencia que existe hoy** en `001_initial_schema.sql`, no la deseada.

| Prioridad | M1 | M2 | M3 | M4 | M5 | M6 | Total |
|---|---|---|---|---|---|---|---|
| Esencial | 7 | 17 | 14 | 4 | 2 | 3 | **47** |
| Deseable | 1 | 11 | 9 | 8 | 2 | 4 | **35** |
| Opcional | 0 | 3 | 1 | 2 | 0 | 1 | **7** |
| **Total** | 8 | 31 | 24 | 14 | 4 | 8 | **89** |

**Módulos según las fichas:** M1 Identidad, Seguridad y Estructura Organizacional · M2 Inventario y Activos TI · M3 Soporte, Mantenimiento, Metrología y SST · M4 Analítica, Reportes y Calidad · M5 Seguridad, Integridad y Observabilidad · M6 Gestión Académica de Laboratorios.

> [!WARNING]
> **Actualización 23-nov-2026:** la matriz se regeneró como **v2.0 desde las fichas** y `scripts/requirements/check-matriz.mjs` la verifica en CI; el resto de esta nota describe la v1.0 retirada.
>
> **La matriz `docs/requirements/matriz-rf-arquitectura.md` v1.0 (25-oct) no coincide con las fichas.** A partir de RF-003 los nombres divergen: por ejemplo, la matriz llama a RF-003 «Gestión de Usuarios y Cuentas» (ficha: *Gestión de Facultades*), a RF-042 «Auditoría y Conciliación Física» (ficha: *Traslado de Activos*), a RF-043 «Alertas de Vencimiento de Garantías» (ficha: *Baja Patrimonial*) y a RF-089 «Certificación Digital de Horas» (ficha: *Telemetría IoT ambiental*). Sus 89 filas marcan `ESTRUCTURA_DEFINIDA`, pero sus rutas y endpoints no existen en el código. **No usarla como fuente** hasta regenerar la v2.0 exigida por Gate G1.

| RF | Nombre (ficha v2.0) | Módulo · submódulo | Prioridad | Actor principal | Persistencia existente |
|:---|:---|:---|:---:|:---|:---|
| **RF-001** | Inicio y Cierre de Sesión Seguro | M1 · Autenticación | Esencial | Personal Institucional | `usuarios`, `usuario_roles` |
| **RF-002** | Gestión y Control de Roles y Ámbitos de Autorización | M1 · Control de Acceso | Esencial | Usuario Autenticado | `roles`, `usuario_roles` |
| **RF-003** | Gestión de Facultades Universitarias | M1 · Facultades | Esencial | Administrador General | `facultades` |
| **RF-004** | Gestión de Escuelas Profesionales | M1 · Escuelas | Esencial | Administrador General | `escuelas` |
| **RF-005** | Gestión de Laboratorios de Cómputo y Especialidad | M1 · Laboratorios | Esencial | Administrador General | `laboratorios` |
| **RF-006** | Asignación y Desvinculación de Responsables de Laboratorio | M1 · Custodia | Esencial | Administrador General | `usuario_roles` (ámbito lab) |
| **RF-007** | Registro Individual de Activos TI | M2 · Altas | Esencial | Responsable de Laboratorio | `activos` |
| **RF-008** | Identificador Técnico Único (UUID) | M2 · Identidad | Esencial | Motor de Base de Datos / Backend | `activos.id` |
| **RF-009** | Formateo y Generación de Código Institucional Legible Estable | M2 · Codificación | Esencial | Responsable de Laboratorio | `activos.codigo_patrimonial_unsch` |
| **RF-010** | Generación y Renderizado de Código QR para Ficha Digital | M2 · Identificación Óptica | Esencial | Responsable de Laboratorio | `activos` (sin columna QR) |
| **RF-011** | Clasificación Taxonómica por Categorías de Activo TI | M2 · Catálogos | Esencial | Responsable de Laboratorio | `activos.categoria` |
| **RF-012** | Registro de Características Técnicas y Hardware en Formato Estructurado | M2 · Ficha Técnica | Esencial | Responsable de Laboratorio | `activos.especificaciones_tecnicas` |
| **RF-013** | Gestión de Ubicación Física y Posicionamiento Topológico | M2 · Localización | Esencial | Responsable de Laboratorio | `activos.laboratorio_id`, `puesto_id` |
| **RF-014** | Gestión de Estados Operativos y Patrimoniales del Activo | M2 · Estados de Activo | Esencial | Responsable de Laboratorio | `activos` (faltan `disponibilidad`, custodio) |
| **RF-015** | Consulta Detallada de Ficha Técnica y Estado | M2 · Consulta | Esencial | Personal Autenticado | `activos` |
| **RF-016** | Motor de Búsqueda Multicriterio de Inventario | M2 · Búsqueda | Esencial | Personal Autenticado | `activos` |
| **RF-017** | Filtrado Avanzado y Segmentación Jerárquica de Inventario | M2 · Filtrado | Esencial | Personal Autenticado | `activos` |
| **RF-018** | Registro de Incidencias Técnicas sobre Activos | M3 · Incidencias | Esencial | Usuario Reportante | `tickets_incidencia` |
| **RF-019** | Categorización Técnica de la Incidencia | M3 · Clasificación | Esencial | Usuario Reportante | `tickets_incidencia` |
| **RF-020** | Carga y Adjuntos de Evidencias Digitales | M3 · Evidencias | Deseable | Personal Técnico / Docente | `tickets_incidencia.evidencia_fotografica_url` |
| **RF-021** | Generación de Código Único de Ticket de Incidencia | M3 · Numeración | Esencial | Servicio de Incidencias | `tickets_incidencia.codigo_ticket` |
| **RF-022** | Determinación Automática de Prioridad Operativa (Triaje) | M3 · Triaje | Esencial | Motor de Triaje (Sistema) | `tickets_incidencia.prioridad` |
| **RF-023** | Asignación y Reasignación de Incidencias a Personal Técnico | M3 · Asignación | Esencial | Responsable de Laboratorio | `tickets_incidencia.tecnico_asignado_id` |
| **RF-024** | Registro de Diagnóstico Técnico Preliminar y Estimación | M3 · Diagnóstico | Esencial | Técnico Asignado | `tickets_incidencia` (sin tabla de diagnóstico) |
| **RF-025** | Ejecución y Registro de Mantenimiento Correctivo | M3 · Mantenimiento Correctivo | Esencial | Técnico de Soporte Asignado | — *(sin tabla)* |
| **RF-026** | Programación y Calendario de Mantenimientos Preventivos | M3 · Preventivo | Esencial | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-027** | Cálculo Automático del Próximo Mantenimiento | M3 · Preventivo | Deseable | Sistema de Gestión de Activos | — *(sin tabla)* |
| **RF-028** | Alertas Visuales de Mantenimientos Vencidos y Próximos | M3 · Alertas | Deseable | Worker de Monitoreo | — *(sin tabla)* |
| **RF-029** | Registro de Repuestos y Componentes en Mantenimiento | M3 · Repuestos | Opcional | Técnico Asignado | — *(sin tabla)* |
| **RF-030** | Máquina de Estados Finita de Incidencias | M3 · Gobernanza de Incidencias | Esencial | Técnico de Soporte | `tickets_incidencia.estado` |
| **RF-031** | Historial Técnico Auditable del Activo (Timeline) | M4 · Trazabilidad | Esencial | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-032** | Detección Automática de Fallas Recurrentes y Obsolescencia | M4 · Diagnóstico | Opcional | Motor Analítico | — *(sin tabla)* |
| **RF-033** | Dashboard Operativo en Tiempo Real por Laboratorio | M4 · Dashboard | Esencial | Personal Autenticado | — *(sin tabla)* |
| **RF-034** | Generación de Reportes Estructurados de Inventario e Incidencias | M4 · Reportabilidad | Deseable | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-035** | Exportación Tabular a Formatos Estándar (CSV / XLSX) | M4 · Exportación | Deseable | Personal Autenticado | — *(sin tabla)* |
| **RF-036** | Actualización del Dashboard en Tiempo Real | M4 · Tiempo Real | Deseable | Navegador Web del Usuario | — *(sin tabla)* |
| **RF-037** | Pistas de Auditoría Inmutables de Operaciones Críticas | M5 · Auditoría | Esencial | Interceptador de Auditoría | `auditoria_eventos` |
| **RF-038** | Garantía de Idempotencia en Operaciones Sensibles | M5 · Resiliencia | Deseable | Cliente HTTP / Navegador | — *(sin tabla)* |
| **RF-039** | Control de Concurrencia Optimista en Entidades Mutables | M5 · Consistencia | Deseable | Usuario Concurrente | `activos.version_registro` |
| **RF-040** | Sondas de Salud de los Servicios (Health Checks) | M5 · Monitoreo | Esencial | Balanceador de Carga / Orquestador K8s | — *(sin tabla)* |
| **RF-041** | Carga Masiva Atómica Prevalidada de Activos (CSV / Excel) | M2 · Carga Masiva | Esencial | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-042** | Traslado de Activos entre Laboratorios con Transferencia de Custodia | M2 · Movimientos | Deseable | Responsable de Origen (RESPONSABLE_LAB) | — *(sin tabla)* |
| **RF-043** | Gestión de Baja Patrimonial en Tres Etapas | M2 · Bajas | Deseable | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-044** | Notificaciones Multicanal Asíncronas de Eventos de Soporte | M3 · Notificaciones | Deseable | Worker de Mensajería | — *(sin tabla)* |
| **RF-045** | Conformidad y Validación de Cierre por el Responsable | M3 · Calidad | Deseable | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-046** | Estandarización de Catálogos Maestros de Hardware | M2 · Catálogos | Deseable | Operador de Inventario | — *(sin tabla)* |
| **RF-047** | Ficha Pública Segura vía QR (Escaneo Móvil) | M2 · Acceso Ciudadano | Esencial | Estudiante o Visitante sin Sesión | — *(sin tabla)* |
| **RF-048** | Control de Préstamos Temporales de Equipamiento | M2 · Préstamos | Opcional | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-049** | Conteo Físico y Conciliación de Inventario por Laboratorio | M2 · Conciliación Física | Deseable | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-050** | Ejecución y Validación de Mantenimiento Preventivo | M3 · Ejecución Preventiva | Esencial | Técnico de Soporte | — *(sin tabla)* |
| **RF-051** | Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario | M1 · Administración de Usuarios | Esencial | Administrador General | `usuarios`, `usuario_roles` |
| **RF-052** | Auditoría Automatizada de Consistencia Operacional en Solo Lectura | M4 · Consistencia de Datos | Deseable | Administrador General | — *(sin tabla)* |
| **RF-053** | Agrupación Lógica de Activos por Estación de Trabajo | M2 · Estaciones de Trabajo | Opcional | Responsable de Laboratorio | `puestos_trabajo` |
| **RF-054** | Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio | M6 · Matrícula y Puestos | Esencial | Docente / Jefe de Práctica | — *(sin tabla)* |
| **RF-055** | Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios | M6 · Asistencia y Bitácora | Esencial | Docente de Asignatura | — *(sin tabla)* |
| **RF-056** | Ingesta Automática de Información Técnica y Telemetría por Computadora | M2 · Telemetría | Esencial | Agente Cliente de Telemetría | — *(sin tabla)* |
| **RF-057** | Gestión Granular de Componentes Internos y Periféricos por Computadora | M2 · Desglose de Componentes | Deseable | Técnico de Laboratorio | — *(sin tabla)* |
| **RF-058** | Visualizador Interactivo 2D de Mapas y Distribución Espacial de Laboratorios | M4 · Layouts Interactivos | Esencial | Responsable de Laboratorio | `puestos_trabajo.coordenada_*_2d` |
| **RF-059** | Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico | M3 · Reportes Guiados | Esencial | Estudiante o Docente Reportante | — *(sin tabla)* |
| **RF-060** | Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios | M2 · Generalización Multidisciplinaria | Esencial | Administrador General | — *(sin tabla)* |
| **RF-061** | Protocolos de Calibración, Metrología y Mantenimiento de Instrumentos Especializados | M3 · Metrología | Deseable | Responsable Técnico de Metrología | — *(sin tabla)* |
| **RF-062** | Calendario y Reservas de Laboratorios, Equipos e Instrumentos | M6 · Calendario y Reservas | Deseable | Docente / Investigador | — *(sin tabla)* |
| **RF-063** | Verificación de Disponibilidad Previa a Prácticas Académicas | M6 · Preparación Académica | Deseable | Sistema (Proceso Automatizado) / Docente | — *(sin tabla)* |
| **RF-064** | Pasaporte Digital Integral de Activos con Historial Multidimensional | M2 · Pasaporte Digital | Deseable | Técnico de Soporte / Responsable de Laboratorio | — *(sin tabla)* |
| **RF-065** | Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas | M2 · Operación sin Conexión | Deseable | Inventariador / Técnico de Soporte | — *(sin tabla)* |
| **RF-066** | Gestión de Garantías, Proveedores y Contratos de Mantenimiento | M2 · Garantías y Proveedores | Deseable | Responsable de Patrimonio / Administrador | — *(sin tabla)* |
| **RF-067** | Gestión de Licencias de Software y Matriz de Compatibilidad | M2 · Licencias de Software | Deseable | Administrador de Sistemas / Técnico de Soporte | — *(sin tabla)* |
| **RF-068** | Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles | M3 · Repuestos e Insumos | Deseable | Encargado de Almacén / Técnico de Soporte | — *(sin tabla)* |
| **RF-069** | Reconciliación Patrimonial Institucional bajo Directiva MEF | M2 · Reconciliación Patrimonial | Esencial | Responsable de Patrimonio / Auditor Institucional | — *(sin tabla)* |
| **RF-070** | Análisis de Costo Total de Propiedad y Planificación de Bajas | M4 · Economía del Activo | Deseable | Director de Escuela / Responsable de Laboratorio | — *(sin tabla)* |
| **RF-071** | Matriz de Gestión de Riesgos e Impacto Académico de Fallas | M4 · Gestión de Riesgos | Deseable | Responsable de Soporte / Técnico de Mantenimiento | — *(sin tabla)* |
| **RF-072** | Detección Explicable de Anomalías Técnicas en Telemetría | M4 · Detección de Anomalías | Opcional | Sistema (Proceso Automatizado) / Técnico de Soporte | — *(sin tabla)* |
| **RF-073** | Base de Conocimientos Técnicos y Autoservicio de Diagnóstico | M3 · Base de Conocimientos | Deseable | Técnico de Soporte / Docente | — *(sin tabla)* |
| **RF-074** | Gestión de Configuraciones y Dependencias Topológicas entre Activos | M2 · Topología de Activos | Opcional | Administrador de Redes e Infraestructura | — *(sin tabla)* |
| **RF-075** | Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025 | M3 · Trazabilidad Metrológica | Deseable | Responsable de Metrología y Calidad | — *(sin tabla)* |
| **RF-076** | Motor de Planificación de Alternativas ante Indisponibilidad Crítica | M6 · Contingencias Académicas | Opcional | Director de Escuela / Docente | — *(sin tabla)* |
| **RF-077** | Interoperabilidad e Ingesta con Sistemas Institucionales | M1 · Interoperabilidad | Deseable | Proceso Automatizado Institucional / Administrador de TI | — *(sin tabla)* |
| **RF-078** | Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio | M2 · Consumibles e Insumos | Esencial | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-079** | Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica | M6 · Despacho de Materiales | Esencial | Docente Responsable de Asignatura | — *(sin tabla)* |
| **RF-080** | Consultar hojas de seguridad MSDS y exigir equipos de protección personal por práctica | M3 · Seguridad Ocupacional (SST) | Esencial | Docente y Responsable de Laboratorio | — *(sin tabla)* |
| **RF-081** | Registrar la trazabilidad y disposición final de residuos peligrosos RESPEL y RAEE | M2 · Gestión Ambiental | Deseable | Responsable de Laboratorio | — *(sin tabla)* |
| **RF-082** | Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios | M3 · Mantenimiento SST | Esencial | Técnico de Mantenimiento de SST | — *(sin tabla)* |
| **RF-083** | Consultar estaciones disponibles y gestionar turnos libres para estudiantes en modalidad Open Lab | M6 · Portal Estudiante | Deseable | Estudiante Universitario | — *(sin tabla)* |
| **RF-084** | Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital | M3 · Préstamos de Instrumental | Esencial | Técnico de Laboratorio | — *(sin tabla)* |
| **RF-085** | Registrar la bitácora de uso y corridas experimentales en equipamiento de alta gama | M6 · Investigación | Deseable | Investigador o Tesista Autorizado | — *(sin tabla)* |
| **RF-086** | Gestionar la cadena de custodia y trazabilidad de muestras de ensayo en laboratorios | M2 · Ensayos y Muestras | Deseable | Analista de Laboratorio | — *(sin tabla)* |
| **RF-087** | Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU | M4 · Acreditación y Calidad | Esencial | Comité de Calidad y Acreditación de Escuela | — *(sin tabla)* |
| **RF-088** | Aplicar encuestas de calidad, orden y satisfacción de infraestructura post-práctica | M4 · Calidad de Servicio | Deseable | Docente y Delegado Estudiantil | — *(sin tabla)* |
| **RF-089** | Monitorear condiciones ambientales críticas y telemetría de sensores IoT en laboratorios | M4 · Smart Lab IoT | Deseable | Sistema Automatizado IoT / Sensor | — *(sin tabla)* |

---

## III. Matriz maestra de casos de uso

Mapeo 1:1: cada ficha declara exactamente un caso de uso en su campo *Caso de uso*. La frecuencia de ejecución **no está en las fichas**; se omite en vez de inventarla (completarla en los SDD de F3).

> [!NOTE]
> **Prefijos de CU inconsistentes.** El mismo dominio usa varios prefijos: mantenimiento `CU-MAN` y `CU-MNT`; analítica `CU-ANL`, `CU-ANA` y `CU-REP`; soporte `CU-SOP`; inventario `CU-ACT` y `CU-INV`. No hay colisiones de identificador, pero conviene un catálogo único de prefijos antes de redactar los SDD. Además, los enlaces de las fichas apuntan a `EVALUACION_DETALLADA_RF_001_040.md`, que solo cubre RF-001 a RF-040.

| ID caso de uso | RF | Título oficial | Actor responsable | Prioridad |
|:---|:---:|:---|:---|:---:|
| **CU-AUT-01** | RF-001 | Inicio y Cierre de Sesión Seguro | Personal Institucional | Esencial |
| **CU-AUT-02** | RF-002 | Gestión y Control de Roles y Ámbitos de Autorización | Usuario Autenticado | Esencial |
| **CU-ORG-03** | RF-003 | Gestión de Facultades Universitarias | Administrador General | Esencial |
| **CU-ORG-04** | RF-004 | Gestión de Escuelas Profesionales | Administrador General | Esencial |
| **CU-ORG-05** | RF-005 | Gestión de Laboratorios de Cómputo y Especialidad | Administrador General | Esencial |
| **CU-ORG-06** | RF-006 | Asignación y Desvinculación de Responsables de Laboratorio | Administrador General | Esencial |
| **CU-ACT-07** | RF-007 | Registro Individual de Activos TI | Responsable de Laboratorio | Esencial |
| **CU-ACT-08** | RF-008 | Identificador Técnico Único (UUID) | Motor de Base de Datos / Backend | Esencial |
| **CU-ACT-09** | RF-009 | Formateo y Generación de Código Institucional Legible Estable | Responsable de Laboratorio | Esencial |
| **CU-ACT-10** | RF-010 | Generación y Renderizado de Código QR para Ficha Digital | Responsable de Laboratorio | Esencial |
| **CU-ACT-11** | RF-011 | Clasificación Taxonómica por Categorías de Activo TI | Responsable de Laboratorio | Esencial |
| **CU-ACT-12** | RF-012 | Registro de Características Técnicas y Hardware en Formato Estructurado | Responsable de Laboratorio | Esencial |
| **CU-ACT-13** | RF-013 | Gestión de Ubicación Física y Posicionamiento Topológico | Responsable de Laboratorio | Esencial |
| **CU-ACT-14** | RF-014 | Gestión de Estados Operativos y Patrimoniales del Activo | Responsable de Laboratorio | Esencial |
| **CU-ACT-15** | RF-015 | Consulta Detallada de Ficha Técnica y Estado | Personal Autenticado | Esencial |
| **CU-ACT-16** | RF-016 | Motor de Búsqueda Multicriterio de Inventario | Personal Autenticado | Esencial |
| **CU-ACT-17** | RF-017 | Filtrado Avanzado y Segmentación Jerárquica de Inventario | Personal Autenticado | Esencial |
| **CU-INC-18** | RF-018 | Registro de Incidencias Técnicas sobre Activos | Usuario Reportante | Esencial |
| **CU-INC-19** | RF-019 | Categorización Técnica de la Incidencia | Usuario Reportante | Esencial |
| **CU-EVI-20** | RF-020 | Carga y Adjuntos de Evidencias Digitales | Personal Técnico / Docente | Deseable |
| **CU-INC-21** | RF-021 | Generación de Código Único de Ticket de Incidencia | Servicio de Incidencias | Esencial |
| **CU-INC-22** | RF-022 | Determinación Automática de Prioridad Operativa (Triaje) | Motor de Triaje (Sistema) | Esencial |
| **CU-INC-23** | RF-023 | Asignación y Reasignación de Incidencias a Personal Técnico | Responsable de Laboratorio | Esencial |
| **CU-INC-24** | RF-024 | Registro de Diagnóstico Técnico Preliminar y Estimación | Técnico Asignado | Esencial |
| **CU-MAN-25** | RF-025 | Ejecución y Registro de Mantenimiento Correctivo | Técnico de Soporte Asignado | Esencial |
| **CU-MNT-26** | RF-026 | Programación y Calendario de Mantenimientos Preventivos | Responsable de Laboratorio | Esencial |
| **CU-MNT-27** | RF-027 | Cálculo Automático del Próximo Mantenimiento | Sistema de Gestión de Activos | Deseable |
| **CU-MNT-28** | RF-028 | Alertas Visuales de Mantenimientos Vencidos y Próximos | Worker de Monitoreo | Deseable |
| **CU-MNT-29** | RF-029 | Registro de Repuestos y Componentes en Mantenimiento | Técnico Asignado | Opcional |
| **CU-INC-30** | RF-030 | Máquina de Estados Finita de Incidencias | Técnico de Soporte | Esencial |
| **CU-ANL-31** | RF-031 | Historial Técnico Auditable del Activo (Timeline) | Responsable de Laboratorio | Esencial |
| **CU-ANL-32** | RF-032 | Detección Automática de Fallas Recurrentes y Obsolescencia | Motor Analítico | Opcional |
| **CU-ANL-33** | RF-033 | Dashboard Operativo en Tiempo Real por Laboratorio | Personal Autenticado | Esencial |
| **CU-ANL-34** | RF-034 | Generación de Reportes Estructurados de Inventario e Incidencias | Responsable de Laboratorio | Deseable |
| **CU-ANL-35** | RF-035 | Exportación Tabular a Formatos Estándar (CSV / XLSX) | Personal Autenticado | Deseable |
| **CU-ANL-36** | RF-036 | Actualización del Dashboard en Tiempo Real | Navegador Web del Usuario | Deseable |
| **CU-SEG-37** | RF-037 | Pistas de Auditoría Inmutables de Operaciones Críticas | Interceptador de Auditoría | Esencial |
| **CU-SEG-38** | RF-038 | Garantía de Idempotencia en Operaciones Sensibles | Cliente HTTP / Navegador | Deseable |
| **CU-SEG-39** | RF-039 | Control de Concurrencia Optimista en Entidades Mutables | Usuario Concurrente | Deseable |
| **CU-SEG-40** | RF-040 | Sondas de Salud de los Servicios (Health Checks) | Balanceador de Carga / Orquestador K8s | Esencial |
| **CU-ACT-41** | RF-041 | Carga Masiva Atómica Prevalidada de Activos (CSV / Excel) | Responsable de Laboratorio | Esencial |
| **CU-ACT-42** | RF-042 | Traslado de Activos entre Laboratorios con Transferencia de Custodia | Responsable de Origen (RESPONSABLE_LAB) | Deseable |
| **CU-ACT-43** | RF-043 | Gestión de Baja Patrimonial en Tres Etapas | Responsable de Laboratorio | Deseable |
| **CU-MNT-44** | RF-044 | Notificaciones Multicanal Asíncronas de Eventos de Soporte | Worker de Mensajería | Deseable |
| **CU-MNT-45** | RF-045 | Conformidad y Validación de Cierre por el Responsable | Responsable de Laboratorio | Deseable |
| **CU-ACT-46** | RF-046 | Estandarización de Catálogos Maestros de Hardware | Operador de Inventario | Deseable |
| **CU-ACT-47** | RF-047 | Ficha Pública Segura vía QR (Escaneo Móvil) | Estudiante o Visitante sin Sesión | Esencial |
| **CU-ACT-48** | RF-048 | Control de Préstamos Temporales de Equipamiento | Responsable de Laboratorio | Opcional |
| **CU-INV-49** | RF-049 | Conteo Físico y Conciliación de Inventario por Laboratorio | Responsable de Laboratorio | Deseable |
| **CU-MAN-50** | RF-050 | Ejecución y Validación de Mantenimiento Preventivo | Técnico de Soporte | Esencial |
| **CU-SEG-51** | RF-051 | Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario | Administrador General | Esencial |
| **CU-AUD-52** | RF-052 | Auditoría Automatizada de Consistencia Operacional en Solo Lectura | Administrador General | Deseable |
| **CU-ACT-53** | RF-053 | Agrupación Lógica de Activos por Estación de Trabajo | Responsable de Laboratorio | Opcional |
| **CU-ACA-54** | RF-054 | Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio | Docente / Jefe de Práctica | Esencial |
| **CU-ACA-55** | RF-055 | Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios | Docente de Asignatura | Esencial |
| **CU-ACT-56** | RF-056 | Ingesta Automática de Información Técnica y Telemetría por Computadora | Agente Cliente de Telemetría | Esencial |
| **CU-ACT-57** | RF-057 | Gestión Granular de Componentes Internos y Periféricos por Computadora | Técnico de Laboratorio | Deseable |
| **CU-ANL-58** | RF-058 | Visualizador Interactivo 2D de Mapas y Distribución Espacial de Laboratorios | Responsable de Laboratorio | Esencial |
| **CU-MNT-59** | RF-059 | Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico | Estudiante o Docente Reportante | Esencial |
| **CU-ACT-60** | RF-060 | Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios | Administrador General | Esencial |
| **CU-MNT-61** | RF-061 | Protocolos de Calibración, Metrología y Mantenimiento de Instrumentos Especializados | Responsable Técnico de Metrología | Deseable |
| **CU-ACA-62** | RF-062 | Calendario y Reservas de Laboratorios, Equipos e Instrumentos | Docente / Investigador | Deseable |
| **CU-ACA-63** | RF-063 | Verificación de Disponibilidad Previa a Prácticas Académicas | Sistema (Proceso Automatizado) / Docente | Deseable |
| **CU-ACT-64** | RF-064 | Pasaporte Digital Integral de Activos con Historial Multidimensional | Técnico de Soporte / Responsable de Laboratorio | Deseable |
| **CU-INV-65** | RF-065 | Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas | Inventariador / Técnico de Soporte | Deseable |
| **CU-ACT-66** | RF-066 | Gestión de Garantías, Proveedores y Contratos de Mantenimiento | Responsable de Patrimonio / Administrador | Deseable |
| **CU-ACT-67** | RF-067 | Gestión de Licencias de Software y Matriz de Compatibilidad | Administrador de Sistemas / Técnico de Soporte | Deseable |
| **CU-MNT-68** | RF-068 | Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles | Encargado de Almacén / Técnico de Soporte | Deseable |
| **CU-INV-69** | RF-069 | Reconciliación Patrimonial Institucional bajo Directiva MEF | Responsable de Patrimonio / Auditor Institucional | Esencial |
| **CU-REP-70** | RF-070 | Análisis de Costo Total de Propiedad y Planificación de Bajas | Director de Escuela / Responsable de Laboratorio | Deseable |
| **CU-REP-71** | RF-071 | Matriz de Gestión de Riesgos e Impacto Académico de Fallas | Responsable de Soporte / Técnico de Mantenimiento | Deseable |
| **CU-REP-72** | RF-072 | Detección Explicable de Anomalías Técnicas en Telemetría | Sistema (Proceso Automatizado) / Técnico de Soporte | Opcional |
| **CU-MNT-73** | RF-073 | Base de Conocimientos Técnicos y Autoservicio de Diagnóstico | Técnico de Soporte / Docente | Deseable |
| **CU-ACT-74** | RF-074 | Gestión de Configuraciones y Dependencias Topológicas entre Activos | Administrador de Redes e Infraestructura | Opcional |
| **CU-MNT-75** | RF-075 | Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025 | Responsable de Metrología y Calidad | Deseable |
| **CU-ACA-76** | RF-076 | Motor de Planificación de Alternativas ante Indisponibilidad Crítica | Director de Escuela / Docente | Opcional |
| **CU-INT-77** | RF-077 | Interoperabilidad e Ingesta con Sistemas Institucionales | Proceso Automatizado Institucional / Administrador de TI | Deseable |
| **CU-ACT-78** | RF-078 | Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio | Responsable de Laboratorio | Esencial |
| **CU-ACA-79** | RF-079 | Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica | Docente Responsable de Asignatura | Esencial |
| **CU-SOP-80** | RF-080 | Consultar hojas de seguridad MSDS y exigir equipos de protección personal por práctica | Docente y Responsable de Laboratorio | Esencial |
| **CU-ACT-81** | RF-081 | Registrar la trazabilidad y disposición final de residuos peligrosos RESPEL y RAEE | Responsable de Laboratorio | Deseable |
| **CU-SOP-82** | RF-082 | Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios | Técnico de Mantenimiento de SST | Esencial |
| **CU-ACA-83** | RF-083 | Consultar estaciones disponibles y gestionar turnos libres para estudiantes en modalidad Open Lab | Estudiante Universitario | Deseable |
| **CU-SOP-84** | RF-084 | Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital | Técnico de Laboratorio | Esencial |
| **CU-ACA-85** | RF-085 | Registrar la bitácora de uso y corridas experimentales en equipamiento de alta gama | Investigador o Tesista Autorizado | Deseable |
| **CU-ACT-86** | RF-086 | Gestionar la cadena de custodia y trazabilidad de muestras de ensayo en laboratorios | Analista de Laboratorio | Deseable |
| **CU-ANA-87** | RF-087 | Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU | Comité de Calidad y Acreditación de Escuela | Esencial |
| **CU-ANA-88** | RF-088 | Aplicar encuestas de calidad, orden y satisfacción de infraestructura post-práctica | Docente y Delegado Estudiantil | Deseable |
| **CU-ANA-89** | RF-089 | Monitorear condiciones ambientales críticas y telemetría de sensores IoT en laboratorios | Sistema Automatizado IoT / Sensor | Deseable |

---

## IV. Consolidación jerárquica

**Módulo → Submódulo (pantalla o vista) → CU → RF.** Los submódulos son los de las fichas; la columna *Pantalla* agrupa submódulos afines en una ruta (propuesta en §V). En **negrita** los RF Esenciales (MVP).

### M1 — Identidad, Seguridad y Estructura Organizacional

| Pantalla | Submódulos | CU → RF |
|---|---|---|
| Inicio de sesión | Autenticación | CU-AUT-01 → **RF-001** |
| Usuarios y accesos | Administración de Usuarios, Control de Acceso | CU-SEG-51 → **RF-051**; CU-AUT-02 → **RF-002** |
| Estructura organizacional | Facultades, Escuelas, Laboratorios, Custodia | CU-ORG-03 → **RF-003**; CU-ORG-04 → **RF-004**; CU-ORG-05 → **RF-005**; CU-ORG-06 → **RF-006** |
| Integraciones *(sin UI propia)* | Interoperabilidad | CU-INT-77 → RF-077 |

### M2 — Inventario y Activos TI

| Pantalla | Submódulos | CU → RF |
|---|---|---|
| Inventario (listado) | Búsqueda, Filtrado | CU-ACT-16 → **RF-016**; CU-ACT-17 → **RF-017** |
| Alta / edición de activo | Altas, Identidad, Codificación, Catálogos, Ficha Técnica, Localización, Generalización Multidisciplinaria | CU-ACT-07 → **RF-007**; CU-ACT-08 → **RF-008**; CU-ACT-09 → **RF-009**; CU-ACT-11 → **RF-011**; CU-ACT-46 → RF-046; CU-ACT-12 → **RF-012**; CU-ACT-13 → **RF-013**; CU-ACT-60 → **RF-060** |
| Ficha del activo (pestañas) | Consulta, Estados, Identificación Óptica, Pasaporte Digital, Desglose de Componentes, Topología | CU-ACT-15 → **RF-015**; CU-ACT-14 → **RF-014**; CU-ACT-10 → **RF-010**; CU-ACT-64 → RF-064; CU-ACT-57 → RF-057; CU-ACT-74 → RF-074 |
| Carga masiva | Carga Masiva | CU-ACT-41 → **RF-041** |
| Movimientos | Movimientos, Bajas, Préstamos | CU-ACT-42 → RF-042; CU-ACT-43 → RF-043; CU-ACT-48 → RF-048 |
| Conciliación | Conciliación Física, Operación sin Conexión, Reconciliación Patrimonial | CU-INV-49 → RF-049; CU-INV-65 → RF-065; CU-INV-69 → **RF-069** |
| Estaciones de trabajo | Estaciones de Trabajo, Telemetría | CU-ACT-53 → RF-053; CU-ACT-56 → **RF-056** |
| Contratos y licencias | Garantías y Proveedores, Licencias de Software | CU-ACT-66 → RF-066; CU-ACT-67 → RF-067 |
| Insumos y laboratorio húmedo | Consumibles e Insumos, Gestión Ambiental, Ensayos y Muestras | CU-ACT-78 → **RF-078**; CU-ACT-81 → RF-081; CU-ACT-86 → RF-086 |
| Ficha pública QR *(sin sesión)* | Acceso Ciudadano | CU-ACT-47 → **RF-047** |

### M3 — Soporte, Mantenimiento, Metrología y SST

| Pantalla | Submódulos | CU → RF |
|---|---|---|
| Bandeja de incidencias | Incidencias, Clasificación, Numeración, Triaje, Gobernanza de Incidencias | CU-INC-18 → **RF-018**; CU-INC-19 → **RF-019**; CU-INC-21 → **RF-021**; CU-INC-22 → **RF-022**; CU-INC-30 → **RF-030** |
| Detalle de incidencia | Evidencias, Asignación, Diagnóstico, Mantenimiento Correctivo, Repuestos, Calidad | CU-EVI-20 → RF-020; CU-INC-23 → **RF-023**; CU-INC-24 → **RF-024**; CU-MAN-25 → **RF-025**; CU-MNT-29 → RF-029; CU-MNT-45 → RF-045 |
| Mantenimiento preventivo | Preventivo, Ejecución Preventiva, Alertas | CU-MNT-26 → **RF-026**; CU-MNT-27 → RF-027; CU-MAN-50 → **RF-050**; CU-MNT-28 → RF-028 |
| Metrología | Metrología, Trazabilidad Metrológica | CU-MNT-61 → RF-061; CU-MNT-75 → RF-075 |
| Seguridad de laboratorio (SST) | Seguridad Ocupacional, Mantenimiento SST | CU-SOP-80 → **RF-080**; CU-SOP-82 → **RF-082** |
| Préstamo de instrumental | Préstamos de Instrumental | CU-SOP-84 → **RF-084** |
| Almacén de repuestos | Repuestos e Insumos | CU-MNT-68 → RF-068 |
| Base de conocimientos | Base de Conocimientos | CU-MNT-73 → RF-073 |
| Reporte guiado por QR *(público)* | Reportes Guiados | CU-MNT-59 → **RF-059** |
| Notificaciones *(sin UI propia)* | Notificaciones | CU-MNT-44 → RF-044 |

### M4 — Analítica, Reportes y Calidad

| Pantalla | Submódulos | CU → RF |
|---|---|---|
| Dashboard operativo | Dashboard, Tiempo Real | CU-ANL-33 → **RF-033**; CU-ANL-36 → RF-036 |
| Historial del activo *(pestaña de la ficha M2)* | Trazabilidad | CU-ANL-31 → **RF-031** |
| Mapa 2D del laboratorio | Layouts Interactivos | CU-ANL-58 → **RF-058** |
| Reportes y exportación | Reportabilidad, Exportación | CU-ANL-34 → RF-034; CU-ANL-35 → RF-035 |
| Acreditación | Acreditación y Calidad, Calidad de Servicio | CU-ANA-87 → **RF-087**; CU-ANA-88 → RF-088 |
| Riesgo y economía | Economía del Activo, Gestión de Riesgos, Diagnóstico, Detección de Anomalías | CU-REP-70 → RF-070; CU-REP-71 → RF-071; CU-ANL-32 → RF-032; CU-REP-72 → RF-072 |
| Monitoreo ambiental IoT | Smart Lab IoT | CU-ANA-89 → RF-089 |
| Consistencia de datos | Consistencia de Datos | CU-AUD-52 → RF-052 |

### M5 — Seguridad, Integridad y Observabilidad *(transversal, casi sin pantallas)*

| Pantalla | Submódulos | CU → RF |
|---|---|---|
| Visor de auditoría | Auditoría | CU-SEG-37 → **RF-037** |
| *(interceptores / cabeceras)* | Resiliencia, Consistencia | CU-SEG-38 → RF-038 (`Idempotency-Key`); CU-SEG-39 → RF-039 (`If-Match` / `version`) |
| *(sondas)* | Monitoreo | CU-SEG-40 → **RF-040** (`/health/live`, `/health/ready`) |

### M6 — Gestión Académica de Laboratorios

| Pantalla | Submódulos | CU → RF |
|---|---|---|
| Grupos y puestos | Matrícula y Puestos | CU-ACA-54 → **RF-054** |
| Asistencia y bitácora | Asistencia y Bitácora | CU-ACA-55 → **RF-055** |
| Despacho de insumos por práctica | Despacho de Materiales | CU-ACA-79 → **RF-079** |
| Calendario y reservas | Calendario y Reservas, Preparación Académica, Contingencias | CU-ACA-62 → RF-062; CU-ACA-63 → RF-063; CU-ACA-76 → RF-076 |
| Portal estudiante (Open Lab) | Portal Estudiante | CU-ACA-83 → RF-083 |
| Bitácora de equipos de investigación | Investigación | CU-ACA-85 → RF-085 |

---

## V. Sistema de diseño y arquitectura de rutas

### V.1 Directivas visuales (vigentes)

| Aspecto | Directiva | Fuente |
|---|---|---|
| Biblioteca de componentes | PrimeReact **10.9.9** en *styled mode*, tema propio `apps/web/src/shared/prime/theme/unsch-lara.css`. Sin Ant Design. | ADR-001; `AGENTS.md` §5.1 |
| Utilidades | Tailwind CSS 3.4; iconos Lucide React | ADR-001 |
| Tokens de marca | Borgoña `#4F000B`, marfil `#FAF7F3`, dorado `#AF8846`, granate de portal `#7A1E30`. El verde y el azul anteriores están reemplazados (ver PM-06). | `AGENTS.md` §3; `docs/design/` |
| Tipografía | Inter / Outfit / Roboto | `AGENTS.md` §3 |
| Protocolo de UI | Toda pantalla nueva pasa por `primereact-guardian` (G0–G6) y su auditor | `AGENTS.md` §5.1 |
| Pantallas de estado | Ya implementadas en `shared/system-states/` (carga, *skeleton*, vacío, éxito, 400–504, offline, mantenimiento) | commit `ac22547` |

### V.2 Rutas existentes (salida real de `next build`)

| Ruta | Grupo | Archivo | Contenido real |
|---|---|---|---|
| `/` | — | `app/page.tsx` | Landing pública UNSCH Labs (`modules/landing/`) |
| `/login` | `(auth)` | `app/(auth)/login/page.tsx` | Formulario sin envío; texto «esqueleto de autenticación» |
| `/laboratorios`, `/activos`, `/incidencias`, `/analitica` | `(dashboard)` | `app/(dashboard)/*/page.tsx` | Encabezado + `EmptyState`. Sin llamadas a la API |
| `/400`, `/401`, `/403`, `/429`, `/502`, `/504`, `/error/500`, `/mantenimiento`, `/offline`, `/estados-sistema` | `(system)` | `app/(system)/**` | Pantallas de estado y catálogo de demostración |
| `/api/health` | route handler | `app/api/health/route.ts` | Respuesta fija `status: 'ok'` del frontend |

### V.3 Mapa de rutas propuesto (alineado con las fichas)

> [!NOTE]
> **Propuesta de este plan**, no requisito. Las rutas de la matriz v1.0 se descartan porque nombran RF que ya no existen con ese nombre. Convención: español, kebab-case, plural para colecciones, `[id]` para el recurso; las pestañas de una ficha usan `?tab=` en lugar de rutas hijas para no multiplicar *layouts*.

| Ruta propuesta | Acceso | Pantalla (§IV) | RF Esenciales que cubre |
|---|---|---|---|
| `/` | Público | Landing | — |
| `/login` | Público | Inicio de sesión | RF-001 |
| `/qr/[codigo]` | Público | Ficha pública QR + acceso al reporte guiado | RF-047, RF-059 |
| `/inicio` | Privado | Dashboard operativo | RF-033 |
| `/organizacion` | ADMIN | Facultades, escuelas, laboratorios y custodios (pestañas) | RF-003 a RF-006 |
| `/usuarios` | ADMIN | Usuarios y accesos | RF-002, RF-051 |
| `/activos` | Privado | Inventario | RF-016, RF-017 |
| `/activos/nuevo`, `/activos/[id]/editar` | RESPONSABLE_LAB, ADMIN | Alta / edición | RF-007 a RF-013, RF-060 |
| `/activos/[id]` | Privado | Ficha (pestañas: resumen, estado, QR, historial) | RF-010, RF-014, RF-015, RF-031 |
| `/activos/importar` | RESPONSABLE_LAB, ADMIN | Carga masiva | RF-041 |
| `/activos/conciliacion` | ADMIN | Reconciliación MEF | RF-069 |
| `/laboratorios/[id]/mapa` | Privado | Mapa 2D | RF-058 |
| `/laboratorios/[id]/estaciones` | Privado | Estaciones y telemetría | RF-056 |
| `/incidencias` | Privado | Bandeja | RF-018, RF-019, RF-021, RF-022, RF-030 |
| `/incidencias/[id]` | Privado | Detalle (asignar, diagnosticar, mantener) | RF-023, RF-024, RF-025 |
| `/mantenimiento` | RESPONSABLE_LAB, TECNICO | Plan preventivo y ejecución | RF-026, RF-050 |
| `/sst` | Privado | MSDS, EPP e inspecciones | RF-080, RF-082 |
| `/prestamos-instrumental` | TECNICO, RESPONSABLE_LAB | Préstamo de kits | RF-084 |
| `/insumos` | RESPONSABLE_LAB | Kardex de consumibles | RF-078 |
| `/practicas` | Docente *(según PM-01)* | Grupos, puestos, asistencia y despacho | RF-054, RF-055, RF-079 |
| `/acreditacion` | Privado | Dossier SUNEDU / ICACIT | RF-087 |
| `/auditoria` | ADMIN | Visor de auditoría | RF-037 |

### V.4 Pantallas físicas frente a vistas operativas

| Archivo de página (`page.tsx`) | Vistas internas (pestañas, diálogos, paneles) |
|---|---|
| `activos/[id]/page.tsx` | Pestañas *Resumen*, *Estado* (3 ejes), *QR*, *Historial*; diálogos *Cambiar estado* y *Trasladar* (R2) |
| `incidencias/[id]/page.tsx` | Línea de estados (§VI.5); diálogos *Asignar*, *Diagnóstico*, *Mantenimiento correctivo*, *Cancelar*; panel de evidencias (R2) |
| `organizacion/page.tsx` | Pestañas *Facultades*, *Escuelas*, *Laboratorios*, *Custodios*; un diálogo de alta/edición por pestaña |
| `activos/importar/page.tsx` | Asistente de 3 pasos: subir → prevalidar (sin escritura) → confirmar con hash (RN-ACT-20 a 22, renumeradas a RN-ACT-56..58 en RF-041) |
| `practicas/page.tsx` | Pestañas *Grupos y puestos*, *Asistencia*, *Despacho de insumos* |

---

## VI. Reglas inquebrantables y contratos anti-alucinación

> [!CAUTION]
> Ningún agente de IA ni desarrollador debe inventar roles, estados, rutas de API, tablas ni reglas que no estén en esta sección o en sus fuentes. Si algo falta, se marca `[PENDIENTE: pregunta - actor]` y se pregunta.

### VI.1 Catálogo oficial de roles

**No hay catálogo único (PM-01).** Hasta que se decida, rige lo siguiente:

| Fuente | Roles | Estado |
|---|---|---|
| Fichas RF-002 y RF-051 (**canónica por precedencia**) | `ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO` | Vigente para requisitos y pruebas |
| `packages/contracts` (`UserRole`) y seed de `roles` | `ADMIN_GENERAL_OTIC`, `DECANO_FACULTAD`, `DIRECTOR_ESCUELA`, `RESPONSABLE_LABORATORIO`, `TECNICO_SOPORTE_OTIC`, `DOCENTE_UNSCH`, `ESTUDIANTE_UNSCH`, `CONTROL_PATRIMONIAL` | **Diverge**; no ampliar ni usar en código nuevo hasta resolver PM-01 |

Reglas ya decididas: Control Patrimonial **no** es un rol; su aprobación la registra un `ADMIN` con número de documento (INV-TRA-02). Docentes y estudiantes no tienen cuenta mientras P-03 siga abierta. Prohibido crear sinónimos en inglés (`OWNER`, `MANAGER`, etc.).

### VI.2 Catálogo de permisos

Las fichas no definen permisos atómicos. Lo único fijado es la regla de ámbito de RF-002: `ADMIN` tiene alcance global; `RESPONSABLE_FACULTAD` solo su facultad; `RESPONSABLE_LAB` solo su laboratorio (HTTP 403 fuera de ámbito, RN-SEG-07). Falta la **matriz rol × operación** que pide C-09 (clase T): se construye en WP-3 y no se inventa aquí.

### VI.3 Estados canónicos (fuente: `modelos-estado.md`)

| Entidad | Eje / campo | Valores permitidos |
|---|---|---|
| Activo | `condicion_tecnica` | `OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO` |
| Activo | `disponibilidad` | `DISPONIBLE`, `PRESTADO`, `EN_TRASLADO` |
| Activo | `situacion_patrimonial` | `ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA` (terminal) |
| Incidencia | `estado` | `REGISTRADA`, `ASIGNADA`, `EN_DIAGNOSTICO`, `EN_ATENCION`, `RESUELTA`, `CERRADA`, `CANCELADA` |
| Incidencia | `prioridad` | `BAJA`, `MEDIA`, `ALTA`, `CRITICA` |
| Mantenimiento | resultado | `EXITOSO`, `FALLIDO` |
| Traslado | `estado` | `PENDIENTE_APROBACION`, `PENDIENTE_RECEPCION`, `APLICADO`, `RECHAZADO`, `CANCELADO` |

**Prohibidos** (aparecen en el código, no en la fuente): `RESERVADO` (fuera del MVP, DEC-03), `DESCONOCIDO` (contracts), `ABIERTO`, `ASIGNADO`, `EN_MANTENIMIENTO` como estado de incidencia, `RESUELTO`, `CERRADO`, `RECHAZADO` (contracts y default de BD), `REQUIERE_REPUESTOS` como resultado (los repuestos dejan la incidencia en `EN_DIAGNOSTICO`, DEC-01).

Transición no autorizada → HTTP 422 `ILLEGAL_STATE_TRANSITION`. Ver INV-ACT-01..07, INV-INC-01..05 e INV-TRA-01..07.

### VI.4 Límites estrictos de alcance (Out-of-Scope)

| Funcionalidad | Situación | Motivo | Fuente |
|---|---|---|---|
| Matrícula escolar, calificaciones, libretas, kiosco de portería, carnés (Guamán Poma) | **Excluida** | Pertenece a otro sistema; aparecía en `AGENTS.md` §0–§3 (PM-02, corregido) y sigue en las reglas y skills de navegación | Fichas RF; `README.md` |
| Transporte público, PWA ciudadana, GPS, AWS | **Excluida** | Contenido ajeno al dominio, retirado del documento fuente | `fase de rfh/SUPPORT.md` l. 15 |
| Kubernetes, RabbitMQ, microservicios | **Excluida del MVP** | Monolito modular + Docker Compose; activación solo con criterio medible | C-26; F1-09; ADR-002 pendiente |
| GCP / Cloud Run / Cloud Build, Vercel | **No aplica** | Despliegue en servidores OTIC | `AGENTS.md` §11.2–11.3 |
| Estado de activo `RESERVADO` y reservas que bloquean activos | **Diferida a R2** | Sin flujo que lo active o libere | DEC-03 |
| Préstamo temporal de equipamiento (RF-048) | **Propuesto diferir a R2** | Opcional, sin evidencia de demanda (P-09) | C-28 |
| Entrenamiento de modelos propios de IA | **Excluida** | El asistente documental (RAG) solo recupera documentos autorizados | `SUPPORT.md` l. 238 |
| Decisiones automáticas de baja o diagnóstico final por IA | **Excluida** | Las decisiones las toma personal autorizado | `SUPPORT.md` l. 594 |
| Multi-tenancy SaaS comercial | **Excluida del MVP** | Instancia dedicada UNSCH; la preparación comercial queda como documento de arquitectura | `00-auditoria-inicial.md` l. 31; `06-preparacion-comercial…` |
| Firma digital con valor legal | **Excluida** | Se registra una «aceptación», no una firma (C-19) | `conciliacion-conflictos.md` |
| 35 RF Deseables y 7 Opcionales | **Release 2 / Release 3** | MVP = 47 Esenciales | `PLAN_IMPLEMENTACION` §8 |

### VI.5 Contratos de comunicación

| Contrato | Regla vigente | Fuente |
|---|---|---|
| Prefijo de API | `/api/v1` (`API_PREFIX`) | `apps/api/src/main.ts` |
| Sobre de respuesta | `{ success: boolean, data: T }` en éxito; `{ success: false, error: string, … }` en error, vía `TransformInterceptor` y `HttpExceptionFilter`. Pendiente PM-03 (RFC 7807) | `packages/contracts/src/common` |
| Identificadores | UUID en todas las PK; el código patrimonial es legible y estable y **no cambia** con traslados | RF-008, RF-009, INV-TRA-07 |
| Concurrencia | `version` por entidad mutable; cabecera `If-Match`; conflicto → 409 o 412 | RF-039 |
| Idempotencia | Cabecera `Idempotency-Key`; misma clave con otro payload → rechazo (RN-SEG-17). Almacenamiento durable pendiente (C-14) | RF-038 |
| Auditoría | Evento inmutable en la **misma transacción** que la mutación; si falla, se revierte | RF-037 POST-03; INV-ACT-07 |
| Ficha pública | DTO con lista cerrada de campos; prohibidos IP, MAC, serie y costos; 60 consultas/min por IP | RF-047 RN-ACT-32..34 |
| Multi-tenant | **No aplica** en el MVP: aislamiento por ámbito (facultad / laboratorio), no por `tenant_id` | RF-002; `00-auditoria-inicial.md` |
| Datos personales | Ley 29733 y D.S. 016-2024-JUS; retención pendiente (P-08); DNI pendiente (PM-04) | RF-037; C-25 |
| Sesión | Cookie, 60 min, revocación en Redis al cerrar sesión, bloqueo tras 5 intentos. CSRF e inactividad pendientes (C-23) | RF-001 |

---

## VII. Matriz relacional E2E (BD – Backend – Frontend)

**Resultado: ningún flujo de negocio está completo de extremo a extremo.** La API no tiene driver de PostgreSQL ni cliente de Redis (`apps/api/package.json` solo depende de `@nestjs/*`), y 27 métodos de servicio lanzan `NotImplementedException`. El frontend no importa `shared/api/client.ts` en ninguna página.

Leyenda: **[OK]** completo E2E · **[PARCIAL]** existe alguna capa o responde con datos simulados · **[PENDIENTE]** no construido · **[SSG]** estático, sin datos.

| Pantalla / flujo | RF | BD (`001`) | Endpoint real (`/api/v1`) | Servicio | UI | Estado |
|---|---|---|---|---|---|---|
| Landing | — | — | — | — | `/` | **[SSG]** |
| Pantallas de estado del sistema | — | — | — | — | `(system)/*` | **[SSG]** |
| Inicio de sesión | RF-001 | `usuarios` | `POST /auth/login` | `NotImplemented` | `/login` sin envío | **[PARCIAL]** |
| Perfil de usuario | RF-051 | `usuarios` | `GET /auth/profile/:id` | `NotImplemented` | — | **[PARCIAL]** |
| Facultades / escuelas / laboratorios | RF-003..005 | tablas presentes; seed de 9 facultades | — | — | `/laboratorios` vacía | **[PARCIAL]** |
| Inventario (listado) | RF-016, RF-017 | `activos` | `GET /assets` | `NotImplemented` | `/activos` vacía | **[PARCIAL]** |
| Alta de activo | RF-007 | `activos` (faltan `disponibilidad` y custodio) | `POST /assets` | `NotImplemented` | — | **[PARCIAL]** |
| Ficha del activo | RF-015 | `activos` | `GET /assets/:id` | `NotImplemented` | — | **[PARCIAL]** |
| Ficha pública QR | RF-047 | `activos` | `GET /assets/public/qr/:qrCode` | `NotImplemented` | — | **[PARCIAL]** |
| Traslado | RF-042 | sin tabla de solicitudes | `POST /assets/transfers` | `NotImplemented` | — | **[PARCIAL]** |
| Bandeja de incidencias | RF-018, RF-030 | `tickets_incidencia` (estados no canónicos) | `GET /incidents`, `POST /incidents` | `NotImplemented` | `/incidencias` vacía | **[PARCIAL]** |
| Diagnóstico | RF-024 | sin tabla | `POST /incidents/diagnostics` | `NotImplemented`; **el controlador responde `{ success: true }` si el servicio no lanza** | — | **[PARCIAL]** |
| Mantenimiento correctivo | RF-025 | sin tabla | `POST /incidents/maintenance/corrective` | ídem | — | **[PARCIAL]** |
| Préstamo de kits | RF-084 | sin tabla | `POST /incidents/loans/kits` | `NotImplemented` | — | **[PARCIAL]** |
| Puestos y asistencia | RF-054, RF-055 | `puestos_trabajo` | `GET /academic/labs/:labId/seats`, `POST /academic/seats/assign`, `POST /academic/attendance` | `NotImplemented` | — | **[PARCIAL]** |
| Disponibilidad previa | RF-063 | sin tabla | `GET /academic/readiness/:sessionId` | `NotImplemented` | — | **[PARCIAL]** |
| Dashboard, analítica y dossier | RF-033, RF-087 | sin vistas ni `kpi` | `GET /analytics/dashboard`, `/reliability`, `/tco/:labId`, `/icacit-dossier` | `NotImplemented` | `/analitica` vacía | **[PARCIAL]** |
| Visor de auditoría | RF-037 | `auditoria_eventos` (sin protección WORM) | `GET /integrity/audit-logs` | `NotImplemented` | — | **[PARCIAL]** |
| Sondas de salud | RF-040 | — | `GET /health` | **Simulado:** devuelve `database: 'up'`, `redis: 'up'` sin consultarlos | `/api/health` (web) también fijo | **[PARCIAL]** |
| Resto de RF (ver cobertura) | — | — | — | — | — | **[PENDIENTE]** |

**Cobertura de los 47 Esenciales:** 0 en [OK]; 35 tienen al menos una capa (tabla, columna, endpoint o pantalla vacía), casi siempre solo la tabla; 12 no tienen ninguna: RF-026, RF-031, RF-041, RF-050, RF-056, RF-059, RF-060, RF-069, RF-078, RF-079, RF-080 y RF-082.

---

## VIII. Auditoría física de componentes y residuos

### VIII.1 Base de datos (`database/migrations/001_initial_schema.sql`)

| Tabla | RF | Brecha frente a la fuente canónica |
|---|---|---|
| `schema_migrations` | — | — |
| `facultades`, `escuelas`, `laboratorios` | RF-003..005 | Sin tipo de ambiente «DEPÓSITO» (depende de P-06) |
| `puestos_trabajo` | RF-053, RF-058 | `condicion` usa `DISPONIBLE`, valor de otro eje del activo |
| `usuarios` | RF-001, RF-051 | DNI en claro y `UNIQUE` (PM-04); sin contador de intentos ni bloqueo (RF-001) |
| `roles`, `usuario_roles` | RF-002 | PK impide un rol en varios laboratorios (PM-05); seed con 8 roles (PM-01) |
| `activos` | RF-007..017 | **Falta el eje `disponibilidad`** y `responsable_custodio_id`; ejes como `VARCHAR` sin `CHECK`; `numero_serie NOT NULL` aunque C-20 pide definir series nulas; `version_registro` en lugar de `version` |
| `tickets_incidencia` | RF-018..030 | Default `estado = 'ABIERTO'` (canónico: `REGISTRADA`); sin `CHECK`; sin historial de transiciones; evidencia en una sola URL |
| `auditoria_eventos` | RF-037 | Sin *trigger* ni permisos que impidan `UPDATE`/`DELETE`: no es WORM todavía |

Faltan tablas para todo M3 salvo incidencias (diagnósticos, mantenimientos, planes preventivos, préstamos, SST), para traslados y bajas, insumos, idempotencia y telemetría. **La migración 001 nunca se aplicó en un entorno verificado** (F2-05 abierto); por eso todavía puede corregirse en sitio en vez de con una migración 002.

### VIII.2 Backend (`apps/api/src`)

| Módulo Nest | Controlador | Rutas | Métodos `NotImplemented` |
|---|---|---|---|
| `health` | `health` | `GET /` | 0 (respuesta simulada) |
| `identity` | `auth` | `POST /login`, `GET /profile/:id` | 3 |
| `assets` | `assets` | `GET /`, `GET /:id`, `GET /public/qr/:qrCode`, `POST /`, `POST /transfers` | 6 |
| `support` | `incidents` | `GET /`, `POST /`, `POST /diagnostics`, `POST /maintenance/corrective`, `POST /loans/kits` | 6 |
| `academic` | `academic` | `GET /labs/:labId/seats`, `GET /readiness/:sessionId`, `POST /seats/assign`, `POST /attendance` | 5 |
| `analytics` | `analytics` | `GET /dashboard`, `/reliability`, `/tco/:labId`, `/icacit-dossier` | 5 |
| `integrity` | `integrity` | `GET /audit-logs` | 2 |

Transversales: `DynamicRbacGuard` **deja pasar toda ruta sin `@Roles`** y no hay estrategia JWT que llene `request.user`, así que hoy ninguna ruta está protegida; `AuditLogInterceptor` es el mecanismo que C-17 ya descartó (la auditoría va en la transacción).

### VIII.3 Residuos y fantasmas

| Tipo | Elemento | Acción sugerida |
|---|---|---|
| Documento desfasado | `docs/requirements/matriz-rf-arquitectura.md` v1.0 | Regenerar como v2.0 desde las fichas (Gate G1); marcar la v1.0 como obsoleta |
| Ejemplo ajeno | `.agents/skills/make-rf/references/ejemplo_rf.md` (y espejo) es un RF del sistema escolar | Conservado y marcado como «ejemplo de formato»; sustituirlo por un ejemplo SGL exige ajustar `tests/test_lint_rf.py` |
| Documento desfasado | `README.md`, bloque de paleta verde/azul | Alinear con `AGENTS.md` §3 (PM-06) |
| Documento duplicado | `SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md` en la raíz y en `docs/architecture/` | Conservar uno y enlazar |
| Carpeta vacía | `scr/` en la raíz | Eliminar (probable error tipográfico de `src/`) |
| Endpoint sin pantalla | Las 22 rutas de la API (ninguna página llama a la API) | Normal en esqueleto; no crear UI hasta tener servicio real |
| Pantalla sin endpoint | `/laboratorios` (no hay controlador de organización) | Crear el controlador al implementar RF-003..005 |
| Endpoint mal ubicado | `POST /incidents/loans/kits` en `support`, `POST /incidents/maintenance/corrective` bajo `incidents` | Reubicar al definir los SDD de M3 |
| Respuesta engañosa | `/incidencias` muestra «¡Todo al día! No hay incidencias…» sin consultar nada | Usar un estado «módulo en construcción» |
| Simulación | `HealthService` y `app/api/health` devuelven `up`/`ok` fijos | Implementar RF-040 real (F2-07) |
| Código huérfano | `apps/web/src/shared/api/client.ts` sin importaciones; `modules/{academic,analytics,assets,identity,support}/index.ts` vacíos de lógica | Usarlos al conectar el primer flujo |
| Calidad simulada | `lint` de `apps/api` y `apps/web` es un `echo … OK` | F2-03: ESLint real; hasta entonces «lint 0 errores» no prueba nada |
| Contratos divergentes | `UserRole`, `IncidentStatus`, `AssetTechnicalCondition.DESCONOCIDO`, `MaintenanceOutcome.REQUIERE_REPUESTOS` | Alinear con §VI.1 y §VI.3 |

### VIII.4 Salud de compilación (verificada el 22-nov-2026)

| Comando | Resultado |
|---|---|
| `pnpm build` (contracts → api → web) | **Exit 0.** Next.js emite 18 rutas: 11 estáticas y 7 dinámicas (`/401`, `/429`, `/502`, `/504`, `/error/500`, `/mantenimiento`, `/api/health`) |
| `pnpm lint` | No ejecutado: los scripts son `echo` (ver VIII.3) |
| `pnpm test` | No ejecutado; solo existe `apps/api/test/app.e2e-spec.ts` |

---

## IX. Prioridades derivadas de esta auditoría

En orden; cada una referencia la tarea ya planificada para no abrir trabajo paralelo.

1. **Decidir PM-01 (roles) junto con P-03** en la sesión WP-2. Desbloquea RBAC, seed, contratos y la matriz rol × operación.
2. ~~Corregir `AGENTS.md` §0–§3 (PM-02).~~ Hecho; falta alinear las reglas, skills e instrucciones de los otros agentes que repiten el contexto anterior.
3. **Regenerar la matriz RF v2.0** desde las fichas (criterio de Gate G1); se puede automatizar con el mismo método de §II.
4. **Alinear la migración 001 y los contratos** con `modelos-estado.md` (tres ejes del activo, estados de incidencia, `CHECK`, WORM) antes de aplicarla por primera vez (F2-05).
5. **F2-03 y F2-07:** lint real y *health* real, para que «compila y pasa lint» vuelva a significar algo.
6. Conectar el primer flujo E2E del Incremento 1 (RF-001 → RF-003..006) como prueba de la cadena UI → API → BD.

---

*Generado con `/crear-plan-maestro` en modo auditoría. Las tablas de §II y §III se derivaron automáticamente de las fichas; regenerarlas cuando una ficha cambie de nombre, prioridad o módulo.*
