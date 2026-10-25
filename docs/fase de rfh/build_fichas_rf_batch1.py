#!/usr/bin/env python3
"""Script generador de fichas canónicas RF v2.0 (ISO 29148) para IS-488 - Lote 1 (RF-001 a RF-013)."""
from pathlib import Path

FICHAS_DIR = Path("docs/fase de rfh/fichas_rf")
FICHAS_DIR.mkdir(parents=True, exist_ok=True)

FICHAS_DATA = [
    {
        "id": "RF-001",
        "title": "RF-001: Inicio y Cierre de Sesión Seguro",
        "name": "Autenticar usuarios institucionales mediante credenciales y emitir tokens de sesión en cookies seguras",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M1: Identidad y Seguridad / Autenticación",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Seguridad e Identidad (`@sgl-unsch-core`)",
        "biz_lead": "Dirección General de Tecnologías de Información (DGTI)",
        "use_case": "[CU-AUT-01](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-001)",
        "normative": "Cuando un usuario remita sus credenciales institucionales (correo @unsch.edu.pe y contraseña), el sistema deberá verificar la identidad contra el almacén seguro de credenciales con hash Argon2id, emitiendo una cookie de sesión con directivas HttpOnly, Secure y SameSite=Strict, y revocando la sesión en la memoria distribuida al solicitar el cierre de sesión.",
        "description": "El sistema proporciona el mecanismo central de control de acceso para administradores, responsables de laboratorios y personal técnico. Emite tokens de acceso de corta duración resguardados contra ataques de filtración en frontend y mantiene una lista de revocación en memoria rápida para invalidar accesos tras el cierre de sesión.",
        "objective": "Garantizar que solo personal formalmente autorizado acceda al inventario y a la mesa de ayuda, impidiendo accesos ilegítimos.",
        "actors": [
            ("Personal Institucional", "Principal", "Ingresa credenciales y solicita inicio o cierre de sesión"),
            ("Servicio de Caché (Redis)", "Secundario", "Almacena identificadores de sesiones activas y lista de revocaciones"),
        ],
        "trigger": "Petición HTTP POST al endpoint de autenticación con credenciales de usuario.",
        "scope_in": "Verificación de credenciales, bloqueo por intentos fallidos, emisión de cookies de sesión, invalidación en Redis.",
        "scope_out": "Aprovisionamiento de cuentas nuevas (RF-051) y federación externa con redes sociales públicas.",
        "pre": [
            ("PRE-01", "La cuenta de usuario existe y se encuentra en estado ACTIVO."),
            ("PRE-02", "El servicio de caché Redis y la base de datos PostgreSQL están disponibles."),
        ],
        "inputs": [
            ("EN-01", "correo", "Texto / Email", "Sí", "Cuerpo de petición", "Dominio @unsch.edu.pe"),
            ("EN-02", "password", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 8 y 128 caracteres"),
        ],
        "outputs": [
            ("SAL-01", "Perfil del usuario autenticado y cookie de sesión", "Personal Institucional", "JSON y Set-Cookie (HTTP 200)", "Credenciales válidas"),
            ("SAL-02", "Mensaje de credenciales inválidas", "Personal Institucional", "JSON (HTTP 401)", "EX-01"),
            ("SAL-03", "Mensaje de cuenta bloqueada temporalmente", "Personal Institucional", "JSON (HTTP 429)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Se emite la cookie de sesión cifrada y se registra el identificador de sesión en la memoria distribuida."),
            ("POST-02 (éxito)", "Al invocar logout, la cookie es eliminada y el identificador de sesión se marca como revocado en Redis."),
        ],
        "post_err": "Si la autenticación falla, no se emite ninguna cookie y el contador de intentos fallidos del usuario se incrementa.",
        "flow": [
            "El actor remite su correo institucional y contraseña mediante el formulario de ingreso.",
            "El sistema comprueba si la dirección IP o cuenta supera el límite de intentos fallidos.",
            "El sistema consulta el registro del usuario en la base de datos y compara el hash de la contraseña.",
            "El sistema genera un identificador de sesión único con caducidad establecida en 60 minutos.",
            "El sistema persiste la sesión activa en el almacén de memoria distribuida.",
            "El sistema adjunta la cookie HttpOnly en la respuesta HTTP 200 y entrega los datos de perfil.",
            "El actor interactúa con las funciones autorizadas de la plataforma.",
        ],
        "fa": [
            ("FA-01 (paso 7)", "El actor solicita el cierre de sesión; el sistema elimina la clave en Redis, limpia la cookie y retorna confirmación."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "Las credenciales no coinciden con ningún registro activo → el sistema responde con código HTTP 401 Unauthorized → la sesión no es iniciada."),
            ("EX-02 (paso 2)", "Se registran cinco intentos fallidos consecutivos para la misma cuenta → el sistema bloquea el acceso durante 15 minutos con código HTTP 429 Too Many Requests → la cuenta queda temporalmente suspendida."),
        ],
        "rn": [
            ("RN-SEG-04", "Queda terminantemente prohibido almacenar contraseñas en texto plano o guardar tokens de sesión en el almacenamiento local del navegador (localStorage). Fuente: Guía OWASP y evaluación técnica."),
            ("RN-SEG-05", "Tras cinco intentos erróneos continuos, el sistema debe imponer una ventana de bloqueo de 15 minutos administrada en memoria rápida. Fuente: Soporte normativo UNSCH."),
        ],
        "val": [
            ("VAL-01", "Verificación de formato de correo institucional y contraseña no vacía", "Paso 1", "EX-01"),
            ("VAL-02", "Control de tasa de intentos fallidos en memoria", "Paso 2", "EX-02"),
        ],
        "ca": [
            ("CA-01 Inicio de sesión exitoso con emisión de cookie segura", [
                "Dado que el usuario 'docente.sistemas@unsch.edu.pe' tiene cuenta activa con contraseña establecida",
                "Cuando remite sus credenciales mediante petición HTTP POST al endpoint de autenticación",
                "Entonces el sistema responde con código HTTP 200",
                "Y la respuesta contiene la cabecera Set-Cookie con directivas HttpOnly y Secure",
                "Y el identificador de sesión queda registrado en la memoria distribuida",
            ]),
            ("CA-02 Rechazo por credenciales incorrectas", [
                "Dado que un usuario ingresa una contraseña que no corresponde a su cuenta",
                "Cuando envía la solicitud de ingreso",
                "Entonces el sistema retorna código HTTP 401 Unauthorized",
                "Y no se establece ninguna cookie de sesión",
            ]),
            ("CA-03 Bloqueo temporal por cinco intentos fallidos", [
                "Dado que se han remitido cuatro intentos fallidos sobre una misma cuenta",
                "Cuando se produce el quinto intento erróneo",
                "Entonces el sistema responde con código HTTP 429 Too Many Requests",
                "Y bloquea nuevos intentos sobre la cuenta durante 15 minutos",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("RN-SEG-04", "CA-01"),
            ("RN-SEG-05", "CA-03"),
        ],
        "tests": [
            ("test_login_exitoso_cookie_httponly", "integración", "backend/test/auth/login.e2e-spec.ts", "Pendiente de crear"),
            ("test_bloqueo_fuerza_bruta_redis", "integración", "backend/test/auth/rate-limit.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-002 — Gestión de Roles para asociar permisos a la sesión."),
            ("DEP-02", "RF-051 — Ciclo de Vida de Usuarios como fuente de credenciales."),
        ],
        "rnf": ["RNF-09: Seguridad en transporte HTTPS.", "RNF-10: Autorización y control de acceso."],
        "trace": [
            ("Caso de uso", "CU-AUT-01"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla usuarios (columnas id, correo, password_hash, estado)"),
            ("API", "POST /api/v1/auth/login, POST /api/v1/auth/logout"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se integrará autenticación federada con Google Workspace institucional en esta entrega?", "SUPPORT.md frente a DGTI", "Director de DGTI"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-002",
        "title": "RF-002: Gestión y Control de Roles y Ámbitos de Autorización",
        "name": "Verificar roles y ámbitos geográficos organizacionales en cada solicitud a la plataforma",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M1: Identidad y Seguridad / Control de Acceso",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Seguridad e Identidad (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación de Laboratorios y DGTI",
        "use_case": "[CU-AUT-02](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-002)",
        "normative": "Cuando un usuario autenticado remita una petición a cualquier endpoint del sistema, los componentes de autorización deberán validar que el rol del usuario (ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB, TECNICO) y su ámbito territorial asignado coincidan con la jurisdicción del recurso solicitado, denegando el acceso si pertenece a otro laboratorio o facultad.",
        "description": "El sistema implementa control de acceso basado en roles y atributos organizacionales (RBAC / ABAC) en la capa de servicios. Evita que un responsable de laboratorio modifique activos de otros laboratorios ajenos, aplicando filtros de autorización en servidor con independencia de las vistas en la interfaz gráfica.",
        "objective": "Asegurar la compartimentación de datos entre facultades y laboratorios de la universidad.",
        "actors": [
            ("Usuario Autenticado", "Principal", "Solicita operaciones de consulta o mutación sobre recursos"),
            ("Servicio de Autorización (Guards)", "Secundario", "Evalúa rol y ámbito territorial asignado"),
        ],
        "trigger": "Recepción de cualquier solicitud HTTP con sesión activa.",
        "scope_in": "Validación de roles en servidor, control de ámbito territorial por laboratorio, denegación con código HTTP 403.",
        "scope_out": "Asignación administrativa de roles a usuarios (cubierta en RF-051).",
        "pre": [
            ("PRE-01", "La solicitud contiene una sesión válida autenticada."),
            ("PRE-02", "El recurso solicitado contiene su identificador de laboratorio o facultad propietaria."),
        ],
        "inputs": [
            ("EN-01", "recurso_id", "UUID", "Sí", "Parámetro de ruta", "Identificador de entidad"),
            ("EN-02", "accion_solicitada", "Texto / HTTP Method", "Sí", "Método HTTP", "GET, POST, PATCH, DELETE"),
        ],
        "outputs": [
            ("SAL-01", "Pase de ejecución hacia el controlador de negocio", "Controlador", "Interno", "Autorización concedida"),
            ("SAL-02", "Error de acceso prohibido por fuera de ámbito", "Usuario Autenticado", "JSON (HTTP 403)", "EX-01"),
            ("SAL-03", "Error de recurso no localizado", "Usuario Autenticado", "JSON (HTTP 404)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La petición continúa hacia la lógica de negocio con el contexto de seguridad validado."),
        ],
        "post_err": "Si la autorización es denegada, no se ejecuta ninguna operación de consulta ni modificación sobre el recurso.",
        "flow": [
            "El actor envía una petición para consultar o modificar un activo de laboratorio.",
            "El interceptor de seguridad extrae el rol y los identificadores de ámbito de la sesión.",
            "El sistema consulta la pertenencia jurisdiccional del recurso solicitado.",
            "El sistema valida que el ámbito del actor incluya el laboratorio del recurso.",
            "El sistema permite la ejecución del controlador y entrega el resultado correspondiente.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "Si el actor posee rol ADMIN, el sistema concede alcance global sobre todas las facultades y laboratorios."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "El usuario con rol RESPONSABLE_LAB del laboratorio LA18 intenta modificar un activo del laboratorio LA30 → el sistema deniega la acción con código HTTP 403 Forbidden → no se realiza ninguna modificación."),
            ("EX-02 (paso 3)", "El identificador del recurso no existe en la base de datos → el sistema responde con código HTTP 404 Not Found → la petición concluye sin acción."),
        ],
        "rn": [
            ("RN-SEG-06", "Los filtros de ámbito deben aplicarse obligatoriamente a nivel de consulta en el motor de base de datos y no delegarse a la interfaz de usuario. Fuente: Corrección CR-05 y evaluación técnica."),
            ("RN-SEG-07", "Ningún usuario sin rol de administrador general puede consultar o mutar datos de dependencias universitarias ajenas a su designación formal. Fuente: Directiva institucional UNSCH."),
        ],
        "val": [
            ("VAL-01", "Existencia del recurso consultado en la estructura jerárquica", "Paso 3", "EX-02"),
            ("VAL-02", "Inclusión del laboratorio del activo en los ámbitos autorizados del usuario", "Paso 4", "EX-01"),
        ],
        "ca": [
            ("CA-01 Acceso concedido a responsable sobre su propio laboratorio", [
                "Dado que el usuario tiene rol 'RESPONSABLE_LAB' con ámbito en el laboratorio 'LA-18'",
                "Cuando solicita modificar un activo ubicado en el laboratorio 'LA-18'",
                "Entonces el sistema autoriza la operación y ejecuta la petición satisfactoriamente",
            ]),
            ("CA-02 Denegación de acceso sobre laboratorio no asignado", [
                "Dado que el usuario tiene ámbito restringido al laboratorio 'LA-18'",
                "Cuando solicita editar un equipo perteneciente al laboratorio 'LA-30'",
                "Entonces el sistema responde con código HTTP 403 Forbidden",
                "Y no se aplica ninguna modificación sobre el activo ajeno",
            ]),
            ("CA-03 Alcance global para administrador general", [
                "Dado que el usuario posee rol 'ADMIN'",
                "Cuando consulta o edita recursos de cualquier laboratorio de la universidad",
                "Entonces el sistema concede acceso sin restricciones territoriales",
            ]),
            ("CA-04 Recurso inexistente retorna código 404", [
                "Dado que un usuario autorizado consulta un identificador inexistente",
                "Cuando se procesa la solicitud",
                "Entonces el sistema responde con código HTTP 404 Not Found",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-03"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-04"),
            ("RN-SEG-06", "CA-02"),
            ("RN-SEG-07", "CA-02"),
        ],
        "tests": [
            ("test_control_acceso_ambitos_laboratorio", "integración", "backend/test/auth/rbac.e2e-spec.ts", "Pendiente de crear"),
            ("test_bloqueo_consulta_cruzada", "integración", "backend/test/auth/abac-scopes.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-001 — Autenticación Centralizada para validación de identidad."),
            ("DEP-02", "RF-005 — Gestión de Laboratorios para verificación de pertenencia territorial."),
        ],
        "rnf": ["RNF-02: Control de acceso y autorización por ámbito.", "RNF-10: Autorización por roles."],
        "trace": [
            ("Caso de uso", "CU-AUT-02"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tablas roles, permisos_rol, ambitos_usuario"),
            ("API", "Middleware transversal de autorización NestJS"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se admitirá delegación temporal de custodio por vacaciones mediante el sistema?", "EVALUACION_DETALLADA_RF_001_040.md", "Coordinación de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-003",
        "title": "RF-003: Gestión de Facultades Universitarias",
        "name": "Registrar, modificar y listar las facultades que componen la estructura universitaria",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M1: Estructura Organizacional / Facultades",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Organización y Estructura (`@sgl-unsch-core`)",
        "biz_lead": "Vicerrectorado Académico y Decanatos",
        "use_case": "[CU-ORG-03](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-003)",
        "normative": "Cuando el administrador general solicite registrar o actualizar una facultad universitaria, el sistema deberá validar el nombre oficial y la sigla institucional única, persistiendo la entidad con identificador técnico permanente y habilitando la asignación de escuelas profesionales dependientes.",
        "description": "El sistema modela el nivel superior de la jerarquía universitaria de la UNSCH. Administra el catálogo de facultades como contenedores organizacionales para escuelas, laboratorios y activos tecnológicos.",
        "objective": "Establecer la raíz jerárquica de agrupación patrimonial y territorial de los activos de la institución.",
        "actors": [
            ("Administrador General", "Principal", "Registra, actualiza y consulta facultades"),
            ("Personal de Consulta", "Secundario", "Visualiza el catálogo de facultades"),
        ],
        "trigger": "Petición administrativa a la API de facultades.",
        "scope_in": "Registro, edición de nombre/sigla, consulta individual, listado y desactivación lógica.",
        "scope_out": "Eliminación física con borrado en cascada de escuelas o laboratorios asociados.",
        "pre": [
            ("PRE-01", "El usuario emisor cuenta con rol ADMIN activo."),
        ],
        "inputs": [
            ("EN-01", "nombre", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 5 y 150 caracteres"),
            ("EN-02", "sigla", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 2 y 15 caracteres únicos"),
        ],
        "outputs": [
            ("SAL-01", "Entidad facultad registrada con UUID", "Administrador General", "JSON (HTTP 201 o 200)", "Operación exitosa"),
            ("SAL-02", "Error por sigla de facultad duplicada", "Administrador General", "JSON (HTTP 409)", "EX-01"),
            ("SAL-03", "Error por permiso no autorizado", "Actor", "JSON (HTTP 403)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La facultad queda registrada en base de datos con estado ACTIVO."),
        ],
        "post_err": "Si ocurre colisión de sigla o error de validación, la base de datos no sufre cambios.",
        "flow": [
            "El actor remite los datos de la facultad (nombre completo y sigla).",
            "El sistema valida la autenticación y el rol de Administrador General.",
            "El sistema comprueba que no exista otra facultad con la misma sigla registrada.",
            "El sistema inserta la facultad en la base de datos generando su UUID.",
            "El sistema retorna la entidad creada con código HTTP 201 Created.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor solicita el listado de facultades; el sistema retorna la colección de entidades activas con código HTTP 200."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "La sigla ingresada ya se encuentra asignada a otra facultad existente → el sistema responde con código HTTP 409 Conflict y error DUPLICATE_FACULTY_ACRONYM → no se inserta ningún registro."),
            ("EX-02 (paso 2)", "Un usuario sin rol ADMIN intenta crear o editar una facultad → el sistema responde con código HTTP 403 Forbidden → se aborta la petición."),
        ],
        "rn": [
            ("RN-ORG-01", "La sigla de facultad debe ser estrictamente única y almacenada en mayúsculas. Fuente: Estatuto Universitario UNSCH."),
            ("RN-ORG-02", "Queda prohibido eliminar físicamente facultades que contengan escuelas o laboratorios vinculados. Fuente: Modelo C4 de datos."),
        ],
        "val": [
            ("VAL-01", "Permiso de Administrador General en el actor", "Paso 2", "EX-02"),
            ("VAL-02", "Unicidad de sigla en la tabla de facultades", "Paso 3", "EX-01"),
        ],
        "ca": [
            ("CA-01 Registro satisfactorio de facultad", [
                "Dado que el Administrador General ingresa el nombre 'Facultad de Ingeniería de Minas, Geología y Civil' con sigla 'FIMGC'",
                "Cuando envía la petición de creación",
                "Entonces el sistema responde con código HTTP 201 Created",
                "Y persiste la facultad con sigla 'FIMGC' y estado 'ACTIVO'",
            ]),
            ("CA-02 Rechazo por duplicidad de sigla", [
                "Dado que ya existe una facultad con sigla 'FIIS'",
                "Cuando se intenta crear otra facultad con la misma sigla 'FIIS'",
                "Entonces el sistema responde con código HTTP 409 Conflict",
                "Y la base de datos permanece inalterada",
            ]),
            ("CA-03 Denegación de mutación a usuarios no administradores", [
                "Dado que un técnico o responsable de laboratorio intenta crear una facultad",
                "Cuando envía la solicitud",
                "Entonces el sistema responde con código HTTP 403 Forbidden",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("RN-ORG-01", "CA-02"),
            ("RN-ORG-02", "CA-01"),
        ],
        "tests": [
            ("test_creacion_facultad_admin", "integración", "backend/test/organizacion/facultades.e2e-spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-001 — Autenticación Centralizada para credenciales."),
            ("DEP-02", "RF-004 — Gestión de Escuelas como nivel subordinado."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-08: Escalabilidad jerárquica."],
        "trace": [
            ("Caso de uso", "CU-ORG-03"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla facultades (columnas id, nombre, sigla, estado)"),
            ("API", "GET /api/v1/facultades, POST /api/v1/facultades"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Las facultades inactivas deben ocultarse en reportes históricos?", "SUPPORT.md", "Secretaría General"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-004",
        "title": "RF-004: Gestión de Escuelas Profesionales",
        "name": "Registrar, actualizar y consultar las escuelas profesionales asociadas a cada facultad",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M1: Estructura Organizacional / Escuelas",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Organización y Estructura (`@sgl-unsch-core`)",
        "biz_lead": "Direcciones de Escuela y Decanatos",
        "use_case": "[CU-ORG-04](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-004)",
        "normative": "Cuando el administrador general solicite crear o modificar una escuela profesional, el sistema deberá verificar la existencia de la facultad padre, validar el código y nombre de la escuela, y establecer el vínculo jerárquico obligatorio.",
        "description": "El sistema modela el segundo nivel de la jerarquía universitaria. Cada escuela profesional pertenece exactamente a una facultad y sirve de marco institucional para la radicación de laboratorios de docencia e investigación.",
        "objective": "Permitir la organización segmentada de activos según las carreras profesionales de la universidad.",
        "actors": [
            ("Administrador General", "Principal", "Registra y administra las escuelas profesionales"),
            ("Personal Académico", "Secundario", "Consulta escuelas adscritas"),
        ],
        "trigger": "Petición a los endpoints de escuelas profesionales.",
        "scope_in": "Registro, actualización, consulta por facultad y cambio de estado de escuelas.",
        "scope_out": "Gestión de planes curriculares o matrícula de estudiantes.",
        "pre": [
            ("PRE-01", "La facultad padre a vincular existe en estado ACTIVO."),
            ("PRE-02", "El usuario solicitante cuenta con privilegios de Administrador General."),
        ],
        "inputs": [
            ("EN-01", "facultad_id", "UUID", "Sí", "Cuerpo de petición", "Facultad existente"),
            ("EN-02", "nombre", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 5 y 150 caracteres"),
            ("EN-03", "codigo", "Texto", "Sí", "Cuerpo de petición", "Identificador único (ejemplo: EPIS)"),
        ],
        "outputs": [
            ("SAL-01", "Escuela profesional creada con datos de facultad", "Administrador General", "JSON (HTTP 201)", "Registro exitoso"),
            ("SAL-02", "Error por código de escuela duplicado", "Administrador General", "JSON (HTTP 409)", "EX-01"),
            ("SAL-03", "Error por facultad padre no localizada", "Administrador General", "JSON (HTTP 422)", "EX-02"),
            ("SAL-04", "Error de autorización", "Actor", "JSON (HTTP 403)", "EX-03"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La escuela queda registrada con clave foránea válida apuntando a la facultad."),
        ],
        "post_err": "Si ocurre error de clave foránea o código duplicado, no se crean registros.",
        "flow": [
            "El actor remite la facultad de adscripción, nombre y código de la escuela.",
            "El sistema valida los privilegios del actor.",
            "El sistema comprueba la existencia de la facultad padre en estado ACTIVO.",
            "El sistema verifica la unicidad del código de la escuela profesional.",
            "El sistema inserta la entidad en la base de datos y retorna confirmación con código HTTP 201.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor solicita consultar las escuelas de una facultad; el sistema retorna la colección filtrada por facultad_id con código HTTP 200."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "El código de escuela ya existe en la base de datos → el sistema responde con código HTTP 409 Conflict y DUPLICATE_SCHOOL_CODE → no se crea la escuela."),
            ("EX-02 (paso 3)", "El identificador facultad_id no corresponde a ninguna facultad activa → el sistema responde con código HTTP 422 Unprocessable Entity y FACULTY_NOT_FOUND → la solicitud es cancelada."),
            ("EX-03 (paso 2)", "Usuario sin rol de Administrador intenta crear o modificar escuelas → el sistema deniega con código HTTP 403 Forbidden → no se efectúa la acción."),
        ],
        "rn": [
            ("RN-ORG-03", "Toda escuela profesional debe depender obligatoriamente de una única facultad registrada. Fuente: Ley Universitaria 30220."),
            ("RN-ORG-04", "El código de escuela debe ser único a nivel institucional y formateado en mayúsculas. Fuente: Estándar técnico UNSCH."),
        ],
        "val": [
            ("VAL-01", "Verificación de rol de Administrador General", "Paso 2", "EX-03"),
            ("VAL-02", "Existencia y estado activo de la facultad padre", "Paso 3", "EX-02"),
            ("VAL-03", "Unicidad de código de escuela", "Paso 4", "EX-01"),
        ],
        "ca": [
            ("CA-01 Creación exitosa de escuela profesional vinculada a facultad", [
                "Dado que existe la facultad 'FIIS' con UUID válido",
                "Cuando el Administrador registra la escuela 'Ingeniería de Sistemas' con código 'EPIS'",
                "Entonces el sistema responde con código HTTP 201 Created",
                "Y asocia la escuela a la facultad correspondiente",
            ]),
            ("CA-02 Rechazo por facultad inexistente", [
                "Dado que se remite un identificador de facultad no registrado",
                "Cuando se envía la solicitud de creación de escuela",
                "Entonces el sistema responde con código HTTP 422 y error 'FACULTY_NOT_FOUND'",
            ]),
            ("CA-03 Rechazo por código duplicado o permisos denegados", [
                "Dado que un código de escuela ya existe o el usuario no es administrador",
                "Cuando se procesa la solicitud",
                "Entonces el sistema responde con código HTTP 409 o HTTP 403",
                "Y la tabla de escuelas no sufre modificaciones",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-03"),
            ("EX-02", "CA-02"),
            ("EX-03", "CA-03"),
            ("RN-ORG-03", "CA-01"),
            ("RN-ORG-04", "CA-03"),
        ],
        "tests": [
            ("test_creacion_escuela_profesional", "integración", "backend/test/organizacion/escuelas.e2e-spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-003 — Gestión de Facultades como contenedor jerárquico padre."),
            ("DEP-02", "RF-005 — Gestión de Laboratorios como entidades subordinadas."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-08: Escalabilidad jerárquica."],
        "trace": [
            ("Caso de uso", "CU-ORG-04"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla escuelas (columnas id, facultad_id, nombre, codigo, estado)"),
            ("API", "GET /api/v1/escuelas, POST /api/v1/escuelas"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Una escuela puede albergar laboratorios compartidos con otra escuela de la misma facultad?", "SUPPORT.md", "Vicerrectorado Académico"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-005",
        "title": "RF-005: Gestión de Laboratorios de Cómputo y Especialidad",
        "name": "Registrar, modificar y consultar los laboratorios físicos asociados a cada escuela profesional",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M1: Estructura Organizacional / Laboratorios",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Organización y Estructura (`@sgl-unsch-core`)",
        "biz_lead": "Coordinación General de Laboratorios",
        "use_case": "[CU-ORG-05](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-005)",
        "normative": "Cuando un actor autorizado registre o actualice un laboratorio físico, el sistema deberá asociarlo a una escuela profesional válida, asignarle un código de ambiente único (ejemplo: LA-18), registrar su capacidad de puestos de trabajo y pabellón físico, habilitándolo para la radicación de activos TI.",
        "description": "El sistema modela las instalaciones físicas de cómputo, redes, electrónica y servidores de la universidad. Actúa como unidad fundamental de asignación geográfica y custodia para los activos tecnológicos e inventarios.",
        "objective": "Delimitar las salas y centros de cómputo donde residen físicamente las computadoras y equipos de red.",
        "actors": [
            ("Administrador General", "Principal", "Crea y configura laboratorios"),
            ("Responsable de Escuela", "Principal", "Actualiza datos operativos y capacidad del laboratorio"),
            ("Técnico de Soporte", "Secundario", "Consulta ubicación de salas y capacidad"),
        ],
        "trigger": "Petición a los endpoints de gestión de laboratorios.",
        "scope_in": "Registro, actualización, delimitación de capacidad, pabellón y consulta filtrada de laboratorios.",
        "scope_out": "Control de horarios académicos de clases o reserva de turnos de estudiantes.",
        "pre": [
            ("PRE-01", "La escuela profesional padre existe en la base de datos."),
            ("PRE-02", "El usuario solicitante tiene rol ADMIN o RESPONSABLE_FACULTAD en el ámbito correspondiente."),
        ],
        "inputs": [
            ("EN-01", "escuela_id", "UUID", "Sí", "Cuerpo de petición", "Escuela registrada"),
            ("EN-02", "codigo_sala", "Texto", "Sí", "Cuerpo de petición", "Código institucional de sala (ejemplo: LA-18)"),
            ("EN-03", "nombre", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 5 y 100 caracteres"),
            ("EN-04", "pabellon", "Texto", "Sí", "Cuerpo de petición", "Identificación de edificio o pabellón"),
            ("EN-05", "capacidad_equipos", "Entero", "Sí", "Cuerpo de petición", "Número entero mayor a cero"),
        ],
        "outputs": [
            ("SAL-01", "Laboratorio registrado con identificador UUID", "Actor principal", "JSON (HTTP 201)", "Registro exitoso"),
            ("SAL-02", "Error por código de laboratorio duplicado", "Actor principal", "JSON (HTTP 409)", "EX-01"),
            ("SAL-03", "Error por escuela inexistente", "Actor principal", "JSON (HTTP 422)", "EX-02"),
            ("SAL-04", "Error de autorización", "Actor principal", "JSON (HTTP 403)", "EX-03"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El laboratorio queda creado y disponible para recibir activos y asignar custodios."),
        ],
        "post_err": "Si ocurre error de validación o duplicidad, no se modifica la base de datos.",
        "flow": [
            "El actor remite los datos de la sala (escuela_id, codigo_sala, nombre, pabellon, capacidad_equipos).",
            "El sistema valida los permisos del actor sobre la escuela profesional.",
            "El sistema comprueba la existencia de la escuela padre.",
            "El sistema verifica la unicidad de codigo_sala en la universidad.",
            "El sistema persiste el laboratorio y retorna la entidad con código HTTP 201 Created.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor solicita listar los laboratorios de una escuela; el sistema retorna la colección con código HTTP 200."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "El código de sala ya está registrado por otro laboratorio → el sistema retorna código HTTP 409 Conflict y DUPLICATE_LAB_CODE → la operación se aborta."),
            ("EX-02 (paso 3)", "El identificador escuela_id no existe → el sistema responde con código HTTP 422 Unprocessable Entity y SCHOOL_NOT_FOUND → la solicitud es cancelada."),
            ("EX-03 (paso 2)", "Usuario sin permisos suficientes intenta crear o modificar laboratorios → el sistema responde con código HTTP 403 Forbidden → se deniega el acceso."),
        ],
        "rn": [
            ("RN-ORG-05", "Cada laboratorio debe contar con un código de ambiente único e inmutable en la universidad. Fuente: Registro de Infraestructura UNSCH."),
            ("RN-ORG-06", "La capacidad registrada de equipos debe ser un valor entero positivo representativo de los puestos físicos reales. Fuente: Criterio técnico."),
        ],
        "val": [
            ("VAL-01", "Permisos de rol y ámbito sobre la escuela profesional", "Paso 2", "EX-03"),
            ("VAL-02", "Existencia de la escuela profesional vinculada", "Paso 3", "EX-02"),
            ("VAL-03", "Unicidad del código de sala en la institución", "Paso 4", "EX-01"),
        ],
        "ca": [
            ("CA-01 Registro satisfactorio de laboratorio de cómputo", [
                "Dado que existe la escuela profesional 'EPIS'",
                "Cuando el Administrador crea el laboratorio 'Laboratorio de Sistemas 18' con código 'LA-18' y capacidad de 45 equipos",
                "Entonces el sistema responde con código HTTP 201 Created",
                "Y persiste el laboratorio asignado a 'EPIS'",
            ]),
            ("CA-02 Rechazo por código de sala repetido", [
                "Dado que ya existe el laboratorio con código 'LA-18'",
                "Cuando se intenta crear otra sala con el mismo código 'LA-18'",
                "Entonces el sistema responde con código HTTP 409 Conflict",
                "Y no se crea ningún registro duplicado",
            ]),
            ("CA-03 Validación de escuela inexistente y control de permisos", [
                "Dado que se proporciona una escuela inexistente o el usuario carece de permisos",
                "Cuando se procesa la solicitud",
                "Entonces el sistema retorna código HTTP 422 o HTTP 403 según corresponda",
                "Y la tabla de laboratorios permanece sin cambios",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("EX-03", "CA-03"),
            ("RN-ORG-05", "CA-02"),
            ("RN-ORG-06", "CA-01"),
        ],
        "tests": [
            ("test_creacion_laboratorio_exitoso", "integración", "backend/test/organizacion/laboratorios.e2e-spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-004 — Gestión de Escuelas como contenedor jerárquico padre."),
            ("DEP-02", "RF-006 — Asignación de Responsables de Laboratorio."),
            ("DEP-03", "RF-007 — Registro de Activos TI dependientes del laboratorio."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-08: Escalabilidad jerárquica."],
        "trace": [
            ("Caso de uso", "CU-ORG-05"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla laboratorios (columnas id, escuela_id, codigo_sala, nombre, pabellon, capacidad, estado)"),
            ("API", "GET /api/v1/laboratorios, POST /api/v1/laboratorios"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se admitirá el registro de depósitos o almacenes de tránsito bajo la figura de laboratorios?", "Reporte de auditoría hallazgo C-22", "Jefatura de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0"),
        ],
    },
    {
        "id": "RF-006",
        "title": "RF-006: Asignación y Desvinculación de Responsables de Laboratorio",
        "name": "Designar custodios formales sobre cada laboratorio y revocar responsabilidades previas",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M1: Estructura Organizacional / Custodia",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Organización y Estructura (`@sgl-unsch-core`)",
        "biz_lead": "Dirección de Escuela y Unidad de Patrimonio",
        "use_case": "[CU-ORG-06](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-006)",
        "normative": "Cuando el administrador general o responsable de escuela asigne un docente o técnico como custodio de un laboratorio, el sistema deberá verificar que el usuario posea rol habilitado, registrar la asignación con fecha de inicio y documento de designación, y delimitar automáticamente su ámbito de autorización sobre los activos del laboratorio.",
        "description": "El sistema formaliza la relación de custodia patrimonial sobre cada laboratorio. Garantiza que cada bien del laboratorio cuente con un responsable civil y administrativo identificado, posibilitando la auditoría de cargos y la entrega de turno.",
        "objective": "Asegurar la trazabilidad de la custodia patrimonial de los laboratorios ante la Unidad de Control Patrimonial.",
        "actors": [
            ("Administrador General", "Principal", "Asigna y revoca responsables de laboratorio"),
            ("Responsable Designado", "Secundario", "Recibe la custodia del laboratorio y sus activos"),
        ],
        "trigger": "Petición administrativa para asociar o desvincular un responsable a un laboratorio.",
        "scope_in": "Asignación de usuario como custodio, registro de memorando de designación, cese de custodia y auditoría.",
        "scope_out": "Firma notarial externa o trámite administrativo físico de entrega de cargo.",
        "pre": [
            ("PRE-01", "El laboratorio y el usuario a designar existen en la base de datos."),
            ("PRE-02", "El usuario posee cuenta activa y rol RESPONSABLE_LAB o DOCENTE."),
        ],
        "inputs": [
            ("EN-01", "laboratorio_id", "UUID", "Sí", "Parámetro de ruta", "Laboratorio existente"),
            ("EN-02", "usuario_id", "UUID", "Sí", "Cuerpo de petición", "Usuario con rol autorizado"),
            ("EN-03", "documento_designacion", "Texto", "Sí", "Cuerpo de petición", "Resolución o memorando"),
            ("EN-04", "es_principal", "Booleano", "Sí", "Cuerpo de petición", "Indica custodio titular"),
        ],
        "outputs": [
            ("SAL-01", "Asignación de responsabilidad confirmada", "Administrador General", "JSON (HTTP 201)", "Asignación exitosa"),
            ("SAL-02", "Error por usuario no habilitado para custodia", "Administrador General", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por asignación duplicada vigente", "Administrador General", "JSON (HTTP 409)", "EX-02"),
            ("SAL-04", "Error de autorización", "Actor", "JSON (HTTP 403)", "EX-03"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Se crea el registro en la tabla de responsables con fecha de inicio y se actualiza el ámbito en la sesión del usuario."),
        ],
        "post_err": "Si la designación falla, no se alteran los privilegios ni las custodias previas.",
        "flow": [
            "El actor remite la petición con el laboratorio_id, usuario_id y documento de designación.",
            "El sistema valida los privilegios del actor solicitante.",
            "El sistema comprueba que el usuario exista, esté activo y tenga rol compatible.",
            "El sistema valida que el usuario no tenga ya la misma designación activa en el laboratorio.",
            "El sistema persiste la asignación y registra el evento en la auditoría inmutable.",
            "El sistema confirma la asignación con código HTTP 201 Created.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor remite una solicitud de cese de responsabilidad; el sistema asienta la fecha de fin de custodia y retira el ámbito de autorización."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El usuario indicado está suspendido o no tiene rol de docente/responsable → el sistema retorna código HTTP 422 e INVALID_CUSTODIAN_ROLE → se aborta la asignación."),
            ("EX-02 (paso 4)", "El usuario ya figura como responsable activo en la misma sala → el sistema responde con código HTTP 409 Conflict y ACTIVE_ASSIGNMENT_EXISTS → no se duplica el registro."),
            ("EX-03 (paso 2)", "Actor sin rol de Administrador intenta asignar responsables → el sistema deniega la acción con código HTTP 403 Forbidden → no se efectúa la operación."),
        ],
        "rn": [
            ("RN-ORG-07", "Todo laboratorio con activos registrados debe contar obligatoriamente con al menos un responsable principal activo. Fuente: Directiva Patrimonial UNSCH."),
            ("RN-ORG-08", "Al cesar a un custodio, el sistema debe revocar de manera coordinada sus privilegios de mutación sobre los activos del laboratorio. Fuente: Hallazgo C-09 y corrección CR-05."),
        ],
        "val": [
            ("VAL-01", "Permiso de Administrador General sobre la asignación", "Paso 2", "EX-03"),
            ("VAL-02", "Estado activo y rol compatible del custodio", "Paso 3", "EX-01"),
            ("VAL-03", "No duplicidad de designación vigente", "Paso 4", "EX-02"),
        ],
        "ca": [
            ("CA-01 Asignación exitosa de docente como responsable de laboratorio", [
                "Dado que existe el laboratorio 'LA-18' y el docente 'prof.lopez@unsch.edu.pe' con rol 'RESPONSABLE_LAB'",
                "Cuando el Administrador remite la designación mediante memorando 'MEMO-045-FIIS-2026'",
                "Entonces el sistema responde con código HTTP 201 Created",
                "Y el docente queda acreditado como custodio principal del laboratorio",
            ]),
            ("CA-02 Rechazo por usuario suspendido o rol incompatible", [
                "Dado que un usuario tiene cuenta en estado 'SUSPENDIDO'",
                "Cuando se intenta designarlo responsable de una sala",
                "Entonces el sistema responde con código HTTP 422 y error 'INVALID_CUSTODIAN_ROLE'",
            ]),
            ("CA-03 Prevención de asignación duplicada y control de permisos", [
                "Dado que el usuario ya está asignado o el actor no es administrador",
                "Cuando se envía la solicitud",
                "Entonces el sistema retorna código HTTP 409 o HTTP 403 según corresponda",
                "Y la tabla de responsables permanece sin duplicaciones",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-03"),
            ("EX-03", "CA-03"),
            ("RN-ORG-07", "CA-01"),
            ("RN-ORG-08", "CA-01"),
        ],
        "tests": [
            ("test_asignacion_responsable_laboratorio", "integración", "backend/test/organizacion/responsables.e2e-spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-005 — Gestión de Laboratorios sobre la cual recae la custodia."),
            ("DEP-02", "RF-051 — Gestión de Usuarios para validación de identidades."),
        ],
        "rnf": ["RNF-01: Integridad referencial en PostgreSQL.", "RNF-10: Autorización por roles."],
        "trace": [
            ("Caso de uso", "CU-ORG-06"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla laboratorio_responsables (columnas id, laboratorio_id, usuario_id, documento, fecha_inicio, fecha_fin, es_principal)"),
            ("API", "POST /api/v1/laboratorios/{id}/responsables, DELETE /api/v1/laboratorios/{id}/responsables/{usuarioId}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se requiere que el cese de custodia incluya un acta de inventario de entrega obligatoria?", "Reporte de auditoría hallazgo C-05", "Unidad de Control Patrimonial"),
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
