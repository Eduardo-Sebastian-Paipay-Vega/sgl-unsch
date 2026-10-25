#!/usr/bin/env python3
"""Script generador de fichas canónicas RF v2.0 (ISO 29148) para IS-488 - Lote 4 (RF-026 a RF-029 y RF-031 a RF-035)."""
from pathlib import Path

FICHAS_DIR = Path("docs/fase de rfh/fichas_rf")
FICHAS_DIR.mkdir(parents=True, exist_ok=True)

FICHAS_DATA = [
    # -------------------------------------------------------------------------
    # RF-026
    # -------------------------------------------------------------------------
    {
        "id": "RF-026",
        "title": "RF-026: Programación y Calendario de Mantenimientos Preventivos",
        "name": "Planificar calendarios de mantenimiento preventivo para activos individuales o colectivos por laboratorio",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M3: Soporte y Mantenimiento / Preventivo",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Decanatos",
        "use_case": "[CU-MNT-26](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-026)",
        "normative": "Cuando el Administrador General o el Responsable de Laboratorio programe una jornada o ciclo de mantenimiento preventivo, el sistema deberá registrar el calendario de tareas para un equipo o para todos los activos de la sala, validando que la fecha programada sea estrictamente futura y asignando la periodicidad en días configurada.",
        "description": "El sistema permite establecer cronogramas preventivos por laboratorio para evitar fallas imprevistas durante las sesiones académicas. Admite programaciones masivas para todos los equipos activos de un laboratorio o selección puntual de activos.",
        "objective": "Garantizar la disponibilidad continua de los laboratorios mediante mantenimiento planificado sistemático.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Fija la fecha programada y el checklist de tareas preventivas"),
            ("Administrador General", "Secundario", "Supervisa y aprueba cronogramas a nivel de facultad"),
        ],
        "trigger": "Petición HTTP POST al endpoint /api/v1/mantenimientos/programacion.",
        "scope_in": "Creación y reprogramación de órdenes preventivas, asignación de fecha límite y periodicidad.",
        "scope_out": "Ejecución física del mantenimiento y certificación técnica (cubierta en RF-050).",
        "pre": [
            ("PRE-01", "El usuario tiene sesión activa con permisos de administración sobre el laboratorio."),
            ("PRE-02", "Los activos a programar no se encuentran en situación patrimonial DE_BAJA."),
        ],
        "inputs": [
            ("EN-01", "laboratorio_id", "UUID", "Sí", "Cuerpo de petición", "Laboratorio válido"),
            ("EN-02", "activo_ids", "Array de UUID", "No", "Cuerpo de petición", "Si se omite aplica a todo el laboratorio"),
            ("EN-03", "fecha_programada", "Fecha ISO 8601", "Sí", "Cuerpo de petición", "Estrictamente mayor a la fecha actual"),
            ("EN-04", "periodicidad_dias", "Entero", "Sí", "Cuerpo de petición", "Rango entre 30 y 365 días"),
            ("EN-05", "detalle_tareas", "Texto", "Sí", "Cuerpo de petición", "Longitud entre 10 y 1000 caracteres"),
        ],
        "outputs": [
            ("SAL-01", "Cronograma preventivo registrado exitosamente", "Actor", "JSON (HTTP 201)", "Programación correcta"),
            ("SAL-02", "Error por fecha no futura", "Actor", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por laboratorio sin activos o no encontrado", "Actor", "JSON (HTTP 404)", "EX-02"),
            ("SAL-04", "Error por falta de autorización de ámbito", "Actor", "JSON (HTTP 403)", "EX-03"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Se crean los registros de mantenimiento preventivo agendado en la base de datos."),
            ("POST-02 (éxito)", "Se actualiza el campo proxima_fecha de los activos involucrados."),
        ],
        "post_err": "Si la validación temporal o de ámbito falla, no se registra ninguna orden en el calendario.",
        "flow": [
            "El actor selecciona el laboratorio e ingresa la fecha programada y el detalle de tareas.",
            "El sistema valida la autenticación y permisos de ámbito del actor sobre el laboratorio.",
            "El sistema comprueba que la fecha sea estrictamente posterior al día de hoy.",
            "El sistema identifica los activos aplicables excluyendo aquellos con situación DE_BAJA.",
            "El sistema persiste las órdenes preventivas y retorna HTTP 201 Created con el resumen.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor selecciona una lista explícita de activos; el sistema agenda únicamente los equipos indicados."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "La fecha programada es igual o anterior a la fecha actual → el sistema responde HTTP 422 Unprocessable Entity → no se genera programación."),
            ("EX-02 (paso 4)", "El laboratorio no contiene activos activos → el sistema responde HTTP 404 Not Found → se cancela el proceso."),
            ("EX-03 (paso 2)", "El usuario carece de permisos sobre el laboratorio → el sistema responde HTTP 403 Forbidden → se deniega la petición."),
        ],
        "rn": [
            ("RN-MNT-01", "Toda fecha programada de mantenimiento preventivo debe ser estrictamente posterior a la fecha actual del sistema."),
            ("RN-MNT-02", "Los activos en situación DE_BAJA quedan excluidos de cualquier cronograma de mantenimiento."),
            ("RN-MNT-03", "Si el listado de activos es omitido, la programación abarca a todos los activos operativos del laboratorio."),
        ],
        "val": [
            ("VAL-01", "Fecha programada estrictamente futura", "Paso 3", "EX-01"),
            ("VAL-02", "Autorización por ámbito de laboratorio", "Paso 2", "EX-03"),
            ("VAL-03", "Existencia de activos aptos para mantenimiento", "Paso 4", "EX-02"),
        ],
        "ca": [
            ("CA-01 Programación exitosa para todo un laboratorio", [
                "Dado que un Responsable de Laboratorio tiene asignado el laboratorio LA18 con 20 activos",
                "Cuando remite una programación preventiva con fecha a 30 días y periodicidad de 90 días",
                "Entonces el sistema responde con código HTTP 201",
                "Y crea 20 registros preventivos asignando la fecha programada",
            ]),
            ("CA-02 Rechazo por fecha en el pasado o presente", [
                "Dado que el actor ingresa una fecha programada del día de ayer o del mismo día",
                "Cuando remite la orden de programación",
                "Entonces el sistema responde con código HTTP 422",
                "Y no persiste ninguna orden preventiva",
            ]),
            ("CA-03 Denegación de acceso por laboratorio no asignado", [
                "Dado que un técnico intenta programar preventivos en un laboratorio ajeno a sus facultades",
                "Cuando envía la petición al backend",
                "Entonces el sistema responde con código HTTP 403",
                "Y bloquea la ejecución de la orden",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("EX-03", "CA-03"),
            ("RN-MNT-01", "CA-02"),
            ("RN-MNT-02", "CA-01"),
            ("RN-MNT-03", "CA-01"),
        ],
        "tests": [
            ("test_programacion_preventivo_exitoso", "integración", "backend/test/mantenimiento/preventivo.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-005 — Gestión de Laboratorios de Cómputo."),
            ("DEP-02", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-03", "RF-014 — Estados Desacoplados del Activo."),
        ],
        "rnf": ["RNF-01: Tiempo de respuesta menor a 500 ms.", "RNF-10: Autorización RBAC."],
        "trace": [
            ("Caso de uso", "CU-MNT-26"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla mantenimientos_preventivos"),
            ("API", "POST /api/v1/mantenimientos/programacion"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿El sistema debe permitir programar preventivos en días no laborables o festivos?", "SUPPORT.md", "Coordinador de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para programación preventiva"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-027
    # -------------------------------------------------------------------------
    {
        "id": "RF-027",
        "title": "RF-027: Cálculo Automático del Próximo Mantenimiento",
        "name": "Calcular y persistir automáticamente la fecha del próximo mantenimiento tras una ejecución exitosa",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M3: Soporte y Mantenimiento / Preventivo",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Soporte",
        "use_case": "[CU-MNT-27](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-027)",
        "normative": "Cuando se registre el cumplimiento satisfactorio de un mantenimiento preventivo con resultado EXITOSO, el sistema deberá calcular y persistir automáticamente la fecha de la próxima intervención sumando la periodicidad en días configurada para el activo o categoría.",
        "description": "El sistema automatiza la continuidad del calendario preventivo. Tras registrar un informe exitoso, calcula la nueva fecha sin necesidad de intervención manual.",
        "objective": "Eliminar la omisión de mantenimientos periódicos mediante cálculo algorítmico continuo.",
        "actors": [
            ("Sistema de Gestión de Activos", "Principal", "Ejecuta el cálculo y actualización en la misma transacción"),
            ("Técnico de Soporte", "Secundario", "Registra el cierre del mantenimiento preventivo"),
        ],
        "trigger": "Evento interno de cierre exitoso de mantenimiento preventivo (RF-050).",
        "scope_in": "Cálculo de fecha futura, actualización del campo proxima_fecha y emisión de evento.",
        "scope_out": "Mantenimientos correctivos (regulados por RF-025 e incidencias).",
        "pre": [
            ("PRE-01", "El informe de mantenimiento preventivo posee resultado EXITOSO."),
            ("PRE-02", "El activo cuenta con periodicidad en días informada o heredada de su categoría."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Evento de dominio", "Activo que recibió el servicio"),
            ("EN-02", "fecha_ejecucion", "Fecha UTC", "Sí", "Evento de dominio", "Fecha de conclusión del mantenimiento"),
            ("EN-03", "resultado", "Cadena", "Sí", "Evento de dominio", "Valor EXITOSO obligatorio"),
            ("EN-04", "periodicidad_dias", "Entero", "Sí", "Ficha del activo", "Entero positivo mayor a cero"),
        ],
        "outputs": [
            ("SAL-01", "Registro actualizado con nueva fecha de próximo mantenimiento", "Base de datos", "Registro persistido", "Cálculo exitoso"),
            ("SAL-02", "Omisión de actualización por resultado no exitoso", "Log del sistema", "Advertencia en log", "EX-01"),
            ("SAL-03", "Aplicación de periodicidad estándar por falta de configuración", "Base de datos", "Registro persistido", "FA-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El campo proxima_fecha del activo se actualiza a la nueva fecha calculada."),
        ],
        "post_err": "Si el mantenimiento tuvo resultado FALLIDO, la columna proxima_fecha no se posterga.",
        "flow": [
            "El sistema recibe el evento de culminación de mantenimiento preventivo.",
            "El sistema comprueba que el resultado registrado sea EXITOSO.",
            "El sistema recupera la periodicidad configurada para el activo.",
            "El sistema calcula la nueva fecha sumando los días a la fecha de ejecución.",
            "El sistema actualiza el registro en la tabla de activos y confirma la transacción.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "El activo carece de periodicidad individual; el sistema aplica la periodicidad estándar de 90 días."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El resultado del mantenimiento es FALLIDO → el sistema omite el cálculo de nueva fecha → el activo permanece con mantenimiento pendiente."),
        ],
        "rn": [
            ("RN-MNT-04", "Solo los mantenimientos preventivos con resultado EXITOSO habilitan la postergación de la próxima fecha."),
            ("RN-MNT-05", "Si no existe periodicidad particular definida para el activo, se asume el valor por defecto de 90 días calendario."),
            ("RN-MNT-06", "La actualización debe ejecutarse de forma atómica dentro de la misma transacción del informe de mantenimiento."),
        ],
        "val": [
            ("VAL-01", "Resultado estrictamente igual a EXITOSO", "Paso 2", "EX-01"),
            ("VAL-02", "Periodicidad positiva mayor a cero", "Paso 3", "FA-01"),
        ],
        "ca": [
            ("CA-01 Cálculo automático de próxima fecha tras preventivo exitoso", [
                "Dado que un activo tiene periodicidad de 180 días y se registra un preventivo EXITOSO el día 10 de marzo",
                "Cuando el sistema procesa el cierre del mantenimiento",
                "Entonces la columna proxima_fecha del activo se actualiza al 6 de septiembre de 2026",
                "Y la operación se confirma en la misma transacción",
            ]),
            ("CA-02 Omisión de cálculo ante preventivo fallido", [
                "Dado que un técnico reporta un mantenimiento preventivo con resultado FALLIDO",
                "Cuando el sistema procesa el informe",
                "Entonces la fecha del próximo mantenimiento no se posterga",
                "Y el equipo se mantiene en condición de atención pendiente",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-MNT-04", "CA-02"),
            ("RN-MNT-05", "CA-01"),
            ("RN-MNT-06", "CA-01"),
        ],
        "tests": [
            ("test_calculo_proximo_mantenimiento_exitoso", "unitario", "backend/test/mantenimiento/calculo.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-026 — Programación de Mantenimiento Preventivo."),
            ("DEP-02", "RF-050 — Ejecución y Validación de Mantenimiento Preventivo."),
        ],
        "rnf": ["RNF-01: Ejecución en menos de 50 ms.", "RNF-07: Consistencia transaccional ACID."],
        "trace": [
            ("Caso de uso", "CU-MNT-27"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (columna proxima_fecha)"),
            ("API", "Servicio interno de dominio"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe reducir la periodicidad si el equipo presentó fallas en el último mes?", "SUPPORT.md", "Soporte Técnico"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para cálculo automático preventivo"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-028
    # -------------------------------------------------------------------------
    {
        "id": "RF-028",
        "title": "RF-028: Alertas Visuales de Mantenimientos Vencidos y Próximos",
        "name": "Identificar y alertar activos con mantenimiento preventivo próximo a vencer o vencido",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M3: Soporte y Mantenimiento / Alertas",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Monitoreo y Procesamiento Asíncrono (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Soporte",
        "use_case": "[CU-MNT-28](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-028)",
        "normative": "Cuando se ejecute el proceso programado diario de evaluación de fechas o se consulte el panel de control, el sistema deberá identificar los activos cuya fecha de próximo mantenimiento venza en 7 días o menos, o se encuentre vencida, generando alertas visuales diferenciadas y eventos de notificación.",
        "description": "El sistema mantiene una vigilancia activa sobre los vencimientos de mantenimiento en los laboratorios. Destaca visualmente en color amarillo los preventivos próximos y en color rojo los preventivos vencidos.",
        "objective": "Prevenir la operación de equipos sin mantenimiento fuera de los plazos normativos.",
        "actors": [
            ("Worker de Monitoreo", "Principal", "Ejecuta la revisión periódica diaria a las 00:00 UTC"),
            ("Responsable de Laboratorio", "Secundario", "Visualiza las alertas activas en su consola"),
        ],
        "trigger": "Ejecución periódica de tarea cron o consulta HTTP GET a /api/v1/mantenimientos/alertas.",
        "scope_in": "Detección de activos próximos y vencidos, clasificación de severidad y despliegue visual.",
        "scope_out": "Despacho de correos electrónicos externos (cubierto en RF-044).",
        "pre": [
            ("PRE-01", "Existen activos registrados con fecha de próximo mantenimiento informada."),
            ("PRE-02", "El servicio de procesamiento en segundo plano está en ejecución."),
        ],
        "inputs": [
            ("EN-01", "ventana_dias", "Entero", "No", "Configuración del sistema", "Valor por defecto 7 días"),
            ("EN-02", "laboratorio_id", "UUID", "No", "Parámetro de consulta", "Filtro opcional por laboratorio"),
        ],
        "outputs": [
            ("SAL-01", "Lista de activos con alerta de mantenimiento clasificada", "Consola web", "JSON (HTTP 200)", "Consulta exitosa"),
            ("SAL-02", "Publicación de evento de alerta", "Cola de eventos", "Mensaje JSON", "Alerta detectada"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Los activos clasificados muestran la insignia de advertencia en el inventario."),
        ],
        "post_err": "Si ocurre un fallo de base de datos durante el cron, se registra la excepción técnica y se reintenta.",
        "flow": [
            "El proceso de monitoreo consulta los activos activos con proxima_fecha no nula.",
            "El sistema evalúa la diferencia entre proxima_fecha y la fecha actual del servidor.",
            "Si la fecha es estrictamente menor a hoy, cataloga la alerta como VENCIDO.",
            "Si la fecha se ubica entre hoy y 7 días futuros, cataloga la alerta como PROXIMO.",
            "El sistema actualiza el estado de alertas y lo pone a disposición del panel visual.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor consulta manualmente el endpoint de alertas filtrando por su laboratorio."),
        ],
        "ex": [
            ("EX-01 (paso 1)", "Fallo de conexión al motor de base de datos → el sistema asienta el error en el registro de observabilidad → programa reintento en 5 minutos."),
        ],
        "rn": [
            ("RN-MNT-07", "La alerta de nivel PROXIMO abarca el intervalo de 1 a 7 días calendario previos a la fecha límite."),
            ("RN-MNT-08", "La alerta de nivel VENCIDO se activa de forma inmediata cuando la fecha límite es menor a la fecha actual."),
            ("RN-MNT-09", "El proceso de detección debe ser idempotente y no duplicar alertas activas sobre un mismo activo."),
        ],
        "val": [
            ("VAL-01", "Presencia de proxima_fecha en el registro del activo", "Paso 1", "FA-01"),
            ("VAL-02", "Idempotencia en la inserción de registros de alerta", "Paso 5", "EX-01"),
        ],
        "ca": [
            ("CA-01 Detección de activo con mantenimiento próximo en 5 días", [
                "Dado que un activo tiene fijada la fecha de mantenimiento para dentro de 5 días",
                "Cuando el proceso diario evalúa el inventario",
                "Entonces cataloga el activo con alerta PROXIMO",
                "Y muestra el indicador de advertencia en el panel del laboratorio",
            ]),
            ("CA-02 Detección de activo con mantenimiento vencido", [
                "Dado que un equipo tenía fecha de mantenimiento fijada para hace 2 días y no se ejecutó",
                "Cuando el sistema efectúa la verificación",
                "Entonces marca el activo con alerta VENCIDO",
                "Y lo prioriza en la lista de equipos en riesgo de operatividad",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-MNT-07", "CA-01"),
            ("RN-MNT-08", "CA-02"),
            ("RN-MNT-09", "CA-01"),
        ],
        "tests": [
            ("test_evaluacion_alertas_mantenimiento", "integración", "backend/test/mantenimiento/alertas.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-026 — Programación de Mantenimiento Preventivo."),
            ("DEP-02", "RF-027 — Cálculo Automático de Próximo Mantenimiento."),
        ],
        "rnf": ["RNF-01: Consulta de detección en menos de 200 ms.", "RNF-08: Tolerancia a fallos con reintentos."],
        "trace": [
            ("Caso de uso", "CU-MNT-28"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla activos (índice sobre proxima_fecha)"),
            ("API", "GET /api/v1/mantenimientos/alertas"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe permitir configurar el umbral de 7 días por tipo de laboratorio?", "SUPPORT.md", "Coordinador de Laboratorios"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para alertas preventivas"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-029
    # -------------------------------------------------------------------------
    {
        "id": "RF-029",
        "title": "RF-029: Registro de Repuestos y Componentes en Mantenimiento",
        "name": "Registrar componentes, piezas e insumos sustituidos durante órdenes de mantenimiento",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Opcional",
        "module": "M3: Soporte y Mantenimiento / Repuestos",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Mantenimiento y Soporte (`@sgl-unsch-core`)",
        "biz_lead": "Responsables de Laboratorio y Almacén",
        "use_case": "[CU-MNT-29](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-029)",
        "normative": "Cuando el técnico de soporte concluya una orden correctiva o preventiva con reemplazo de partes, el sistema deberá permitir asociar la lista de repuestos consumidos, especificando denominación, cantidad, número de parte o serie e impacto en la configuración del equipo.",
        "description": "El sistema lleva el registro de insumos y repuestos aplicados a cada computadora o instrumento. Permite documentar los cambios de fuentes, memorias o cables para sustentar adquisiciones periódicas.",
        "objective": "Disponer de trazabilidad sobre el consumo de piezas y el costo de mantenimiento por laboratorio.",
        "actors": [
            ("Técnico Asignado", "Principal", "Ingresa los componentes instalados en el equipo"),
            ("Responsable de Laboratorio", "Secundario", "Verifica la procedencia y consistencia de las piezas"),
        ],
        "trigger": "Petición HTTP POST al endpoint /api/v1/mantenimientos/{id}/repuestos.",
        "scope_in": "Registro de piezas asociadas a la orden de mantenimiento y anotación en el historial.",
        "scope_out": "Gestión de compras, kardex y facturación general de almacén universitario.",
        "pre": [
            ("PRE-01", "La orden de mantenimiento existe y se encuentra en estado EN_ATENCION o RESUELTA."),
            ("PRE-02", "El actor es el técnico asignado a la orden o el administrador general."),
        ],
        "inputs": [
            ("EN-01", "mantenimiento_id", "UUID", "Sí", "Parámetro de ruta", "Orden de mantenimiento activa"),
            ("EN-02", "repuestos", "Array de Objetos", "Sí", "Cuerpo de petición", "Al menos un repuesto"),
            ("EN-03", "denominacion", "Cadena", "Sí", "Cuerpo del elemento", "Longitud entre 3 y 100 caracteres"),
            ("EN-04", "cantidad", "Entero", "Sí", "Cuerpo del elemento", "Entero positivo estrictamente mayor a cero"),
            ("EN-05", "numero_serie_parte", "Cadena", "No", "Cuerpo del elemento", "Alfanumérico hasta 50 caracteres"),
        ],
        "outputs": [
            ("SAL-01", "Detalle de repuestos asociado satisfactoriamente", "Actor", "JSON (HTTP 200)", "Asociación correcta"),
            ("SAL-02", "Error por cantidad no válida o nula", "Actor", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por orden de mantenimiento ya cerrada", "Actor", "JSON (HTTP 409)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Se persisten los registros de piezas vinculados a la orden de mantenimiento."),
            ("POST-02 (éxito)", "El historial del activo registra la sustitución de piezas técnicas."),
        ],
        "post_err": "Si la orden ya fue cerrada formalmente, no se admite ninguna adición de repuestos.",
        "flow": [
            "El actor accede al formulario de detalle de la orden de mantenimiento.",
            "El actor ingresa la denominación, cantidad y número de serie del repuesto utilizado.",
            "El sistema valida que la orden no se encuentre en estado CERRADA.",
            "El sistema verifica que las cantidades sean números enteros positivos.",
            "El sistema persiste los repuestos asociados y retorna HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "El técnico sustituye una pieza crítica con serie; el sistema anota la nueva serie en las especificaciones del activo."),
        ],
        "ex": [
            ("EX-01 (paso 4)", "La cantidad ingresada es menor o igual a cero → el sistema responde HTTP 422 Unprocessable Entity → se cancela la operación."),
            ("EX-02 (paso 3)", "La orden de mantenimiento ya tiene estado CERRADA → el sistema responde HTTP 409 Conflict → se protege la inmutabilidad."),
        ],
        "rn": [
            ("RN-MNT-10", "Toda cantidad de repuestos registrada debe ser un número entero estrictamente positivo."),
            ("RN-MNT-11", "No se admite registrar repuestos sobre órdenes de mantenimiento que hayan alcanzado el estado CERRADA."),
            ("RN-MNT-12", "Si el repuesto posee número de serie propio, debe quedar asentado en la línea de tiempo del activo."),
        ],
        "val": [
            ("VAL-01", "Cantidad entera positiva mayor a cero", "Paso 4", "EX-01"),
            ("VAL-02", "Estado de la orden distinto de CERRADA", "Paso 3", "EX-02"),
        ],
        "ca": [
            ("CA-01 Registro de sustitución de módulo de memoria RAM", [
                "Dado que un técnico repara una computadora sustituyendo una memoria dañada",
                "Cuando ingresa 'Módulo RAM 8GB DDR4', cantidad 1 y serie 'SN-RAM-019'",
                "Entonces el sistema asienta el repuesto en la orden de mantenimiento",
                "Y anota el número de serie en el expediente del equipo",
            ]),
            ("CA-02 Rechazo por orden ya cerrada formalmente", [
                "Dado que una orden de mantenimiento fue cerrada con visto bueno hace tres días",
                "Cuando el técnico intenta adjuntar un cable de red adicional",
                "Entonces el sistema responde con código HTTP 409",
                "Y bloquea la modificación protegiendo la auditoría de la orden",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-01"),
            ("EX-02", "CA-02"),
            ("RN-MNT-10", "CA-01"),
            ("RN-MNT-11", "CA-02"),
            ("RN-MNT-12", "CA-01"),
        ],
        "tests": [
            ("test_registro_repuestos_mantenimiento", "integración", "backend/test/mantenimiento/repuestos.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-025 — Ejecución de Mantenimiento Correctivo."),
            ("DEP-02", "RF-050 — Ejecución y Validación de Mantenimiento Preventivo."),
        ],
        "rnf": ["RNF-01: Tiempo de respuesta menor a 150 ms.", "RNF-10: Autorización por rol."],
        "trace": [
            ("Caso de uso", "CU-MNT-29"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Tabla mantenimiento_repuestos"),
            ("API", "POST /api/v1/mantenimientos/{id}/repuestos"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe enlazar este módulo con un catálogo maestro de piezas en fases posteriores?", "SUPPORT.md", "Comité de Almacén"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para repuestos en mantenimiento"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-031
    # -------------------------------------------------------------------------
    {
        "id": "RF-031",
        "title": "RF-031: Historial Técnico Auditable del Activo (Timeline)",
        "name": "Reconstruir la línea de tiempo cronológica inmutable con todos los eventos de vida del activo",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M4: Analítica y Reportes / Trazabilidad",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Auditoría y Trazabilidad (`@sgl-unsch-core`)",
        "biz_lead": "Auditores Patrimoniales y Responsables de Laboratorio",
        "use_case": "[CU-ANL-31](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-031)",
        "normative": "Cuando un usuario autorizado consulte la historia técnica de un activo tecnológico, el sistema deberá reconstruir y entregar la línea de tiempo completa ordenada descendentemente por fecha UTC, consolidando incidencias, órdenes de mantenimiento, traslados físicos, cambios de responsable y modificaciones de estado, garantizando inmutabilidad estricta.",
        "description": "El sistema consolida el expediente digital único de cada máquina o instrumento. Permite revisar todos los sucesos acaecidos desde su alta patrimonial inicial hasta su estado presente sin omisiones.",
        "objective": "Acreditar ante auditorías de SUNEDU y OTI la trazabilidad íntegra del equipamiento universitario.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Inspecciona el expediente histórico del equipo"),
            ("Auditor Patrimonial", "Secundario", "Verifica la veracidad de traslados y reparaciones"),
        ],
        "trigger": "Petición HTTP GET al endpoint /api/v1/activos/{id}/historial.",
        "scope_in": "Consolidación unificada de sucesos, paginación, filtros por tipo de evento y orden descendente.",
        "scope_out": "Modificación o supresión de registros de eventos (prohibida por diseño).",
        "pre": [
            ("PRE-01", "El usuario tiene sesión activa y permisos sobre el laboratorio del activo."),
            ("PRE-02", "El identificador del activo existe en la base de datos."),
        ],
        "inputs": [
            ("EN-01", "activo_id", "UUID", "Sí", "Parámetro de ruta", "Activo existente"),
            ("EN-02", "tipo_evento", "Cadena", "No", "Parámetro de consulta", "Filtro opcional (INCIDENCIA, MANTENIMIENTO, TRASLADO)"),
            ("EN-03", "limite", "Entero", "No", "Parámetro de consulta", "Por defecto 20 registros"),
        ],
        "outputs": [
            ("SAL-01", "Colección cronológica de eventos en orden descendente", "Actor", "JSON (HTTP 200)", "Consulta exitosa"),
            ("SAL-02", "Error por activo no encontrado", "Actor", "JSON (HTTP 404)", "EX-01"),
            ("SAL-03", "Error por falta de autorización de ámbito", "Actor", "JSON (HTTP 403)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El actor visualiza la secuencia de eventos con marca de tiempo UTC, autor y resumen técnico."),
        ],
        "post_err": "Si el usuario no tiene permisos sobre el laboratorio, la consulta se deniega de forma inmediata.",
        "flow": [
            "El actor solicita el historial técnico indicando el UUID del activo.",
            "El sistema valida la autenticación y el ámbito territorial del actor.",
            "El sistema consulta las tablas de eventos unificadas mediante consulta optimizada.",
            "El sistema ordena los eventos descendentemente por marca de tiempo UTC.",
            "El sistema entrega la lista estructurada con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "El actor aplica un filtro por tipo de suceso; el sistema entrega únicamente los eventos correspondientes."),
        ],
        "ex": [
            ("EX-01 (paso 3)", "El activo no existe en la base de datos → el sistema responde HTTP 404 Not Found → se cancela la respuesta."),
            ("EX-02 (paso 2)", "El usuario carece de ámbito sobre el laboratorio del activo → el sistema responde HTTP 403 Forbidden → se deniega el acceso."),
        ],
        "rn": [
            ("RN-ANL-01", "Los registros históricos que conforman la línea de tiempo son estrictamente de solo lectura y nunca se eliminan."),
            ("RN-ANL-02", "Los sucesos deben entregarse ordenados descendentemente por marca de tiempo UTC."),
            ("RN-ANL-03", "Un usuario solo puede consultar el historial de activos de laboratorios donde tenga ámbito asignado."),
        ],
        "val": [
            ("VAL-01", "Existencia del UUID del activo", "Paso 3", "EX-01"),
            ("VAL-02", "Comprobación de ámbito sobre el laboratorio", "Paso 2", "EX-02"),
        ],
        "ca": [
            ("CA-01 Consulta cronológica descendente del historial del equipo", [
                "Dado que un activo tiene eventos de alta, dos incidencias y un traslado registrados",
                "Cuando el Responsable del laboratorio consulta el historial",
                "Entonces el sistema responde con código HTTP 200",
                "Y entrega los cuatro eventos ordenados del más reciente al más antiguo",
            ]),
            ("CA-02 Denegación de consulta fuera de ámbito permitido", [
                "Dado que un docente de otra facultad intenta consultar el historial de un equipo de LA18",
                "Cuando remite la petición con su token",
                "Entonces el sistema responde con código HTTP 403",
                "Y protege la confidencialidad de la información técnica",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-01"),
            ("EX-02", "CA-02"),
            ("RN-ANL-01", "CA-01"),
            ("RN-ANL-02", "CA-01"),
            ("RN-ANL-03", "CA-02"),
        ],
        "tests": [
            ("test_historial_tecnico_activo", "integración", "backend/test/analitica/historial.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-018 — Registro de Incidencias."),
            ("DEP-03", "RF-025 — Mantenimiento Correctivo."),
            ("DEP-04", "RF-042 — Traslado entre Laboratorios."),
        ],
        "rnf": ["RNF-01: Respuesta en menos de 300 ms.", "RNF-10: Autorización por ámbito."],
        "trace": [
            ("Caso de uso", "CU-ANL-31"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Vista agregada vw_activo_timeline"),
            ("API", "GET /api/v1/activos/{id}/historial"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe incluir un resumen de costo total acumulado de reparaciones en la cabecera?", "SUPPORT.md", "Auditoría Interna"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para historial técnico del activo"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-032
    # -------------------------------------------------------------------------
    {
        "id": "RF-032",
        "title": "RF-032: Detección Automática de Fallas Recurrentes y Obsolescencia",
        "name": "Identificar activos con fallas reiteradas para sugerir mantenimiento integral o baja patrimonial",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Opcional",
        "module": "M4: Analítica y Reportes / Diagnóstico",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Inteligencia Analítica (`@sgl-unsch-core`)",
        "biz_lead": "Directores de Escuela y Decanatos",
        "use_case": "[CU-ANL-32](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-032)",
        "normative": "Cuando el servicio analítico evalúe el historial de incidencias de un laboratorio o activo, el sistema deberá identificar de forma automatizada los equipos que acumulen 3 o más incidencias en una ventana móvil de 60 días, marcándolos con la etiqueta 'Falla Recurrente' y emitiendo una recomendación técnica de desincorporación.",
        "description": "El sistema analiza la confiabilidad del equipamiento e identifica computadoras con desgaste crítico o fallas crónicas para fundamentar solicitudes de reemplazo patrimonial.",
        "objective": "Reducir costos operativos identificando oportunamente activos cuya reparación es inviable económicamente.",
        "actors": [
            ("Motor Analítico", "Principal", "Ejecuta consultas de agregación y calcula umbrales de recurrencia"),
            ("Responsable de Laboratorio", "Secundario", "Evalúa los informes de obsolescencia para tramitar bajas"),
        ],
        "trigger": "Consulta analítica o proceso periódico programado de evaluación de calidad.",
        "scope_in": "Cálculo de frecuencia de fallas, etiquetado dinámico y sugerencia de baja patrimonial.",
        "scope_out": "Emisión formal de resoluciones rectorales de baja (regulada por RF-043).",
        "pre": [
            ("PRE-01", "Existen incidencias históricas registradas con fecha en los últimos 60 días."),
            ("PRE-02", "Los activos evaluados pertenecen a los laboratorios asignados."),
        ],
        "inputs": [
            ("EN-01", "ventana_dias", "Entero", "No", "Configuración analítica", "Valor por defecto 60 días"),
            ("EN-02", "umbral_fallas", "Entero", "No", "Configuración analítica", "Valor por defecto 3 fallas"),
            ("EN-03", "laboratorio_id", "UUID", "No", "Parámetro de consulta", "Filtro opcional"),
        ],
        "outputs": [
            ("SAL-01", "Listado de activos con falla recurrente detectada", "Consola web", "JSON (HTTP 200)", "Evaluación correcta"),
            ("SAL-02", "Etiqueta visual de advertencia en la ficha técnica", "Interfaz web", "Insignia gráfica", "Equipo afectado"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Los equipos que superan el umbral quedan resaltados como problemáticos en el inventario."),
        ],
        "post_err": "Si no existen activos que alcancen el umbral, la lista analítica retorna vacía con código HTTP 200.",
        "flow": [
            "El motor analítico agrupa las incidencias no canceladas por activo_id en los últimos 60 días.",
            "El sistema filtra aquellos equipos con 3 o más incidencias contabilizadas.",
            "El sistema asocia el indicador analítico de recurrencia a dichos activos.",
            "El actor consulta el reporte y visualiza las causas reiteradas de falla.",
            "El sistema ofrece el enlace directo para iniciar la solicitud de baja patrimonial.",
        ],
        "fa": [
            ("FA-01 (paso 2)", "Un activo supera 60 días continuos sin nuevas fallas tras una reparación; el sistema retira la advertencia de recurrencia."),
        ],
        "ex": [
            ("EX-01 (paso 1)", "Parámetros de ventana o umbral inválidos → el sistema aplica los valores canónicos por defecto (60 días y 3 fallas)."),
        ],
        "rn": [
            ("RN-ANL-04", "Un activo se califica con falla recurrente cuando acumula al menos 3 incidencias en un lapso no mayor a 60 días."),
            ("RN-ANL-05", "Las incidencias en estado CANCELADA quedan excluidas de la sumatoria de fallas recurrentes."),
            ("RN-ANL-06", "La condición de falla recurrente expira dinámicamente si el equipo opera 60 días seguidos sin nuevos reportes."),
        ],
        "val": [
            ("VAL-01", "Exclusión de incidencias canceladas", "Paso 1", "EX-01"),
            ("VAL-02", "Umbral entero mayor o igual a 2", "Paso 2", "EX-01"),
        ],
        "ca": [
            ("CA-01 Identificación de equipo con 3 fallas en un mes", [
                "Dado que una computadora de LA20 presenta 3 fallas en los últimos 30 días",
                "Cuando el motor analítico ejecuta la agregación",
                "Entonces cataloga el activo con el distintivo 'Falla Recurrente'",
                "Y lo presenta en la lista de equipos candidatos a sustitución",
            ]),
            ("CA-02 Exclusión de tickets cancelados en el cálculo", [
                "Dado que un activo tiene 2 fallas reales y una incidencia cancelada por error",
                "Cuando se procesa el indicador de recurrencia",
                "Entonces no alcanza el umbral de 3 fallas y no se marca como recurrente",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-01"),
            ("RN-ANL-04", "CA-01"),
            ("RN-ANL-05", "CA-02"),
            ("RN-ANL-06", "CA-01"),
        ],
        "tests": [
            ("test_deteccion_fallas_recurrentes", "unitario", "backend/test/analitica/recurrencia.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-018 — Registro de Incidencias."),
            ("DEP-02", "RF-030 — Máquina Canónica de Incidencias."),
            ("DEP-03", "RF-043 — Baja Patrimonial en Tres Etapas."),
        ],
        "rnf": ["RNF-01: Respuesta en menos de 400 ms.", "RNF-09: Uso de caché analítica en Redis."],
        "trace": [
            ("Caso de uso", "CU-ANL-32"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Consulta agregada sobre incidencias con GROUP BY activo_id"),
            ("API", "GET /api/v1/analitica/fallas-recurrentes"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe enviar una alerta directa al Decanato cuando un equipo alcance 5 fallas?", "SUPPORT.md", "Comité de Tecnología"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para detección de fallas recurrentes"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-033
    # -------------------------------------------------------------------------
    {
        "id": "RF-033",
        "title": "RF-033: Dashboard Operativo en Tiempo Real por Laboratorio",
        "name": "Consolidar métricas operativas y estado de salud de laboratorios en un panel interactivo central",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Esencial",
        "module": "M4: Analítica y Reportes / Dashboard",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Frontend y Analítica (`@sgl-unsch-core`)",
        "biz_lead": "Autoridades Universitarias y Responsables de Sala",
        "use_case": "[CU-ANL-33](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-033)",
        "normative": "Cuando un usuario autenticado ingrese a la consola principal, el sistema deberá proveer un panel de control con métricas en tiempo real, detallando total de activos por condición técnica, incidencias abiertas por severidad, cumplimiento preventivo mensual y distribución según el ámbito asignado.",
        "description": "El sistema ofrece la vista sinóptica ejecutiva del estado tecnológico de los laboratorios. Permite evaluar en segundos el porcentaje de operatividad y los problemas críticos que requieren atención inmediata.",
        "objective": "Facilitar la supervisión operativa y la asignación oportuna de técnicos de soporte.",
        "actors": [
            ("Personal Autenticado", "Principal", "Visualiza las métricas correspondientes a su ámbito"),
            ("Capa de Caché", "Secundario", "Acelera las respuestas entregando resultados agregados"),
        ],
        "trigger": "Petición HTTP GET al endpoint /api/v1/dashboard/resumen.",
        "scope_in": "Conteo de activos por estado, desglose de incidencias, avance preventivo y gráficos interactivos.",
        "scope_out": "Descarga de archivos binarios tabulares (cubierta en RF-035).",
        "pre": [
            ("PRE-01", "El usuario cuenta con sesión activa y rol asignado."),
            ("PRE-02", "Los servicios de persistencia y caché se encuentran disponibles."),
        ],
        "inputs": [
            ("EN-01", "laboratorio_id", "UUID", "No", "Parámetro de consulta", "Filtro opcional dentro del ámbito"),
            ("EN-02", "periodo_mes", "Cadena", "No", "Parámetro de consulta", "Formato YYYY-MM"),
        ],
        "outputs": [
            ("SAL-01", "Conjunto consolidado de métricas e indicadores", "Consola web", "JSON (HTTP 200)", "Consulta exitosa"),
            ("SAL-02", "Error por solicitud fuera de ámbito", "Actor", "JSON (HTTP 403)", "EX-01"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "La interfaz visual renderiza tarjetas de indicadores y gráficos de distribución."),
            ("POST-02 (éxito)", "El resultado se almacena en memoria caché de Redis con TTL de 60 segundos."),
        ],
        "post_err": "Si el usuario intenta forzar un laboratorio ajeno, la petición se bloquea de inmediato.",
        "flow": [
            "El actor accede a la vista principal del sistema en el navegador.",
            "El sistema identifica los permisos y laboratorios asociados al usuario.",
            "El sistema consulta los agregados aplicando filtros por el ámbito autorizado.",
            "El sistema calcula el porcentaje de operatividad e incidencias activas.",
            "El sistema entrega la carga útil estructurada en JSON con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 3)", "La respuesta consolidada reside en caché de Redis; el sistema retorna los datos en menos de 50 ms."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "El usuario solicita métricas de un laboratorio fuera de su asignación → el sistema responde HTTP 403 Forbidden → se bloquea la vista."),
        ],
        "rn": [
            ("RN-ANL-07", "Un Responsable de Laboratorio solo puede visualizar métricas de las salas asignadas a su cuenta."),
            ("RN-ANL-08", "Las respuestas almacenadas en caché no deben superar un tiempo de vida de 60 segundos."),
            ("RN-ANL-09", "La sumatoria de activos operativos, en falla y en mantenimiento debe coincidir con el total activo."),
        ],
        "val": [
            ("VAL-01", "Validación de permisos por ámbito de laboratorio", "Paso 2", "EX-01"),
            ("VAL-02", "Consistencia matemática de subtotales", "Paso 4", "FA-01"),
        ],
        "ca": [
            ("CA-01 Visualización de métricas en sala asignada", [
                "Dado que un Responsable de Laboratorio está asignado exclusivamente a LA18",
                "Cuando ingresa al panel principal",
                "Entonces el sistema responde con código HTTP 200",
                "Y presenta métricas correspondientes únicamente a LA18",
            ]),
            ("CA-02 Rechazo por intento de consulta no autorizada", [
                "Dado que un docente intenta consultar métricas de un laboratorio ajeno",
                "Cuando remite la petición con el parámetro forzado",
                "Entonces el sistema responde con código HTTP 403",
                "Y no entrega ninguna métrica",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("RN-ANL-07", "CA-01"),
            ("RN-ANL-08", "CA-01"),
            ("RN-ANL-09", "CA-01"),
        ],
        "tests": [
            ("test_dashboard_resumen_laboratorio", "integración", "backend/test/analitica/dashboard.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-002 — Gestión de Roles y Ámbitos."),
            ("DEP-02", "RF-014 — Estados Desacoplados del Activo."),
            ("DEP-03", "RF-030 — Máquina Canónica de Incidencias."),
        ],
        "rnf": ["RNF-01: Respuesta en menos de 500 ms.", "RNF-09: Integración con Redis 7."],
        "trace": [
            ("Caso de uso", "CU-ANL-33"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Vistas materializadas vm_rendimiento_lab"),
            ("API", "GET /api/v1/dashboard/resumen"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe incluir un indicador de consumo energético si se integran sensores IoT en el futuro?", "SUPPORT.md", "Coordinador de Proyectos"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para dashboard operativo en tiempo real"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-034
    # -------------------------------------------------------------------------
    {
        "id": "RF-034",
        "title": "RF-034: Generación de Reportes Estructurados de Inventario e Incidencias",
        "name": "Generar informes oficiales consolidados de inventario, fallas y mantenimiento con membrete universitario",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M4: Analítica y Reportes / Reportabilidad",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Reportes e Interoperabilidad (`@sgl-unsch-core`)",
        "biz_lead": "Autoridades Universitarias y Comités de Calidad",
        "use_case": "[CU-ANL-34](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-034)",
        "normative": "Cuando un usuario autorizado solicite un reporte formal de inventario o soporte técnico, el sistema deberá emitir el documento estructurado con totales consolidados, filtros aplicados, membrete institucional de la UNSCH y firma digital del responsable de emisión.",
        "description": "El sistema genera informes formales para sustentar procesos de acreditación universitaria y fiscalización patrimonial, documentando la situación real de los bienes tecnológicos.",
        "objective": "Cumplir con las obligaciones formales de rendición de cuentas ante Decanatos y la OTI.",
        "actors": [
            ("Responsable de Laboratorio", "Principal", "Genera el reporte oficial de su laboratorio"),
            ("Auditor Externo", "Secundario", "Verifica la consistencia de los datos presentados"),
        ],
        "trigger": "Petición HTTP GET al endpoint /api/v1/reportes/{tipo}.",
        "scope_in": "Informes de inventario, historial de incidencias y cumplimiento de preventivos.",
        "scope_out": "Descargas masivas binarias en hoja de cálculo (cubiertas en RF-035).",
        "pre": [
            ("PRE-01", "El usuario tiene sesión activa con permisos de consulta de reportes."),
            ("PRE-02", "Se definen parámetros de fecha y laboratorio coherentes."),
        ],
        "inputs": [
            ("EN-01", "tipo_reporte", "Cadena", "Sí", "Parámetro de ruta", "INVENTARIO, INCIDENCIAS o PREVENTIVOS"),
            ("EN-02", "laboratorio_id", "UUID", "Sí", "Parámetro de consulta", "Laboratorio a consultar"),
            ("EN-03", "fecha_inicio", "Fecha ISO 8601", "No", "Parámetro de consulta", "Inicio del periodo"),
            ("EN-04", "fecha_fin", "Fecha ISO 8601", "No", "Parámetro de consulta", "Fin del periodo"),
        ],
        "outputs": [
            ("SAL-01", "Documento estructurado con membrete y metadatos", "Consola web", "JSON (HTTP 200)", "Generación correcta"),
            ("SAL-02", "Error por rango de fechas inconsistente", "Actor", "JSON (HTTP 422)", "EX-01"),
            ("SAL-03", "Error por tipo de reporte no soportado", "Actor", "JSON (HTTP 400)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "Se presenta en pantalla el informe oficial formateado para impresión."),
            ("POST-02 (éxito)", "El reporte incorpora la marca de tiempo de emisión y el nombre del usuario."),
        ],
        "post_err": "Si los parámetros cronológicos son incoherentes, no se procesa la consulta de datos.",
        "flow": [
            "El actor selecciona el tipo de informe, el laboratorio y el periodo de análisis.",
            "El sistema comprueba la coherencia del intervalo temporal y la autorización del usuario.",
            "El sistema extrae los datos aplicando las restricciones de ámbito.",
            "El sistema ensambla el reporte integrando el membrete institucional oficial.",
            "El sistema presenta la vista interactiva con código HTTP 200 OK.",
        ],
        "fa": [
            ("FA-01 (paso 1)", "El actor omite las fechas; el sistema establece por defecto el año académico corriente."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "La fecha de inicio es posterior a la fecha de término → el sistema responde HTTP 422 Unprocessable Entity → se cancela la emisión."),
            ("EX-02 (paso 1)", "El tipo de reporte solicitado no es válido → el sistema responde HTTP 400 Bad Request → se informa el error."),
        ],
        "rn": [
            ("RN-ANL-10", "La fecha inicial debe ser estrictamente menor o igual a la fecha final del periodo evaluado."),
            ("RN-ANL-11", "Todo reporte oficial emitido debe incorporar membrete institucional, nombre de sala y usuario solicitante."),
            ("RN-ANL-12", "Los datos incluidos en el informe deben circunscribirse a los laboratorios asignados al actor."),
        ],
        "val": [
            ("VAL-01", "Coherencia de rango cronológico", "Paso 2", "EX-01"),
            ("VAL-02", "Tipo de reporte perteneciente a la lista controlada", "Paso 1", "EX-02"),
        ],
        "ca": [
            ("CA-01 Emisión correcta de informe de inventario", [
                "Dado que un Responsable de Laboratorio solicita el informe INVENTARIO de LA18 para el semestre actual",
                "Cuando remite la petición con parámetros correctos",
                "Entonces el sistema responde con código HTTP 200",
                "Y entrega el reporte con desglose de equipos, totales y membrete de la UNSCH",
            ]),
            ("CA-02 Rechazo por fechas invertidas", [
                "Dado que el usuario ingresa fecha de inicio posterior a la fecha final",
                "Cuando solicita el reporte",
                "Entonces el sistema responde con código HTTP 422",
                "Y no ejecuta consultas a la base de datos",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-02"),
            ("RN-ANL-10", "CA-02"),
            ("RN-ANL-11", "CA-01"),
            ("RN-ANL-12", "CA-01"),
        ],
        "tests": [
            ("test_generacion_reporte_estructurado", "integración", "backend/test/analitica/reportes.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-018 — Registro de Incidencias."),
            ("DEP-03", "RF-026 — Programación de Mantenimiento Preventivo."),
        ],
        "rnf": ["RNF-01: Generación de reporte en menos de 1 segundo.", "RNF-02: Formato responsivo para impresión."],
        "trace": [
            ("Caso de uso", "CU-ANL-34"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Consultas de agregación sobre tablas maestras"),
            ("API", "GET /api/v1/reportes/{tipo}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿El reporte debe generar código QR de verificación de autenticidad en el encabezado?", "SUPPORT.md", "Comité de Calidad"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para reportes estructurados"),
        ],
    },

    # -------------------------------------------------------------------------
    # RF-035
    # -------------------------------------------------------------------------
    {
        "id": "RF-035",
        "title": "RF-035: Exportación Tabular a Formatos Estándar (CSV / XLSX)",
        "name": "Exportar inventarios y reportes a archivos estándar CSV y Microsoft Excel para interoperabilidad",
        "version": "2.0",
        "state": "Propuesto",
        "priority": "Deseable",
        "module": "M4: Analítica y Reportes / Exportación",
        "squad": "Squad IS-488: Gestión de Activos TI de Laboratorios",
        "tech_lead": "Equipo de Reportes e Interoperabilidad (`@sgl-unsch-core`)",
        "biz_lead": "Directores de Escuela y Personal Administrativo",
        "use_case": "[CU-ANL-35](docs/fase%20de%20rfh/EVALUACION_DETALLADA_RF_001_040.md#rf-035)",
        "normative": "Cuando un usuario autorizado solicite la exportación de un listado o reporte en formato CSV o XLSX, el sistema deberá serializar los datos respetando la codificación UTF-8 con punto y coma para CSV o tipos nativos en XLSX, entregando el archivo mediante descarga HTTP directa.",
        "description": "El sistema permite extraer los datos de inventario e incidencias hacia herramientas de análisis ofimático para compatibilidad con el sistema patrimonial general.",
        "objective": "Garantizar la interoperabilidad de datos técnicos con planillas de cálculo y sistemas externos.",
        "actors": [
            ("Personal Autenticado", "Principal", "Solicita la descarga de datos tabulares"),
            ("Servicio de Exportación", "Secundario", "Procesa y comprime el conjunto de datos"),
        ],
        "trigger": "Petición HTTP GET con cabecera Accept o parámetro de consulta format=csv|xlsx.",
        "scope_in": "Generación de archivos CSV con delimitador estándar y libros de cálculo XLSX nativos.",
        "scope_out": "Exportación en formato PDF vectorial (cubierta en especificaciones de impresión de RF-034).",
        "pre": [
            ("PRE-01", "El usuario tiene autorización de lectura sobre el conjunto de datos solicitado."),
            ("PRE-02", "Existen registros disponibles según los filtros aplicados."),
        ],
        "inputs": [
            ("EN-01", "tipo_recurso", "Cadena", "Sí", "Parámetro de ruta", "activos, incidencias o mantenimientos"),
            ("EN-02", "format", "Cadena", "Sí", "Parámetro de consulta", "Valores admitidos: csv o xlsx"),
            ("EN-03", "laboratorio_id", "UUID", "No", "Parámetro de consulta", "Filtro de ámbito"),
        ],
        "outputs": [
            ("SAL-01", "Archivo descargable mediante cabecera Content-Disposition", "Navegador web", "Binario (HTTP 200)", "Descarga exitosa"),
            ("SAL-02", "Error por formato de exportación no soportado", "Actor", "JSON (HTTP 400)", "EX-01"),
            ("SAL-03", "Error por ausencia de registros a exportar", "Actor", "JSON (HTTP 404)", "EX-02"),
        ],
        "post_ok": [
            ("POST-01 (éxito)", "El navegador descarga el archivo con nomenclatura representativa y fecha de emisión."),
        ],
        "post_err": "Si el formato solicitado no es soportado, no se genera ningún archivo en el servidor.",
        "flow": [
            "El actor solicita la descarga indicando el recurso y formato (csv o xlsx).",
            "El sistema valida los permisos y comprueba la validez del formato.",
            "El sistema consulta los datos aplicando las restricciones de ámbito.",
            "El sistema serializa las filas en formato CSV UTF-8 con punto y coma o crea el libro XLSX.",
            "El sistema envía la respuesta HTTP con cabecera attachment e inicia la descarga.",
        ],
        "fa": [
            ("FA-01 (paso 4)", "El conjunto supera 1,000 registros; el sistema transmite los datos en modo streaming continuo."),
        ],
        "ex": [
            ("EX-01 (paso 2)", "Formato solicitado distinto de csv o xlsx → el sistema responde HTTP 400 Bad Request → se cancela la petición."),
            ("EX-02 (paso 3)", "No existen registros que coincidan con el filtro → el sistema responde HTTP 404 Not Found → se previene archivo vacío."),
        ],
        "rn": [
            ("RN-ANL-13", "Los archivos CSV deben exportarse con codificación UTF-8 y delimitador punto y coma (;) para compatibilidad local."),
            ("RN-ANL-14", "En exportaciones XLSX las fechas y montos numéricos deben configurarse con tipos de celda nativos."),
            ("RN-ANL-15", "El nombre de archivo debe ajustarse a la convención: reporte_{recurso}_{laboratorio}_{YYYYMMDD}.{ext}."),
        ],
        "val": [
            ("VAL-01", "Formato perteneciente a la lista controlada ('csv', 'xlsx')", "Paso 2", "EX-01"),
            ("VAL-02", "Presencia de al menos un registro en la consulta", "Paso 3", "EX-02"),
        ],
        "ca": [
            ("CA-01 Descarga correcta de archivo CSV delimitado por punto y coma", [
                "Dado que un usuario solicita exportar los activos de LA18 en formato csv",
                "Cuando el sistema genera el archivo",
                "Entonces responde con código HTTP 200 y Content-Type: text/csv",
                "Y entrega un archivo codificado en UTF-8 con campos separados por punto y coma",
            ]),
            ("CA-02 Rechazo por formato no admitido", [
                "Dado que un cliente realiza una petición con format=txt",
                "Cuando el sistema evalúa el parámetro",
                "Entonces responde con código HTTP 400",
                "Y detiene la generación del archivo",
            ]),
        ],
        "matrix": [
            ("Flujo principal", "CA-01"),
            ("FA-01", "CA-01"),
            ("EX-01", "CA-02"),
            ("EX-02", "CA-01"),
            ("RN-ANL-13", "CA-01"),
            ("RN-ANL-14", "CA-01"),
            ("RN-ANL-15", "CA-01"),
        ],
        "tests": [
            ("test_exportacion_csv_activos", "integración", "backend/test/analitica/exportacion.spec.ts", "Pendiente de crear"),
        ],
        "dep": [
            ("DEP-01", "RF-007 — Registro Individual de Activos TI."),
            ("DEP-02", "RF-034 — Generación de Reportes Estructurados."),
        ],
        "rnf": ["RNF-01: Descarga iniciada en menos de 800 ms.", "RNF-06: Codificación estándar UTF-8."],
        "trace": [
            ("Caso de uso", "CU-ANL-35"),
            ("Diseño (SDD / contratos)", "docs/fase de rfh/ARQUITECTURA_DEFINITIVA_ACTIVOS_TI.md"),
            ("Modelo de datos", "Vistas de consulta tabular"),
            ("API", "GET /api/v1/exportacion/{recurso}"),
            ("Código", "No implementado"),
            ("Pruebas", "No existen"),
        ],
        "dp": [
            ("DP-01", "¿Se debe requerir contraseña cifrada en archivos Excel con datos de inventario?", "SUPPORT.md", "Oficina de Seguridad de la Información"),
        ],
        "history": [
            ("2.0", "2026-10-24", "Antigravity / Claude Code (make-rf)", "Elaboración de ficha canónica formal v2.0 para exportación tabular"),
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
