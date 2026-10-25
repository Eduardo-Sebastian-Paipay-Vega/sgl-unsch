#!/usr/bin/env python3
"""Script generador de fichas canónicas RF v2.0 (ISO 29148) para IS-488 - Lote 2 (RF-007 a RF-013)."""
from pathlib import Path

FICHAS_DIR = Path("docs/fase de rfh/fichas_rf")
FICHAS_DIR.mkdir(parents=True, exist_ok=True)

FICHAS_DATA = [
    {
        "id": "RF-007",
        "title": "RF-007: Registro Individual de Activos TI",
        "name": "Dar de alta un activo tecnológico en el inventario institucional vinculándolo a su laboratorio",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Altas",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Inventario y Datos (`@sgl-unsch-core`)",
        "biz_lead": "Unidad de Control Patrimonial y Responsables de Lab",
        "use_case": "[CU-ACT-07](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-007)",
        "normative": "Cuando el responsable de laboratorio o administrador remita el formulario de alta de un equipo, el sistema deberá validar la existencia del laboratorio, la categoría y la unicidad del número de serie y código patrimonial, persistiendo la ficha maestra con condición técnica OPERATIVO, disponibilidad DISPONIBLE y situación patrimonial ACTIVO.",
        "description": "El sistema permite la incorporación unitaria de computadoras, servidores, switches, proyectores y periféricos al inventario del laboratorio. Asigna los identificadores técnicos, genera la clave primaria y programa el registro inicial de trazabilidad.",
        "objective": "Asegurar que cada bien informático que ingresa a los laboratorios quede formalmente registrado bajo una custodia y ubicación.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Ingresa los datos técnicos del equipo para su alta"),
            ("Administrador General", "Principal", "Supervisa y valida altas patrimoniales"),
        ],
        "trigger": "Petición HTTP POST al endpoint de activos con el payload de registro.",
        "scope_in": "Validación de unicidad de código y serie, asociación a laboratorio, asignación de estados iniciales y auditoría.",
        "scope_out": "Carga masiva por hoja de cálculo (cubierta en RF-041).",
        "pre": [
            ("PRE-01", "El laboratorio asignado existe en la base de datos con estado ACTIVO."),
            ("PRE-02", "El actor cuenta con permisos de registro sobre el laboratorio indicado."),
        ],
        "inputs": [
            ("EN-01", "laboratorio_id", "UUID", "Sí", "Cuerpo de petición", "Laboratorio existente"),
            ("EN-02", "categoria", "Enum", "Sí", "Cuerpo de petición", "Categoría válida del catálogo (RF-011)"),
            ("EN-03", "codigo_institucional", "Texto", "Sí", "Cuerpo de petición", "Código patrimonial único"),
            ("EN-04", "marca", "Texto", "Sí", "Cuerpo de petición", "Marca del fabricante"),
            ("EN-05", "modelo", "Texto", "Sí", "Cuerpo de petición", "Modelo del equipo"),
            ("EN-06", "numero_serie", "Texto", "Condicional", "Cuerpo de petición", "Obligatorio en CPUs, Laptops y Switches"),
            ("EN-07", "posicion_fisica", "Texto", "No", "Cuerpo de petición", "Mesa o ubicación interna (RF-013)"),
        ],
        "outputs": [
            ("SAL-01", "Activo registrado con UUID asignado", "Actor principal", "JSON (HTTP 201)", "Alta exitosa"),
            ("SAL-02", "Error por código institucional duplicado", "Actor principal", "JSON (HTTP 409)", "EX-01"),
            ("SAL-03", "Error por número de serie duplicado", "Actor principal", "JSON (HTTP 409)", "EX-02"),
            ("SAL-04", "Error por laboratorio inexistente o sin permisos", "Actor principal", "JSON (HTTP 422 o 403)", "EX-03"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo se persiste en la tabla activos con version igual a 1 y estados iniciales definidos."),
            ("POST-02 (éxito)", "Se inserta el evento de alta en la tabla inmutable historial_activos."),
        ],
        "post_err": "Si ocurre colisión o error de validación, no se inserta ninguna fila en la base de datos.",
        "flow": [
            "El actor remite la información técnica del activo.",
            "El sistema valida los permisos del actor sobre el laboratorio asignado.",
            "El sistema comprueba que no existan activos previos con el mismo código patrimonial.",
            "El sistema valida la unicidad del número de serie para la marca y modelo proporcionados.",
            "El sistema persiste el activo generando su UUID v4 y asignando version=1.",
            "El sistema registra el evento de incorporación en la tabla de historial inmutable.",
            "El sistema retorna la entidad creada con código HTTP 201 Created.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Si la categoría corresponde a periféricos sin número de serie de fábrica (ejemplo: cables o teclados genéricos), el sistema permite el registro con valor nulo en dicho campo."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El código institucional ingresado ya pertenece a otro activo en la institución → el sistema responde con código HTTP 409 Conflict y DUPLICATE_ASSET_CODE → no se crea el activo."),
            ("EX-02 (paso 4)", "El número de serie ya está registrado para la misma marca y modelo → el sistema responde con código HTTP 409 Conflict y DUPLICATE_SERIAL_NUMBER → no se crea el activo."),
            ("EX-03 (paso 2)", "El usuario no tiene asignado el laboratorio o la sala no existe → el sistema responde con código HTTP 403 Forbidden o HTTP 422 → se rechaza la operación."),
        ],
        "rn": [
            ("RN-ACT-04", "Todo activo registrado debe quedar asociado obligatoriamente a un laboratorio físico. Fuente: Hallazgo C-22."),
            ("RN-ACT-05", "El código institucional debe ser normalizado en mayúsculas y validado contra el índice único de base de datos. Fuente: Hallazgo C-20."),
        ],
        "val": [
            ("VAL-01", "Permiso de ámbito del actor sobre el laboratorio", "Paso 2", "EX-03"),
            ("VAL-02", "Unicidad de código institucional en activos", "Paso 3", "EX-01"),
            ("VAL-03", "Unicidad de número de serie según categoría", "Paso 4", "EX-02"),
        ],
        "ca": [
            ("CA-01 Alta exitosa de computadora en laboratorio", [
                "Dado que el responsable del laboratorio 'LA-18' remite los datos de una PC con código 'UNSCH-PAT-2026-0101' y serie 'SN-HP-8899'",
                "Cuando se envía la solicitud de alta",
                "Entonces el sistema responde con código HTTP 201 Created",
                "Y persiste el activo con condicion_tecnica 'OPERATIVO' y version 1",
                "Y se genera el primer registro en el historial del activo",
            ]),
            ("CA-02 Rechazo por duplicidad de código o serie", [
                "Dado que ya existe un equipo con código 'UNSCH-PAT-2026-0101' en la universidad",
                "Cuando se intenta dar de alta otro equipo con el mismo código",
                "Entonces el sistema responde con código HTTP 409 Conflict",
                "Y no se crea ningún registro nuevo",
            ]),
            ("CA-03 Denegación por laboratorio ajeno o no existente", [
                "Dado que el usuario intenta registrar un equipo en una sala donde no tiene asignación",
                "Cuando se procesa la petición",
                "Entonces el sistema responde con código HTTP 403 Forbidden",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("EX-03", "CA-03"),
            ("RN-ACT-04", "CA-01"),
            ("RN-ACT-05", "CA-02"),
        ],
        "tests": [
            ("test_alta_individual_activo_exitoso", "integración", "backend/test/activos/registro.e2e-spec.ts", "Pendiente de crear"),
            ("test_rechazo_duplicados_codigo_serie", "integración", "backend/test/activos/unicidad.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-005 — Gestión de Laboratorios para asignación geográfica."),
            ("DEP-02", "RF-008 — Identificador UUID Único para clave primaria."),
            ("DEP-03", "RF-014 — Gestión de Estados para asignación de valores iniciales."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-11: Trazabilidad inmutable."],
        "trace": [
            ("Caso de uso", "CU-ACT-07"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columnas id, codigo, laboratorio_id, categoria, marca, modelo, serie)"),
            ("API", "POST /api/v1/activos"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿El código patrimonial se integrará con el sistema de código de barras de la OTI?", "SUPPORT.md", "Unidad de Control Patrimonial"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-008",
        "title": "RF-008: Identificador Técnico Único (UUID)",
        "name": "Asignar de forma automática un identificador global único e inmutable a cada activo tecnológico",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Identidad",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Arquitectura y Persistencia (`@sgl-unsch-core`)",
        "biz_lead": "Dirección General de TI",
        "use_case": "[CU-ACT-08](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-008)",
        "normative": "Cuando el sistema persista un nuevo activo en la base de datos, deberá generar de forma automática una clave primaria técnica de tipo UUID (versión 4 o 7), garantizando su inmutabilidad absoluta y total independencia respecto a códigos institucionales o ubicaciones de sala.",
        "description": "El sistema utiliza UUIDs estándar como claves primarias de los activos tecnológicos. Este identificador técnico desliga la persistencia interna de los cambios que puedan experimentar los códigos patrimoniales, traslados entre salas o renombrado de laboratorios.",
        "objective": "Asegurar la estabilidad referencial de todas las relaciones de incidencias, mantenimientos y préstamos.",
        "actors": [
            ("Motor de Base de Datos / Backend", "Principal", "Genera el UUID y lo fija como clave primaria"),
            ("Sistemas Clientes", "Secundario", "Emplean el UUID para invocación de endpoints específicos"),
        ],
        "trigger": "Inserción de un nuevo registro de activo.",
        "scope_in": "Generación de UUID, indexación primaria y resguardo de inmutabilidad.",
        "scope_out": "Edición manual de claves primarias por interfaz de usuario.",
        "pre": [
            ("PRE-01", "La tabla activos cuenta con extensión pgcrypto o generador nativo de UUID configurado."),
        ],
        "inputs": [
            ("EN-01", "entidad_activo", "Objeto de datos", "Sí", "Capa de servicio", "Datos validados del activo"),
        ],
        "outputs": [
            ("SAL-01", "Clave primaria UUID asignada", "Persistencia", "UUID", "Generación automática"),
            ("SAL-02", "Error por intento de modificación de UUID", "Actor", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo queda indexado de forma unívoca por su UUID permanente."),
        ],
        "post_err": "Si la generación técnica falla, la transacción de inserción se cancela completamente.",
        "flow": [
            "El servicio de creación de activos prepara el registro para inserción.",
            "El sistema genera un identificador UUID mediante función criptográfica segura.",
            "El sistema asigna el UUID al campo id como clave primaria de la tabla activos.",
            "El sistema completa la transacción y confirma el registro con el UUID generado.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "Si se utiliza UUIDv7, el sistema incorpora la marca temporal secuencial para optimización del árbol B-Tree en PostgreSQL."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "Intento de actualizar el campo id mediante petición PUT o PATCH → el sistema bloquea la mutación con código HTTP 422 e IMMUTABLE_PRIMARY_KEY → el UUID se mantiene intacto."),
        ],
        "rn": [
            ("RN-ACT-06", "El UUID del activo es estrictamente inmutable durante todo su ciclo de vida útil y posterior archivo histórico. Fuente: Regla de arquitectura C4."),
            ("RN-ACT-07", "Ningún endpoint de actualización puede aceptar modificaciones sobre la columna id. Fuente: Seguridad de base de datos."),
        ],
        "val": [
            ("VAL-01", "Comprobación de que el payload de actualización no intente sobreescribir el id", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Generación inmutable de UUID en la creación del activo", [
                "Dado que se inserta un nuevo activo en la base de datos",
                "Cuando la operación de inserción concluye",
                "Entonces el campo 'id' contiene un UUID de 36 caracteres válido",
                "Y cualquier intento posterior de modificar dicho campo es rechazado",
            ]),
            ("CA-02 Rechazo de modificación de clave primaria", [
                "Dado que un activo existe con UUID establecido",
                "Cuando se envía una petición PATCH intentando cambiar el 'id'",
                "Entonces el sistema responde con código HTTP 422 y error 'IMMUTABLE_PRIMARY_KEY'",
                "Y la clave primaria permanece inalterada",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-06", "CA-01"),
            ("RN-ACT-07", "CA-02"),
        ],
        "tests": [
            ("test_generacion_uuid_inmutable", "unitaria", "backend/test/activos/uuid.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI donde se aplica la clave primaria."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-17: Optimización de índices en base de datos."],
        "trace": [
            ("Caso de uso", "CU-ACT-08"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna id UUID PRIMARY KEY)"),
            ("API", "GET /api/v1/activos/{id}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se adoptará UUIDv7 para mejorar rendimiento de inserción sobre UUIDv4?", "ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md", "Arquitecto Backend"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-009",
        "title": "RF-009: Formateo y Generación de Código Institucional Legible Estable",
        "name": "Formatear, validar y persistir códigos alfanuméricos institucionales estables para identificación física",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Codificación",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Inventario y Datos (`@sgl-unsch-core`)",
        "biz_lead": "Unidad de Control Patrimonial",
        "use_case": "[CU-ACT-09](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-009)",
        "normative": "Cuando se registre o consulte un activo en el sistema, la plataforma deberá generar y validar un código alfanumérico legible único a nivel institucional (ejemplo: UNSCH-PAT-2026-0042), garantizando que dicho código no dependa del laboratorio actual del equipo para evitar rotura de etiquetas o trazabilidad ante traslados físicos posteriores.",
        "description": "El sistema administra los códigos de inventario visibles y legibles por seres humanos. Si se emplean códigos contextuales con referencia de sala (ejemplo: UNSCH-SIS-LA18-PC01), el sistema los trata como alias de localización, preservando la inmutabilidad del código patrimonial principal.",
        "objective": "Garantizar la coincidencia unívoca entre la placa de inventario física del activo y el registro en el sistema.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Ingresa o visualiza el código legible"),
            ("Auditor Patrimonial", "Secundario", "Verifica la placa física contra el sistema"),
        ],
        "trigger": "Registro de nuevo activo o consulta de código institucional.",
        "scope_in": "Validación de unicidad, normalización a mayúsculas, tratamiento de códigos contextuales como alias.",
        "scope_out": "Impresión en metal o fabricación física de placas de inventario.",
        "pre": [
            ("PRE-01", "El código ingresado cumple con la expresión regular institucional aprobada."),
        ],
        "inputs": [
            ("EN-01", "codigo_propuesto", "Texto", "Sí", "Cuerpo de petición", "Cadena alfanumérica entre 6 y 30 caracteres"),
            ("EN-02", "alias_ubicacion", "Texto", "No", "Cuerpo de petición", "Denominación interna de sala opcional"),
        ],
        "outputs": [
            ("SAL-01", "Código institucional validado y asignado", "Actor principal", "JSON (HTTP 200 o 201)", "Asignación exitosa"),
            ("SAL-02", "Error por código duplicado o formato inválido", "Actor principal", "JSON (HTTP 409 o 422)", "EX-01, EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El código institucional queda persistido en mayúsculas en la columna codigo de la tabla activos."),
        ],
        "post_err": "Si el código colisiona o no cumple el patrón, la persistencia es rechazada.",
        "flow": [
            "El actor remite el código institucional propuesto para el activo.",
            "El sistema normaliza la cadena eliminando espacios sobrantes y convirtiendo a mayúsculas.",
            "El sistema valida la estructura sintáctica contra la expresión regular institucional.",
            "El sistema consulta el índice único en la base de datos para certificar su no existencia previa.",
            "El sistema asocia el código al activo y confirma la operación.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "Si el actor no provee código institucional, el sistema genera automáticamente un correlativo basado en la secuencia anual patrimonial."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "El código normalizado ya existe en otro activo de la universidad → el sistema responde con código HTTP 409 Conflict y DUPLICATE_INSTITUTIONAL_CODE → no se aplica la asignación."),
            ("EX-02 (paso 3)", "El código contiene caracteres prohibidos o no respeta la longitud mínima → el sistema retorna código HTTP 422 e INVALID_CODE_FORMAT → no se aplica la asignación."),
        ],
        "rn": [
            ("RN-ACT-08", "El código patrimonial institucional debe permanecer inalterado tras traslados de laboratorio del equipo. Fuente: Hallazgo C-04 y corrección CR-03."),
            ("RN-ACT-09", "Un activo no puede tener más de un código institucional principal activo. Fuente: Directiva de Control Patrimonial UNSCH."),
        ],
        "val": [
            ("VAL-01", "Formato y caracteres válidos en el código", "Paso 3", "EX-02"),
            ("VAL-02", "Unicidad global en la tabla de activos", "Paso 4", "EX-01"),
        ],
        "ca": [
            ("CA-01 Asignación exitosa de código institucional normalizado", [
                "Dado que se remite el código 'unsch-pat-2026-0099' con espacios circundantes",
                "Cuando el sistema procesa la validación",
                "Entonces normaliza el valor a 'UNSCH-PAT-2026-0099'",
                "Y persiste el activo con dicho código institucional único",
            ]),
            ("CA-02 Rechazo por duplicidad de código institucional", [
                "Dado que el código 'UNSCH-PAT-2026-0099' ya está registrado",
                "Cuando otro activo intenta utilizar el mismo código",
                "Entonces el sistema responde con código HTTP 409 Conflict",
                "Y la solicitud es rechazada",
            ]),
            ("CA-03 Tratamiento de código de sala como alias", [
                "Dado que un equipo posee código patrimonial 'UNSCH-PAT-2026-0042' y alias 'UNSCH-SIS-LA18-PC01'",
                "Cuando el equipo es trasladado al laboratorio 'LA-19'",
                "Entonces el código patrimonial se mantiene exactamente igual",
                "Y solo se actualiza el alias de ubicación si el usuario lo solicita",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("RN-ACT-08", "CA-03"),
            ("RN-ACT-09", "CA-01"),
        ],
        "tests": [
            ("test_normalizacion_codigo_institucional", "unitaria", "backend/test/activos/codigo.spec.ts", "Pendiente de crear"),
            ("test_estabilidad_codigo_traslado", "integración", "backend/test/activos/traslado-codigo.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI donde se asigna el código."),
            ("DEP-02", "RF-042 — Traslado de Activos donde se comprueba su estabilidad."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-11: Trazabilidad inmutable."],
        "trace": [
            ("Caso de uso", "CU-ACT-09"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna codigo VARCHAR(50) UNIQUE)"),
            ("API", "POST /api/v1/activos, PATCH /api/v1/activos/{id}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se admite la captura de códigos patrimoniales anteriores de 12 dígitos del sistema legado?", "EVALUACION_DETALLADA_RF_001_040.md", "Unidad de Control Patrimonial"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 con estabilidad patrimonial (CR-03)"),
        ],
    },
    {
        "id": "RF-010",
        "title": "RF-010: Generación y Renderizado de Código QR para Ficha Digital",
        "name": "Generar imágenes dinámicas de códigos QR que apunten a la ficha digital segura del activo",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Identificación Óptica",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Frontend y Servicios Móviles (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Laboratorios",
        "use_case": "[CU-ACT-10](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-010)",
        "normative": "Cuando un usuario solicite la visualización o impresión de la etiqueta de un activo, el sistema deberá generar un código QR en formato vectorial (SVG) o matricial (PNG) que contenga la URL absoluta hacia la ficha digital del bien, utilizando un token opaco no predictible sin incluir jamás credenciales ni datos confidenciales en el payload del código.",
        "description": "El sistema proporciona la interfaz de generación de códigos QR para colocación física sobre los gabinetes, pantallas y racks. Al ser escaneado con cualquier dispositivo móvil, conduce al portal web institucional, canalizando al usuario hacia la vista pública reducida (RF-047) si no tiene sesión o hacia la consola administrativa si está autenticado.",
        "objective": "Permitir la identificación física instantánea de los equipos de laboratorio mediante dispositivos móviles.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Genera e imprime etiquetas QR para el laboratorio"),
            ("Usuario con Dispositivo Móvil", "Principal", "Escanea la etiqueta óptica en sala"),
        ],
        "trigger": "Petición HTTP GET al endpoint de generación de código QR del activo.",
        "scope_in": "Generación de imagen QR en SVG/PNG, generación de token opaco público y descarga de plantilla de impresión.",
        "scope_out": "Almacenamiento permanente de imágenes binarias QR en disco o base de datos (se generan bajo demanda).",
        "pre": [
            ("PRE-01", "El activo existe y cuenta con UUID y código institucional registrado."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Parámetro de ruta", "Activo registrado"),
            ("EN-02", "formato_imagen", "Enum", "No", "Parámetro de consulta", "svg, png (por defecto svg)"),
            ("EN-03", "tamano_pixeles", "Entero", "No", "Parámetro de consulta", "Rango entre 128 y 1024"),
        ],
        "outputs": [
            ("SAL-01", "Imagen binaria o vectorial del código QR", "Actor solicitante", "image/svg+xml o image/png", "Generación exitosa"),
            ("SAL-02", "Error por activo no encontrado", "Actor solicitante", "JSON (HTTP 404)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El sistema entrega el gráfico QR renderizado con la URL de resolución opaca configurada."),
        ],
        "post_err": "Si el activo no existe, no se entrega ningún flujo de datos binarios.",
        "flow": [
            "El actor solicita el código QR indicando el identificador del activo y formato deseado.",
            "El sistema comprueba la existencia del activo en la base de datos.",
            "El sistema genera o recupera el token público opaco asociado al activo.",
            "El sistema construye la URL de destino configurada en las variables de entorno institucionales.",
            "El sistema renderiza la matriz QR en memoria y la transmite en la respuesta con cabeceras de caché.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor solicita la descarga masiva en PDF de etiquetas QR de todo un laboratorio; el sistema genera una hoja maquetada con las etiquetas de todos los equipos del ambiente."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El identificador del activo no existe en la base de datos → el sistema responde con código HTTP 404 Not Found y ASSET_NOT_FOUND → no se entrega imagen."),
        ],
        "rn": [
            ("RN-ACT-10", "El payload contenido en el código QR debe ser exclusivamente una URL pública segura con token opaco; queda prohibido incrustar contraseñas, direcciones IP internas o datos sensibles en el código óptico. Fuente: Hallazgo C-08 y corrección CR-05."),
            ("RN-ACT-11", "Las imágenes QR deben generarse bajo demanda en memoria o mediante SVG ligero, evitando almacenamiento innecesario de archivos gráficos en el servidor. Fuente: Regla de eficiencia técnica."),
        ],
        "val": [
            ("VAL-01", "Existencia del activo en el inventario", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Generación exitosa de código QR en formato SVG", [
                "Dado que existe un activo con código institucional 'UNSCH-PAT-2026-0010'",
                "Cuando el responsable solicita su QR en formato 'svg'",
                "Entonces el sistema responde con código HTTP 200 y Content-Type 'image/svg+xml'",
                "Y la matriz del código QR codifica una URL con token opaco sin datos sensibles",
            ]),
            ("CA-02 Rechazo por activo inexistente", [
                "Dado que se solicita el código QR de un UUID no registrado",
                "Cuando se procesa la petición",
                "Entonces el sistema responde con código HTTP 404 Not Found",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-10", "CA-01"),
            ("RN-ACT-11", "CA-01"),
        ],
        "tests": [
            ("test_generacion_qr_svg_valido", "integración", "backend/test/activos/qr.e2e-spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI como fuente del bien a etiquetar."),
            ("DEP-02", "RF-047 — Ficha Pública Móvil como destino de resolución del QR."),
        ],
        "rnf": ["RNF-02: Responsividad en dispositivos móviles.", "RNF-09: Seguridad HTTPS."],
        "trace": [
            ("Caso de uso", "CU-ACT-10"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna token_publico_qr VARCHAR(64) UNIQUE)"),
            ("API", "GET /api/v1/activos/{id}/qr"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se incluirá el escudo institucional de la UNSCH en el centro del código QR?", "SUPPORT.md", "Coordinación de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-011",
        "title": "RF-011: Clasificación Taxonómica por Categorías de Activo TI",
        "name": "Clasificar el equipamiento tecnológico dentro de categorías estandarizadas administradas en catálogo",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Catálogos",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Inventario y Datos (`@sgl-unsch-core`)",
        "biz_lead": "Unidad de Control Patrimonial",
        "use_case": "[CU-ACT-11](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-011)",
        "normative": "Cuando se registre o filtre un activo tecnológico en el sistema, la plataforma deberá clasificarlo obligatoriamente dentro de las categorías oficiales de equipamiento (Computadoras, Laptops, Servidores, Monitores, Proyectores, Switches, Routers, Access Points, Impresoras, Sistemas UPS, Dispositivos IoT y Periféricos), consultando el catálogo maestro almacenado en memoria distribuida.",
        "description": "El sistema estandariza la clasificación taxonómica de los bienes informáticos. Facilita la aplicación de reglas de negocio diferenciadas (ejemplo: obligatoriedad de número de serie en servidores o periodos de mantenimiento preventivo específicos según el tipo de bien).",
        "objective": "Unificar la clasificación técnica de activos para permitir análisis comparativos y reportes homogéneos.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Selecciona la categoría al dar de alta el bien"),
            ("Administrador General", "Principal", "Administra las categorías y sus atributos exigibles"),
        ],
        "trigger": "Petición a los endpoints de consulta de categorías o registro de activos.",
        "scope_in": "Listado de categorías oficiales, consulta en caché Redis y validación de pertenencia.",
        "scope_out": "Clasificación de mobiliario de oficina o bienes no informáticos.",
        "pre": [
            ("PRE-01", "El catálogo de categorías se encuentra inicializado en la base de datos."),
        ],
        "inputs": [
            ("EN-01", "categoria_solicitada", "Enum / Texto", "Sí", "Cuerpo de petición", "Código de categoría registrado"),
        ],
        "outputs": [
            ("SAL-01", "Listado de categorías autorizadas", "Actor solicitante", "JSON (HTTP 200)", "Consulta exitosa"),
            ("SAL-02", "Error por categoría no reconocida", "Actor solicitante", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo queda vinculado a una categoría válida con sus validaciones específicas activadas."),
        ],
        "post_err": "Si la categoría no pertenece al catálogo, el activo no es persistido.",
        "flow": [
            "El actor solicita el listado de categorías o envía una categoría en el registro de un equipo.",
            "El sistema consulta la caché distribuida de categorías.",
            "Si la categoría está en memoria, valida su vigencia y la retorna o la asigna al bien.",
            "El sistema vincula la categoría y confirma la operación.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "Si ocurre fallo en la caché Redis, el sistema consulta directamente la tabla categorias en PostgreSQL y repuebla la memoria distribuida."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "La categoría enviada no existe en el catálogo maestro → el sistema responde con código HTTP 422 Unprocessable Entity y INVALID_ASSET_CATEGORY → la operación se rechaza."),
        ],
        "rn": [
            ("RN-ACT-12", "Todo activo tecnológico debe pertenecer obligatoriamente a exactamente una categoría del catálogo oficial. Fuente: Estándar patrimonial UNSCH."),
            ("RN-ACT-13", "Las categorías determinan la obligatoriedad del número de serie del fabricante y el periodo nominal de mantenimiento preventivo. Fuente: Regla de negocio técnica."),
        ],
        "val": [
            ("VAL-01", "Pertenencia de la categoría al conjunto oficial predefinido", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Asignación de categoría válida del catálogo", [
                "Dado que el usuario selecciona la categoría 'COMPUTADORA_ESCRITORIO'",
                "Cuando envía la petición de registro",
                "Entonces el sistema valida la categoría contra el catálogo",
                "Y asocia la categoría al activo exitosamente",
            ]),
            ("CA-02 Rechazo por categoría inexistente", [
                "Dado que un usuario intenta registrar un equipo con la categoría 'VEHICULO'",
                "Cuando se procesa la solicitud",
                "Entonces el sistema responde con código HTTP 422 y error 'INVALID_ASSET_CATEGORY'",
                "Y la solicitud no se ejecuta",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-12", "CA-01"),
            ("RN-ACT-13", "CA-01"),
        ],
        "tests": [
            ("test_catalogo_categorias_cache", "integración", "backend/test/activos/categorias.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI donde se aplica la categoría."),
        ],
        "rnf": ["RNF-18: Uso de caché distribuida en consultas frecuentes."],
        "trace": [
            ("Caso de uso", "CU-ACT-11"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla categorias (columnas id, codigo, nombre, requiere_serie, periodicidad_dias)"),
            ("API", "GET /api/v1/catalogos/categorias"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se admitirá creación de nuevas categorías dinámicas por los responsables de laboratorio?", "SUPPORT.md", "Unidad de Control Patrimonial"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-012",
        "title": "RF-012: Registro de Características Técnicas y Hardware en Formato Estructurado",
        "name": "Almacenar especificaciones de hardware y configuración del activo en estructura JSONB flexible",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Ficha Técnica",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Inventario y Datos (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Soporte Técnico",
        "use_case": "[CU-ACT-12](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-012)",
        "normative": "Cuando se capture o actualice la información técnica de un activo, el sistema deberá registrar marca, modelo, número de serie del fabricante y especificaciones técnicas detalladas estructuradas en una columna JSONB (procesador, memoria RAM, almacenamiento, adaptadores de red y sistema operativo), permitiendo búsquedas indexadas mediante índices GIN en PostgreSQL.",
        "description": "El sistema modela las especificaciones técnicas internas de los equipos. El uso de almacenamiento semiestructurado JSONB permite registrar atributos heterogéneos según la naturaleza del equipo (un servidor registra procesadores físicos y arreglos RAID; un switch registra cantidad de puertos gigabit y protocolos de enrutamiento).",
        "objective": "Disponer del inventario técnico pormenorizado del hardware para planificar actualizaciones y reemplazos.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Ingresa las especificaciones del bien"),
            ("Técnico de Soporte", "Principal", "Actualiza cambios de hardware tras intervención"),
        ],
        "trigger": "Petición HTTP de registro o actualización técnica de activo.",
        "scope_in": "Registro de marca, modelo, serie y atributos JSONB estructurados con validación de esquema.",
        "scope_out": "Escaneo automático por agente de red o telemetría en tiempo real de temperatura de CPU.",
        "pre": [
            ("PRE-01", "El activo se encuentra registrado previamente o en proceso de alta."),
        ],
        "inputs": [
            ("EN-01", "marca", "Texto", "Sí", "Cuerpo de petición", "Marca comercial del fabricante"),
            ("EN-02", "modelo", "Texto", "Sí", "Cuerpo de petición", "Modelo del equipo"),
            ("EN-03", "numero_serie", "Texto", "Condicional", "Cuerpo de petición", "Serie de fábrica única"),
            ("EN-04", "especificaciones", "Objeto JSONB", "Sí", "Cuerpo de petición", "Detalle de procesador, ram, disco, etc."),
        ],
        "outputs": [
            ("SAL-01", "Ficha técnica del equipo actualizada", "Actor principal", "JSON (HTTP 200 o 201)", "Persistencia exitosa"),
            ("SAL-02", "Error por estructura JSONB inválida", "Actor principal", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por número de serie duplicado", "Actor principal", "JSON (HTTP 409)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Las especificaciones se persisten en la columna especificaciones de tipo JSONB en PostgreSQL."),
        ],
        "post_err": "Si el objeto JSONB contiene sintaxis inválida, los datos no son actualizados.",
        "flow": [
            "El actor remite la información técnica del hardware en el formulario del activo.",
            "El sistema valida la estructura del payload contra el esquema definido para la categoría.",
            "El sistema valida la unicidad del número de serie para la marca y modelo indicados.",
            "El sistema persiste los datos en la columna especificaciones JSONB con índice GIN.",
            "El sistema confirma la operación retornando la ficha técnica consolidada.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Si el técnico actualiza la memoria RAM tras un mantenimiento correctivo (RF-025), el sistema actualiza el JSONB e incrementa el número de versión del activo."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El contenido de especificaciones no respeta el formato JSON válido → el sistema responde con código HTTP 422 Unprocessable Entity y INVALID_JSON_PAYLOAD → no se guardan cambios."),
            ("EX-02 (paso 3)", "El número de serie ingresado ya existe en otro equipo de la misma categoría → el sistema responde con código HTTP 409 Conflict y DUPLICATE_SERIAL → se rechaza la actualización."),
        ],
        "rn": [
            ("RN-ACT-14", "El número de serie del fabricante debe normalizarse eliminando espacios en blanco y guiones superfluos antes de verificar su unicidad. Fuente: Hallazgo C-20."),
            ("RN-ACT-15", "Toda modificación sobre las características técnicas de hardware debe generar un asiento de auditoría en el historial del activo. Fuente: Hallazgo C-13."),
        ],
        "val": [
            ("VAL-01", "Validación de esquema JSON en la columna de especificaciones", "Paso 2", "EX-01"),
            ("VAL-02", "Unicidad de número de serie en la base de datos", "Paso 3", "EX-02"),
        ],
        "ca": [
            ("CA-01 Almacenamiento exitoso de especificaciones en JSONB", [
                "Dado que se remite un CPU con especificaciones que detallan procesador 'Core i7' y '16GB RAM'",
                "Cuando el sistema procesa la solicitud",
                "Entonces responde con código HTTP 200",
                "Y persiste el objeto JSONB indexado para búsquedas avanzadas",
            ]),
            ("CA-02 Rechazo por serie duplicada o JSON corrupto", [
                "Dado que un usuario ingresa una serie ya existente o una cadena que no conforma un JSON válido",
                "Cuando se envía la solicitud",
                "Entonces el sistema responde con código HTTP 409 o HTTP 422 según el error",
                "Y los registros de base de datos permanecen inalterados",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("RN-ACT-14", "CA-02"),
            ("RN-ACT-15", "CA-01"),
        ],
        "tests": [
            ("test_especificaciones_jsonb_activos", "integración", "backend/test/activos/especificaciones.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro de Activos TI como entidad contenedora."),
            ("DEP-02", "RF-046 — Catálogos Normalizados para validación de marcas y modelos."),
        ],
        "rnf": ["RNF-01: Integridad de datos en PostgreSQL.", "RNF-17: Índices GIN en columnas JSONB."],
        "trace": [
            ("Caso de uso", "CU-ACT-12"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna especificaciones JSONB)"),
            ("API", "PATCH /api/v1/activos/{id}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se validarán los campos del JSONB mediante JSON Schema estricto por categoría?", "ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md", "Equipo Backend"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-013",
        "title": "RF-013: Gestión de Ubicación Física y Posicionamiento Topológico",
        "name": "Registrar y actualizar las coordenadas de posición física interna del activo dentro del laboratorio",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Localización",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Inventario y Datos (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio",
        "use_case": "[CU-ACT-13](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-013)",
        "normative": "Cuando el responsable de laboratorio registre o reubique un equipo dentro de una sala, el sistema deberá permitir especificar la ubicación jerárquica obligatoria (facultad, escuela, laboratorio) y la posición física precisa en el recinto (ejemplo: Mesa 2 - Puesto 4 o Rack 1 - Unidad 4U), preservando la última ubicación conocida en caso de traslados excepcionales.",
        "description": "El sistema modela el posicionamiento espacial detallado de los equipos en cada ambiente. Permite al personal técnico ubicar de forma inmediata una computadora averiada sin tener que revisar visualmente cada equipo de la sala.",
        "objective": "Reducir los tiempos de localización física de equipos ante incidentes y mantenimientos programados.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Asigna la mesa o posición física del equipo"),
            ("Técnico de Soporte", "Secundario", "Consulta la posición física para atención técnica"),
        ],
        "trigger": "Petición HTTP de actualización de ubicación física de activo.",
        "scope_in": "Registro de posición interna dentro de la sala, validación de pertenencia al laboratorio y trazabilidad.",
        "scope_out": "Planos interactivos 3D en tiempo real o geolocalización satelital.",
        "pre": [
            ("PRE-01", "El activo y el laboratorio asignado existen en la base de datos."),
            ("PRE-02", "El actor tiene permisos de administración sobre el laboratorio del activo."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Parámetro de ruta", "Activo registrado"),
            ("EN-02", "posicion_fisica", "Texto", "Sí", "Cuerpo de petición", "Detalle de mesa, puesto o rack (máximo 100 caracteres)"),
        ],
        "outputs": [
            ("SAL-01", "Posición física del activo actualizada", "Actor principal", "JSON (HTTP 200)", "Actualización exitosa"),
            ("SAL-02", "Error por longitud o formato inválido de posición", "Actor principal", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error de permisos de ámbito", "Actor principal", "JSON (HTTP 403)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El campo posicion_fisica se actualiza en la tabla activos y se registra el cambio en el historial."),
        ],
        "post_err": "Si ocurre error de permisos o validación, la posición previa se conserva intacta.",
        "flow": [
            "El actor remite la nueva posición física del equipo en la sala.",
            "El sistema valida la autenticación y permisos de ámbito del actor sobre el laboratorio.",
            "El sistema valida que la descripción de posición no exceda la longitud permitida.",
            "El sistema actualiza el campo posicion_fisica y registra la traza histórica con el valor anterior.",
            "El sistema confirma la actualización con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "Si el equipo sale a reparación externa temporal o depósito transitorio, el sistema permite registrar la ubicación temporal en un movimiento asociado sin borrar la referencia del laboratorio de origen."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El texto de posición física excede 100 caracteres o contiene caracteres inválidos → el sistema responde con código HTTP 422 e INVALID_POSITION_TEXT → no se aplican cambios."),
            ("EX-02 (paso 2)", "El usuario no tiene asignado el laboratorio del activo → el sistema deniega el acceso con código HTTP 403 Forbidden → no se realiza ninguna modificación."),
        ],
        "rn": [
            ("RN-ACT-16", "La posición física interna describe la localización dentro del laboratorio pero no sustituye la relación formal hacia la entidad laboratorios. Fuente: Hallazgo C-22."),
            ("RN-ACT-17", "Todo cambio de posición física dentro del laboratorio debe quedar asentado en la bitácora histórica del activo. Fuente: Hallazgo C-13."),
        ],
        "val": [
            ("VAL-01", "Permiso de ámbito del actor sobre el laboratorio", "Paso 2", "EX-02"),
            ("VAL-02", "Validación de longitud máxima en el campo de posición física", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Asignación exitosa de puesto físico en laboratorio", [
                "Dado que un equipo en el laboratorio 'LA-18' se traslada de mesa",
                "Cuando el responsable remite posicion_fisica 'Fila 2 - Puesto 8'",
                "Entonces el sistema responde con código HTTP 200",
                "Y actualiza la posición del equipo en sala",
                "Y registra la posición previa en el historial del activo",
            ]),
            ("CA-02 Rechazo por longitud excesiva o denegación por permisos", [
                "Dado que un usuario intenta registrar una descripción que supera 100 caracteres o carece de permisos",
                "Cuando se procesa la solicitud",
                "Entonces el sistema responde con código HTTP 422 o HTTP 403 según corresponda",
                "Y la posición física previa permanece inalterada",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("RN-ACT-16", "CA-01"),
            ("RN-ACT-17", "CA-01"),
        ],
        "tests": [
            ("test_posicionamiento_fisico_activo", "integración", "backend/test/activos/posicion.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-005 — Gestión de Laboratorios para asignación territorial."),
            ("DEP-02", "RF-007 — Registro de Activos TI como entidad que se posiciona."),
            ("DEP-03", "RF-031 — Historial Auditable de Activo para registrar movimientos."),
        ],
        "rnf": ["RNF-01: Integridad referencial en base de datos.", "RNF-12: Usabilidad de interfaces."],
        "trace": [
            ("Caso de uso", "CU-ACT-13"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna posicion_fisica VARCHAR(100))"),
            ("API", "PATCH /api/v1/activos/{id}/ubicacion"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se incorporará una cuadrícula matricial de selección de mesas en la interfaz de Next.js?", "EVALUACION_DETALLADA_RF_001_040.md", "Equipo Frontend"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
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
