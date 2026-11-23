# Catálogo canónico de módulos — SGL-UNSCH

**Identificador:** SGL-UNSCH-REQ-MOD-001
**Versión:** 1.0.0
**Fecha:** 23 de noviembre de 2026
**Paquete de trabajo:** WP-4 de [`PLAN_CIERRE_F1_REQUISITOS.md`](../plan/PLAN_CIERRE_F1_REQUISITOS.md) (tarea F1-06)
**Fuente:** campo «Módulo / submódulo» de las 89 fichas en [`docs/fase de rfh/fichas_rf/`](../fase%20de%20rfh/fichas_rf/). Este documento se **genera** desde las fichas; si difieren, se corrige la ficha y se regenera.

## 1. Decisión

Las fichas usaban 16 nombres distintos para 6 módulos (hallazgo HN-03). Se adopta un nombre canónico por módulo, el mismo que ya usan [`AGENTS.md`](../../AGENTS.md) §1 y [`PLAN_MAESTRO.md`](../plan/PLAN_MAESTRO.md) §IV:

- **M1 se mantiene unido** («Identidad, Seguridad y Estructura Organizacional»): la estructura organizacional define el ámbito (facultad, laboratorio) que usa el control de acceso, y ambos comparten el módulo `identity` en el código. Separarlo exigiría un séptimo módulo sin cambiar el comportamiento.
- **RF-052** («Consistencia de Datos») queda en **M4**, cuyo nombre canónico ya incluye «Calidad».
- El **submódulo** de cada ficha no cambia.

Verificación: `node scripts/requirements/check-matriz.mjs` falla si una ficha usa un nombre de módulo distinto de los 6 de la sección 2.

## 2. Resumen

| Módulo | Nombre canónico | Backend (`apps/api/src/modules/`) | Frontend (`apps/web/src/modules/`) | E | D | O | Total |
|---|---|---|---|---:|---:|---:|---:|
| M1 | Identidad, Seguridad y Estructura Organizacional | `identity` | `identity` | 7 | 1 | 0 | 8 |
| M2 | Inventario y Activos TI | `assets` | `assets` | 17 | 11 | 3 | 31 |
| M3 | Soporte, Mantenimiento, Metrología y SST | `support` | `support` | 14 | 9 | 1 | 24 |
| M4 | Analítica, Reportes y Calidad | `analytics` | `analytics` | 4 | 8 | 2 | 14 |
| M5 | Seguridad, Integridad y Observabilidad | `integrity, health` | (transversal) | 2 | 2 | 0 | 4 |
| M6 | Gestión Académica de Laboratorios | `academic` | `academic` | 3 | 4 | 1 | 8 |
| | **Total** | | | **47** | **35** | **7** | **89** |

E = Esencial (MVP), D = Deseable (Release 2), O = Opcional (Release 3).

## 3. Detalle por módulo

### M1 — Identidad, Seguridad y Estructura Organizacional

**Propósito:** Autenticación, roles y control de acceso, usuarios y la estructura facultad → escuela → laboratorio con su custodia, que delimita el ámbito de cada rol.

| Submódulo | RF | Nombre | Prioridad | Caso de uso |
|---|---|---|---|---|
| Autenticación | [RF-001](../fase%20de%20rfh/fichas_rf/RF-001.md) | Inicio y Cierre de Sesión Seguro | **Esencial** | CU-AUT-01 |
| Control de Acceso | [RF-002](../fase%20de%20rfh/fichas_rf/RF-002.md) | Gestión y Control de Roles y Ámbitos de Autorización | **Esencial** | CU-AUT-02 |
| Facultades | [RF-003](../fase%20de%20rfh/fichas_rf/RF-003.md) | Gestión de Facultades Universitarias | **Esencial** | CU-ORG-03 |
| Escuelas | [RF-004](../fase%20de%20rfh/fichas_rf/RF-004.md) | Gestión de Escuelas Profesionales | **Esencial** | CU-ORG-04 |
| Laboratorios | [RF-005](../fase%20de%20rfh/fichas_rf/RF-005.md) | Gestión de Laboratorios de Cómputo y Especialidad | **Esencial** | CU-ORG-05 |
| Custodia | [RF-006](../fase%20de%20rfh/fichas_rf/RF-006.md) | Asignación y Desvinculación de Responsables de Laboratorio | **Esencial** | CU-ORG-06 |
| Administración de Usuarios | [RF-051](../fase%20de%20rfh/fichas_rf/RF-051.md) | Gestión del Ciclo de Vida de Cuentas y Accesos de Usuario | **Esencial** | CU-SEG-51 |
| Interoperabilidad | [RF-077](../fase%20de%20rfh/fichas_rf/RF-077.md) | Interoperabilidad e Ingesta con Sistemas Institucionales | Deseable | CU-INT-77 |

### M2 — Inventario y Activos TI

**Propósito:** Registro patrimonial y técnico de cada bien (identidad, codificación, QR, ficha técnica, ubicación), su ciclo de vida (estados, movimientos, bajas) y la conciliación física con Control Patrimonial.

| Submódulo | RF | Nombre | Prioridad | Caso de uso |
|---|---|---|---|---|
| Altas | [RF-007](../fase%20de%20rfh/fichas_rf/RF-007.md) | Registro Individual de Activos TI | **Esencial** | CU-ACT-07 |
| Identidad | [RF-008](../fase%20de%20rfh/fichas_rf/RF-008.md) | Identificador Técnico Único (UUID) | **Esencial** | CU-ACT-08 |
| Codificación | [RF-009](../fase%20de%20rfh/fichas_rf/RF-009.md) | Formateo y Generación de Código Institucional Legible Estable | **Esencial** | CU-ACT-09 |
| Identificación Óptica | [RF-010](../fase%20de%20rfh/fichas_rf/RF-010.md) | Generación y Renderizado de Código QR para Ficha Digital | **Esencial** | CU-ACT-10 |
| Catálogos | [RF-011](../fase%20de%20rfh/fichas_rf/RF-011.md) | Clasificación Taxonómica por Categorías de Activo TI | **Esencial** | CU-ACT-11 |
| Catálogos | [RF-046](../fase%20de%20rfh/fichas_rf/RF-046.md) | Estandarización de Catálogos Maestros de Hardware | Deseable | CU-ACT-46 |
| Ficha Técnica | [RF-012](../fase%20de%20rfh/fichas_rf/RF-012.md) | Registro de Características Técnicas y Hardware en Formato Estructurado | **Esencial** | CU-ACT-12 |
| Localización | [RF-013](../fase%20de%20rfh/fichas_rf/RF-013.md) | Gestión de Ubicación Física y Posicionamiento Topológico | **Esencial** | CU-ACT-13 |
| Estados de Activo | [RF-014](../fase%20de%20rfh/fichas_rf/RF-014.md) | Gestión de Estados Operativos y Patrimoniales del Activo | **Esencial** | CU-ACT-14 |
| Consulta | [RF-015](../fase%20de%20rfh/fichas_rf/RF-015.md) | Consulta Detallada de Ficha Técnica y Estado | **Esencial** | CU-ACT-15 |
| Búsqueda | [RF-016](../fase%20de%20rfh/fichas_rf/RF-016.md) | Motor de Búsqueda Multicriterio de Inventario | **Esencial** | CU-ACT-16 |
| Filtrado | [RF-017](../fase%20de%20rfh/fichas_rf/RF-017.md) | Filtrado Avanzado y Segmentación Jerárquica de Inventario | **Esencial** | CU-ACT-17 |
| Carga Masiva | [RF-041](../fase%20de%20rfh/fichas_rf/RF-041.md) | Carga Masiva Atómica Prevalidada de Activos (CSV / Excel) | **Esencial** | CU-ACT-41 |
| Movimientos | [RF-042](../fase%20de%20rfh/fichas_rf/RF-042.md) | Traslado de Activos entre Laboratorios con Transferencia de Custodia | Deseable | CU-ACT-42 |
| Bajas | [RF-043](../fase%20de%20rfh/fichas_rf/RF-043.md) | Gestión de Baja Patrimonial en Tres Etapas | Deseable | CU-ACT-43 |
| Acceso Ciudadano | [RF-047](../fase%20de%20rfh/fichas_rf/RF-047.md) | Ficha Pública Segura vía QR (Escaneo Móvil) | **Esencial** | CU-ACT-47 |
| Préstamos | [RF-048](../fase%20de%20rfh/fichas_rf/RF-048.md) | Control de Préstamos Temporales de Equipamiento | Opcional | CU-ACT-48 |
| Conciliación Física | [RF-049](../fase%20de%20rfh/fichas_rf/RF-049.md) | Conteo Físico y Conciliación de Inventario por Laboratorio | Deseable | CU-INV-49 |
| Estaciones de Trabajo | [RF-053](../fase%20de%20rfh/fichas_rf/RF-053.md) | Agrupación Lógica de Activos por Estación de Trabajo | Opcional | CU-ACT-53 |
| Telemetría | [RF-056](../fase%20de%20rfh/fichas_rf/RF-056.md) | Ingesta Automática de Información Técnica y Telemetría por Computadora | **Esencial** | CU-ACT-56 |
| Desglose de Componentes | [RF-057](../fase%20de%20rfh/fichas_rf/RF-057.md) | Gestión Granular de Componentes Internos y Periféricos por Computadora | Deseable | CU-ACT-57 |
| Generalización Multidisciplinaria | [RF-060](../fase%20de%20rfh/fichas_rf/RF-060.md) | Tipificación Parametrizable para Laboratorios Aplicados Multidisciplinarios | **Esencial** | CU-ACT-60 |
| Pasaporte Digital | [RF-064](../fase%20de%20rfh/fichas_rf/RF-064.md) | Pasaporte Digital Integral de Activos con Historial Multidimensional | Deseable | CU-ACT-64 |
| Operación sin Conexión | [RF-065](../fase%20de%20rfh/fichas_rf/RF-065.md) | Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas | Deseable | CU-INV-65 |
| Garantías y Proveedores | [RF-066](../fase%20de%20rfh/fichas_rf/RF-066.md) | Gestión de Garantías, Proveedores y Contratos de Mantenimiento | Deseable | CU-ACT-66 |
| Licencias de Software | [RF-067](../fase%20de%20rfh/fichas_rf/RF-067.md) | Gestión de Licencias de Software y Matriz de Compatibilidad | Deseable | CU-ACT-67 |
| Reconciliación Patrimonial | [RF-069](../fase%20de%20rfh/fichas_rf/RF-069.md) | Reconciliación Patrimonial Institucional bajo Directiva MEF | **Esencial** | CU-INV-69 |
| Topología de Activos | [RF-074](../fase%20de%20rfh/fichas_rf/RF-074.md) | Gestión de Configuraciones y Dependencias Topológicas entre Activos | Opcional | CU-ACT-74 |
| Consumibles e Insumos | [RF-078](../fase%20de%20rfh/fichas_rf/RF-078.md) | Administrar el kardex, lotes y stock mínimo de consumibles e insumos de laboratorio | **Esencial** | CU-ACT-78 |
| Gestión Ambiental | [RF-081](../fase%20de%20rfh/fichas_rf/RF-081.md) | Registrar la trazabilidad y disposición final de residuos peligrosos RESPEL y RAEE | Deseable | CU-ACT-81 |
| Ensayos y Muestras | [RF-086](../fase%20de%20rfh/fichas_rf/RF-086.md) | Gestionar la cadena de custodia y trazabilidad de muestras de ensayo en laboratorios | Deseable | CU-ACT-86 |

### M3 — Soporte, Mantenimiento, Metrología y SST

**Propósito:** Mesa de ayuda (incidencias de registro a cierre), mantenimiento correctivo y preventivo, metrología, seguridad y salud en el trabajo de laboratorio, repuestos y notificaciones.

| Submódulo | RF | Nombre | Prioridad | Caso de uso |
|---|---|---|---|---|
| Incidencias | [RF-018](../fase%20de%20rfh/fichas_rf/RF-018.md) | Registro de Incidencias Técnicas sobre Activos | **Esencial** | CU-INC-18 |
| Clasificación | [RF-019](../fase%20de%20rfh/fichas_rf/RF-019.md) | Categorización Técnica de la Incidencia | **Esencial** | CU-INC-19 |
| Evidencias | [RF-020](../fase%20de%20rfh/fichas_rf/RF-020.md) | Carga y Adjuntos de Evidencias Digitales | Deseable | CU-EVI-20 |
| Numeración | [RF-021](../fase%20de%20rfh/fichas_rf/RF-021.md) | Generación de Código Único de Ticket de Incidencia | **Esencial** | CU-INC-21 |
| Triaje | [RF-022](../fase%20de%20rfh/fichas_rf/RF-022.md) | Determinación Automática de Prioridad Operativa (Triaje) | **Esencial** | CU-INC-22 |
| Asignación | [RF-023](../fase%20de%20rfh/fichas_rf/RF-023.md) | Asignación y Reasignación de Incidencias a Personal Técnico | **Esencial** | CU-INC-23 |
| Diagnóstico | [RF-024](../fase%20de%20rfh/fichas_rf/RF-024.md) | Registro de Diagnóstico Técnico Preliminar y Estimación | **Esencial** | CU-INC-24 |
| Mantenimiento Correctivo | [RF-025](../fase%20de%20rfh/fichas_rf/RF-025.md) | Ejecución y Registro de Mantenimiento Correctivo | **Esencial** | CU-MAN-25 |
| Preventivo | [RF-026](../fase%20de%20rfh/fichas_rf/RF-026.md) | Programación y Calendario de Mantenimientos Preventivos | **Esencial** | CU-MNT-26 |
| Preventivo | [RF-027](../fase%20de%20rfh/fichas_rf/RF-027.md) | Cálculo Automático del Próximo Mantenimiento | Deseable | CU-MNT-27 |
| Alertas | [RF-028](../fase%20de%20rfh/fichas_rf/RF-028.md) | Alertas Visuales de Mantenimientos Vencidos y Próximos | Deseable | CU-MNT-28 |
| Repuestos | [RF-029](../fase%20de%20rfh/fichas_rf/RF-029.md) | Registro de Repuestos y Componentes en Mantenimiento | Opcional | CU-MNT-29 |
| Gobernanza de Incidencias | [RF-030](../fase%20de%20rfh/fichas_rf/RF-030.md) | Máquina de Estados Finita de Incidencias | **Esencial** | CU-INC-30 |
| Notificaciones | [RF-044](../fase%20de%20rfh/fichas_rf/RF-044.md) | Notificaciones Multicanal Asíncronas de Eventos de Soporte | Deseable | CU-MNT-44 |
| Calidad | [RF-045](../fase%20de%20rfh/fichas_rf/RF-045.md) | Conformidad y Validación de Cierre por el Responsable | Deseable | CU-MNT-45 |
| Ejecución Preventiva | [RF-050](../fase%20de%20rfh/fichas_rf/RF-050.md) | Ejecución y Validación de Mantenimiento Preventivo | **Esencial** | CU-MAN-50 |
| Reportes Guiados | [RF-059](../fase%20de%20rfh/fichas_rf/RF-059.md) | Asistente Guiado de Reporte de Fallas vía QR con Árbol Diagnóstico | **Esencial** | CU-MNT-59 |
| Metrología | [RF-061](../fase%20de%20rfh/fichas_rf/RF-061.md) | Protocolos de Calibración, Metrología y Mantenimiento de Instrumentos Especializados | Deseable | CU-MNT-61 |
| Repuestos e Insumos | [RF-068](../fase%20de%20rfh/fichas_rf/RF-068.md) | Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles | Deseable | CU-MNT-68 |
| Base de Conocimientos | [RF-073](../fase%20de%20rfh/fichas_rf/RF-073.md) | Base de Conocimientos Técnicos y Autoservicio de Diagnóstico | Deseable | CU-MNT-73 |
| Trazabilidad Metrológica | [RF-075](../fase%20de%20rfh/fichas_rf/RF-075.md) | Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025 | Deseable | CU-MNT-75 |
| Seguridad Ocupacional (SST) | [RF-080](../fase%20de%20rfh/fichas_rf/RF-080.md) | Consultar hojas de seguridad MSDS y exigir equipos de protección personal por práctica | **Esencial** | CU-SOP-80 |
| Mantenimiento SST | [RF-082](../fase%20de%20rfh/fichas_rf/RF-082.md) | Programar y auditar la inspección periódica de dispositivos de emergencia en laboratorios | **Esencial** | CU-SOP-82 |
| Préstamos de Instrumental | [RF-084](../fase%20de%20rfh/fichas_rf/RF-084.md) | Registrar el préstamo de kits de instrumental menor con checklist y firma táctil digital | **Esencial** | CU-SOP-84 |

### M4 — Analítica, Reportes y Calidad

**Propósito:** Historial de dominio, dashboards, reportes y exportación, indicadores de calidad y evidencias para licenciamiento SUNEDU y acreditación ICACIT.

| Submódulo | RF | Nombre | Prioridad | Caso de uso |
|---|---|---|---|---|
| Trazabilidad | [RF-031](../fase%20de%20rfh/fichas_rf/RF-031.md) | Historial Técnico Auditable del Activo (Timeline) | **Esencial** | CU-ANL-31 |
| Diagnóstico | [RF-032](../fase%20de%20rfh/fichas_rf/RF-032.md) | Detección Automática de Fallas Recurrentes y Obsolescencia | Opcional | CU-ANL-32 |
| Dashboard | [RF-033](../fase%20de%20rfh/fichas_rf/RF-033.md) | Dashboard Operativo en Tiempo Real por Laboratorio | **Esencial** | CU-ANL-33 |
| Reportabilidad | [RF-034](../fase%20de%20rfh/fichas_rf/RF-034.md) | Generación de Reportes Estructurados de Inventario e Incidencias | Deseable | CU-ANL-34 |
| Exportación | [RF-035](../fase%20de%20rfh/fichas_rf/RF-035.md) | Exportación Tabular a Formatos Estándar (CSV / XLSX) | Deseable | CU-ANL-35 |
| Tiempo Real | [RF-036](../fase%20de%20rfh/fichas_rf/RF-036.md) | Actualización del Dashboard en Tiempo Real | Deseable | CU-ANL-36 |
| Consistencia de Datos | [RF-052](../fase%20de%20rfh/fichas_rf/RF-052.md) | Auditoría Automatizada de Consistencia Operacional en Solo Lectura | Deseable | CU-AUD-52 |
| Layouts Interactivos | [RF-058](../fase%20de%20rfh/fichas_rf/RF-058.md) | Visualizador Interactivo 2D de Mapas y Distribución Espacial de Laboratorios | **Esencial** | CU-ANL-58 |
| Economía del Activo | [RF-070](../fase%20de%20rfh/fichas_rf/RF-070.md) | Análisis de Costo Total de Propiedad y Planificación de Bajas | Deseable | CU-REP-70 |
| Gestión de Riesgos | [RF-071](../fase%20de%20rfh/fichas_rf/RF-071.md) | Matriz de Gestión de Riesgos e Impacto Académico de Fallas | Deseable | CU-REP-71 |
| Detección de Anomalías | [RF-072](../fase%20de%20rfh/fichas_rf/RF-072.md) | Detección Explicable de Anomalías Técnicas en Telemetría | Opcional | CU-REP-72 |
| Acreditación y Calidad | [RF-087](../fase%20de%20rfh/fichas_rf/RF-087.md) | Generar el dossier de evidencias para licenciamiento y acreditación universitaria ICACIT y SUNEDU | **Esencial** | CU-ANA-87 |
| Calidad de Servicio | [RF-088](../fase%20de%20rfh/fichas_rf/RF-088.md) | Aplicar encuestas de calidad, orden y satisfacción de infraestructura post-práctica | Deseable | CU-ANA-88 |
| Smart Lab IoT | [RF-089](../fase%20de%20rfh/fichas_rf/RF-089.md) | Monitorear condiciones ambientales críticas y telemetría de sensores IoT en laboratorios | Deseable | CU-ANA-89 |

### M5 — Seguridad, Integridad y Observabilidad

**Propósito:** Capacidades transversales sin pantalla propia salvo el visor de auditoría: auditoría técnica, idempotencia, concurrencia optimista y sondas de salud.

| Submódulo | RF | Nombre | Prioridad | Caso de uso |
|---|---|---|---|---|
| Auditoría | [RF-037](../fase%20de%20rfh/fichas_rf/RF-037.md) | Pistas de Auditoría Inmutables de Operaciones Críticas | **Esencial** | CU-SEG-37 |
| Resiliencia | [RF-038](../fase%20de%20rfh/fichas_rf/RF-038.md) | Garantía de Idempotencia en Operaciones Sensibles | Deseable | CU-SEG-38 |
| Consistencia | [RF-039](../fase%20de%20rfh/fichas_rf/RF-039.md) | Control de Concurrencia Optimista en Entidades Mutables | Deseable | CU-SEG-39 |
| Monitoreo | [RF-040](../fase%20de%20rfh/fichas_rf/RF-040.md) | Sondas de Salud de los Servicios (Health Checks) | **Esencial** | CU-SEG-40 |

### M6 — Gestión Académica de Laboratorios

**Propósito:** Uso académico del laboratorio: grupos y puestos, asistencia y bitácora, reservas y calendario, despacho de insumos por práctica y continuidad ante fallas.

| Submódulo | RF | Nombre | Prioridad | Caso de uso |
|---|---|---|---|---|
| Matrícula y Puestos | [RF-054](../fase%20de%20rfh/fichas_rf/RF-054.md) | Matrícula y Asignación de Estudiantes a Grupos y Puestos de Laboratorio | **Esencial** | CU-ACA-54 |
| Asistencia y Bitácora | [RF-055](../fase%20de%20rfh/fichas_rf/RF-055.md) | Control de Asistencia y Bitácora de Sesiones de Práctica en Laboratorios | **Esencial** | CU-ACA-55 |
| Calendario y Reservas | [RF-062](../fase%20de%20rfh/fichas_rf/RF-062.md) | Calendario y Reservas de Laboratorios, Equipos e Instrumentos | Deseable | CU-ACA-62 |
| Preparación Académica | [RF-063](../fase%20de%20rfh/fichas_rf/RF-063.md) | Verificación de Disponibilidad Previa a Prácticas Académicas | Deseable | CU-ACA-63 |
| Contingencias Académicas | [RF-076](../fase%20de%20rfh/fichas_rf/RF-076.md) | Motor de Planificación de Alternativas ante Indisponibilidad Crítica | Opcional | CU-ACA-76 |
| Despacho de Materiales | [RF-079](../fase%20de%20rfh/fichas_rf/RF-079.md) | Gestionar la solicitud, despacho y devolución de insumos vinculados a guías de práctica | **Esencial** | CU-ACA-79 |
| Portal Estudiante | [RF-083](../fase%20de%20rfh/fichas_rf/RF-083.md) | Consultar estaciones disponibles y gestionar turnos libres para estudiantes en modalidad Open Lab | Deseable | CU-ACA-83 |
| Investigación | [RF-085](../fase%20de%20rfh/fichas_rf/RF-085.md) | Registrar la bitácora de uso y corridas experimentales en equipamiento de alta gama | Deseable | CU-ACA-85 |
