# Diagnóstico institucional y plan de ejecución del Sistema de Gestión de Activos TI — UNSCH

**Versión:** 1.0  
**Fecha de elaboración:** 24 de octubre de 2026  
**Entrega objetivo del piloto académico:** 14 de noviembre de 2026  
**Curso:** Arquitectura de Software (IS-488)  
**Institución:** Universidad Nacional de San Cristóbal de Huamanga (UNSCH)

> **Criterio de evidencia:** los datos procedentes de SUNEDU describen la situación evaluada en **2018**. No constituyen un inventario vigente en 2026. Las tecnologías, funciones y fechas descritas como propuestas son decisiones de diseño para el proyecto, no exigencias directas de SUNEDU.

## 1. Fuentes documentales

1. **Resolución del Consejo Directivo N.º 050-2018-SUNEDU/CD** (4 páginas), fechada el 30 de mayo de 2018. Fuente primaria del otorgamiento de la licencia institucional.
   - URL: https://www.gob.pe/institucion/sunedu/normas-legales/584020-050-2018-sunedu-cd
2. **Anexo N.º 01 de la Resolución N.º 050-2018-SUNEDU/CD** (22 páginas). Describe las Condiciones Básicas de Calidad (CBC), incluidas infraestructura, laboratorios, talleres, equipamiento, sistemas de información y mantenimiento.
   - URL: https://www.sunedu.gob.pe/resolucion-del-consejo-directivo-no-050-2018-sunedu-cd-anexo/

## 2. Información institucional confirmada en 2018

| Indicador | Cantidad documentada | Ubicación de evidencia |
|---|---:|---|
| Laboratorios | **123** | Anexo N.º 01, p. 3, Condición III |
| Talleres | **33** | Anexo N.º 01, p. 3, Condición III |
| Locales académicos conducentes a grado | **4** | Anexo N.º 01, p. 3 |
| Distribución de los cuatro locales | **3 en Ayacucho y 1 en Cusco** | Anexo N.º 01, p. 3 |
| Programas de estudios reconocidos | **68** | Resolución, p. 3, artículo segundo |

### 2.1 Distribución por local

| Código de local | Laboratorios | Talleres |
|---|---:|---:|
| SL01 | 121 | 27 |
| SL03 | 0 | 2 |
| SL04 | 0 | 4 |
| F01L02 | 2 | 0 |
| **Total** | **123** | **33** |

**Fuente:** Anexo N.º 01, página 3, Condición III. La fuente indica que los locales académicos disponían de electricidad, telefonía e internet durante la verificación de 2018.

### 2.2 Hallazgos de infraestructura y mantenimiento

El anexo registra que la universidad declaró procedimientos para la gestión de residuos peligrosos, almacenamiento y disposición final de equipos electrónicos e informáticos desechados, así como un plan de mantenimiento de infraestructura y equipamiento. La resolución recomendó cumplir las acciones establecidas en ese plan y en los instrumentos de seguridad aplicables.

**Interpretación para el proyecto:** estos antecedentes justifican estudiar una plataforma que concentre identificación, estado, incidencias, mantenimientos, responsables y evidencia documental de activos TI. **No prueban** que en 2026 la universidad carezca de un sistema existente ni que los 123 laboratorios estén activos actualmente.

## 3. Necesidades de gestión propuestas

| Necesidad | Funcionalidad propuesta | Prioridad |
|---|---|---|
| Identificación de equipos por laboratorio | Inventario de activos, categorías, series y QR | Crítica |
| Estado operativo y diagnóstico | Estados, incidencias, prioridades y asignaciones | Crítica |
| Planificación del mantenimiento | Mantenimiento preventivo y correctivo, alertas | Crítica |
| Trazabilidad técnica y administrativa | Historial de cambios, responsables y evidencias | Alta |
| Supervisión y toma de decisiones | Dashboards, filtros y reportes por unidad académica | Alta |

> Estas funciones son requisitos de diseño del proyecto, **no obligaciones de implementación tecnológica formuladas por SUNEDU**.

## 4. Información pendiente para utilizar datos reales

| Información | Unidad a consultar | Uso en la implementación |
|---|---|---|
| Relación actualizada de laboratorios | Facultades / administración institucional | Catálogo real de laboratorios |
| Facultades y escuelas vigentes | Secretaría General / registros académicos | Jerarquía institucional |
| Inventario detallado de equipos | Responsables de laboratorios / patrimonio | Catálogo de activos |
| Códigos patrimoniales | Oficina de Patrimonio | Conciliación y detección de duplicados |
| Responsables y técnicos | Escuelas / OTI / laboratorios | Usuarios, perfiles y autorizaciones |
| Historial de mantenimientos | Soporte técnico y responsables | Carga de registros históricos |
| Protocolos de mantenimiento | Áreas institucionales competentes | Reglas de mantenimiento |
| Existencia de laboratorios y equipos IoT | Escuelas y responsables técnicos | Validación de activos especializados |
| Autorización de uso de información real | Autoridades o responsables competentes | Requisitos para piloto con información institucional |

**Restricción:** los PDF de SUNEDU no son un inventario individual de computadoras, routers, switches, sensores u otros activos. Tampoco acreditan un laboratorio denominado específicamente «IoT» en operación en 2026.

## 5. Modelo funcional

```text
UNSCH
└── Facultad
    └── Escuela profesional
        └── Laboratorio
            └── Activo TI
                ├── Incidencias
                ├── Mantenimientos
                ├── Evidencias
                └── Historial y auditoría
```

### 5.1 Entidades principales de base de datos

| Entidad | Campos propuestos |
|---|---|
| Facultad | id, nombre, codigo, estado |
| Escuela | id, facultad_id, nombre, estado |
| Laboratorio | id, escuela_id, codigo, nombre, ubicacion, responsable_id |
| Activo | id, laboratorio_id, codigo_interno, codigo_patrimonial, serie, marca, modelo, categoria, estado |
| Usuario | id, nombre, correo, rol, estado |
| Incidencia | id, activo_id, prioridad, descripcion, estado, tecnico_id, fecha_registro |
| Mantenimiento | id, activo_id, tipo, fecha_programada, fecha_ejecucion, resultado |
| Evidencia | id, entidad_tipo, entidad_id, ruta_archivo, fecha |
| Auditoria | id, usuario_id, accion, entidad, entidad_id, fecha |

**Consideraciones:**
- Incorporar, cuando esté validado, el código del local de SUNEDU como referencia histórica de la ubicación.
- Un activo debe conservar su historial al ser trasladado entre laboratorios.
- Aplicar claves únicas, integridad referencial, control de concurrencia y registro de operaciones críticas.
- Los códigos de ejemplo del piloto no deben confundirse con códigos patrimoniales oficiales.

## 6. Tecnologías propuestas

| Componente | Tecnología | Decisión |
|---|---|---|
| Interfaz web | Next.js, TypeScript, Tailwind CSS | Implementar |
| Backend | NestJS, TypeScript | Implementar |
| Microservicios | Tres servicios de negocio moderados | Implementar |
| Base de datos principal | PostgreSQL | Implementar |
| Base de datos administrada | Supabase **o** Neon | Escoger una si se requiere |
| Autenticación y permisos | JWT + RBAC | Implementar |
| Caché | Redis | Implementar |
| Mensajería | RabbitMQ | Implementar |
| Contenedores | Docker | Implementar |
| Kubernetes | k3d para el piloto | Implementar en entorno controlado |
| Integración y despliegue | GitHub Actions | Implementar |
| Métricas y monitoreo | Prometheus, Grafana | Implementar |
| IaC | Terraform y manifiestos Kubernetes | Alcance acotado |
| Actualizaciones en tiempo real | Supabase Realtime **o** SSE | Escoger un mecanismo |
| RAG / IA | Consulta asistida de manuales técnicos autorizados | Opcional / demostrativo |
| AWS, Azure y Google Cloud | Comparativa de opciones de evolución | Documentar, no desplegar en todas |
| Cloudflare | DNS, HTTPS o túnel controlado | Opcional |

### 6.1 Distribución propuesta de servicios

1. **Servicio de identidad y organización:** autenticación, roles, permisos, facultades, escuelas, laboratorios y responsables.
2. **Servicio de activos:** inventario, identificación, QR, características, ubicaciones y transferencias.
3. **Servicio de operación:** incidencias, técnicos, mantenimientos, alertas, historial operativo y eventos.

Los dashboards pueden construirse inicialmente a partir de APIs de lectura y consultas optimizadas, evitando crear un microservicio independiente si no es necesario.

### 6.2 RAG como extensión opcional

Una funcionalidad demostrativa sería permitir al técnico consultar manuales autorizados de mantenimiento y recibir una respuesta con referencias verificables. Debe tratarse como apoyo a la consulta documental: **no reemplaza el diagnóstico técnico ni ejecuta modificaciones automáticas sobre activos**.

## 7. Cronograma de ejecución (24 de octubre a 14 de noviembre de 2026)

| Fase | Fechas | Actividades | Entregable |
|---|---|---|---|
| **0. Línea base institucional** | 24–26 oct. | Registrar evidencia SUNEDU, delimitar piloto, organizar fuentes, elaborar estructura institucional y solicitar inventario | SDD inicial, matriz de fuentes y alcance |
| **1. Backend y datos** | 27–30 oct. | PostgreSQL; autenticación, permisos y endpoints para jerarquía y activos; contrato OpenAPI | APIs funcionales |
| **2. Frontend e inventario** | 31 oct.–3 nov. | Interfaz responsive, registro, consulta, búsqueda, QR y fichas técnicas | Inventario integrado |
| **3. Incidencias y mantenimiento** | 4–6 nov. | Prioridad, técnicos, estados, prevención, corrección, evidencias, alertas | Ciclo de atención completo |
| **4. Arquitectura distribuida** | 7–9 nov. | Docker, Redis, RabbitMQ, k3d, Prometheus, Grafana, GitHub Actions | Servicios desplegados y observados |
| **5. Validación y entrega** | 10–14 nov. | Pruebas funcionales, integración, seguridad, k6, SDD, C4, ADR, correcciones y sustentación | Piloto académico y dossier de evidencias |

**Criterio de planificación:** RAG, despliegue multi-cloud e integraciones institucionales no verificadas son extensiones subordinadas a la entrega del núcleo funcional.

## 8. Checklist de aceptación

- [ ] Inicio y cierre de sesión según rol.
- [ ] Registro de facultades, escuelas y laboratorios.
- [ ] Cada activo cuenta con identificador único y QR funcional.
- [ ] Registro, asignación, seguimiento y cierre de incidencias.
- [ ] Programación y consulta de mantenimientos.
- [ ] Historial de actividades y auditoría de operaciones críticas.
- [ ] Dashboard por laboratorio y filtros organizacionales.
- [ ] API documentada mediante OpenAPI.
- [ ] Servicios ejecutados mediante Docker y piloto Kubernetes.
- [ ] Integración funcional demostrable de Redis y RabbitMQ.
- [ ] GitHub Actions ejecuta construcción y pruebas.
- [ ] Resultados medidos de pruebas k6 (50 usuarios concurrentes como carga inicial; estrés progresivo hasta 100–200 si el entorno lo admite).
- [ ] Métricas, logs y health checks disponibles.
- [ ] Documentación SDD, diagramas C4 y decisiones ADR terminadas.
- [ ] Datos de 2018 diferenciados del inventario vigente.

## 9. Estructura inicial para importar inventarios

Crear `inventario-piloto.csv` con las siguientes columnas:

```csv
codigo_local,facultad,escuela,laboratorio,codigo_activo,categoria,marca,modelo,serie,estado,responsable,fuente_verificacion
```

Para desarrollo se podrán usar **datos sintéticos identificados expresamente como simulados**. Los datos reales deben ser autorizados y validados por sus responsables antes de incorporarse al sistema.

## 10. Riesgos y decisiones

| Riesgo | Medida propuesta |
|---|---|
| Datos institucionales de 2018 desactualizados | Diferenciar línea base histórica de levantamiento 2026 |
| Ausencia de inventario real | Usar datos sintéticos hasta obtener autorización |
| Exceso de tecnologías para un plazo corto | Priorizar inventario, incidencias y mantenimiento |
| Fragmentación excesiva en microservicios | Limitar a tres dominios iniciales |
| Dependencia de plataformas pagadas | Priorizar recursos locales o de bajo costo |
| Uso indebido de datos institucionales | Controlar acceso, permisos, auditoría y respaldos |
| Interpretación errónea del licenciamiento | Verificar estado actual de licencia; la resolución concedió originalmente seis años desde notificación |
| Equipamiento IoT no documentado | Considerar IoT capacidad futura hasta verificación |

## 11. Diferencia entre entrega académica y puesta en producción institucional

### Piloto académico

- Infraestructura controlada y alcance pequeño.
- Uno o dos laboratorios representativos o datos simulados.
- Demostración de funcionalidades principales y atributos arquitectónicos.
- Pruebas, documentación y registro de resultados.

### Producción institucional real

Requiere condiciones adicionales:

1. Autorización formal de las unidades competentes.
2. Inventario vigente, validado y conciliado con patrimonio.
3. Designación de administradores y responsables operativos.
4. Política de usuarios, permisos y protección de información.
5. Respaldos, recuperación y procedimiento de restauración probado.
6. Dominio, HTTPS, monitoreo y procedimientos de incidentes.
7. Validación de seguridad, rendimiento y aceptación de usuarios.
8. Procedimiento de operación, soporte y mantenimiento continuo.

**Resultado objetivo del 14 de noviembre:** piloto académico operativo, documentado y probado; **no** una declaración de despliegue institucional autorizado.

## 12. Conclusiones

1. SUNEDU verificó en 2018 la existencia declarada de **123 laboratorios y 33 talleres** en cuatro locales académicos conducentes a grado de la UNSCH.
2. La documentación acredita antecedentes de seguridad, disposición de equipos electrónicos y planificación del mantenimiento, que pueden sustentar la pertinencia de mejorar la trazabilidad de activos TI.
3. Los PDF **no ofrecen** relación actualizada de activos individuales ni acreditan laboratorios IoT operativos en 2026.
4. El desarrollo debe empezar por inventario, QR, incidencias, mantenimiento y permisos, integrando después capacidades de arquitectura distribuida.
5. El cronograma propuesto entrega un **piloto académico** hasta la segunda semana de noviembre; una producción institucional real depende de validación, autorizaciones e inventario actualizado.

## 13. Referencias internas a los PDF aportados

- **Resolución N.º 050-2018-SUNEDU/CD, p. 3:** decisión de otorgamiento, vigencia original de seis años, programas reconocidos y recomendaciones de mantenimiento.
- **Anexo N.º 01, p. 3:** Condición III; cantidad de locales, laboratorios, talleres, servicios y gestión de equipamiento.
- **Anexo N.º 01, pp. 2–3:** sistemas de información institucional y Condiciones Básicas de Calidad.

---

*Documento de planificación elaborado a partir de los PDF de SUNEDU aportados y del alcance de desarrollo previamente definido para el Sistema de Gestión de Activos TI de la UNSCH. Las recomendaciones técnicas son propuestas de ingeniería, no afirmaciones contenidas en SUNEDU.*
