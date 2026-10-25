# PROPUESTA DE EVOLUCIÓN ESTRATÉGICA: SGL-UNSCH HACIA UN SISTEMA DE GESTIÓN INTELIGENTE DE LABORATORIOS

**Documento:** Propuesta de Evolución y Diferenciación Estratégica  
**Proyecto:** Sistema de Gestión de Activos TI e Instrumental de Laboratorios de la UNSCH (IS-488)  
**Fecha:** 25 de octubre de 2026  
**Estado:** Formalizado e Integrado en el Catálogo Canónico de Requisitos Funcionales (RF-001 al RF-077)  
**Especificación Técnica de Detalle (SGL-ESP-CAP-2026-001):** [`docs/fase de rfh/ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md`](./ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md)  
**Referencias Normativas y Técnicas:**  
* Directiva N.º 0006-2021-EF/54.01 y R.D. N.º 0004-2026-EF/54.01 (Gestión de Bienes Muebles Patrimoniales - MEF / DGA).
* Ley N.º 29733 (Protección de Datos Personales en el Perú) y su Reglamento vigente (31 de marzo de 2025).
* ISO 55001:2024 (Gestión de Activos) e ISO/IEC 19770-1 (Gestión de Activos de Software y TI).
* ISO/IEC 17025:2017 (Requisitos generales para la competencia de los laboratorios de ensayo y calibración).
* OWASP ASVS 5.0 (Application Security Verification Standard) y WCAG 2.2 (Web Content Accessibility Guidelines).


---

## 1. Diagnóstico Estratégico y Propósito de Diferenciación ("La Vaca Morada")

Los 61 requisitos funcionales base constituyen una plataforma sólida para el inventario técnico, soporte y administración de laboratorios. No obstante, existe la oportunidad de evolucionar el SGL-UNSCH de un sistema puramente transaccional hacia una plataforma de **disponibilidad operativa y continuidad académica**.

La diferenciación clave ("la vaca morada") radica en transformar la interrogante institucional:
* **Enfoque reactivo tradicional:** *«¿Qué equipos tenemos en el inventario?»*
* **Enfoque proactivo inteligente:** *«¿Podemos realizar con total certeza todas las prácticas académicas programadas para mañana? ¿Qué factores podrían impedirlo y qué acciones concretas debemos ejecutar hoy para garantizar el 100% de operatividad?»*

Esta ventaja competitiva se materializa al articular la gestión patrimonial, el soporte técnico y la programación académica real de la universidad, superando las limitaciones de sistemas generalistas como GLPI o Snipe-IT.

---

## 2. Los Cuatro Pilares de Innovación Diferenciadora

### A. Centro de Preparación Académica Inteligente (*Lab Readiness Hub*)
Evalúa antes del inicio de cada jornada si un laboratorio reúne las condiciones técnico-académicas mínimas para una sesión práctica determinada:
* **Verificación de dependencias:** Distingue entre una computadora encendida/conectada y un puesto *didácticamente apto* (con el software especializado requerido, periféricos íntegros y credenciales válidas).
* **Capacidad operativa calculada:** Monitorea el ratio de puestos aptos frente a los alumnos matriculados (ej. 25 alumnos requeridos vs. 22 puestos verificados = 88% de capacidad).
* **Plan de mitigación asistido:** Notifica al docente antes de la clase y sugiere puestos sustitutos compatibles o reubicación de alumnos sin conflictos.

### B. Pasaporte Digital Universal del Activo
Consolida en una interfaz unificada la historia de 360 grados del equipo o instrumento, accesible mediante escaneo de su código QR institucional:
* **Historial consolidado:** Datos de adquisición, financiamiento, ubicación física, especificaciones técnicas, componentes internos, software licenciado, bitácora de mantenimiento, incidencias, calibraciones metrológicas y récord de uso docente.
* **Control de consistencia contextual:** Detección de incoherencias lógicas (ej. activo marcado como disponible que simultáneamente figura en préstamo o con ticket de falla abierta).

### C. Motor Explicable de Decisiones para Mantenimiento y Renovación (TCO & Riesgo)
Evalúa periódicamente variables críticas (frecuencia histórica de averías, tiempo de indisponibilidad, antigüedad, costo acumulado de repuestos, vigencia de garantía y severidad en la docencia):
* **Recomendación basada en reglas transparentes:** Genera diagnósticos explicables (ej. *«Equipo LAB-PC-024: Se recomienda evaluación para baja/reemplazo por tasa de falla superior al umbral y recurrencia de interrupciones en clases prácticas»*).
* **Seguridad jurídica e institucional:** La toma de decisiones financieras o patrimoniales no es delegada ciegamente a algoritmos, sino que asiste al comité evaluador de la UNSCH respetando las directivas públicas.

### D. Gemelo Operativo 2D del Laboratorio
Evoluciona el mapa de distribución espacial en un tablero interactivo de supervisión operativa:
* **Supervisión contextual en vivo:** Visualización en cuadrícula interactiva del estado de cada puesto (operativo, en incidencia, en mantenimiento preventivo, en sesión académica activa).
* **Asignación visual de contingencias:** Permite al técnico o docente reubicar visualmente alumnos a puestos alternos disponibles ante fallas imprevistas.

---

## 3. Catálogo de Candidatos Incorporados (RF-062 al RF-077)

Se incorporan 16 nuevos Requisitos Funcionales distribuidos en los seis módulos del sistema:

| Código | Requisito Funcional | Módulo Responsable | Prioridad Formal | Propósito Central |
| :---: | :--- | :---: | :---: | :--- |
| **RF-062** | Calendario y Reservas de Laboratorios, Equipos e Instrumentos | M6: Gestión Académica | **Deseable (P1)** | Programación horaria de ambientes y recursos especiales, previniendo conflictos de horario y solapamiento. |
| **RF-063** | Verificación de Disponibilidad Previa a Prácticas Académicas | M6: Gestión Académica | **Deseable (P1)** | Auditoría previa automatizada de software, periféricos e instrumental requeridos para cada sesión práctica. |
| **RF-064** | Pasaporte Digital Integral de Activos con Historial Multidimensional | M2: Inventario y Activos | **Deseable (P1)** | Vista 360° unificada técnica, patrimonial, académica y financiera vinculada al código QR del activo. |
| **RF-065** | Modo Móvil Offline-First para Inventarios y Conciliaciones Físicas | M2: Inventario y Activos | **Deseable (P1)** | Operatividad sin conexión a red en sótanos o ambientes aislados mediante almacenamiento local e indexado (IndexedDB). |
| **RF-066** | Gestión de Garantías, Proveedores y Contratos de Mantenimiento | M2: Inventario y Activos | **Deseable (P1)** | Control de vigencia de pólizas de garantía de fábrica, contratos de servicio tercerizado y datos de contacto de proveedores. |
| **RF-067** | Gestión de Licencias de Software y Matriz de Compatibilidad | M2: Inventario y Activos | **Deseable (P1)** | Inventario de licencias (software libre, privativo, institucional) y verificación de cobertura para asignaturas matriculadas. |
| **RF-068** | Gestión de Existencias, Reservas y Trazabilidad de Repuestos y Consumibles | M3: Mesa de Ayuda | **Deseable (P1)** | Control de stock mínimo en almacén, kardex de piezas utilizadas y alertas por desabastecimiento. |
| **RF-069** | Reconciliación Patrimonial Institucional bajo Directiva MEF | M2: Inventario y Activos | **Esencial (P0)** | Validación de consistencia con el catálogo oficial SBN/MEF y generación de reportes bajo la Directiva 0006-2021-EF/54.01. |
| **RF-070** | Análisis de Costo Total de Propiedad (TCO) y Planificación de Bajas | M4: Analítica y Reportes | **Deseable (P1)** | Cálculo del costo acumulado de mantenimiento, depreciación y emisión de índices para renovación de activos. |
| **RF-071** | Matriz de Gestión de Riesgos e Impacto Académico de Fallas | M4: Analítica y Reportes | **Deseable (P1)** | Cuantificación del riesgo operativo clasificando el impacto de averías en asignaturas críticas y horas lectivas. |
| **RF-072** | Detección Explicable de Anomalías Técnicas en Telemetría | M4: Analítica y Reportes | **Opcional (P2)** | Identificación de patrones atípicos (sobretemperatura sostenida, degradación de SMART) y sugerencia de acciones. |
| **RF-073** | Base de Conocimientos Técnicos y Autoservicio de Diagnóstico | M3: Mesa de Ayuda | **Deseable (P1)** | Repositorio estructurado de soluciones a fallas frecuentes y manuales de procedimiento para técnicos y docentes. |
| **RF-074** | Gestión de Configuraciones y Dependencias Topológicas entre Activos | M2: Inventario y Activos | **Opcional (P2)** | Mapeo jerárquico de relaciones de dependencia (ej. equipo dependiente de SAI/UPS, switch o compresor central). |
| **RF-075** | Certificados y Trazabilidad Metrológica bajo Estándar ISO/IEC 17025 | M3: Mesa de Ayuda | **Deseable (P1)** | Registro de patrones de calibración, laboratorios acreditados externos, incertidumbre de medida y cadena de custodia. |
| **RF-076** | Motor de Planificación de Alternativas ante Indisponibilidad Crítica | M6: Gestión Académica | **Opcional (P2)** | Reasignación dinámica de puestos o sugerencia de laboratorios espejo ante incidentes graves antes de una práctica. |
| **RF-077** | Interoperabilidad e Ingesta con Sistemas Institucionales | M1: Identidad y Seguridad | **Deseable (P1)** | Conectores API y esquemas seguros de sincronización con bases de datos académicas y de personal de la UNSCH. |

---

## 4. Marco de Implementación por Oleadas Técnicas

Para asegurar la estabilidad sistémica, la evolución se ejecuta en cinco oleadas progresivas:

1. **Oleada 0 — Auditoría y Consolidación de Base (RF-001 al RF-061):**
   * Validación estricta del esquema de datos, permisos RBAC, transacciones ACID y pruebas de linter con 0 errores.
2. **Oleada 1 — Cierre de Brechas Operativas y Cumplimiento Normativo:**
   * Garantías, contratos, licencias de software, repuestos y reconciliación patrimonial formal MEF (`RF-066`, `RF-067`, `RF-068`, `RF-069`).
3. **Oleada 2 — Integración de la Experiencia Académica y Trazabilidad:**
   * Calendario de reservas, disponibilidad pre-sesión, pasaporte digital 360° y modo offline (`RF-062`, `RF-063`, `RF-064`, `RF-065`).
4. **Oleada 3 — Inteligencia Operativa y Reducción de Riesgos:**
   * Indicadores TCO, gestión de riesgos académicos, metrología avanzada, topología de dependencias y base de conocimiento (`RF-070`, `RF-071`, `RF-073`, `RF-074`, `RF-075`).
5. **Oleada 4 — Automatización de Contingencias e Interoperabilidad:**
   * Detección de anomalías, reasignación automática de puestos e integraciones institucionales (`RF-072`, `RF-076`, `RF-077`).

---

## 5. Indicadores Clave de Éxito Operativo (KPIs)

| Indicador | Propósito y Demostración | Fuente de Medición |
| :--- | :--- | :--- |
| **Preparación Académica (*Lab Readiness*)** | % de prácticas cuyas estaciones y recursos requeridos están 100% aptos antes del inicio. | M6 / Bitácora de pre-verificación. |
| **Exactitud Patrimonial** | Proporción de activos físicos contrastados sin discrepancias con el inventario oficial. | M2 / Conciliación y auditorías. |
| **Eficacia del Mantenimiento Preventivo** | % de órdenes de mantenimiento ejecutadas estrictamente dentro del cronograma previsto. | M3 / Órdenes preventivas cerradas. |
| **Impacto Académico de Averías** | Cantidad de horas lectivas de prácticas suspendidas o reubicadas debido a fallas técnicas. | M4 / Matriz de riesgo operativo. |
| **Tasa de Utilización Real de Laboratorios** | Ratio entre horas efectivas de uso en docencia e investigación vs. capacidad instalada total. | M6 / Bitácora de sesiones y reservas. |
| **Tiempo Medio de Recuperación (MTTR)** | Promedio de minutos u horas transcurridos desde el reporte de falla hasta su restitución funcional. | M3 / Trazabilidad de tickets. |
| **Calidad e Integridad de Datos** | % de fichas técnicas completas sin omisión de números de serie, códigos o responsables. | M5 / Health checks y validadores. |
