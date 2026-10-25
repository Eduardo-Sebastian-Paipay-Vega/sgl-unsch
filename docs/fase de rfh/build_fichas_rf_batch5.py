#!/usr/bin/env python3
"""Script generador de fichas canónicas RF v2.0 (ISO 29148) para IS-488 - Lote 5 (RF-036 a RF-048)."""
from pathlib import Path

FICHAS_DIR = Path("docs/fase de rfh/fichas_rf")
FICHAS_DIR.mkdir(parents=True, exist_ok=True)

FICHAS_DATA = [
    # -------------------------------------------------------------------------
    # RF-036
    # -------------------------------------------------------------------------
    {
        "id": "RF-036",
        "title": "RF-036: Actualización del Dashboard en Tiempo Real",
        "name": "Transmitir variaciones críticas del laboratorio al panel web mediante canales bidireccionales",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M4: Analítica y Reportes / Tiempo Real",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Frontend y Conectividad (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Soporte",
        "use_case": "[CU-ANL-36](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-036)",
        "normative": "Cuando ocurra una alteración en el estado de un equipo, creación de incidencia o alerta de mantenimiento, el sistema deberá emitir el evento correspondiente a través de canales WebSocket o Server-Sent Events segregados por laboratorio, actualizando los componentes visuales del frontend en menos de 1 segundo sin requerir recarga manual de página.",
        "description": "El sistema mantiene sincronizada la interfaz del usuario con los sucesos del backend mediante mensajería en vivo. Permite que los técnicos y responsables visualicen de inmediato la llegada de reportes o la liberación de equipos.",
        "objective": "Acelerar la capacidad de respuesta operativa ante incidentes y variaciones del inventario.",
        "actors": [
            ("Navegador Web del Usuario", "Principal", "Recibe y procesa los eventos reactivos en vivo"),
            ("Servicio WebSocket / SSE", "Secundario", "Enruta los mensajes a los canales correspondientes"),
        ],
        "trigger": "Publicación interna de eventos de dominio mutativos (incidencia.creada, activo.cambio_estado).",
        "scope_in": "Suscripción a canales por laboratorio, difusión de cargas útiles JSON ligeras y refresco de estado.",
        "scope_out": "Transmisión masiva de archivos binarios o video sobre el canal de eventos.",
        "pre": [
            ("PRE-01", "El cliente dispone de conexión WebSocket o SSE autenticada con token JWT válido."),
            ("PRE-02", "El usuario tiene autorización sobre el canal de laboratorio suscrito."),
        ],
        "inputs": [
            ("EN-01", "canal_laboratorio", "Cadena", "Sí", "Conexión WebSocket", "Formato lab_{laboratorio_id}"),
            ("EN-02", "token_autorizacion", "Cadena", "Sí", "Cabecera de conexión", "Token JWT firmado"),
        ],
        "outputs": [
            ("SAL-01", "Mensaje reactivo de evento emitido", "Navegador web", "JSON (Evento de dominio)", "Disparo de evento"),
            ("SAL-02", "Cierre de conexión por token revocado o expirado", "Cliente", "Cierre WS (Código 4401)", "EX-01"),
            ("SAL-03", "Denegación de suscripción por canal no autorizado", "Cliente", "Cierre WS (Código 4403)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El panel visual revalida las tarjetas de métricas e indicadores de forma automática."),
        ],
        "post_err": "Si la conexión en vivo se interrumpe, el cliente inicia reconexión con retroceso exponencial.",
        "flow": [
            "El cliente establece la conexión autenticada al canal del laboratorio asignado.",
            "El backend valida el token JWT y confirma los permisos de ámbito del usuario.",
            "El sistema suscribe el socket a la sala del laboratorio.",
            "Ante un cambio en el inventario o soporte, el servidor despacha la notificación a la sala.",
            "El frontend recibe la carga útil y actualiza el estado de la vista sin recargar la página.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "El cliente pierde conectividad momentánea; el mecanismo de reintento restablece la sesión y solicita sincronización incremental."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "Token JWT inválido o expirado → el sistema rechaza la conexión con código 4401 Unauthorized → el cliente solicita renovación de sesión."),
            ("EX-02 (paso 2)", "Intento de suscripción a laboratorio ajeno → el sistema responde con código 4403 Forbidden → se cierra el canal."),
        ],
        "rn": [
            ("RN-ANL-16", "Los canales de tiempo real deben estar segregados estrictamente por identificador de laboratorio."),
            ("RN-ANL-17", "Queda prohibido emitir datos confidenciales o contraseñas en las cargas útiles de eventos en vivo."),
            ("RN-ANL-18", "La latencia máxima de propagación desde la confirmación de la transacción no debe superar 1 segundo."),
        ],
        "val": [
            ("VAL-01", "Token JWT válido en la negociación inicial de conexión", "Paso 2", "EX-01"),
            ("VAL-02", "Pertenencia del laboratorio al ámbito del usuario", "Paso 2", "EX-02"),
        ],
        "ca": [
            ("CA-01 Recepción en vivo de nueva incidencia registrada", [
                "Dado que un Responsable de Laboratorio tiene abierto el panel de control de LA18",
                "Cuando un técnico registra una nueva falla crítica en un equipo de dicha sala",
                "Entonces el panel visual actualiza el contador de incidencias en menos de 1 segundo",
                "Y muestra el indicador de alerta sin requerir recarga manual",
            ]),
            ("CA-02 Bloqueo de suscripción a sala ajena", [
                "Dado que un usuario intenta conectarse al canal WebSocket de un laboratorio no asignado",
                "Cuando negocia la suscripción",
                "Entonces el servidor rechaza la conexión con código 4403",
                "Y no transmite ningún evento",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("RN-ANL-16", "CA-02"),
            ("RN-ANL-17", "CA-01"),
            ("RN-ANL-18", "CA-01"),
        ],
        "tests": [
            ("test_difusion_eventos_websocket", "integración", "backend/test/tiempo_real/socket.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-001 — Inicio y Cierre de Sesión Seguro."),
            ("DEP-02", "RF-033 — Dashboard Operativo en Tiempo Real."),
        ],
        "rnf": ["RNF-01: Latencia de propagación menor a 1 segundo.", "RNF-10: Autenticación por token."],
        "trace": [
            ("Caso de uso", "CU-ANL-36"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Servidor Socket.IO / Gateway NestJS"),
            ("API", "WSS /ws/v1/laboratorios/{id}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe utilizar Server-Sent Events si el cortafuegos institucional bloquea WebSockets?", "SUPPORT.md", "Oficina de Redes y Telecomunicaciones"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para tiempo real en frontend"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-037
    # -------------------------------------------------------------------------
    {
        "id": "RF-037",
        "title": "RF-037: Pistas de Auditoría Inmutables de Operaciones Críticas",
        "name": "Registrar en bitácora inmutable toda mutación sobre activos, incidencias y accesos",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M5: Seguridad, Integridad y Observabilidad / Auditoría",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Seguridad y Plataforma (`@sgl-unsch-core`)",
        "biz_lead": "Comité de Auditoría y Control Patrimonial",
        "use_case": "[CU-SEG-37](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-037)",
        "normative": "Cuando se ejecute cualquier operación de creación, modificación o supresión lógica sobre las entidades de inventario, soporte, mantenimiento o usuarios, el sistema deberá persistir de forma transparente y obligatoria una pista de auditoría inmutable, consignando identificador de usuario, dirección IP, acción, recurso afectado, fecha UTC y resumen de campos modificados.",
        "description": "El sistema implementa el registro de auditoría estricto para blindar la trazabilidad forense ante cualquier alteración de datos de inventario o atención técnica.",
        "objective": "Cumplir con la Ley de Transparencia y normas de auditoría interna de la UNSCH.",
        "actors": [
            ("Interceptador de Auditoría", "Principal", "Captura las peticiones mutativas y registra la bitácora"),
            ("Auditor de Seguridad", "Secundario", "Revisa las pistas históricas de operaciones sensibles"),
        ],
        "trigger": "Intercepción automática de peticiones HTTP POST, PUT, PATCH o DELETE.",
        "scope_in": "Registro inmutable con diff antes/después, IP de origen, usuario y fecha UTC.",
        "scope_out": "Consultas ordinarias de lectura (GET) salvo accesos a datos clasificados.",
        "pre": [
            ("PRE-01", "La operación mutativa sobre la entidad principal se ejecuta dentro de una transacción activa."),
            ("PRE-02", "El contexto de la petición contiene usuario autenticado o marcador de proceso del sistema."),
        ],
        "inputs": [
            ("EN-01", "usuario_id", "UUID", "Sí", "Contexto de seguridad", "Identificador del operador"),
            ("EN-02", "accion", "Cadena", "Sí", "Verbo y contexto", "CREAR, ACTUALIZAR o ELIMINAR"),
            ("EN-03", "entidad", "Cadena", "Sí", "Capa ORM", "Nombre de la tabla afectada"),
            ("EN-04", "entidad_id", "UUID", "Sí", "Entidad manipulada", "Clave primaria del registro"),
            ("EN-05", "detalles_diff", "JSONB", "Sí", "Intercepción ORM", "Valores anteriores y nuevos"),
        ],
        "outputs": [
            ("SAL-01", "Pista de auditoría asentada en base de datos", "Tabla auditoria", "Registro inmutable", "Operación confirmada"),
            ("SAL-02", "Reversión de la transacción ante fallo de auditoría", "Base de datos", "Rollback transaccional", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La pista de auditoría queda persistida de forma permanente sin permisos de modificación ni borrado."),
        ],
        "post_err": "Si el registro de auditoría no se puede escribir, la transacción de negocio se revierte por completo.",
        "flow": [
            "El interceptador captura la ejecución de un cambio sobre una entidad del sistema.",
            "El sistema extrae los datos del operador, dirección IP de origen y marca temporal.",
            "El sistema compara los valores previos y nuevos generando el objeto JSONB de diferencias.",
            "El sistema inserta la pista de auditoría dentro de la misma transacción de base de datos.",
            "Al confirmarse la transacción, el registro queda sellado como inmutable.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "La operación es efectuada por un worker del sistema; se asienta 'SISTEMA_CRON' en el campo de usuario."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "Fallo de persistencia en la tabla de auditoría → el sistema fuerza ROLLBACK total → la operación de negocio no se aplica."),
        ],
        "rn": [
            ("RN-SEG-01", "La tabla de auditoría es estrictamente append-only; queda prohibido implementar endpoints de modificación o borrado."),
            ("RN-SEG-02", "Prohibido almacenar contraseñas, tokens JWT o credenciales en los campos de auditoría."),
            ("RN-SEG-03", "Las operaciones fallidas o revertidas no deben figurar como operaciones confirmadas en la bitácora."),
        ],
        "val": [
            ("VAL-01", "Presencia de entidad e identificador en la pista", "Paso 3", "EX-01"),
            ("VAL-02", "Sanitización de campos confidenciales en el diff", "Paso 3", "FA-01"),
        ],
        "ca": [
            ("CA-01 Registro de auditoría ante actualización de estado de activo", [
                "Dado que un Responsable de Laboratorio cambia la condición técnica de una PC a EN_FALLA",
                "Cuando la transacción se confirma en la base de datos",
                "Entonces el sistema genera una fila en la tabla de auditoría con la IP, fecha UTC y los valores previos y nuevos",
                "Y el registro no puede ser editado ni suprimido",
            ]),
            ("CA-02 Reversión total si falla la escritura de auditoría", [
                "Dado que se produce una interrupción en el almacenamiento durante el registro de auditoría",
                "Cuando el interceptador detecta el fallo",
                "Entonces aborta la transacción principal mediante rollback",
                "Y el estado del activo no se modifica",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-SEG-01", "CA-01"),
            ("RN-SEG-02", "CA-01"),
            ("RN-SEG-03", "CA-02"),
        ],
        "tests": [
            ("test_inmutabilidad_tabla_auditoria", "integración", "backend/test/seguridad/auditoria.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-001 — Autenticación Centralizada."),
            ("DEP-02", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-03", "RF-014 — Estados Desacoplados del Activo."),
        ],
        "rnf": ["RNF-03: Inmutabilidad de registros de auditoría.", "RNF-07: Consistencia transaccional ACID."],
        "trace": [
            ("Caso de uso", "CU-SEG-37"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla auditoria (política de permisos REVOKE UPDATE, DELETE)"),
            ("API", "Interceptores automáticos de TypeORM / Prisma"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe replicar la auditoría en un servicio de almacenamiento secundario inmutable (WORM)?", "SUPPORT.md", "Oficina de Seguridad de la Información"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para pistas de auditoría inmutables"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-038
    # -------------------------------------------------------------------------
    {
        "id": "RF-038",
        "title": "RF-038: Garantía de Idempotencia en Operaciones Sensibles",
        "name": "Prevenir duplicidad de registros ante reintentos de red mediante clave de idempotencia única",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M5: Seguridad, Integridad y Observabilidad / Resiliencia",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Infraestructura y Middleware (`@sgl-unsch-core`)",
        "biz_lead": "Personal Técnico y Operadores de Sala",
        "use_case": "[CU-SEG-38](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-038)",
        "normative": "Cuando el cliente remita una solicitud de creación de activo, reporte de incidencia o informe de mantenimiento incluyendo la cabecera HTTP Idempotency-Key con un UUID válido, el sistema deberá procesar la petición una única vez, almacenando la respuesta en memoria distribuida por 24 horas y respondiendo con el resultado original ante reintentos idénticos.",
        "description": "El sistema protege las transacciones de negocio ante desconexiones de red o dobles pulsaciones en la interfaz web, asegurando que una orden no se duplique.",
        "objective": "Asegurar la consistencia del inventario y evitar registros espurios originados por inestabilidad de red.",
        "actors": [
            ("Cliente HTTP / Navegador", "Principal", "Genera el UUID de la clave de idempotencia y lo remite"),
            ("Middleware de Idempotencia", "Secundario", "Inspecciona la clave en Redis y previene duplicados"),
        ],
        "trigger": "Petición HTTP mutativa (POST) conteniendo la cabecera Idempotency-Key.",
        "scope_in": "Validación de cabecera, almacenamiento de respuestas en Redis y entrega de caché de 24 horas.",
        "scope_out": "Peticiones de solo lectura (GET) que son idempotentes por definición del protocolo HTTP.",
        "pre": [
            ("PRE-01", "El cliente envía una cabecera Idempotency-Key con formato UUID v4."),
            ("PRE-02", "El servicio de caché distribuida Redis se encuentra en ejecución."),
        ],
        "inputs": [
            ("EN-01", "Idempotency-Key", "UUID v4", "Sí", "Cabecera HTTP", "Clave única generada por el cliente"),
            ("EN-02", "cuerpo_peticion", "JSON", "Sí", "Cuerpo HTTP", "Payload de la operación"),
        ],
        "outputs": [
            ("SAL-01", "Respuesta original de la operación procesada", "Cliente", "JSON (HTTP 200 / 201)", "Primera ejecución"),
            ("SAL-02", "Respuesta cacheada idéntica con cabecera Idempotent-Replay", "Cliente", "JSON (HTTP 200 / 201)", "Reintento de petición"),
            ("SAL-03", "Error por clave de idempotencia mal formada", "Cliente", "JSON (HTTP 400)", "EX-01"),
            ("SAL-04", "Error por operación previa aún en procesamiento", "Cliente", "JSON (HTTP 409)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La operación se ejecuta una sola vez en la base de datos sin importar cuántos reintentos ocurran."),
        ],
        "post_err": "Si la clave es inválida, se rechaza la solicitud antes de ejecutar lógica de negocio.",
        "flow": [
            "El cliente envía una petición POST con la cabecera Idempotency-Key.",
            "El middleware comprueba si la clave ya existe en Redis.",
            "Si la clave no existe, bloquea la clave con estado EN_PROCESO e invoca el controlador de negocio.",
            "El sistema persiste la transacción y guarda la respuesta HTTP en Redis por 24 horas.",
            "El sistema entrega la respuesta con código HTTP 201 Created al cliente.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "La clave ya existe con estado COMPLETADO; el middleware retorna de inmediato la respuesta guardada con la cabecera Idempotent-Replay: true."),
        ],
        "ex": [
            ("EX-01 (paso 1)", "La cabecera Idempotency-Key no es un UUID v4 válido → el sistema responde HTTP 400 Bad Request → se detiene la ejecución."),
            ("EX-02 (paso 3)", "Llega un reintento mientras la primera petición continúa en ejecución → el sistema responde HTTP 409 Conflict → se previene concurrencia."),
        ],
        "rn": [
            ("RN-SEG-04", "Las respuestas asociadas a claves de idempotencia deben conservarse en Redis durante 24 horas."),
            ("RN-SEG-05", "Si una petición con la misma clave envía un payload distinto, el sistema debe rechazar la solicitud con HTTP 422."),
            ("RN-SEG-06", "La clave de idempotencia debe ser un identificador único universal (UUID v4) generado por el cliente."),
        ],
        "val": [
            ("VAL-01", "Formato UUID v4 en la cabecera Idempotency-Key", "Paso 1", "EX-01"),
            ("VAL-02", "Control de concurrencia mediante bloqueo distribuido", "Paso 3", "EX-02"),
        ],
        "ca": [
            ("CA-01 Prevención de duplicación ante reintento de creación de incidencia", [
                "Dado que un usuario envía una incidencia con Idempotency-Key 'a9e1-...' y la red se corta antes de recibir la confirmación",
                "Cuando el navegador reintenta la misma petición con la misma clave dentro de los 5 minutos siguientes",
                "Entonces el servidor responde con la respuesta original almacenada",
                "Y no inserta un segundo ticket en la base de datos",
            ]),
            ("CA-02 Rechazo por formato de clave inválido", [
                "Dado que un cliente envía una cabecera Idempotency-Key con el valor 'clave-123'",
                "Cuando el middleware evalúa la cabecera",
                "Entonces responde con código HTTP 400",
                "Y exige un identificador UUID v4",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-01"),
            ("RN-SEG-04", "CA-01"),
            ("RN-SEG-05", "CA-02"),
            ("RN-SEG-06", "CA-02"),
        ],
        "tests": [
            ("test_idempotencia_creacion_activo", "integración", "backend/test/resiliencia/idempotencia.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-018 — Registro de Incidencias."),
        ],
        "rnf": ["RNF-01: Respuesta en menos de 50 ms en peticiones cacheadas.", "RNF-09: Integración con Redis."],
        "trace": [
            ("Caso de uso", "CU-SEG-38"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Caché de claves en Redis (prefijo idempotency:*)"),
            ("API", "Middleware global de peticiones POST"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe almacenar también el cuerpo completo de la respuesta si supera 500 KB?", "SUPPORT.md", "Equipo de Arquitectura"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para garantía de idempotencia"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-039
    # -------------------------------------------------------------------------
    {
        "id": "RF-039",
        "title": "RF-039: Control de Concurrencia Optimista en Entidades Mutables",
        "name": "Detectar modificaciones concurrentes incompatibles mediante control de versiones en entidades",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M5: Seguridad, Integridad y Observabilidad / Consistencia",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Persistencia y Base de Datos (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Técnicos",
        "use_case": "[CU-SEG-39](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-039)",
        "normative": "Cuando dos o más usuarios intenten actualizar simultáneamente el mismo activo o ticket de incidencia, el sistema deberá verificar la columna version en la sentencia de actualización, abortando la transacción y retornando código HTTP 409 Conflict si la versión en base de datos es mayor a la enviada por el cliente.",
        "description": "El sistema previene sobreescrituras ciegas cuando múltiples operadores o docentes interactúan sobre la misma computadora o ticket al mismo instante.",
        "objective": "Asegurar la integridad transaccional de los datos sin bloquear tablas mediante bloqueos pesimistas.",
        "actors": [
            ("Usuario Concurrente", "Principal", "Remite la actualización con el número de versión conocido"),
            ("Motor de Base de Datos", "Secundario", "Valida la condición WHERE id = :id AND version = :version"),
        ],
        "trigger": "Petición HTTP PATCH o PUT sobre entidades de activos o incidencias.",
        "scope_in": "Validación de versión, incremento atómico y manejo de excepciones de conflicto.",
        "scope_out": "Tablas de solo inserción (auditoría) que no sufren modificaciones concurrentes.",
        "pre": [
            ("PRE-01", "La entidad a modificar cuenta con la columna version de tipo entero en la base de datos."),
            ("PRE-02", "El cliente incluye el número de versión en el cuerpo o cabecera If-Match."),
        ],
        "inputs": [
            ("EN-01", "id", "UUID", "Sí", "Parámetro de ruta", "Entidad a modificar"),
            ("EN-02", "version", "Entero", "Sí", "Cuerpo de petición", "Versión leída previamente"),
            ("EN-03", "cambios", "JSON", "Sí", "Cuerpo de petición", "Datos a actualizar"),
        ],
        "outputs": [
            ("SAL-01", "Entidad actualizada con versión incrementada", "Cliente", "JSON (HTTP 200)", "Actualización exitosa"),
            ("SAL-02", "Error por colisión de concurrencia", "Cliente", "JSON (HTTP 409)", "EX-01"),
            ("SAL-03", "Error por versión ausente o no numérica", "Cliente", "JSON (HTTP 422)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El registro se actualiza y la columna version se incrementa en uno de forma atómica."),
        ],
        "post_err": "Si ocurre un conflicto de versión, ningún campo del registro sufre alteración en la base de datos.",
        "flow": [
            "El cliente remite la solicitud de actualización incluyendo la versión conocida.",
            "El sistema valida la presencia y formato numérico del campo de versión.",
            "El sistema ejecuta la sentencia UPDATE con condición sobre el identificador y la versión.",
            "Si la fila afectada es igual a uno, confirma la operación e incrementa la versión.",
            "El sistema entrega la entidad actualizada con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Cero filas afectadas por versión desfasada; el sistema lanza una excepción de conflicto HTTP 409."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "La versión enviada no coincide con la versión actual en la base de datos → el sistema responde HTTP 409 Conflict → se previene sobreescritura ciega."),
            ("EX-02 (paso 2)", "La petición omite el campo version → el sistema responde HTTP 422 Unprocessable Entity → se exige versión explícita."),
        ],
        "rn": [
            ("RN-SEG-07", "Toda modificación sobre activos o incidencias debe validar el campo version para garantizar concurrencia optimista."),
            ("RN-SEG-08", "Ante una colisión HTTP 409, el frontend debe advertir al operador y recargar los datos más recientes."),
            ("RN-SEG-09", "El incremento de versión debe realizarse de forma atómica mediante la cláusula version = version + 1."),
        ],
        "val": [
            ("VAL-01", "Campo version entero mayor o igual a cero", "Paso 2", "EX-02"),
            ("VAL-02", "Coincidencia de versión en la sentencia de actualización", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Actualización exitosa con incremento de versión", [
                "Dado que un activo tiene version=3 y un técnico actualiza su ubicación",
                "Cuando remite la petición con version=3",
                "Entonces el sistema responde con código HTTP 200",
                "Y el registro en base de datos queda persistido con version=4",
            ]),
            ("CA-02 Detección de conflicto ante actualización concurrente", [
                "Dado que dos técnicos leen la misma incidencia en version=1 y el técnico A actualiza primero a version=2",
                "Cuando el técnico B intenta guardar cambios enviando version=1",
                "Entonces el sistema responde con código HTTP 409 Conflict",
                "Y los cambios del técnico B no sobreescriben la información",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-02"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-01"),
            ("RN-SEG-07", "CA-01"),
            ("RN-SEG-08", "CA-02"),
            ("RN-SEG-09", "CA-01"),
        ],
        "tests": [
            ("test_concurrencia_optimista_activo", "integración", "backend/test/consistencia/concurrencia.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-018 — Registro de Incidencias."),
        ],
        "rnf": ["RNF-07: Consistencia transaccional ACID.", "RNF-01: Respuesta en menos de 100 ms."],
        "trace": [
            ("Caso de uso", "CU-SEG-39"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Columnas activos.version e incidencias.version"),
            ("API", "PATCH /api/v1/activos/{id}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe incluir fusión automática de cambios si los campos editados no colisionan?", "SUPPORT.md", "Equipo de Backend"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para concurrencia optimista"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-040
    # -------------------------------------------------------------------------
    {
        "id": "RF-040",
        "title": "RF-040: Sondas de Salud de los Servicios (Health Checks)",
        "name": "Exponer endpoints de diagnóstico para verificación de disponibilidad y dependencias críticas",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M5: Seguridad, Integridad y Observabilidad / Monitoreo",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de DevOps e Infraestructura (`@sgl-unsch-core`)",
        "biz_lead": "Administradores de Servidores y Redes",
        "use_case": "[CU-SEG-40](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-040)",
        "normative": "Cuando el balanceador de carga, Kubernetes o el personal de operaciones consulte los endpoints /health/live y /health/ready, el sistema deberá responder en menos de 200 ms indicando el estado del proceso Node.js y la conectividad con PostgreSQL y Redis, entregando código HTTP 200 o HTTP 503.",
        "description": "El sistema proporciona interfaces estandarizadas de telemetría para orquestadores de contenedores y plataformas de monitoreo para garantizar alta disponibilidad.",
        "objective": "Detectar de inmediato caídas o degradaciones en las dependencias antes de desviar tráfico de usuarios.",
        "actors": [
            ("Balanceador de Carga / Orquestador K8s", "Principal", "Consulta periódicamente las sondas de salud"),
            ("Administrador de Sistemas", "Secundario", "Inspecciona el estado técnico de los microservicios"),
        ],
        "trigger": "Petición HTTP GET a los endpoints /health/live o /health/ready.",
        "scope_in": "Comprobación de proceso en memoria, conexión a PostgreSQL y conexión a Redis.",
        "scope_out": "Métricas detalladas de negocio o consumo de memoria por usuario (cubiertas en observabilidad).",
        "pre": [
            ("PRE-01", "El proceso del servidor web se encuentra iniciado y escuchando en el puerto configurado."),
        ],
        "inputs": [
            ("EN-01", "ruta_sonda", "Cadena", "Sí", "Ruta HTTP", "Valores /health/live o /health/ready"),
        ],
        "outputs": [
            ("SAL-01", "Estado operativo normal con dependencias activas", "Sondeador", "JSON (HTTP 200)", "Servicio saludable"),
            ("SAL-02", "Degradación o fallo en dependencias críticas", "Sondeador", "JSON (HTTP 503)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El orquestador mantiene el contenedor en servicio y envía tráfico de peticiones."),
        ],
        "post_err": "Si la sonda readiness falla con HTTP 503, el balanceador retira temporalmente la instancia.",
        "flow": [
            "El sondeador emite una petición HTTP GET a /health/ready.",
            "El sistema ejecuta una consulta ligera de validación sobre PostgreSQL (SELECT 1).",
            "El sistema ejecuta un comando PING sobre el servidor Redis.",
            "Si ambas dependencias responden con éxito, entrega status: 'ok' con código HTTP 200.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "La petición consulta /health/live; el sistema comprueba únicamente que el ciclo de eventos responda y entrega HTTP 200."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "La base de datos PostgreSQL no responde dentro de 2 segundos → el sistema responde HTTP 503 Service Unavailable → se alerta fallo de readiness."),
        ],
        "rn": [
            ("RN-SEG-10", "El endpoint /health/live solo comprueba la ejecución del proceso y no evalúa dependencias externas."),
            ("RN-SEG-11", "El endpoint /health/ready debe validar la conexión a PostgreSQL y Redis antes de declarar disponibilidad."),
            ("RN-SEG-12", "Las respuestas de las sondas de salud deben emitirse en un tiempo menor a 200 milisegundos."),
        ],
        "val": [
            ("VAL-01", "Tiempo límite de respuesta de 2 segundos en dependencias", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Verificación exitosa de estado de preparación", [
                "Dado que el backend, PostgreSQL y Redis se encuentran operando con normalidad",
                "Cuando el orquestador consulta el endpoint /health/ready",
                "Entonces responde con código HTTP 200",
                "Y un cuerpo JSON indicando status ok y dependencias activas",
            ]),
            ("CA-02 Respuesta ante desconexión de la base de datos", [
                "Dado que la conexión a PostgreSQL experimenta una caída",
                "Cuando la sonda /health/ready evalúa el estado",
                "Entonces responde con código HTTP 503",
                "Y el orquestador evita dirigir tráfico de usuarios a dicha instancia",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-SEG-10", "CA-01"),
            ("RN-SEG-11", "CA-01"),
            ("RN-SEG-12", "CA-01"),
        ],
        "tests": [
            ("test_health_checks_liveness_readiness", "integración", "backend/test/monitoreo/health.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-001 — Autenticación y Conexiones Base."),
        ],
        "rnf": ["RNF-01: Respuesta en menos de 200 ms.", "RNF-08: Monitoreo de disponibilidad continua."],
        "trace": [
            ("Caso de uso", "CU-SEG-40"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Módulo Terminus de NestJS"),
            ("API", "GET /health/live y GET /health/ready"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe incorporar validación de conexión a RabbitMQ en la sonda readiness?", "SUPPORT.md", "Equipo de DevOps"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para sondas de salud"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-041
    # -------------------------------------------------------------------------
    {
        "id": "RF-041",
        "title": "RF-041: Carga Masiva Atómica Prevalidada de Activos (CSV / Excel)",
        "name": "Importar lotes de activos con etapa de prevalidación sin mutación y confirmación todo-o-nada",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Carga Masiva",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Ingesta Masiva y Datos (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Coordinación de Cómputo",
        "use_case": "[CU-ACT-41](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-041)",
        "normative": "Cuando el Administrador o Responsable de Laboratorio cargue una plantilla de activos en formato CSV o Excel, el sistema deberá procesar la importación en dos fases desacopladas: una prevalidación en memoria que detecte errores sintácticos y colisiones sin mutar la base de datos, y una confirmación final que aplique la persistencia bajo política estrictamente atómica todo-o-nada.",
        "description": "El sistema permite la incorporación acelerada y segura de salas de cómputo completas (75 computadoras o más) evitando cargas parciales inconsistentes ante fallos en filas individuales.",
        "objective": "Reducir a minutos el proceso de empadronamiento inicial de laboratorios universitarios.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Sube el archivo de plantilla y autoriza la confirmación"),
            ("Motor de Validación Masiva", "Secundario", "Analiza las filas y verifica duplicidad de códigos y series"),
        ],
        "trigger": "Petición HTTP POST al endpoint /api/v1/activos/importar/prevalidar.",
        "scope_in": "Análisis de plantilla CSV/XLSX, detección de colisiones, resumen de errores y transacción atómica.",
        "scope_out": "Modificación masiva de hojas contables del sistema patrimonial universitario.",
        "pre": [
            ("PRE-01", "El usuario tiene sesión activa con permisos sobre el laboratorio destino."),
            ("PRE-02", "El archivo remitido no supera el límite de 10 MB ni contiene más de 1,000 filas."),
        ],
        "inputs": [
            ("EN-01", "archivo_plantilla", "Archivo binario", "Sí", "Multipart Form", "Formatos .csv o .xlsx"),
            ("EN-02", "laboratorio_id", "UUID", "Sí", "Multipart Form", "Laboratorio de destino"),
        ],
        "outputs": [
            ("SAL-01", "Informe de prevalidación con hash de lote generado", "Actor", "JSON (HTTP 200)", "Análisis completado"),
            ("SAL-02", "Confirmación de lote insertado atómicamente", "Actor", "JSON (HTTP 201)", "Confirmación exitosa"),
            ("SAL-03", "Rechazo de importación por errores en filas", "Actor", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Todos los activos válidos del lote se insertan con sus claves UUID y códigos institucionales."),
        ],
        "post_err": "Si una sola fila presenta colisión o formato inválido, no se inserta ningún activo en el sistema.",
        "flow": [
            "El actor sube el archivo de plantilla al endpoint de prevalidación.",
            "El sistema analiza las filas en memoria comprobando tipos, categorías y existencia de marcas.",
            "El sistema verifica que no existan códigos patrimoniales ni números de serie duplicados en la base de datos.",
            "El sistema entrega el informe de prevalidación con el hash identificador del lote.",
            "El actor confirma la importación enviando el hash; el sistema inserta el lote en una transacción atómica.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "Se detectan filas con advertencias no bloqueantes; el sistema permite al actor confirmar el lote con las observaciones asentadas."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "Existen filas con códigos duplicados o datos faltantes → el sistema responde HTTP 422 con el detalle de errores por fila → se prohíbe la persistencia."),
        ],
        "rn": [
            ("RN-ACT-20", "La importación de activos se ejecuta bajo principio estricto de todo-o-nada; cero inserciones parciales ante fallos."),
            ("RN-ACT-21", "La fase de prevalidación es estrictamente de lectura y no genera mutaciones en el inventario."),
            ("RN-ACT-22", "El token hash de confirmación de lote tiene una vigencia máxima de 15 minutos."),
        ],
        "val": [
            ("VAL-01", "Unicidad de series y códigos en el archivo y en la base de datos", "Paso 3", "EX-01"),
            ("VAL-02", "Formato de archivo admisible (.csv o .xlsx)", "Paso 1", "EX-01"),
        ],
        "ca": [
            ("CA-01 Prevalidación e importación atómica de 50 computadoras", [
                "Dado que un Responsable de Laboratorio sube una plantilla con 50 equipos conforme a la estructura técnica requerida",
                "Cuando invoca la prevalidación y posteriormente confirma con el loteHash",
                "Entonces el sistema responde con código HTTP 201",
                "Y persiste los 50 activos de forma atómica en la base de datos",
            ]),
            ("CA-02 Rechazo total por código patrimonial duplicado en una fila", [
                "Dado que una plantilla de 30 equipos contiene un número de serie duplicado en la fila 18",
                "Cuando se procesa la prevalidación",
                "Entonces el sistema responde con código HTTP 422 informando la colisión en la fila 18",
                "Y ningún equipo del lote es insertado",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-20", "CA-01"),
            ("RN-ACT-21", "CA-01"),
            ("RN-ACT-22", "CA-01"),
        ],
        "tests": [
            ("test_importacion_masiva_atomica", "integración", "backend/test/activos/carga_masiva.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-008 — Identificador Técnico Único UUID."),
            ("DEP-03", "RF-009 — Código Institucional Legible Estable."),
        ],
        "rnf": ["RNF-01: Prevalidación de 100 filas en menos de 2 segundos.", "RNF-07: Transacción ACID todo-o-nada."],
        "trace": [
            ("Caso de uso", "CU-ACT-41"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (inserción en lote con hash de lote)"),
            ("API", "POST /api/v1/activos/importar/prevalidar y /confirmar"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe admitir la actualización de activos ya existentes si se proporciona una bandera especial de sobreescritura?", "SUPPORT.md", "Comité de Inventario"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para carga masiva atómica (CR-04)"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-042
    # -------------------------------------------------------------------------
    {
        "id": "RF-042",
        "title": "RF-042: Traslado de Activos entre Laboratorios con Transferencia de Custodia",
        "name": "Reubicar físicamente equipos entre laboratorios mediante flujo en dos fases y acta digital",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M2: Inventario y Activos TI / Movimientos",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Custodia y Movimientos (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Control Patrimonial",
        "use_case": "[CU-ACT-42](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-042)",
        "normative": "Cuando se requiera trasladar un activo hacia otro laboratorio, el sistema deberá gestionar el movimiento en dos fases obligatorias: solicitud con pase a disponibilidad EN_TRASLADO, y aceptación formal por el custodio de destino, mutando la ubicación y responsable únicamente tras la confirmación de recepción física mediante acta digital.",
        "description": "El sistema asegura que los traslados de computadoras e instrumentos no originen activos huérfanos ni pérdidas de responsabilidad, exigiendo la firma digital del encargado receptor.",
        "objective": "Eliminar discrepancias de ubicación física entre inventario registrado y realidad de las salas.",
        "actors": [
            ("Responsable de Origen", "Principal", "Inicia la solicitud de traslado y entrega los bienes"),
            ("Responsable de Destino", "Secundario", "Inspecciona la recepción y confirma la custodia"),
        ],
        "trigger": "Petición HTTP POST al endpoint /api/v1/activos/traslados/solicitar.",
        "scope_in": "Flujo en dos fases, estados intermedios, emisión de acta de entrega y mutación de custodia.",
        "scope_out": "Baja o desincorporación de equipos (cubierta en RF-043).",
        "pre": [
            ("PRE-01", "El activo se encuentra en disponibilidad DISPONIBLE y no tiene situación DE_BAJA."),
            ("PRE-02", "El solicitante tiene asignado el laboratorio de origen."),
        ],
        "inputs": [
            ("EN-01", "activo_ids", "Array de UUID", "Sí", "Cuerpo de petición", "Al menos un activo"),
            ("EN-02", "laboratorio_destino_id", "UUID", "Sí", "Cuerpo de petición", "Laboratorio de llegada"),
            ("EN-03", "motivo", "Texto", "Sí", "Cuerpo de petición", "Justificación del movimiento"),
        ],
        "outputs": [
            ("SAL-01", "Solicitud de traslado registrada con estado PENDIENTE_RECEPCION", "Actor", "JSON (HTTP 201)", "Solicitud generada"),
            ("SAL-02", "Confirmación de traslado aplicado con nueva custodia", "Actor", "JSON (HTTP 200)", "Aceptación correcta"),
            ("SAL-03", "Error por activo en préstamo o en baja", "Actor", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo actualiza su laboratorio_id y responsable_id al confirmarse la recepción."),
            ("POST-02 (éxito)", "Se genera un acta digital de traslado inmutable asentada en la línea de tiempo."),
        ],
        "post_err": "Si el responsable de destino rechaza la recepción, el activo retorna a estado DISPONIBLE en el laboratorio de origen.",
        "flow": [
            "El responsable de origen genera la solicitud de traslado especificando los activos y la sala de destino.",
            "El sistema valida que los activos no estén prestados ni dados de baja.",
            "El sistema coloca la disponibilidad del activo en EN_TRASLADO y emite el acta de remisión.",
            "El responsable de destino revisa físicamente los equipos recibidos en su sala.",
            "El responsable de destino confirma la recepción formal; el sistema muta la custodia y ubicación a la nueva sala.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "El responsable de destino detecta daños físicos y rechaza el traslado; el sistema retorna los activos a la custodia de origen registrando las observaciones."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El activo se encuentra en estado PRESTADO o DE_BAJA → el sistema responde HTTP 422 Unprocessable Entity → se impide el traslado."),
        ],
        "rn": [
            ("RN-ACT-23", "La custodia y ubicación física no se transfieren hasta que el responsable de destino acepte formalmente el traslado."),
            ("RN-ACT-24", "Queda prohibido trasladar activos con situación patrimonial DE_BAJA o disponibilidad PRESTADO."),
            ("RN-ACT-25", "Todo traslado genera un acta digital inmutable con los identificadores de ambos custodios y fecha UTC."),
        ],
        "val": [
            ("VAL-01", "Disponibilidad del activo igual a DISPONIBLE", "Paso 2", "EX-01"),
            ("VAL-02", "Laboratorio de destino distinto del laboratorio de origen", "Paso 1", "EX-01"),
        ],
        "ca": [
            ("CA-01 Traslado exitoso en dos fases entre LA18 y LA20", [
                "Dado que un Responsable solicita trasladar un proyector desde LA18 hacia LA20",
                "Cuando el encargado de LA20 confirma la recepción física",
                "Entonces el sistema actualiza la sala a LA20 y asigna la custodia al nuevo encargado",
                "Y genera el acta digital de entrega en el historial del activo",
            ]),
            ("CA-02 Rechazo por activo prestado a docente", [
                "Dado que un equipo se encuentra en disponibilidad PRESTADO",
                "Cuando se intenta generar una orden de traslado",
                "Entonces el sistema rechaza la operación con código HTTP 422",
                "Y exige la devolución previa del bien",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-23", "CA-01"),
            ("RN-ACT-24", "CA-02"),
            ("RN-ACT-25", "CA-01"),
        ],
        "tests": [
            ("test_traslado_activos_dos_fases", "integración", "backend/test/activos/traslado.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-013 — Posicionamiento Físico y Topológico."),
            ("DEP-03", "RF-014 — Estados Desacoplados del Activo."),
        ],
        "rnf": ["RNF-03: Inmutabilidad de actas de traslado.", "RNF-10: Autorización por ámbito."],
        "trace": [
            ("Caso de uso", "CU-ACT-42"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla traslados y traslados_detalle"),
            ("API", "POST /api/v1/activos/traslados/solicitar y PATCH /aceptar"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe requerir visto bueno del Decanato para traslados entre distintas facultades?", "SUPPORT.md", "Comité Patrimonial"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para traslado en dos fases (CR-03)"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-043
    # -------------------------------------------------------------------------
    {
        "id": "RF-043",
        "title": "RF-043: Gestión de Baja Patrimonial en Tres Etapas",
        "name": "Administrar la desincorporación formal de activos mediante solicitud, dictamen técnico y resolución",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M2: Inventario y Activos TI / Bajas",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Patrimonio y Ciclo de Vida (`@sgl-unsch-core`)",
        "biz_lead": "Directores de Escuela y Unidad de Control Patrimonial",
        "use_case": "[CU-ACT-43](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-043)",
        "normative": "Cuando un activo sea declarado irreparable o antieconómico, el sistema deberá canalizar la baja patrimonial a través de tres etapas documentadas: solicitud inicial del responsable, dictamen técnico fundado de soporte y autorización final con número de resolución rectoral o decanal, fijando la situación en DE_BAJA permanente.",
        "description": "El sistema modela el procedimiento administrativo legal exigido para bienes públicos de la universidad, evitando que técnicos o custodios descarten computadoras sin sustento formal.",
        "objective": "Cumplir con las normas de desincorporación de bienes estatales establecidas por la SBN y la UNSCH.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Formula la solicitud inicial de baja"),
            ("Técnico Evaluador", "Secundario", "Emite el informe técnico de incosteabilidad"),
            ("Autoridad Universitaria", "Terciario", "Registra la resolución oficial de aprobación"),
        ],
        "trigger": "Petición HTTP POST al endpoint /api/v1/activos/{id}/baja/solicitar.",
        "scope_in": "Flujo en tres fases, transición a BAJA_EN_TRAMITE y DE_BAJA, archivo de sustento e inmutabilidad.",
        "scope_out": "Subasta pública o enajenación física del material reciclable.",
        "pre": [
            ("PRE-01", "El activo se encuentra registrado en el sistema y no posee la condición DE_BAJA."),
            ("PRE-02", "El usuario cuenta con rol facultado para solicitar o aprobar bajas patrimoniales."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Parámetro de ruta", "Activo a dar de baja"),
            ("EN-02", "motivo_baja", "Cadena", "Sí", "Cuerpo de petición", "OBSOLESCENCIA, DANO_IRREPARABLE o ROBO"),
            ("EN-03", "dictamen_tecnico", "Texto", "Sí", "Cuerpo de evaluación", "Informe del técnico"),
            ("EN-04", "resolucion_numero", "Cadena", "Sí", "Cuerpo de aprobación", "Número de resolución formal"),
            ("EN-05", "documento_sustento_url", "URL", "No", "Cuerpo de aprobación", "Enlace al PDF oficial"),
        ],
        "outputs": [
            ("SAL-01", "Activo en estado BAJA_EN_TRAMITE", "Actor", "JSON (HTTP 200)", "Solicitud admitida"),
            ("SAL-02", "Activo desincorporado con situación DE_BAJA permanente", "Actor", "JSON (HTTP 200)", "Aprobación legal"),
            ("SAL-03", "Error por salto de fase en el trámite de baja", "Actor", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo pasa a situacion_patrimonial = DE_BAJA con bloqueo permanente de edición operativa."),
            ("POST-02 (éxito)", "El historial técnico del activo se conserva íntegro en modo de solo lectura."),
        ],
        "post_err": "Si la resolución no es válida, el activo permanece en estado de trámite sin concretar la baja.",
        "flow": [
            "El responsable formula la solicitud de baja motivada; el sistema transiciona a situacion_patrimonial = BAJA_EN_TRAMITE.",
            "El técnico de soporte emite el dictamen técnico corroborando la falla irreparable.",
            "La autoridad competente ingresa el número de resolución oficial y aprueba la baja.",
            "El sistema actualiza la situación patrimonial a DE_BAJA de forma irrevocable.",
            "El sistema emite el evento de desincorporación y bloquea asignaciones futuras.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "El dictamen técnico dictamina que el equipo sí es reparable; se rechaza la baja y el equipo retorna a situación ACTIVO."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "Intento de autorizar baja sin dictamen técnico previo → el sistema responde HTTP 422 Unprocessable Entity → se exige informe técnico."),
        ],
        "rn": [
            ("RN-ACT-26", "El pase a situación DE_BAJA requiere obligatoriamente informe técnico previo y número de resolución rectoral o decanal."),
            ("RN-ACT-27", "Un activo en situación DE_BAJA no puede participar en traslados, préstamos ni órdenes preventivas."),
            ("RN-ACT-28", "La desincorporación patrimonial no borra el expediente histórico del equipo en la base de datos."),
        ],
        "val": [
            ("VAL-01", "Secuencia estricta de 3 fases (Solicitud → Dictamen → Resolución)", "Paso 3", "EX-01"),
            ("VAL-02", "Presencia de número de resolución al autorizar", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Baja patrimonial formal de computadora con placa quemada", [
                "Dado que un activo tiene solicitud de baja y dictamen técnico que certifica daño irreparable",
                "Cuando la autoridad registra la resolución 'R-0412-2026-UNSCH' y autoriza el trámite",
                "Entonces el activo queda en situación DE_BAJA permanente",
                "Y se bloquea cualquier intento de asignación futura conservando el historial",
            ]),
            ("CA-02 Bloqueo de aprobación directa sin informe técnico", [
                "Dado que una solicitud de baja carece de dictamen técnico firmado",
                "Cuando un operador intenta forzar la autorización de baja",
                "Entonces el sistema responde con código HTTP 422",
                "Y rechaza la transacción protegiendo el patrimonio institucional",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-26", "CA-01"),
            ("RN-ACT-27", "CA-01"),
            ("RN-ACT-28", "CA-01"),
        ],
        "tests": [
            ("test_proceso_baja_patrimonial", "integración", "backend/test/activos/baja.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-014 — Estados Desacoplados del Activo."),
            ("DEP-03", "RF-031 — Historial Técnico Auditable."),
        ],
        "rnf": ["RNF-03: Inmutabilidad de actos resolutivos.", "RNF-10: Autorización jerárquica."],
        "trace": [
            ("Caso de uso", "CU-ACT-43"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla bajas_patrimoniales con clave a activos"),
            ("API", "POST /api/v1/activos/{id}/baja/solicitar, /dictamen, /autorizar"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe almacenar copia digital del documento de resolución en un bucket S3?", "SUPPORT.md", "Comité de Tecnología"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para baja patrimonial en tres etapas (CR-03)"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-044
    # -------------------------------------------------------------------------
    {
        "id": "RF-044",
        "title": "RF-044: Notificaciones Multicanal Asíncronas de Eventos de Soporte",
        "name": "Despachar avisos automáticos por correo electrónico y notificaciones internas desacopladas",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M3: Soporte y Mantenimiento / Notificaciones",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mensajería e Integraciones (`@sgl-unsch-core`)",
        "biz_lead": "Personal Técnico y Docentes Responsables",
        "use_case": "[CU-MNT-44](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-044)",
        "normative": "Cuando se produzca la asignación de un técnico a una incidencia, la culminación de un servicio de mantenimiento o la proximidad de un preventivo a 7 días, el sistema deberá despachar avisos multicanal desacoplados a través de mensajería interna y correo electrónico institucional, garantizando que un fallo en el proveedor de correo no aborte la transacción de negocio.",
        "description": "El sistema mantiene informados a los docentes y técnicos sobre el estado de sus requerimientos técnicos mediante colas asíncronas de notificación.",
        "objective": "Asegurar que los usuarios reciban avisos oportunos sin degradar el rendimiento de la API principal.",
        "actors": [
            ("Worker de Mensajería", "Principal", "Procesa los eventos de la cola y despacha los correos"),
            ("Docente o Técnico Destinatario", "Secundario", "Recibe el aviso en su bandeja institucional"),
        ],
        "trigger": "Publicación de eventos en cola de mensajería (incidencia.asignada, mantenimiento.proximo).",
        "scope_in": "Generación de notificaciones internas en la aplicación y envíos SMTP institucionales.",
        "scope_out": "Servicios de mensajería comercial SMS de pago.",
        "pre": [
            ("PRE-01", "El destinatario posee correo electrónico institucional activo en su perfil."),
            ("PRE-02", "El broker de mensajería o cola en segundo plano se encuentra disponible."),
        ],
        "inputs": [
            ("EN-01", "tipo_evento", "Cadena", "Sí", "Evento de dominio", "Tipo de aviso a remitir"),
            ("EN-02", "destinatario_id", "UUID", "Sí", "Evento de dominio", "Usuario que recibirá el aviso"),
            ("EN-03", "datos_plantilla", "JSON", "Sí", "Evento de dominio", "Variables para el cuerpo del mensaje"),
        ],
        "outputs": [
            ("SAL-01", "Registro de notificación interna creado", "Tabla notificaciones", "Registro persistido", "Notificación generada"),
            ("SAL-02", "Envío SMTP despachado", "Servidor de correo", "Correo electrónico", "Despacho exitoso"),
            ("SAL-03", "Registro de reintento ante caída temporal de SMTP", "Cola de reintentos", "Log de advertencia", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El usuario visualiza la campana de notificación en la interfaz y recibe el correo informativo."),
        ],
        "post_err": "Si el servidor SMTP falla, la notificación interna queda guardada y el correo se reintenta 3 veces.",
        "flow": [
            "El sistema emite el evento de notificación hacia la cola de mensajería.",
            "El worker asíncrono toma el mensaje y almacena la notificación interna en la base de datos.",
            "El worker comprueba si el destinatario tiene habilitadas las notificaciones por correo.",
            "El worker ensambla el correo con la plantilla institucional y lo remite al servidor SMTP.",
            "El worker marca la notificación como enviada con marca de tiempo UTC.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "El usuario configuró únicamente notificaciones internas; el sistema omite el despacho de correo electrónico."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "El servidor SMTP no responde → el sistema almacena el mensaje en la cola de reintentos con espera de 2 minutos → la transacción de negocio no se ve afectada."),
        ],
        "rn": [
            ("RN-MNT-13", "El despacho de notificaciones debe operar de forma totalmente asíncrona y desacoplada de la API."),
            ("RN-MNT-14", "Un fallo en el envío de correos electrónicos no debe causar rollback en transacciones de inventario o soporte."),
            ("RN-MNT-15", "Se aplicará una política de máximo 3 reintentos con retroceso exponencial antes de descartar el envío."),
        ],
        "val": [
            ("VAL-01", "Formato válido de correo institucional (@unsch.edu.pe)", "Paso 3", "FA-01"),
            ("VAL-02", "Control de duplicidad de avisos idénticos en un intervalo de 1 hora", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Notificación al técnico tras asignación de incidencia", [
                "Dado que un Responsable de Laboratorio asigna un ticket a un técnico",
                "Cuando el backend confirma la asignación",
                "Entonces el técnico recibe una notificación interna en el sistema y un correo electrónico con el enlace del ticket",
                "Y la respuesta HTTP de asignación se completa en menos de 200 ms",
            ]),
            ("CA-02 Tolerancia a caídas del servidor SMTP", [
                "Dado que el servidor de correo institucional se encuentra fuera de servicio",
                "Cuando se genera un evento de mantenimiento",
                "Entonces la notificación interna se registra con éxito y el correo se encola para reintento",
                "Y no se interrumpe la operación del usuario en el navegador",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-MNT-13", "CA-01"),
            ("RN-MNT-14", "CA-02"),
            ("RN-MNT-15", "CA-02"),
        ],
        "tests": [
            ("test_despacho_notificacion_asincrona", "integración", "backend/test/notificaciones/worker.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias."),
            ("DEP-02", "RF-023 — Asignación de Técnico."),
            ("DEP-03", "RF-028 — Alertas Visuales Preventivas."),
        ],
        "rnf": ["RNF-08: Tolerancia a fallos en mensajería.", "RNF-01: Desacoplamiento de la API principal."],
        "trace": [
            ("Caso de uso", "CU-MNT-44"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla notificaciones y colas de Redis/RabbitMQ"),
            ("API", "Worker de mensajería en segundo plano"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe incluir canal de mensajería mediante bot institucional de Telegram para avisos urgentes?", "SUPPORT.md", "Coordinación de TI"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para notificaciones multicanal asíncronas"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-045
    # -------------------------------------------------------------------------
    {
        "id": "RF-045",
        "title": "RF-045: Conformidad y Validación de Cierre por el Responsable",
        "name": "Evaluar la calidad del servicio técnico y certificar la conformidad antes de cerrar la incidencia",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M3: Soporte y Mantenimiento / Calidad",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Flujos de Negocio (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Jefaturas de Práctica",
        "use_case": "[CU-MNT-45](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-045)",
        "normative": "Cuando un técnico marque una incidencia en estado RESUELTA tras culminar el mantenimiento, el sistema deberá habilitar al Responsable de Laboratorio para probar el activo y emitir su visto bueno formal, transicionando a CERRADA ante conformidad o reabriendo a EN_ATENCION si persisten observaciones técnicas no subsanadas.",
        "description": "El sistema asegura el control de calidad en el servicio técnico. Impide que las incidencias se cierren unilateralmente por el técnico sin la verificación in situ del custodio del laboratorio.",
        "objective": "Garantizar que las computadoras e instrumentos retornen a servicio efectivamente operativas.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Prueba el equipo e ingresa la conformidad u observaciones"),
            ("Técnico Asignado", "Secundario", "Recibe la reapertura si el servicio fue observado"),
        ],
        "trigger": "Petición HTTP PATCH al endpoint /api/v1/incidencias/{id}/conformidad.",
        "scope_in": "Evaluación de servicio, calificación de 1 a 5 estrellas, cierre definitivo o reapertura motivada.",
        "scope_out": "Resolución técnica primaria (regulada por RF-025 y RF-030).",
        "pre": [
            ("PRE-01", "La incidencia se encuentra en estado RESUELTA."),
            ("PRE-02", "El actor es el responsable asignado al laboratorio donde reside el activo."),
        ],
        "inputs": [
            ("EN-01", "incidencia_id", "UUID", "Sí", "Parámetro de ruta", "Incidencia resuelta"),
            ("EN-02", "aprobado", "Booleano", "Sí", "Cuerpo de petición", "True para conforme, False para observado"),
            ("EN-03", "calificacion_estrellas", "Entero", "No", "Cuerpo de petición", "Escala de 1 a 5"),
            ("EN-04", "comentarios", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 5 y 500 caracteres"),
        ],
        "outputs": [
            ("SAL-01", "Incidencia transicionada a CERRADA con visto bueno", "Actor", "JSON (HTTP 200)", "Cierre definitivo"),
            ("SAL-02", "Incidencia reabierta a EN_ATENCION con observaciones", "Actor", "JSON (HTTP 200)", "Reapertura motivada"),
            ("SAL-03", "Error por estado incompatible de la incidencia", "Actor", "JSON (HTTP 409)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Si se aprueba, la incidencia queda sellada en estado CERRADA y el activo permanece OPERATIVO."),
            ("POST-02 (éxito)", "Si se rechaza, la incidencia retorna a EN_ATENCION y el activo vuelve a condición EN_FALLA."),
        ],
        "post_err": "Si la incidencia no estaba en estado RESUELTA, se bloquea la evaluación.",
        "flow": [
            "El responsable de laboratorio inspecciona el equipo reparado en sala.",
            "El responsable accede a la incidencia y selecciona la opción de conformidad.",
            "El responsable indica si el servicio es satisfactorio y opcionalmente califica la atención.",
            "El sistema valida que la incidencia esté en estado RESUELTA.",
            "Si aprobado es true, transiciona a CERRADA; si es false, retorna a EN_ATENCION registrando la observación.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "El servicio presenta fallas residuales; el responsable marca aprobado=false con comentarios detallados; el sistema reasigna el ticket al técnico para subsanación."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "La incidencia no se encuentra en estado RESUELTA → el sistema responde HTTP 409 Conflict → se protege el flujo canónico."),
        ],
        "rn": [
            ("RN-MNT-16", "Solo las incidencias en estado RESUELTA son susceptibles de recibir evaluación de conformidad."),
            ("RN-MNT-17", "La reapertura por disconformidad devuelve el ticket a EN_ATENCION y el activo a condición EN_FALLA."),
            ("RN-MNT-18", "Toda disconformidad exige obligatoriamente comentarios técnicos que sustenten el rechazo."),
        ],
        "val": [
            ("VAL-01", "Estado de incidencia igual a RESUELTA", "Paso 4", "EX-01"),
            ("VAL-02", "Comentarios con al menos 10 caracteres ante rechazo", "Paso 5", "EX-01"),
        ],
        "ca": [
            ("CA-01 Conformidad y cierre definitivo de ticket de soporte", [
                "Dado que una incidencia de teclado dañado se encuentra en estado RESUELTA",
                "Cuando el Responsable de Laboratorio verifica el cambio de teclado y aprueba la conformidad",
                "Entonces la incidencia transiciona formalmente al estado CERRADA",
                "Y la fecha de cierre formal queda asentada en el sistema",
            ]),
            ("CA-02 Rechazo por persistencia de la falla", [
                "Dado que una computadora reportada como resuelta sigue sin emitir señal de video",
                "Cuando el Responsable rechaza la conformidad indicando 'Pantalla continúa negra'",
                "Entonces la incidencia retorna a EN_ATENCION y el activo pasa a condición EN_FALLA",
                "Y el técnico asignado recibe la notificación de reapertura",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-02"),
            ("EX-01", "CA-02"),
            ("RN-MNT-16", "CA-01"),
            ("RN-MNT-17", "CA-02"),
            ("RN-MNT-18", "CA-02"),
        ],
        "tests": [
            ("test_conformidad_cierre_incidencia", "integración", "backend/test/soporte/conformidad.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias."),
            ("DEP-02", "RF-025 — Mantenimiento Correctivo."),
            ("DEP-03", "RF-030 — Máquina Canónica de Incidencias."),
        ],
        "rnf": ["RNF-07: Consistencia transaccional de estados.", "RNF-10: Autorización por custodio de sala."],
        "trace": [
            ("Caso de uso", "CU-MNT-45"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla incidencias (columnas conformidad_aprobada, comentarios_cierre)"),
            ("API", "PATCH /api/v1/incidencias/{id}/conformidad"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿El sistema debe cerrar automáticamente por conformidad tácita si pasan 7 días sin respuesta?", "SUPPORT.md", "Comité de Calidad"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para conformidad y visto bueno (CR-02)"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-046
    # -------------------------------------------------------------------------
    {
        "id": "RF-046",
        "title": "RF-046: Estandarización de Catálogos Maestros de Hardware",
        "name": "Normalizar marcas, modelos y componentes para evitar dispersión analítica de datos técnicos",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M2: Inventario y Activos TI / Catálogos",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Arquitectura de Datos (`@sgl-unsch-core`)",
        "biz_lead": "Comité de Estandarización Tecnológica",
        "use_case": "[CU-ACT-46](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-046)",
        "normative": "Cuando se registre o actualice un activo tecnológico, el sistema deberá proveer y exigir la selección de marcas, familias de modelos y procesadores a partir de catálogos maestros controlados con soporte de autocompletado y sinónimos normalizados, impidiendo la dispersión ortográfica en la base de datos.",
        "description": "El sistema elimina las variaciones de escritura libre (ej. 'HP', 'Hewlett-Packard', 'hp') que corrompen las consultas agrupadas y los reportes de inventario por fabricante.",
        "objective": "Asegurar la calidad y homogeneidad de los datos maestros de hardware universitario.",
        "actors": [
            ("Operador de Inventario", "Principal", "Selecciona marcas y modelos del catálogo guiado"),
            ("Administrador General", "Secundario", "Incorpora nuevas marcas y modelos al catálogo maestro"),
        ],
        "trigger": "Petición HTTP GET al endpoint /api/v1/catalogos/marcas o /modelos.",
        "scope_in": "Catálogos de marcas, modelos, procesadores y tipos de memoria con autocompletado y alias.",
        "scope_out": "Precios de mercado internacional de componentes en tiempo real.",
        "pre": [
            ("PRE-01", "Los catálogos maestros contienen datos semilla iniciales de los principales fabricantes."),
        ],
        "inputs": [
            ("EN-01", "categoria", "Cadena", "No", "Parámetro de consulta", "COMPUTADORA, PROYECTOR o REDES"),
            ("EN-02", "termino_busqueda", "Cadena", "No", "Parámetro de consulta", "Texto para autocompletado"),
        ],
        "outputs": [
            ("SAL-01", "Listado normalizado de marcas y modelos coincidentes", "Formulario web", "JSON (HTTP 200)", "Búsqueda correcta"),
            ("SAL-02", "Nueva marca creada en el catálogo por administrador", "Actor", "JSON (HTTP 201)", "Alta de catálogo"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo queda vinculado formalmente a la clave foránea de la marca o modelo estandarizado."),
        ],
        "post_err": "Si un usuario no administrador intenta enviar una marca inexistente, se le ofrece solicitar su inclusión.",
        "flow": [
            "El actor escribe las primeras letras del fabricante en el campo de marca.",
            "El sistema consulta el catálogo maestro buscando coincidencias directas y alias normalizados.",
            "El sistema entrega la lista clasificada al componente de selección en el frontend.",
            "El actor selecciona la entidad normalizada fijando el identificador canónico.",
            "El sistema almacena el registro vinculado a la clave del catálogo.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "El fabricante no existe y el actor es ADMIN; el sistema permite registrar la nueva marca en el mismo diálogo modal."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "Envío de texto libre sin validación de catálogo → el sistema responde HTTP 422 Unprocessable Entity → exige selección de catálogo."),
        ],
        "rn": [
            ("RN-ACT-29", "Las marcas y modelos principales deben seleccionarse a partir de catálogos maestros controlados."),
            ("RN-ACT-30", "Los alias y variaciones tipográficas conocidas deben resolver automáticamente a la marca oficial canónica."),
            ("RN-ACT-31", "La incorporación de nuevos registros en el catálogo maestro está reservada a administradores."),
        ],
        "val": [
            ("VAL-01", "Pertenencia del identificador de marca al catálogo activo", "Paso 4", "EX-01"),
        ],
        "ca": [
            ("CA-01 Normalización automática de marca tipografiada de forma heterogénea", [
                "Dado que un operador escribe 'hp inc' en el selector de fabricante",
                "Cuando el sistema evalúa los sinónimos del catálogo",
                "Entonces sugiere y vincula a la entidad canónica 'HP'",
                "Y evita la fragmentación de marcas en los informes analíticos",
            ]),
            ("CA-02 Restricción de creación de marcas a administradores", [
                "Dado que un técnico sin privilegios intenta dar de alta una marca arbitraria no reconocida",
                "When solicita la creación directa en el catálogo",
                "Entonces el sistema responde con código HTTP 403",
                "Y remite la solicitud a la bandeja del Administrador General",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-29", "CA-01"),
            ("RN-ACT-30", "CA-01"),
            ("RN-ACT-31", "CA-02"),
        ],
        "tests": [
            ("test_catalogos_normalizados_marcas", "unitario", "backend/test/catalogos/marcas.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-011 — Clasificación Taxonómica por Categorías."),
        ],
        "rnf": ["RNF-01: Autocompletado en menos de 50 ms.", "RNF-09: Almacenamiento en caché de catálogos."],
        "trace": [
            ("Caso de uso", "CU-ACT-46"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tablas catalogo_marcas y catalogo_modelos"),
            ("API", "GET /api/v1/catalogos/marcas"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe precargar el catálogo con las marcas de los últimos contratos de licitación de la UNSCH?", "SUPPORT.md", "Comité de Adquisiciones"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para catálogos maestros normalizados"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-047
    # -------------------------------------------------------------------------
    {
        "id": "RF-047",
        "title": "RF-047: Ficha Pública Segura vía QR (Escaneo Móvil)",
        "name": "Desplegar vista pública reducida con DTO protegido y botón para reporte guiado sin autenticación",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M2: Inventario y Activos TI / Acceso Ciudadano",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo Móvil y Seguridad Perimetral (`@sgl-unsch-core`)",
        "biz_lead": "Estudiantes y Docentes Usuarios de Laboratorio",
        "use_case": "[CU-ACT-47](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-047)",
        "normative": "Cuando un usuario escanee el código QR físico de un equipo sin disponer de sesión activa en el navegador de su dispositivo móvil, el sistema deberá entregar una vista pública ultraligera con un DTO estrictamente restringido (código legible, categoría, laboratorio y condición operativa básica), prohibiendo la divulgación de direcciones IP o bitácoras internas, e incorporando un botón accesible para reportar incidentes.",
        "description": "El sistema permite la participación activa de los estudiantes en el cuidado de los laboratorios mediante una experiencia web móvil de escaneo directo sin barreras de acceso ni filtración de datos sensibles.",
        "objective": "Habilitar el reporte ciudadano de fallas desde smartphones protegiendo la confidencialidad de la red universitaria.",
        "actors": [
            ("Estudiante o Visitante sin Sesión", "Principal", "Escanea la etiqueta QR y visualiza la información básica"),
            ("Servicio de Acceso Público", "Secundario", "Filtra la carga útil entregando exclusivamente datos seguros"),
        ],
        "trigger": "Petición HTTP GET al endpoint público /api/v1/public/activos/qr/{tokenPublico}.",
        "scope_in": "Vista web móvil responsiva (360px), DTO público mínimo y enlace al asistente de reporte.",
        "scope_out": "Acceso a historial completo, actas de traslado o números de serie privados (requieren login).",
        "pre": [
            ("PRE-01", "El código QR contiene un token público válido generado conforme a RF-010."),
            ("PRE-02", "El activo se encuentra activo en el inventario."),
        ],
        "inputs": [
            ("EN-01", "tokenPublico", "Cadena", "Sí", "Parámetro de ruta", "Token criptográfico público"),
        ],
        "outputs": [
            ("SAL-01", "DTO público restringido y vista móvil adaptada", "Smartphone", "HTML / JSON (HTTP 200)", "Escaneo exitoso"),
            ("SAL-02", "Error por código QR revocado o inválido", "Smartphone", "JSON (HTTP 404)", "EX-01"),
            ("SAL-03", "Redirección a login administrativo si detecta sesión", "Navegador web", "Redirección HTTP 302", "FA-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El usuario visualiza en su pantalla móvil el estado del equipo y el botón de reporte de falla."),
        ],
        "post_err": "Si el token no existe, se presenta una pantalla estandarizada indicando código no reconocido.",
        "flow": [
            "El usuario enfoca con la cámara de su smartphone el código QR pegado en el equipo.",
            "El navegador móvil abre el enlace público que incluye el token criptográfico.",
            "El sistema valida la existencia del token y recupera el activo asociado.",
            "El sistema filtra la información generando un DTO público seguro (sin IPs ni datos privados).",
            "El sistema presenta la pantalla ligera con el estado del equipo y el botón de reporte.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "El usuario ya dispone de sesión iniciada como técnico o administrador; el sistema detecta la cookie de sesión y redirige a la consola de gestión completa (RF-015)."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El token QR no coincide con ningún activo registrado → el sistema responde HTTP 404 Not Found con mensaje informativo → no se revelan datos."),
        ],
        "rn": [
            ("RN-ACT-32", "El DTO público para escaneo sin sesión solo puede exponer: código legible, categoría, laboratorio y condición técnica general."),
            ("RN-ACT-33", "Queda estrictamente prohibido exponer direcciones IP, direcciones MAC, números de serie sensibles o costos en la vista pública."),
            ("RN-ACT-34", "El endpoint público debe incorporar protección anti-abuso limitando peticiones por IP a 60 consultas por minuto."),
        ],
        "val": [
            ("VAL-01", "Resolución correcta del token público", "Paso 3", "EX-01"),
            ("VAL-02", "Filtrado estricto de campos en la capa de serialización", "Paso 4", "FA-01"),
        ],
        "ca": [
            ("CA-01 Escaneo público de código QR por un estudiante", [
                "Dado que un estudiante escanea el QR de una computadora de LA18 sin haber iniciado sesión",
                "Cuando la página carga en su teléfono móvil",
                "Entonces visualiza el código 'LA18-PC-05', la sala y su estado 'OPERATIVO'",
                "Y la respuesta no contiene dirección IP ni números de serie confidenciales",
            ]),
            ("CA-02 Redirección a ficha administrativa si el usuario es técnico autenticado", [
                "Dado que un técnico con sesión activa escanea el mismo código QR",
                "Cuando el navegador procesa la petición",
                "Entonces el sistema lo redirige a la ficha técnica interna completa de RF-015",
                "Permitiéndole abrir órdenes de mantenimiento directo",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-02"),
            ("EX-01", "CA-01"),
            ("RN-ACT-32", "CA-01"),
            ("RN-ACT-33", "CA-01"),
            ("RN-ACT-34", "CA-01"),
        ],
        "tests": [
            ("test_vista_publica_qr_segura", "integración", "backend/test/publico/qr_ficha.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-010 — Generación y Renderizado de Código QR."),
            ("DEP-02", "RF-014 — Estados Desacoplados del Activo."),
        ],
        "rnf": ["RNF-01: Carga móvil en menos de 500 ms.", "RNF-02: Diseño responsive optimizado para 360px de ancho."],
        "trace": [
            ("Caso de uso", "CU-ACT-47"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna token_publico)"),
            ("API", "GET /api/v1/public/activos/qr/{token}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe incluir un captcha ligero antes de permitir enviar un reporte desde la vista pública?", "SUPPORT.md", "Equipo de Seguridad"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para ficha pública segura vía QR (CR-05)"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-048
    # -------------------------------------------------------------------------
    {
        "id": "RF-048",
        "title": "RF-048: Control de Préstamos Temporales de Equipamiento",
        "name": "Administrar salidas temporales de proyectores y laptops para clases, conferencias y sustentaciones",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Opcional",
        "module": "M2: Inventario y Activos TI / Préstamos",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Operaciones de Sala (`@sgl-unsch-core`)",
        "biz_lead": "Docentes y Responsables de Laboratorio",
        "use_case": "[CU-ACT-48](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-048)",
        "normative": "Cuando un docente o investigador requiera retirar temporalmente un proyector multimedia, laptop o kit de laboratorio, el sistema deberá registrar la salida actualizando el estado de disponibilidad a PRESTADO, registrando el código institucional del prestatario, la fecha compromiso de devolución y generando alertas si se supera el plazo autorizado.",
        "description": "El sistema lleva la bitácora de salidas temporales de equipamiento audiovisual y tecnológico para evitar pérdidas y ubicar de inmediato quién tiene en custodia un equipo fuera de su sala habitual.",
        "objective": "Facilitar el apoyo audiovisual a las clases universitarias sin descontrolar el inventario físico.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Registra la salida y verifica la devolución física del bien"),
            ("Docente Solicitante", "Secundario", "Firma la constancia digital y asume la custodia temporal"),
        ],
        "trigger": "Petición HTTP POST al endpoint /api/v1/prestamos.",
        "scope_in": "Registro de préstamo, cambio de disponibilidad a PRESTADO, devolución y alerta por vencimiento.",
        "scope_out": "Alquiler comercial a entidades externas a la universidad.",
        "pre": [
            ("PRE-01", "El activo se encuentra en condición OPERATIVO y disponibilidad DISPONIBLE."),
            ("PRE-02", "El solicitante es docente o estudiante habilitado con código universitario."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Cuerpo de petición", "Equipo a prestar"),
            ("EN-02", "solicitante_codigo", "Cadena", "Sí", "Cuerpo de petición", "Código institucional"),
            ("EN-03", "solicitante_nombre", "Cadena", "Sí", "Cuerpo de petición", "Nombre del prestatario"),
            ("EN-04", "fecha_compromiso_devolucion", "Fecha ISO 8601", "Sí", "Cuerpo de petición", "Fecha y hora límite"),
            ("EN-05", "proposito", "Texto", "Sí", "Cuerpo de petición", "Clase, tesis o evento académico"),
        ],
        "outputs": [
            ("SAL-01", "Préstamo registrado satisfactoriamente", "Actor", "JSON (HTTP 201)", "Préstamo activo"),
            ("SAL-02", "Confirmación de devolución de equipo y pase a disponible", "Actor", "JSON (HTTP 200)", "Devolución conforme"),
            ("SAL-03", "Error por equipo no disponible o en falla", "Actor", "JSON (HTTP 422)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El activo cambia su estado de disponibilidad a PRESTADO."),
            ("POST-02 (éxito)", "Al registrarse la devolución conforme, la disponibilidad retorna a DISPONIBLE."),
        ],
        "post_err": "Si el equipo está en falla o en mantenimiento, se impide el registro de préstamo.",
        "flow": [
            "El responsable selecciona el equipo solicitado e ingresa los datos del solicitante y la fecha compromiso.",
            "El sistema comprueba que el activo esté OPERATIVO y con disponibilidad DISPONIBLE.",
            "El sistema genera la orden de préstamo y transiciona la disponibilidad a PRESTADO.",
            "Al retornar el equipo, el responsable inspecciona su estado y procesa la devolución.",
            "El sistema restaura la disponibilidad a DISPONIBLE y sella el registro en la línea de tiempo.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "El equipo regresa con desperfectos físicos; el responsable registra la devolución marcando la condición en EN_FALLA y abre una incidencia inmediata."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El activo no está disponible (se encuentra en mantenimiento, traslado o préstamo previo) → el sistema responde HTTP 422 Unprocessable Entity → se cancela la orden."),
        ],
        "rn": [
            ("RN-ACT-35", "Solo pueden prestarse activos cuya condición técnica sea OPERATIVO y su disponibilidad sea DISPONIBLE."),
            ("RN-ACT-36", "La fecha de devolución compromiso no puede exceder el plazo máximo configurado de 72 horas para material ordinario."),
            ("RN-ACT-37", "Si el equipo no es devuelto en la fecha pactada, el sistema emite una alerta de préstamo vencido."),
        ],
        "val": [
            ("VAL-01", "Disponibilidad estrictamente igual a DISPONIBLE", "Paso 2", "EX-01"),
            ("VAL-02", "Fecha compromiso posterior a la fecha de préstamo", "Paso 1", "EX-01"),
        ],
        "ca": [
            ("CA-01 Préstamo temporal de proyector a docente", [
                "Dado que un proyector se encuentra OPERATIVO y DISPONIBLE en LA18",
                "Cuando el encargado registra un préstamo para una clase de 3 horas con el código del docente",
                "Entonces el equipo pasa a disponibilidad PRESTADO",
                "Y al completarse la devolución retorna a estado DISPONIBLE",
            ]),
            ("CA-02 Rechazo por equipo en condición de falla", [
                "Dado que una laptop presenta la condición técnica EN_FALLA",
                "Cuando un operador intenta registrar un préstamo",
                "Entonces el sistema responde con código HTTP 422",
                "E impide la salida de material no operativo",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ACT-35", "CA-01"),
            ("RN-ACT-36", "CA-01"),
            ("RN-ACT-37", "CA-01"),
        ],
        "tests": [
            ("test_prestamo_temporal_activos", "integración", "backend/test/activos/prestamo.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-014 — Estados Desacoplados del Activo."),
        ],
        "rnf": ["RNF-01: Respuesta en menos de 200 ms.", "RNF-10: Autorización por custodio de sala."],
        "trace": [
            ("Caso de uso", "CU-ACT-48"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla prestamos_activos"),
            ("API", "POST /api/v1/prestamos y PATCH /api/v1/prestamos/{id}/devolucion"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe suspender la posibilidad de nuevos préstamos a usuarios con entregas retrasadas previas?", "SUPPORT.md", "Reglamento de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para control de préstamos temporales"),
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
