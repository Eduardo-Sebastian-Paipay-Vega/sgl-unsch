#!/usr/bin/env python3
"""Script generador de fichas canónicas RF v2.0 (ISO 29148) para IS-488 - Lote 3 (RF-015 a RF-024)."""
from pathlib import Path

FICHAS_DIR = Path("docs/fase de rfh/fichas_rf")
FICHAS_DIR.mkdir(parents=True, exist_ok=True)

FICHAS_DATA = [
    {
        "id": "RF-015",
        "title": "RF-015: Consulta Detallada de Ficha Técnica y Estado",
        "name": "Visualizar la información patrimonial, técnica, operativa y de custodia de un activo tecnológico",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Consulta",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Frontend y Servicios Móviles (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Soporte",
        "use_case": "[CU-ACT-15](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-015)",
        "normative": "Cuando un usuario autenticado consulte un activo mediante su UUID o lectura del código QR con sesión, el sistema deberá entregar la ficha digital completa con datos patrimoniales, especificaciones técnicas JSONB, condición operativa, disponibilidad y acceso a su historial inmutable.",
        "description": "El sistema presenta la vista administrativa central de cada equipo. Despliega la información de marca, serie, ubicación física, responsable de custodia, resumen de incidencias recientes y enlaces para apertura de reportes o mantenimiento.",
        "objective": "Disponer de una consola centralizada de información técnica y operativa para cada equipo del laboratorio.",
        "actors": [
            ("Personal Autenticado", "Principal", "Consulta la ficha técnica del equipo"),
            ("Servicio de Control de Acceso", "Secundario", "Filtra la visibilidad de datos sensibles según rol"),
        ],
        "trigger": "Petición HTTP GET al endpoint de ficha de activo con sesión válida.",
        "scope_in": "Entrega de ficha completa, datos técnicos, estados desacoplados y resumen de incidencias.",
        "scope_out": "Visualización pública reducida sin credenciales (cubierta en RF-047).",
        "pre": [
            ("PRE-01", "El usuario tiene sesión activa autenticada."),
            ("PRE-02", "El activo solicitado existe en la base de datos."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Parámetro de ruta", "Activo registrado"),
        ],
        "outputs": [
            ("SAL-01", "Ficha técnica completa y estados del activo", "Personal Autenticado", "JSON (HTTP 200)", "Consulta exitosa"),
            ("SAL-02", "Error por activo no encontrado", "Personal Autenticado", "JSON (HTTP 404)", "EX-01"),
            ("SAL-03", "Error por falta de sesión válida", "Personal Autenticado", "JSON (HTTP 401)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El sistema entrega la entidad de activo con sus tres ejes de estado y relaciones jerárquicas."),
        ],
        "post_err": "Si la consulta es denegada o el ID no existe, no se entrega ningún dato técnico.",
        "flow": [
            "El actor remite la petición de consulta indicando el UUID del activo.",
            "El sistema valida la autenticación del usuario.",
            "El sistema consulta el registro del activo en la base de datos con sus relaciones jerárquicas.",
            "El sistema entrega la ficha técnica completa con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "Si el actor cuenta con rol ADMIN o RESPONSABLE_LAB, el sistema incluye notas internas de compra y observaciones patrimoniales reservadas."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El identificador no existe en la base de datos → el sistema responde con código HTTP 404 Not Found y ASSET_NOT_FOUND → no se entrega información."),
            ("EX-02 (paso 2)", "La petición carece de sesión autenticada → el sistema redirige a la vista pública restringida (RF-047) o responde con código HTTP 401 Unauthorized → no se expone la ficha privada."),
        ],
        "rn": [
            ("RN-ACT-18", "La ficha completa requiere sesión activa; las observaciones privadas solo son visibles para administradores y custodios del laboratorio. Fuente: Hallazgo C-08 y corrección CR-05."),
            ("RN-ACT-19", "La ficha de activo debe mostrar los tres ejes de estado de forma explícita y diferenciada. Fuente: Corrección CR-01."),
        ],
        "val": [
            ("VAL-01", "Validación de sesión autenticada en el encabezado o cookie", "Paso 2", "EX-02"),
            ("VAL-02", "Existencia del UUID en la tabla activos", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Consulta exitosa de ficha técnica completa", [
                "Dado que un docente autenticado consulta un activo de su laboratorio",
                "Cuando solicita la ficha del equipo",
                "Entonces el sistema responde con código HTTP 200",
                "Y entrega los datos de marca, serie, estados desacoplados y posición física",
            ]),
            ("CA-02 Rechazo por activo inexistente o falta de autenticación", [
                "Dado que se consulta un UUID no registrado o sin sesión válida",
                "Cuando se procesa la solicitud",
                "Entonces el sistema responde con código HTTP 404 o HTTP 401 según el caso",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("RN-ACT-18", "CA-01"),
            ("RN-ACT-19", "CA-01"),
        ],
        "tests": [
            ("test_consulta_ficha_activo_autenticado", "integración", "backend/test/activos/ficha.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI como entidad consultada."),
            ("DEP-02", "RF-014 — Estados Desacoplados para presentación de condición técnica."),
        ],
        "rnf": ["RNF-02: Responsividad en pantallas móviles y escritorio.", "RNF-10: Autorización por roles."],
        "trace": [
            ("Caso de uso", "CU-ACT-15"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos y vistas agregadas"),
            ("API", "GET /api/v1/activos/{id}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se incluirá botón directo para apertura de orden de servicio desde la ficha?", "EVALUACION_DETALLADA_RF_001_040.md", "Coordinador de Soporte"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-016",
        "title": "RF-016: Motor de Búsqueda Multicriterio de Inventario",
        "name": "Localizar activos mediante coincidencia parcial o exacta sobre código, serie, marca o modelo",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Búsqueda",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Persistencia y Consultas (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio",
        "use_case": "[CU-ACT-16](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-016)",
        "normative": "Cuando un usuario ingrese un término de búsqueda en la barra de localización de inventario, el sistema deberá consultar de forma indexada los campos de código institucional, número de serie, marca, modelo y alias de sala, retornando la colección paginada de coincidencias dentro de su ámbito autorizado.",
        "description": "El sistema proporciona un motor de búsqueda indexado mediante operadores trigram (pg_trgm) o B-Tree en PostgreSQL. Facilita encontrar un equipo entre cientos de registros a partir de fragmentos de serie o códigos parciales.",
        "objective": "Permitir la ubicación ágil de registros de activos para inspección o derivación técnica.",
        "actors": [
            ("Personal Autenticado", "Principal", "Ingresa términos de búsqueda y revisa resultados"),
        ],
        "trigger": "Petición HTTP GET al endpoint de búsqueda con parámetro q.",
        "scope_in": "Búsqueda por texto en código, serie, marca y modelo, con paginación y ordenamiento.",
        "scope_out": "Búsqueda semántica por lenguaje natural o búsqueda fonética.",
        "pre": [
            ("PRE-01", "La tabla activos cuenta con índices B-Tree y de texto configurados."),
        ],
        "inputs": [
            ("EN-01", "termino_busqueda", "Texto", "Sí", "Parámetro de consulta", "Cadena entre 2 y 50 caracteres"),
            ("EN-02", "numero_pagina", "Entero", "No", "Parámetro de consulta", "Número mayor o igual a 1 (defecto 1)"),
            ("EN-03", "limite_pagina", "Entero", "No", "Parámetro de consulta", "Rango entre 5 y 100 (defecto 20)"),
        ],
        "outputs": [
            ("SAL-01", "Lista paginada de activos coincidentes y metadata", "Personal Autenticado", "JSON (HTTP 200)", "Búsqueda exitosa"),
            ("SAL-02", "Error por término de búsqueda menor a dos caracteres", "Personal Autenticado", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El sistema entrega los resultados coincidentes respetando la paginación solicitada."),
        ],
        "post_err": "Si los parámetros son inválidos, se entrega mensaje descriptivo de validación.",
        "flow": [
            "El actor ingresa un fragmento de serie o código en el campo de búsqueda.",
            "El sistema valida que la cadena contenga al menos dos caracteres.",
            "El sistema aplica el filtro de ámbito territorial del usuario.",
            "El sistema ejecuta la consulta indexada en PostgreSQL con limit y offset.",
            "El sistema retorna los registros encontrados con el total de coincidencias.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Si no existen coincidencias, el sistema retorna una lista vacía con total igual a cero y código HTTP 200."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El término de búsqueda contiene menos de dos caracteres → el sistema responde con código HTTP 422 Unprocessable Entity y SEARCH_TERM_TOO_SHORT → no se ejecuta la consulta."),
        ],
        "rn": [
            ("RN-ACT-20", "Los resultados de búsqueda deben respetar estrictamente el ámbito de autorización del usuario que realiza la consulta. Fuente: Regla de seguridad RNF-02."),
            ("RN-ACT-21", "La búsqueda debe soportar coincidencia sin distinción de mayúsculas ni minúsculas. Fuente: Criterio de usabilidad."),
        ],
        "val": [
            ("VAL-01", "Longitud mínima de dos caracteres en el término de búsqueda", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Búsqueda exitosa por fragmento de código institucional", [
                "Dado que un usuario busca el término 'LA18-PC'",
                "Cuando el sistema procesa la consulta",
                "Entonces responde con código HTTP 200",
                "Y entrega los activos cuyos códigos contienen dicho fragmento",
            ]),
            ("CA-02 Rechazo por término de búsqueda insuficiente", [
                "Dado que un usuario ingresa una sola letra como término de búsqueda",
                "Cuando se envía la solicitud",
                "Entonces el sistema responde con código HTTP 422 y error 'SEARCH_TERM_TOO_SHORT'",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-20", "CA-01"),
            ("RN-ACT-21", "CA-01"),
        ],
        "tests": [
            ("test_busqueda_multicriterio_activos", "integración", "backend/test/activos/busqueda.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI como catálogo evaluado."),
        ],
        "rnf": ["RNF-03: Rendimiento con tiempo de respuesta inferior a dos segundos.", "RNF-17: Índices B-Tree optimizados."],
        "trace": [
            ("Caso de uso", "CU-ACT-16"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (índices en codigo, serie, marca, modelo)"),
            ("API", "GET /api/v1/activos?q={termino}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se habilitará extensión pg_trgm para coincidencia difusa en nombres de modelo?", "ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md", "Equipo de Base de Datos"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-017",
        "title": "RF-017: Filtrado Avanzado y Segmentación Jerárquica de Inventario",
        "name": "Filtrar activos combinando simultáneamente parámetros de facultad, escuela, laboratorio, categoría y estado",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Filtrado",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Persistencia y Consultas (`@sgl-unsch-core`)",
        "biz_lead": "Unidad de Control Patrimonial y Auditores",
        "use_case": "[CU-ACT-17](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-017)",
        "normative": "Cuando el usuario aplique criterios combinados de segmentación en la consola de inventario, el sistema deberá filtrar la colección de activos mediante cláusulas compuestas en base de datos (facultadId, escuelaId, laboratorioId, categoria, condicionTecnica, disponibilidad), entregando la información paginada con tiempo de respuesta inferior a dos segundos bajo carga nominal.",
        "description": "El sistema permite realizar consultas estructuradas multi-filtro sobre el parque computacional de la universidad. Permite conocer con precisión cuántos servidores se encuentran en falla en una facultad o cuántas laptops están en condición de préstamo.",
        "objective": "Proveer capacidades analíticas de segmentación para fiscalización patrimonial y auditoría de equipos.",
        "actors": [
            ("Personal Autenticado", "Principal", "Selecciona criterios de filtro y revisa los datos segmentados"),
        ],
        "trigger": "Petición HTTP GET con parámetros de consulta estructurados.",
        "scope_in": "Filtros en cascada por jerarquía territorial, categoría, estados operativos y fechas.",
        "scope_out": "Exportación a hojas de cálculo (cubierta en RF-035).",
        "pre": [
            ("PRE-01", "El usuario tiene sesión activa autenticada."),
        ],
        "inputs": [
            ("EN-01", "facultad_id", "UUID", "No", "Parámetro de consulta", "Facultad existente"),
            ("EN-02", "escuela_id", "UUID", "No", "Parámetro de consulta", "Escuela existente"),
            ("EN-03", "laboratorio_id", "UUID", "No", "Parámetro de consulta", "Laboratorio existente"),
            ("EN-04", "categoria", "Enum", "No", "Parámetro de consulta", "Categoría del catálogo"),
            ("EN-05", "condicion_tecnica", "Enum", "No", "Parámetro de consulta", "OPERATIVO, EN_FALLA, EN_MANTENIMIENTO"),
            ("EN-06", "disponibilidad", "Enum", "No", "Parámetro de consulta", "DISPONIBLE, RESERVADO, PRESTADO, EN_TRASLADO"),
        ],
        "outputs": [
            ("SAL-01", "Conjunto de activos filtrados con metadatos de paginación", "Personal Autenticado", "JSON (HTTP 200)", "Filtrado exitoso"),
            ("SAL-02", "Error por identificador de ámbito inválido", "Personal Autenticado", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El sistema entrega los activos que satisfacen simultáneamente todos los criterios aplicados."),
        ],
        "post_err": "Si los parámetros son inconsistentes, se entrega respuesta de error descriptiva.",
        "flow": [
            "El actor selecciona los criterios de filtrado en la interfaz.",
            "El sistema valida los parámetros de entrada y los tipos de datos enviados.",
            "El sistema intercepta la consulta y anexa las restricciones del ámbito territorial del actor.",
            "El sistema construye dinámicamente la consulta SQL parametrizada con índices compuestos.",
            "El sistema ejecuta la consulta y entrega la colección de bienes.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Si ningún activo cumple los filtros aplicados, el sistema entrega una colección vacía con código HTTP 200."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "Uno de los identificadores UUID enviados no respeta el formato estándar → el sistema responde con código HTTP 422 Unprocessable Entity y INVALID_FILTER_UUID → se aborta la consulta."),
        ],
        "rn": [
            ("RN-ACT-22", "Los filtros en cascada deben autocompletar dependencias (al filtrar por una escuela, los laboratorios seleccionables deben pertenecer a dicha escuela). Fuente: Evaluación de usabilidad."),
            ("RN-ACT-23", "La consulta debe ejecutarse de forma segura mediante parámetros vinculados para impedir inyecciones SQL. Fuente: Estándar OWASP."),
        ],
        "val": [
            ("VAL-01", "Validación sintáctica de identificadores UUID en parámetros de consulta", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Filtrado combinado por laboratorio y condición técnica", [
                "Dado que un auditor filtra activos del laboratorio 'LA-18' con condicion_tecnica 'EN_FALLA'",
                "Cuando se procesa la solicitud",
                "Entonces el sistema responde con código HTTP 200",
                "Y entrega exclusivamente los activos de 'LA-18' que se encuentran con fallas vigentes",
            ]),
            ("CA-02 Rechazo por parámetro de filtro corrupto", [
                "Dado que se remite un valor no numérico en paginación o un UUID inválido",
                "Cuando se envía la solicitud",
                "Entonces el sistema responde con código HTTP 422 y error de validación",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-22", "CA-01"),
            ("RN-ACT-23", "CA-01"),
        ],
        "tests": [
            ("test_filtrado_avanzado_activos", "integración", "backend/test/activos/filtros.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-005 — Gestión de Laboratorios para segmentación territorial."),
            ("DEP-02", "RF-014 — Gestión de Estados para filtrado por condición y disponibilidad."),
        ],
        "rnf": ["RNF-03: Tiempo de respuesta en percentil 95 inferior a dos segundos.", "RNF-17: Consultas optimizadas con índices."],
        "trace": [
            ("Caso de uso", "CU-ACT-17"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (índices compuestos en laboratorio_id, categoria, condicion_tecnica)"),
            ("API", "GET /api/v1/activos?facultadId=&escuelaId=&laboratorioId=&categoria=&condicionTecnica="),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se guardarán filtros favoritos por usuario en la interfaz web?", "EVALUACION_DETALLADA_RF_001_040.md", "Equipo Frontend"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-018",
        "title": "RF-018: Registro de Incidencias Técnicas sobre Activos",
        "name": "Reportar y formalizar la apertura de una falla o avería técnica vinculada a un activo de laboratorio",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Incidencias",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Laboratorios",
        "use_case": "[CU-INC-18](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-018)",
        "normative": "Cuando un responsable de laboratorio, docente o usuario autorizado registre una avería técnica sobre un activo, el sistema deberá validar que el equipo no cuente con situación patrimonial DE_BAJA, persistir la incidencia con código correlativo anual único en estado inicial REGISTRADA, transicionar la condición técnica del activo a EN_FALLA y registrar la traza en la bitácora inmutable.",
        "description": "El sistema constituye el punto de entrada a la mesa de ayuda técnica universitaria. Registra los síntomas observados, nivel de urgencia, impacto y componentes afectados, emitiendo los eventos correspondientes para la asignación y atención por el personal técnico.",
        "objective": "Canalizar ordenadamente los reportes de averías en salas de cómputo para garantizar su pronta reparación.",
        "actors": [
            ("Usuario Reportante", "Principal", "Ingresa la descripción y síntomas de la falla"),
            ("Servicio de Incidencias", "Secundario", "Genera el ticket correlativo y actualiza el estado del activo"),
        ],
        "trigger": "Petición HTTP POST al endpoint de incidencias.",
        "scope_in": "Validación de activo, asignación de código correlativo, estado inicial REGISTRADA, actualización a EN_FALLA.",
        "scope_out": "Asignación de técnico (RF-023) o diagnóstico en campo (RF-024).",
        "pre": [
            ("PRE-01", "El activo reportado existe y su situación patrimonial es ACTIVO."),
            ("PRE-02", "El usuario tiene sesión activa con permisos de reporte sobre el laboratorio."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Cuerpo de petición", "Activo registrado"),
            ("EN-02", "tipo_falla", "Enum", "Sí", "Cuerpo de petición", "HARDWARE, SOFTWARE, RED, ENERGIA, PERIFERICOS, OTRO"),
            ("EN-03", "descripcion", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 15 y 1000 caracteres"),
            ("EN-04", "urgencia", "Enum", "Sí", "Cuerpo de petición", "BAJA, MEDIA, ALTA"),
            ("EN-05", "impacto", "Enum", "Sí", "Cuerpo de petición", "BAJO, MEDIO, ALTO"),
        ],
        "outputs": [
            ("SAL-01", "Incidencia creada con código correlativo asignado", "Usuario Reportante", "JSON (HTTP 201)", "Registro exitoso"),
            ("SAL-02", "Error por activo con situación DE_BAJA", "Usuario Reportante", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por incidencia duplicada en atención", "Usuario Reportante", "JSON (HTTP 409)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La incidencia queda creada en estado REGISTRADA con código correlativo único."),
            ("POST-02 (éxito)", "La condición técnica del activo pasa a EN_FALLA dentro de la misma transacción atómica."),
        ],
        "post_err": "Si el registro falla, no se crea la incidencia ni se altera el estado del activo.",
        "flow": [
            "El actor remite los datos de la falla (activo_id, tipo_falla, descripcion, urgencia, impacto).",
            "El sistema valida la autenticación y permisos del actor.",
            "El sistema comprueba que el activo exista y no esté en situación DE_BAJA.",
            "El sistema verifica que no exista otra incidencia abierta en atención por la misma falla.",
            "El sistema genera el código correlativo (ejemplo: INC-2026-000102).",
            "El sistema, en una transacción atómica, inserta la incidencia y actualiza el activo a EN_FALLA.",
            "El sistema registra el evento en el historial del activo y retorna la entidad creada.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "Si el reporte se origina desde el escaneo móvil del código QR público (RF-047), el sistema procesa el reporte con validación de correo institucional."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El activo tiene situación patrimonial DE_BAJA → el sistema responde con código HTTP 422 y error ASSET_DECOMMISSIONED → la incidencia no es registrada."),
            ("EX-02 (paso 4)", "El activo ya posee una incidencia abierta con el mismo tipo de falla en estado EN_ATENCION → el sistema alerta con código HTTP 409 Conflict y DUPLICATE_INCIDENT → no se crea el ticket."),
        ],
        "rn": [
            ("RN-INC-04", "Un activo dado de baja patrimonial prohíbe de forma absoluta la apertura de nuevos reportes de incidencia. Fuente: Hallazgo C-03 y corrección CR-01."),
            ("RN-INC-05", "El registro de una incidencia muta automáticamente la condición técnica del activo a EN_FALLA en transacción atómica de base de datos. Fuente: Regla de consistencia."),
        ],
        "val": [
            ("VAL-01", "Comprobación de situación patrimonial del activo", "Paso 3", "EX-01"),
            ("VAL-02", "Control de no duplicidad de incidencias en atención para el mismo equipo", "Paso 4", "EX-02"),
        ],
        "ca": [
            ("CA-01 Apertura exitosa de incidencia técnica", [
                "Dado que un docente reporta que la PC 'UNSCH-PAT-2026-0050' no enciende la fuente de poder",
                "Cuando remite la solicitud con tipo de falla 'HARDWARE' y urgencia 'ALTA'",
                "Entonces el sistema responde con código HTTP 201 Created",
                "Y crea la incidencia en estado 'REGISTRADA' con código correlativo",
                "Y el activo pasa a condicion_tecnica 'EN_FALLA'",
            ]),
            ("CA-02 Rechazo de reporte sobre activo dado de baja", [
                "Dado que un activo tiene situacion_patrimonial 'DE_BAJA'",
                "Cuando se intenta abrir un ticket de avería",
                "Entonces el sistema responde con código HTTP 422 y error 'ASSET_DECOMMISSIONED'",
                "Y no se crea ninguna incidencia",
            ]),
            ("CA-03 Prevención de incidencia duplicada en atención", [
                "Dado que el activo ya tiene un ticket abierto en estado 'EN_ATENCION' por falla de hardware",
                "Cuando se intenta abrir otro ticket similar",
                "Entonces el sistema responde con código HTTP 409 Conflict",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("RN-INC-04", "CA-02"),
            ("RN-INC-05", "CA-01"),
        ],
        "tests": [
            ("test_creacion_incidencia_transaccional", "integración", "backend/test/incidencias/apertura.e2e-spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI como bien afectado."),
            ("DEP-02", "RF-014 — Gestión de Estados para transición a EN_FALLA."),
            ("DEP-03", "RF-021 — Código Correlativo para identificación del ticket."),
        ],
        "rnf": ["RNF-01: Integridad transaccional en PostgreSQL.", "RNF-11: Trazabilidad inmutable."],
        "trace": [
            ("Caso de uso", "CU-INC-18"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columnas id, codigo, activo_id, tipo, descripcion, urgencia, impacto, estado)"),
            ("API", "POST /api/v1/incidencias"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se notificará automáticamente al jefe de prácticas al registrarse una incidencia?", "SUPPORT.md", "Coordinación de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-019",
        "title": "RF-019: Categorización Técnica de la Incidencia",
        "name": "Clasificar la avería técnica reportada según su naturaleza física, lógica o de infraestructura",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Clasificación",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Soporte Técnico",
        "use_case": "[CU-INC-19](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-019)",
        "normative": "Cuando se registre o diagnostique una falla técnica, el sistema deberá clasificarla obligatoriamente según el catálogo estandarizado (Hardware, Software, Red/Conectividad, Energía Eléctrica/UPS, Periféricos u Otra), permitiendo enriquecer el diagnóstico durante la intervención del especialista.",
        "description": "El sistema estructura la taxonomía de problemas técnicos que afectan los laboratorios universitarios. Permite diferenciar problemas de conectividad de cableado frente a daños en componentes físicos o desconfiguraciones del sistema operativo.",
        "objective": "Generar métricas de confiabilidad por tipología de avería para orientar adquisiciones y planes de mantenimiento.",
        "actors": [
            ("Usuario Reportante", "Principal", "Selecciona el tipo de falla preliminar"),
            ("Técnico de Soporte", "Principal", "Ratifica o reclasifica el tipo de falla en el diagnóstico"),
        ],
        "trigger": "Registro o actualización de diagnóstico de una incidencia.",
        "scope_in": "Validación de tipologías oficiales de falla y persistencia en la tabla de incidencias.",
        "scope_out": "Diagnóstico asistido por inteligencia artificial predictiva.",
        "pre": [
            ("PRE-01", "El catálogo de tipos de falla se encuentra parametrizado en la base de datos."),
        ],
        "inputs": [
            ("EN-01", "tipo_falla", "Enum", "Sí", "Cuerpo de petición", "HARDWARE, SOFTWARE, RED, ENERGIA, PERIFERICOS, OTRO"),
        ],
        "outputs": [
            ("SAL-01", "Incidencia con tipo de falla asignado", "Actor principal", "JSON (HTTP 200 o 201)", "Clasificación exitosa"),
            ("SAL-02", "Error por tipo de falla desconocido", "Actor principal", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El campo tipo de la incidencia queda persistido con un valor autorizado del catálogo."),
        ],
        "post_err": "Si el tipo de falla no pertenece al catálogo, la operación es rechazada.",
        "flow": [
            "El actor selecciona el tipo de falla que describe la avería.",
            "El sistema valida que el valor pertenezca al catálogo institucional.",
            "El sistema asocia el tipo de falla a la incidencia y confirma la operación.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "Si el técnico de soporte detecta en el diagnóstico (RF-024) que la causa raíz era distinta al reporte inicial, el sistema permite actualizar el tipo de falla registrando la rectificación en el historial."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El tipo de falla remitido no corresponde a ninguna de las opciones permitidas → el sistema retorna código HTTP 422 e INVALID_FAULT_TYPE → la petición se rechaza."),
        ],
        "rn": [
            ("RN-INC-06", "Toda incidencia debe contar con exactamente una clasificación principal de falla. Fuente: Estándar técnico de soporte."),
            ("RN-INC-07", "La reclasificación técnica de una falla solo puede ser realizada por personal con rol TECNICO o ADMIN. Fuente: Regla de gobernanza."),
        ],
        "val": [
            ("VAL-01", "Pertenencia del valor al catálogo de tipos de falla", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Asignación válida de categoría de falla", [
                "Dado que un técnico reporta un problema de switch con tipo 'RED'",
                "Cuando el sistema procesa la validación",
                "Entonces responde con código HTTP 200",
                "Y la incidencia queda clasificada en la categoría 'RED'",
            ]),
            ("CA-02 Rechazo por valor no reconocido", [
                "Dado que se intenta ingresar un tipo de falla inexistente",
                "Cuando se envía la solicitud",
                "Entonces el sistema responde con código HTTP 422 y error 'INVALID_FAULT_TYPE'",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-INC-06", "CA-01"),
            ("RN-INC-07", "CA-01"),
        ],
        "tests": [
            ("test_clasificacion_tipo_falla", "unitaria", "backend/test/incidencias/tipos.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias Técnicas como entidad clasificada."),
        ],
        "rnf": ["RNF-01: Integridad de datos en PostgreSQL."],
        "trace": [
            ("Caso de uso", "CU-INC-19"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columna tipo VARCHAR(30))"),
            ("API", "POST /api/v1/incidencias"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se incorporarán subtipos específicos por componente (ejemplo: Hardware -> Memoria RAM)?", "SUPPORT.md", "Soporte TI"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-020",
        "title": "RF-020: Carga y Adjuntos de Evidencias Digitales",
        "name": "Subir de forma segura archivos fotográficos y documentos de sustento vinculados a incidencias o mantenimientos",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M3: Soporte y Mantenimiento / Evidencias",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Infraestructura y Almacenamiento (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Soporte Técnico",
        "use_case": "[CU-EVI-20](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-020)",
        "normative": "Cuando un usuario adjunte una fotografía o documento a una incidencia o acta de mantenimiento, el sistema deberá validar el tipo MIME real (JPEG, PNG, WebP o PDF) y el tamaño máximo permitido, persistiendo el archivo binario en el almacenamiento de objetos privado y registrando en la base de datos únicamente los metadatos y la clave de acceso, generando URLs firmadas temporales para su visualización.",
        "description": "El sistema proporciona el resguardo digital de pruebas fotográficas de componentes rotos, cables quemados o capturas de pantalla de error, así como actas de entrega firmadas. Evita la sobrecarga de la base de datos relacional desacoplando los archivos binarios hacia un repositorio de objetos seguro.",
        "objective": "Respaldar documentalmente las atenciones técnicas para transparencia ante auditorías.",
        "actors": [
            ("Personal Técnico / Docente", "Principal", "Sube archivos de fotografía o acta PDF"),
            ("Servicio de Almacenamiento de Objetos", "Secundario", "Almacena los binarios y emite URLs firmadas"),
        ],
        "trigger": "Petición HTTP POST multipart/form-data al endpoint de evidencias.",
        "scope_in": "Validación de firma binaria MIME, límite de peso por archivo, guardado en storage y generación de URLs temporales.",
        "scope_out": "Almacenamiento de binarios en columnas BYTEA de PostgreSQL (prohibido explícitamente).",
        "pre": [
            ("PRE-01", "La entidad propietaria (incidencia o mantenimiento) existe en la base de datos."),
            ("PRE-02", "El servicio de almacenamiento de objetos (S3 o Supabase Storage) está configurado y accesible."),
        ],
        "inputs": [
            ("EN-01", "propietario_tipo", "Enum", "Sí", "Cuerpo multipart", "INCIDENCIA, MANTENIMIENTO"),
            ("EN-02", "propietario_id", "UUID", "Sí", "Cuerpo multipart", "Identificador de la entidad relacionada"),
            ("EN-03", "archivo_binario", "Binario", "Sí", "Cuerpo multipart", "Máximo 10 MB para imágenes, 15 MB para PDF"),
        ],
        "outputs": [
            ("SAL-01", "Metadatos de la evidencia y URL firmada", "Actor principal", "JSON (HTTP 201)", "Subida exitosa"),
            ("SAL-02", "Error por tipo MIME no permitido", "Actor principal", "JSON (HTTP 415)", "EX-01"),
            ("SAL-03", "Error por archivo excede tamaño máximo", "Actor principal", "JSON (HTTP 413)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El archivo queda alojado en el storage privado y sus metadatos registrados en la tabla evidencias."),
        ],
        "post_err": "Si el archivo no cumple las restricciones, no se sube al storage ni se inserta en base de datos.",
        "flow": [
            "El actor remite la petición multipart con el archivo y la entidad propietaria asociada.",
            "El sistema valida la autenticación del usuario.",
            "El sistema analiza los primeros bytes del archivo para confirmar el tipo MIME real.",
            "El sistema valida que el tamaño del archivo no supere el límite configurado.",
            "El sistema sube el archivo al repositorio de objetos bajo una ruta segura y privada.",
            "El sistema inserta el registro en la tabla evidencias con la clave de almacenamiento.",
            "El sistema retorna la respuesta HTTP 201 con la URL temporal firmada para visualización.",
        ],
        "fa": [
            ("FA-01 (paso 7)", "Cuando un usuario autorizado solicita ver la evidencia posteriormente, el sistema genera dinámicamente una URL firmada con caducidad establecida en 15 minutos."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El archivo tiene extensión simulada pero su cabecera binaria no coincide con formatos permitidos → el sistema rechaza con código HTTP 415 Unsupported Media Type e INVALID_MIME_TYPE → no se guarda el archivo."),
            ("EX-02 (paso 4)", "El archivo supera los 10 MB para fotos o 15 MB para documentos → el sistema responde con código HTTP 413 Payload Too Large y FILE_TOO_LARGE → se interrumpe la carga."),
        ],
        "rn": [
            ("RN-EVI-01", "Prohibido almacenar archivos binarios dentro de la base de datos PostgreSQL; la persistencia relacional se limita estrictamente a metadatos. Fuente: Regla de arquitectura RNF-05."),
            ("RN-EVI-02", "El acceso a los archivos debe realizarse mediante URLs firmadas de corta duración generadas bajo demanda; queda prohibida la exposición pública directa del bucket de almacenamiento. Fuente: Hallazgo C-25 y RNF-05."),
        ],
        "val": [
            ("VAL-01", "Validación de firma mágica binaria de tipo MIME", "Paso 3", "EX-01"),
            ("VAL-02", "Comprobación de tamaño máximo en bytes", "Paso 4", "EX-02"),
        ],
        "ca": [
            ("CA-01 Subida exitosa de fotografía de avería", [
                "Dado que un técnico sube una foto en formato JPEG de 2 MB vinculada a una incidencia",
                "Cuando el sistema procesa la petición multipart",
                "Entonces responde con código HTTP 201 Created",
                "Y persiste los metadatos en la tabla evidencias",
                "Y entrega una URL firmada válida temporalmente",
            ]),
            ("CA-02 Rechazo de archivo ejecutable o con extensión engañosa", [
                "Dado que un usuario intenta subir un archivo con extensión .png pero contenido binario ejecutable",
                "Cuando el sistema inspecciona los bytes iniciales",
                "Entonces responde con código HTTP 415 Unsupported Media Type",
                "Y el archivo no se almacena en el repositorio",
            ]),
            ("CA-03 Rechazo de archivo que supera el peso máximo", [
                "Dado que se intenta subir un archivo PDF de 25 MB",
                "Cuando se evalúa el tamaño de la petición",
                "Entonces el sistema responde con código HTTP 413 Payload Too Large",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("RN-EVI-01", "CA-01"),
            ("RN-EVI-02", "CA-01"),
        ],
        "tests": [
            ("test_subida_evidencia_mime_valido", "integración", "backend/test/evidencias/upload.spec.ts", "Pendiente de crear"),
            ("test_bloqueo_archivos_peligrosos", "seguridad", "backend/test/evidencias/seguridad.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias Técnicas como entidad receptora."),
            ("DEP-02", "RF-025 — Mantenimiento Correctivo como receptor de actas de servicio."),
        ],
        "rnf": ["RNF-05: Seguridad y control de adjuntos.", "RNF-09: Seguridad HTTPS."],
        "trace": [
            ("Caso de uso", "CU-EVI-20"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla evidencias (columnas id, owner_type, owner_id, storage_key, mime_type, tamano_bytes)"),
            ("API", "POST /api/v1/evidencias"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se utilizará compresión WebP en el servidor para reducir peso de imágenes almacenadas?", "SUPPORT.md", "Equipo de Infraestructura"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-021",
        "title": "RF-021: Generación de Código Único de Ticket de Incidencia",
        "name": "Asignar un identificador correlativo anual institucional legible a cada orden de incidencia",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Numeración",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Persistencia y Consultas (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Laboratorios",
        "use_case": "[CU-INC-21](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-021)",
        "normative": "Cuando el sistema confirme la creación de una incidencia técnica, deberá generar de forma atómica y concurrente un código correlativo legible único con formato INC-AAAA-NNNNNN (ejemplo: INC-2026-000142), utilizando secuencias de base de datos para impedir colisiones o huecos ante peticiones simultáneas.",
        "description": "El sistema asigna la numeración oficial a cada reporte de avería. Este código sirve de referencia para que los técnicos, docentes y encargados de laboratorio puedan realizar el seguimiento verbal, telefónico o por correo de sus atenciones.",
        "objective": "Proveer una referencia estandarizada y legible para el seguimiento de tickets de avería.",
        "actors": [
            ("Servicio de Incidencias", "Principal", "Genera y estampa el código en el ticket"),
            ("Comunidad de Laboratorios", "Secundario", "Emplea el código para seguimiento"),
        ],
        "trigger": "Disparador de base de datos o servicio al persistir una nueva incidencia.",
        "scope_in": "Generación secuencial atómica basada en el año calendario y formato con ceros a la izquierda.",
        "scope_out": "Reutilización o reasignación de códigos correlativos de tickets cancelados.",
        "pre": [
            ("PRE-01", "Existe una secuencia en PostgreSQL configurada para la numeración de incidencias."),
        ],
        "inputs": [
            ("EN-01", "anio_actual", "Entero", "Sí", "Servidor", "Año calendario de cuatro dígitos"),
        ],
        "outputs": [
            ("SAL-01", "Código correlativo generado", "Incidencia", "Texto", "Formato INC-AAAA-000000"),
            ("SAL-02", "Error por colisión de secuencia", "Servicio", "Log de error", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La incidencia queda persistida con su código correlativo único en la columna codigo."),
        ],
        "post_err": "Si la secuencia falla, la transacción de creación de la incidencia es revertida.",
        "flow": [
            "El sistema inicia la transacción de creación de la incidencia.",
            "El sistema obtiene el siguiente valor de la secuencia anual atómica en PostgreSQL.",
            "El sistema formatea el código combinando el prefijo INC, el año y seis dígitos con ceros iniciales.",
            "El sistema almacena el código en el registro de la incidencia.",
            "El sistema completa la transacción y retorna el código asignado.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "Al cambiar de año calendario, el sistema reinicia automáticamente el contador secuencial para el nuevo ciclo."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "Fallo de conexión con la secuencia de base de datos → el sistema aborta la transacción y responde con código HTTP 500 Internal Server Error → no se crea el ticket."),
        ],
        "rn": [
            ("RN-INC-08", "El código correlativo de incidencia debe ser estrictamente único, inmutable y generado en servidor; no puede ser definido por el usuario cliente. Fuente: Hallazgo C-20."),
            ("RN-INC-09", "Un código correlativo emitido no puede ser reasignado a otro ticket, aun cuando la incidencia sea posteriormente cancelada. Fuente: Auditoría institucional."),
        ],
        "val": [
            ("VAL-01", "Unicidad del código correlativo en el índice único de incidencias", "Paso 4", "EX-01"),
        ],
        "ca": [
            ("CA-01 Generación correcta de código correlativo con formato", [
                "Dado que se registra una nueva incidencia en el año 2026",
                "Cuando la transacción de base de datos genera el correlativo 42",
                "Entonces el campo código de la incidencia se fija como 'INC-2026-000042'",
                "Y queda indexado para búsquedas inmediatas",
            ]),
            ("CA-02 Inmutabilidad de la numeración de ticket", [
                "Dado que una incidencia posee código 'INC-2026-000042'",
                "Cuando se actualiza el estado o se cancela el ticket",
                "Entonces el código correlativo se conserva exactamente igual",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-01"),
            ("RN-INC-08", "CA-01"),
            ("RN-INC-09", "CA-02"),
        ],
        "tests": [
            ("test_correlativo_incidencias_concurrente", "integración", "backend/test/incidencias/correlativo.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias Técnicas como entidad receptora."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-04: Resistencia ante concurrencia simultánea."],
        "trace": [
            ("Caso de uso", "CU-INC-21"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columna codigo VARCHAR(25) UNIQUE) y secuencia sq_incidencias"),
            ("API", "POST /api/v1/incidencias"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿El correlativo será global universitario o incluirá sigla de facultad?", "EVALUACION_DETALLADA_RF_001_040.md", "Coordinación de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-022",
        "title": "RF-022: Determinación Automática de Prioridad Operativa (Triaje)",
        "name": "Calcular la prioridad técnica del ticket mediante matriz de impacto, urgencia y criticidad del activo",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Triaje",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Soporte Técnico",
        "use_case": "[CU-INC-22](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-022)",
        "normative": "Cuando se registre una incidencia en el sistema, la plataforma deberá computar automáticamente el nivel de prioridad operativa (CRITICA, ALTA, MEDIA, BAJA) evaluando la combinación de impacto reportado, urgencia operativa y categoría del activo, evitando la asignación automática de severidad máxima cuando el contexto operativo no lo justifique.",
        "description": "El sistema incorpora una matriz de triaje para la mesa de ayuda. Evita que todas las incidencias compitan con la misma urgencia, priorizando fallas en conmutadores principales, servidores o proyectores de sustentación frente a fallas menores en periféricos individuales.",
        "objective": "Optimizar el orden de atención de la cuadrilla técnica en función del impacto real sobre las clases e investigaciones.",
        "actors": [
            ("Motor de Triaje (Sistema)", "Principal", "Evalúa parámetros y calcula el valor de prioridad"),
            ("Responsable de Soporte", "Secundario", "Visualiza las órdenes ordenadas por severidad"),
        ],
        "trigger": "Creación o actualización de severidad de una incidencia.",
        "scope_in": "Cálculo determinístico mediante matriz impacto x urgencia ponderada por categoría de activo.",
        "scope_out": "Inteligencia artificial generativa o procesamiento no determinístico.",
        "pre": [
            ("PRE-01", "La incidencia cuenta con valores definidos en los campos impacto y urgencia."),
            ("PRE-02", "El activo vinculado cuenta con su categoría técnica establecida."),
        ],
        "inputs": [
            ("EN-01", "impacto", "Enum", "Sí", "Incidencia", "BAJO, MEDIO, ALTO"),
            ("EN-02", "urgencia", "Enum", "Sí", "Incidencia", "BAJA, MEDIA, ALTA"),
            ("EN-03", "categoria_activo", "Enum", "Sí", "Activo", "Categoría del equipo"),
        ],
        "outputs": [
            ("SAL-01", "Nivel de prioridad operativa calculado", "Incidencia", "Enum", "CRITICA, ALTA, MEDIA, BAJA"),
            ("SAL-02", "Error por parámetros de triaje incompletos", "Sistema", "Log de advertencia", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El campo prioridad de la incidencia queda persistido con el valor ponderado."),
        ],
        "post_err": "Si faltan datos, el sistema asigna el valor por defecto MEDIA y emite advertencia técnica.",
        "flow": [
            "El sistema recibe la solicitud de creación de incidencia con impacto y urgencia.",
            "El sistema consulta la categoría del activo asociado.",
            "El sistema evalúa la matriz de triaje contextual.",
            "Si el activo es de infraestructura crítica (Servidor o Switch central) y el impacto es ALTO, asigna prioridad CRITICA.",
            "En activos de puesto de usuario, combina los niveles de impacto y urgencia conforme a la matriz estándar.",
            "El sistema asigna la prioridad calculada y continúa con la persistencia.",
        ],
        "fa": [
            ("FA-01 (paso 6)", "El administrador o responsable puede redefinir la prioridad calculada justificando formalmente la decisión en el registro."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "Los campos de urgencia o impacto contienen valores nulos → el sistema asigna por defecto el nivel MEDIA y asienta la omisión en el log de auditoría → el ticket se crea con severidad estándar."),
        ],
        "rn": [
            ("RN-INC-10", "La prioridad no debe fijarse en ALTA de forma ciega por el solo tipo de equipo, sino mediante evaluación ponderada del impacto y la urgencia real en la sala. Fuente: Hallazgo C-21."),
            ("RN-INC-11", "Toda modificación manual sobre la prioridad calculada automáticamente debe registrar autor y motivo en el historial del ticket. Fuente: Criterio de auditoría."),
        ],
        "val": [
            ("VAL-01", "Validación de valores en enumerados de impacto y urgencia", "Paso 1", "EX-01"),
        ],
        "ca": [
            ("CA-01 Asignación de prioridad crítica ante fallo en servidor central", [
                "Dado que un activo de categoría 'SERVIDOR' sufre una avería con impacto 'ALTO' y urgencia 'ALTA'",
                "Cuando el motor de triaje evalúa los parámetros",
                "Entonces asigna automáticamente el nivel de prioridad 'CRITICA'",
            ]),
            ("CA-02 Ponderación equilibrada en equipos de usuario", [
                "Dado que una computadora de escritorio presenta fallo con impacto 'BAJO' y urgencia 'MEDIA'",
                "Cuando se procesa el cálculo",
                "Entonces el sistema asigna la prioridad 'BAJA' o 'MEDIA' según la matriz",
                "Y evita la saturación artificial de tickets con severidad alta",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-INC-10", "CA-02"),
            ("RN-INC-11", "CA-01"),
        ],
        "tests": [
            ("test_algoritmo_triaje_matriz", "unitaria", "backend/test/incidencias/triaje.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias Técnicas como contenedor del ticket."),
            ("DEP-02", "RF-011 — Clasificación por Categorías para ponderación de criticidad."),
        ],
        "rnf": ["RNF-01: Integridad de datos en PostgreSQL."],
        "trace": [
            ("Caso de uso", "CU-INC-22"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columna prioridad VARCHAR(20))"),
            ("API", "POST /api/v1/incidencias"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se permitirá que las incidencias en periodo de exámenes tengan un multiplicador automático de urgencia?", "EVALUACION_DETALLADA_RF_001_040.md", "Coordinador Académico"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-023",
        "title": "RF-023: Asignación y Reasignación de Incidencias a Personal Técnico",
        "name": "Derivar formalmente una incidencia abierta a un técnico de soporte habilitado",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Asignación",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Soporte Técnico",
        "use_case": "[CU-INC-23](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-023)",
        "normative": "Cuando el administrador general o responsable de laboratorio asigne un ticket de incidencia a un técnico, el sistema deberá verificar que el usuario técnico se encuentre activo en el sistema, transicionar el estado de la incidencia de REGISTRADA a ASIGNADA, registrar la marca de tiempo de derivación y emitir la notificación correspondiente.",
        "description": "El sistema formaliza la derivación de la orden de trabajo al personal técnico de campo. Permite medir los tiempos de respuesta y atención (SLA interno) desde que se reporta el incidente hasta que un técnico toma conocimiento formal del caso.",
        "objective": "Garantizar la responsabilidad operativa individualizada en la resolución de cada avería.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Asigna o reasigna el ticket al personal técnico"),
            ("Técnico Asignado", "Secundario", "Recibe la notificación y la responsabilidad del ticket"),
        ],
        "trigger": "Petición HTTP PATCH al endpoint de asignación de incidencia.",
        "scope_in": "Validación de rol técnico, transición de estado a ASIGNADA, registro de fecha y emisión de aviso.",
        "scope_out": "Diagnóstico de la falla en campo (cubierto en RF-024).",
        "pre": [
            ("PRE-01", "La incidencia se encuentra en estado REGISTRADA o ASIGNADA."),
            ("PRE-02", "El técnico seleccionado tiene cuenta activa y rol TECNICO asignado."),
        ],
        "inputs": [
            ("EN-01", "incidencia_id", "UUID", "Sí", "Parámetro de ruta", "Ticket de incidencia existente"),
            ("EN-02", "tecnico_id", "UUID", "Sí", "Cuerpo de petición", "Usuario con rol TECNICO activo"),
            ("EN-03", "instrucciones", "Texto", "No", "Cuerpo de petición", "Indicaciones preliminares opcionales"),
        ],
        "outputs": [
            ("SAL-01", "Incidencia asignada con nuevo estado", "Actor principal", "JSON (HTTP 200)", "Asignación exitosa"),
            ("SAL-02", "Error por técnico inexistente o inactivo", "Actor principal", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por incidencia en estado no asignable", "Actor principal", "JSON (HTTP 422)", "EX-02"),
            ("SAL-04", "Error de autorización", "Actor", "JSON (HTTP 403)", "EX-03"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El campo tecnico_id de la incidencia se actualiza y el estado pasa a ASIGNADA."),
            ("POST-02 (éxito)", "Se registra el evento de asignación en la bitácora inmutable con el usuario asignador."),
        ],
        "post_err": "Si ocurre error de validación, la incidencia permanece con su asignación y estado previo.",
        "flow": [
            "El actor remite la solicitud de asignación con el incidencia_id y tecnico_id.",
            "El sistema valida los privilegios del actor sobre el laboratorio de la incidencia.",
            "El sistema comprueba que el técnico exista, esté activo y posea rol TECNICO.",
            "El sistema valida que el estado actual de la incidencia permita la asignación.",
            "El sistema actualiza el registro en la base de datos cambiando el estado a ASIGNADA.",
            "El sistema registra la traza en la auditoría y emite la notificación interna al técnico.",
            "El sistema confirma la asignación con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Si la incidencia ya estaba en estado ASIGNADA o EN_ATENCION, el sistema permite la reasignación a otro técnico registrando el motivo de cambio en la auditoría."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El usuario indicado no tiene rol de técnico o se encuentra suspendido → el sistema responde con código HTTP 422 e INVALID_TECHNICIAN → no se modifica la asignación."),
            ("EX-02 (paso 4)", "La incidencia se encuentra en estado RESUELTA o CERRADA → el sistema responde con código HTTP 422 y TICKET_ALREADY_CLOSED → se deniega la asignación."),
            ("EX-03 (paso 2)", "Usuario sin permisos de administración sobre la sala intenta asignar técnicos → el sistema responde con código HTTP 403 Forbidden → se cancela la operación."),
        ],
        "rn": [
            ("RN-INC-12", "Solo pueden asignarse incidencias a usuarios que posean formalmente el rol TECNICO en estado activo. Fuente: Hallazgo C-07."),
            ("RN-INC-13", "Toda reasignación de técnico sobre una incidencia en curso debe dejar constancia del motivo y del usuario que autorizó el cambio. Fuente: Regla de auditoría."),
        ],
        "val": [
            ("VAL-01", "Verificación de rol y estado activo del técnico", "Paso 3", "EX-01"),
            ("VAL-02", "Comprobación de estado compatible de la incidencia", "Paso 4", "EX-02"),
            ("VAL-03", "Permisos del asignador sobre el laboratorio", "Paso 2", "EX-03"),
        ],
        "ca": [
            ("CA-01 Asignación exitosa de incidencia a técnico", [
                "Dado que la incidencia 'INC-2026-000010' se encuentra en estado 'REGISTRADA'",
                "Cuando el responsable la asigna al técnico 'tecnico.ramirez@unsch.edu.pe'",
                "Entonces el sistema responde con código HTTP 200 OK",
                "Y el ticket actualiza su estado a 'ASIGNADA'",
                "Y se registra la fecha y usuario asignador en auditoría",
            ]),
            ("CA-02 Rechazo por técnico inactivo o con rol incorrecto", [
                "Dado que se intenta asignar el ticket a un usuario suspendido o con rol docente",
                "Cuando se envía la solicitud",
                "Entonces el sistema responde con código HTTP 422 y error 'INVALID_TECHNICIAN'",
                "Y la incidencia mantiene su asignación previa",
            ]),
            ("CA-03 Rechazo de asignación sobre ticket cerrado", [
                "Dado que la incidencia ya tiene estado 'CERRADA'",
                "Cuando se intenta cambiar el técnico asignado",
                "Entonces el sistema responde con código HTTP 422 y error 'TICKET_ALREADY_CLOSED'",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("EX-03", "CA-02"),
            ("RN-INC-12", "CA-02"),
            ("RN-INC-13", "CA-01"),
        ],
        "tests": [
            ("test_asignacion_incidencia_tecnico", "integración", "backend/test/incidencias/asignacion.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias Técnicas como ticket a asignar."),
            ("DEP-02", "RF-030 — Máquina de Estados para transición formal a ASIGNADA."),
            ("DEP-03", "RF-051 — Gestión de Usuarios para validación del rol TECNICO."),
        ],
        "rnf": ["RNF-01: Integridad transaccional en PostgreSQL.", "RNF-10: Autorización por roles."],
        "trace": [
            ("Caso de uso", "CU-INC-23"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columnas tecnico_id, estado, fecha_asignacion)"),
            ("API", "PATCH /api/v1/incidencias/{id}/asignacion"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se admitirá balanceo automático de carga para distribuir tickets entre técnicos disponibles?", "SUPPORT.md", "Coordinación de Soporte"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-024",
        "title": "RF-024: Registro de Diagnóstico Técnico Preliminar y Estimación",
        "name": "Asentar formalmente el informe de inspección técnica en sala y transicionar el ticket a atención",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Diagnóstico",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Soporte Técnico",
        "use_case": "[CU-INC-24](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-024)",
        "normative": "Cuando el técnico asignado inspeccione el equipo en sala y determine la causa raíz del fallo, el sistema deberá permitir asentar el diagnóstico técnico detallado, transicionando la incidencia al estado intermedio EN_DIAGNOSTICO y posteriormente a EN_ATENCION tras definir las acciones de reparación requeridas y necesidad de repuestos, garantizando que ninguna orden correctiva proceda sin diagnóstico documentado.",
        "description": "El sistema formaliza la etapa de evaluación técnica en campo. Impide que las averías se reparen o cierren sin dejar constancia escrita de cuál fue el desperfecto técnico encontrado, si se requieren piezas nuevas y cuánto tiempo tomará la reparación.",
        "objective": "Documentar la causa técnica de las fallas para nutrir la base de conocimiento y el récord del activo.",
        "actors": [
            ("Técnico Asignado", "Principal", "Ingresa el diagnóstico, repuestos y tiempo estimado"),
            ("Responsable de Laboratorio", "Secundario", "Revisa la viabilidad técnica y autoriza repuestos"),
        ],
        "trigger": "Petición HTTP PATCH al endpoint de diagnóstico técnico.",
        "scope_in": "Registro de informe de diagnóstico, requerimiento de repuestos, transición a EN_DIAGNOSTICO y EN_ATENCION.",
        "scope_out": "Ejecución física del mantenimiento correctivo (cubierta en RF-025).",
        "pre": [
            ("PRE-01", "La incidencia se encuentra en estado ASIGNADA o EN_DIAGNOSTICO."),
            ("PRE-02", "El actor solicitante es el técnico asignado formalmente al ticket o el administrador general."),
        ],
        "inputs": [
            ("EN-01", "incidencia_id", "UUID", "Sí", "Parámetro de ruta", "Ticket asignado"),
            ("EN-02", "diagnostico", "Texto", "Sí", "Cuerpo de petición", "Longitud mínima 20 caracteres"),
            ("EN-03", "requiere_repuesto", "Booleano", "Sí", "Cuerpo de petición", "Indica si necesita piezas"),
            ("EN-04", "tiempo_estimado_horas", "Decimal", "Sí", "Cuerpo de petición", "Valor numérico mayor a cero"),
        ],
        "outputs": [
            ("SAL-01", "Diagnóstico registrado y estado transicionado a EN_ATENCION", "Técnico Asignado", "JSON (HTTP 200)", "Registro exitoso"),
            ("SAL-02", "Error por usuario no es el técnico asignado", "Actor", "JSON (HTTP 403)", "EX-01"),
            ("SAL-03", "Error por estado incompatible de la incidencia", "Técnico Asignado", "JSON (HTTP 422)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El informe de diagnóstico se persiste y la incidencia pasa a estado EN_ATENCION."),
            ("POST-02 (éxito)", "Se registra la traza técnica en la auditoría inmutable."),
        ],
        "post_err": "Si el registro es rechazado, la incidencia conserva su estado y diagnóstico previo.",
        "flow": [
            "El técnico inspecciona el activo en el laboratorio y remite el diagnóstico mediante el formulario.",
            "El sistema valida que el usuario sea el técnico asignado a la incidencia.",
            "El sistema valida que la incidencia esté en estado ASIGNADA o EN_DIAGNOSTICO.",
            "El sistema almacena el diagnóstico, requerimiento de piezas y tiempo estimado.",
            "El sistema transiciona la incidencia al estado EN_ATENCION conforme a la máquina de estados.",
            "El sistema registra la traza en la auditoría y retorna confirmación con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 5)", "Si la incidencia requiere repuestos no disponibles en almacén, el sistema permite asentar el estado EN_DIAGNOSTICO a la espera de abastecimiento de componentes."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "Un técnico distinto al asignado intenta asentar el diagnóstico → el sistema deniega el acceso con código HTTP 403 Forbidden y error NOT_ASSIGNED_TECHNICIAN → no se guarda el diagnóstico."),
            ("EX-02 (paso 3)", "La incidencia se encuentra en estado REGISTRADA o RESUELTA → el sistema responde con código HTTP 422 y INVALID_TRANSITION_STATE → se cancela la operación."),
        ],
        "rn": [
            ("RN-INC-14", "El registro del diagnóstico técnico es requisito obligatorio previo antes de poder asentar el mantenimiento correctivo. Fuente: Hallazgo C-01 y corrección CR-02."),
            ("RN-INC-15", "Solo el técnico formalmente asignado o el administrador general tienen atribución para ingresar o modificar el diagnóstico. Fuente: Regla de gobernanza."),
        ],
        "val": [
            ("VAL-01", "Coincidencia de identidad entre el actor y el técnico asignado al ticket", "Paso 2", "EX-01"),
            ("VAL-02", "Compatibilidad del estado actual del ticket con el flujo de diagnóstico", "Paso 3", "EX-02"),
        ],
        "ca": [
            ("CA-01 Registro de diagnóstico exitoso y pase a atención", [
                "Dado que la incidencia 'INC-2026-000030' está asignada al técnico autenticado en estado 'ASIGNADA'",
                "Cuando el técnico registra el diagnóstico 'Falla de condensadores en fuente ATX' con estimación de 2 horas",
                "Entonces el sistema responde con código HTTP 200 OK",
                "Y la incidencia transiciona formalmente a estado 'EN_ATENCION'",
            ]),
            ("CA-02 Rechazo por técnico no autorizado", [
                "Dado que un técnico intenta registrar diagnóstico sobre un ticket asignado a otro colega",
                "Cuando envía la petición",
                "Entonces el sistema responde con código HTTP 403 Forbidden y error 'NOT_ASSIGNED_TECHNICIAN'",
                "Y el ticket permanece inalterado",
            ]),
            ("CA-03 Rechazo por estado inválido de la incidencia", [
                "Dado que el ticket se encuentra en estado 'RESUELTA'",
                "Cuando se intenta reenviar un diagnóstico",
                "Entonces el sistema responde con código HTTP 422 y error 'INVALID_TRANSITION_STATE'",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("RN-INC-14", "CA-01"),
            ("RN-INC-15", "CA-02"),
        ],
        "tests": [
            ("test_registro_diagnostico_tecnico", "integración", "backend/test/incidencias/diagnostico.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-023 — Asignación de Técnico como precondición para diagnosticar."),
            ("DEP-02", "RF-025 — Mantenimiento Correctivo como paso subsecuente."),
            ("DEP-03", "RF-030 — Máquina de Estados de Incidencia para transiciones controladas."),
        ],
        "rnf": ["RNF-01: Integridad de datos en PostgreSQL.", "RNF-11: Trazabilidad inmutable."],
        "trace": [
            ("Caso de uso", "CU-INC-24"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columnas diagnostico, requiere_repuesto, tiempo_estimado, estado)"),
            ("API", "PATCH /api/v1/incidencias/{id}/diagnostico"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿El tiempo estimado de reparación debe enviar alerta si se excede en más de 24 horas?", "SUPPORT.md", "Coordinador de Soporte"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 alineada a máquina canónica (CR-02)"),
        ],
    },
]

def render_markdown(d: dict) -> str:
    md = []
    md.append(f"# {d['title']}\n")
    md.append("> **Ficha:** completa · **Plantilla:** RF v2.0 (ISO/IEC/IEEE 29148:2018 · IREB CPRE)\n")
    md.append("## 1. Identificación\n")
    md.append("| Campo | Valor |")
    md.append("| --- | --- |")
    md.append(f"| ID | {d['id']} |")
    md.append(f"| Nombre | {d['name']} |")
    md.append(f"| Versión | {d['version']} |")
    md.append(f"| Estado | {d['state']} |")
    md.append(f"| Prioridad | {d['priority']} |")
    md.append(f"| Módulo / submódulo | {d['module']} |")
    md.append(f"| Squad | {d['squad']} |")
    md.append(f"| Responsable técnico | {d['tech_lead']} |")
    md.append(f"| Responsable de negocio | {d['biz_lead']} |")
    md.append(f"| Caso de uso | {d['use_case']} |")
    md.append(f"| Última revisión | 2026-10-24 |\n")
    
    md.append("## 2. Especificación funcional\n")
    md.append("### 2.1 Enunciado normativo")
    md.append(f"> **{d['normative']}**\n")
    md.append("### 2.2 Descripción")
    md.append(f"{d['description']}\n")
    md.append("### 2.3 Objetivo de negocio")
    md.append(f"{d['objective']}\n")
    md.append("### 2.4 Actores")
    md.append("| Actor | Tipo | Participación |")
    md.append("| --- | --- | --- |")
    for act in d["actors"]:
        md.append(f"| {act[0]} | {act[1]} | {act[2]} |")
    md.append("\n### 2.5 Disparador")
    md.append(f"{d['trigger']}\n")
    md.append("### 2.6 Alcance")
    md.append(f"- **Incluye:** {d['scope_in']}")
    md.append(f"- **Excluye:** {d['scope_out']}\n")
    
    md.append("## 3. Contrato de ejecución\n")
    md.append("### 3.1 Precondiciones")
    for p in d["pre"]:
        md.append(f"- **{p[0]}:** {p[1]}")
    md.append("\n### 3.2 Entradas")
    md.append("| ID | Dato | Tipo / formato | Obligatorio | Origen | Restricción |")
    md.append("| --- | --- | --- | --- | --- | --- |")
    for inp in d["inputs"]:
        md.append(f"| {inp[0]} | {inp[1]} | {inp[2]} | {inp[3]} | {inp[4]} | {inp[5]} |")
    md.append("\n### 3.3 Salidas")
    md.append("| ID | Salida | Destinatario | Formato | Condición |")
    md.append("| --- | --- | --- | --- | --- |")
    for out in d["outputs"]:
        md.append(f"| {out[0]} | {out[1]} | {out[2]} | {out[3]} | {out[4]} |")
    md.append("\n### 3.4 Postcondiciones")
    for post in d["post_ok"]:
        md.append(f"- **{post[0]}:** {post[1]}")
    md.append(f"- **POST-03 (fallo):** {d['post_err']}\n")
    
    md.append("## 4. Comportamiento\n")
    md.append("### 4.1 Flujo principal")
    for i, step in enumerate(d["flow"], 1):
        md.append(f"{i}. {step}")
    md.append("\n### 4.2 Flujos alternativos")
    for fa in d["fa"]:
        md.append(f"- **{fa[0]}:** {fa[1]}")
    md.append("\n### 4.3 Excepciones")
    for ex in d["ex"]:
        md.append(f"- **{ex[0]}:** {ex[1]}")
    md.append("\n### 4.4 Reglas de negocio")
    for rn in d["rn"]:
        md.append(f"- **{rn[0]}:** {rn[1]}")
    md.append("\n### 4.5 Validaciones")
    md.append("| ID | Qué se valida | Cuándo | Si falla |")
    md.append("| --- | --- | --- | --- |")
    for val in d["val"]:
        md.append(f"| {val[0]} | {val[1]} | {val[2]} | {val[3]} |")
    md.append("\n## 5. Verificación\n")
    md.append("### 5.1 Criterios de aceptación")
    md.append("```gherkin")
    for ca in d["ca"]:
        md.append(f"Escenario: {ca[0]}")
        for line in ca[1]:
            md.append(f"  {line}")
        md.append("")
    md.append("```\n")
    md.append("### 5.2 Matriz de cobertura")
    md.append("| Elemento | Cubierto por |")
    md.append("| --- | --- |")
    for mat in d["matrix"]:
        md.append(f"| {mat[0]} | {mat[1]} |")
    md.append("\n### 5.3 Casos de prueba y evidencias")
    md.append("| Caso de prueba | Tipo | Ruta / enlace | Resultado |")
    md.append("| --- | --- | --- | --- |")
    for t in d["tests"]:
        md.append(f"| {t[0]} | {t[1]} | {t[2]} | {t[3]} |")
    md.append("\n## 6. Gobernanza\n")
    md.append("### 6.1 Dependencias")
    for dep in d["dep"]:
        md.append(f"- **{dep[0]}:** {dep[1]}")
    md.append("\n### 6.2 RNF vinculados")
    for rnf in d["rnf"]:
        md.append(f"- {rnf}")
    md.append("\n### 6.3 Trazabilidad")
    md.append("| Artefacto | Referencia |")
    md.append("| --- | --- |")
    for tr in d["trace"]:
        md.append(f"| {tr[0]} | {tr[1]} |")
    md.append("\n### 6.4 Decisiones pendientes")
    md.append("| ID | Pregunta | Fuentes en conflicto / faltantes | Responsable |")
    md.append("| --- | --- | --- | --- |")
    for dp in d["dp"]:
        md.append(f"| {dp[0]} | {dp[1]} | {dp[2]} | {dp[3]} |")
    md.append("\n### 6.5 Historial de cambios")
    md.append("| Versión | Fecha | Autor | Cambio |")
    md.append("| --- | --- | --- | --- |")
    for h in d["history"]:
        md.append(f"| {h[0]} | {h[1]} | {h[2]} | {h[3]} |")
    
    return "\n".join(md) + "\n"

for f_data in FICHAS_DATA:
    target_path = FICHAS_DIR / f"{f_data['id']}.md"
    content = render_markdown(f_data)
    target_path.write_text(content, encoding="utf-8")
    print(f"Creado {target_path}")
