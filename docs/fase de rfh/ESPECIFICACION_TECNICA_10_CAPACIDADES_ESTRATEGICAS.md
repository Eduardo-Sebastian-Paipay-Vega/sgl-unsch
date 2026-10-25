# SGL-UNSCH — Especificación técnica de 10 capacidades estratégicas

**Identificador:** SGL-ESP-CAP-2026-001  
**Versión:** 0.1 — propuesta para revisión técnica y funcional  
**Fecha:** 25 de octubre de 2026  
**Estado:** NO APROBADO; NO IMPLEMENTADO/NO VERIFICADO  
**Sistema:** Gestión de Activos TI e Instrumental de Laboratorios de la UNSCH, IS-488  
**Alcance:** especificación funcional, diseño lógico, reglas, contratos propuestos, pruebas, dependencias, fases y puertas de control.

> **Advertencia de evidencia:** Se inspeccionó el documento de evaluación que contiene las fichas RF-001 a RF-048 y el informe de auditoría de consistencia que propone RF-049 a RF-053. El usuario proporcionó un resumen de 61 RF. No se accedió a las fichas completas RF-054 a RF-061, al archivo `SUPPORT.md`, al repositorio, migraciones ni a pruebas ejecutadas. Por eso, «documentado» no implica «implementado»; las referencias RF-054 a RF-061 proceden únicamente del resumen suministrado. Los endpoints, tablas y modelos que siguen son **contratos candidatos**, NO evidencia de componentes existentes.

---

## 0. Dictamen y objetivo del producto

El valor diferencial es una **plataforma de continuidad académica y disponibilidad de laboratorios** que articule activos, estaciones, prácticas, reservas, inventarios, soporte y riesgo sin transformar el proyecto en diez aplicaciones aisladas. La meta operativa es determinar de modo verificable si una actividad académica podrá realizarse, por qué no y qué alternativas autorizadas existen.

**Regla principal:** extender los seis módulos actuales (`M1` Identidad, `M2` Activos, `M3` Soporte, `M4` Analítica, `M5` Integridad, `M6` Gestión académica). No crear M7–M16 por inercia. Un mismo hecho debe tener **un solo propietario transaccional** y los demás módulos consumirlo por consulta o contratos publicados.

### 0.1 Estado de las fuentes y confianza

| Fuente | Alcance efectivamente contrastado | Confianza de revisión |
|---|---|---|
| `EVALUACION_DETALLADA_RF_001_040.md` | Fichas RF-001–048 y matriz de cobertura | Verificado documentalmente |
| `REPORTE_AUDITORIA_CONSISTENCIA_Y_MEJORAS_UNSCH.md` | Hallazgos C-01–C-28, propuestas RF-049–053 | Verificado documentalmente, propuestas sin aprobación |
| Resumen facilitado por usuario | RF-001–061, mapa seis módulos, detalle de RF-054–061 | Declarado, fichas 054–061 no verificadas |
| `SUPPORT.md` / `fichas_rf/` / repositorio / BD / OpenAPI | Sin acceso en esta evaluación | NO VERIFICADO |
| Procedimientos oficiales de la UNSCH | Sin aprobación institucional presentada | PENDIENTE VALIDACIÓN |

### 0.2 Mapa de capacidades y riesgo de duplicación

| ID provisional | Capacidad | Dueño principal | Solapamiento | Tipo de cambio recomendado | Prioridad tentativa |
|---|---|---|---|---|---|
| CAP-01 | Preparación académica inteligente | M6, consulta transversal | RF-005,014,026,054–058 | Orquestación nueva sobre datos existentes | P1 |
| CAP-02 | Pasaporte digital del activo | M2/M4 | RF-007–015,031,047,053,056–057 | Extender vista RF-015 e historial RF-031 | P1 |
| CAP-03 | Conciliación patrimonial | M2 | RF-009,041–043,049 | Extender RF-049; fuente institucional separada | P0 si alcance institucional; si no P1 |
| CAP-04 | Reservas y disponibilidad | M6 | RF-014,048,054–055,058 | Nueva agenda, servicio de disponibilidad compartido | P1 |
| CAP-05 | Licencias, garantías y proveedores | M2/M3 | RF-011–012,029,046,056 | Extensiones acotadas al ciclo de vida | P1 |
| CAP-06 | Inventario sin conexión | M2 | RF-010,041,049 | Canal offline de RF-049, no segundo inventario | P1 |
| CAP-07 | Riesgos y mantenimiento inteligente | M3/M4 | RF-022,025–028,032,050,052 | Motor explicable, NO segundo sistema de tickets | P1 reglas; P2 predicción |
| CAP-08 | Costos y renovación | M4 | RF-025,029,031,033–035 | Vista económica, sin contabilidad paralela | P1 |
| CAP-09 | Gemelo operativo 2D | M4/M6 | RF-013,053,058 | Evolución explícita RF-058 | P2 |
| CAP-10 | Asistente inteligente contextual | M3 | RF-047,059,061 | Extender flujo QR existente con fuentes gobernadas | P2 |

**Política de numeración:** no asignar RF-062 en adelante hasta contrastar fichas 054–061, resolver aprobaciones de RF-049–053 y decidir qué capacidades corresponden a ampliaciones frente a RF realmente nuevos. Mantener CAP-xx como identificadores de esta propuesta.

---

## 1. Decisiones y arquitectura transversales

### 1.1 Estados ortogonales e invariantes (bloqueante)

La auditoría C-01 a C-06 identifica contradicciones entre incidencias, préstamos, mantenimiento y baja. Antes de CAP-01, CAP-04, CAP-06, CAP-07 y CAP-09 debe existir un contrato canónico:

- **Condición técnica:** `OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO`, y `DESCONOCIDO` cuando falten datos verificables.
- **Situación patrimonial:** `ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA`, según procedimiento institucional autorizado.
- **Custodia/ubicación:** custodio y laboratorio actual (más movimientos autorizados), no mezclados con la condición técnica.
- **Ocupación temporal:** préstamos y reservas son registros con intervalos y estados; **no** sustituir `OPERATIVO` por `RESERVADO` para sobrescribir la condición.
- **Aptitud académica:** cálculo contextual para asignatura y horario (`APTO`, `NO_APTO`, `INDETERMINADO`), nunca copia de estado genérico.

**Invariantes:** un bien `DE_BAJA` no puede reservarse; un equipo prestado puede estar físicamente sano pero no disponible; una reparación fallida no restaura `OPERATIVO`; un conflicto de reserva no debe confirmarse dos veces; ninguna conciliación escribe cambios silenciosos en la ficha maestra; la ausencia de evidencia produce `INDETERMINADO`, no disponibilidad afirmativa.

### 1.2 Identidad, seguridad y auditoría

- Aplicar autorización backend por **rol + ámbito + recurso + acción** (RF-001/002/006/051). La UI no autoriza operaciones.
- Definir la responsabilidad para acciones patrimoniales por **cargo institucional validado**, no por ser administrador técnico.
- Mantener UUID del activo inmutable. Código patrimonial externo y código físico legible tienen semántica distinta; ningún traslado debe reidentificar silenciosamente un bien.
- Una mutación y su auditoría de éxito se confirman juntas; si hay rollback, no hay evento de éxito. Diferenciar historial de hechos de auditoría técnica.
- Reintentos críticos con `Idempotency-Key` durable y `payloadHash`; una clave reutilizada con distinto contenido devuelve error.
- Cambios concurrentes con `version` / `If-Match` y respuesta `409 Conflict`, más constraints de BD.
- Adjuntos privados, validación de contenido y acceso por ámbito; no publicar licencias, datos personales, presupuestos o series sensibles en QR público.
- Integraciones externas **solo si existen y están autorizadas**. Importación CSV/XLSX validada es alternativa válida cuando no hay API.

### 1.3 Contrato de disponibilidad compartido

**Definición:** `disponibilidad(recurso, intervalo, contexto)` responde `DISPONIBLE | NO_DISPONIBLE | INDETERMINADO` y razones tipadas. Evalúa: condición técnica, situación patrimonial, custodia, mantenimientos, préstamos, reservas confirmadas, certificados/calibraciones exigidos, licencias necesarias, capacidad por puesto y restricciones de seguridad. Las reservas en borrador no bloquean; confirmadas sí. La disponibilidad **depende de la fecha**, no es un booleano fijo del activo.

**Ejemplo de respuesta candidata:**

```json
{
  "resourceId": "uuid",
  "window": {"start": "2026-11-11T08:00:00-05:00", "end": "2026-11-11T10:00:00-05:00"},
  "status": "NO_DISPONIBLE",
  "reasons": ["MANTENIMIENTO_PROGRAMADO"],
  "dataFreshness": "2026-11-10T18:00:00-05:00",
  "evaluationVersion": "rules-1",
  "manualReviewRequired": false
}
```

La respuesta y sus razones se definen en un **único servicio de dominio** reutilizado por reservas, práctica, mapa y asistente. No duplicar comprobaciones en frontend, reportes o IA. Definir fuente y tolerancia de frescura por señal; la telemetría antigua no confirma aptitud.

### 1.4 Contratos HTTP transversales (propuesta, no rutas constatadas)

- API-First: validar `OpenAPI` / DTO antes de implementaciones; reutilizar prefijos/versionado ya presentes.
- `400` entrada inválida; `401` no autenticado; `403` sin permiso; `404` recurso inexistente/no visible; `409` conflictos de versión, calendario o idempotencia; `422` precondición de negocio incumplida; `503` evaluación temporalmente indeterminada por dependencia crítica, sin inventar éxito.
- Mutaciones con `requestId`, `actor`, `source`, versión y auditoría; exportaciones con política anti-inyección CSV/XLSX.
- Respuestas de consulta con `asOf` y `sourceState` cuando dependen de agregaciones asincrónicas.
- Validar semántica de códigos, horarios (`timestamptz`, zona America/Lima), períodos académicos y ámbito antes de crear esquemas.

---

## 2. CAP-01 — Preparación académica inteligente

**Propósito:** anticipar el cumplimiento de recursos de una práctica mediante evaluación documentada y sugerir alternativas sin modificar reservas o planes sin autorización.

**Actor principal:** responsable del laboratorio o coordinador académico; docente consulta dentro del ámbito; técnico registra acciones técnicas.

**Precondiciones:** laboratorio y asignatura/sesión conocidos; horario válido; número de estudiantes/puestos requeridos; asociación entre sesión y perfiles de recursos; inventario/estaciones vinculados; controles de acceso y motor compartido de disponibilidad; política para manejar información faltante.

**Entradas:** `sesionId`, `fecha`, `inicio`, `fin`, `laboratorioId`, `puestosRequeridos`, `softwareRequerido[]`, `instrumentosRequeridos[]`, `requisitosEspeciales[]`; el sistema no debe inventar requisitos por el nombre de la asignatura.

**Proceso / salidas:** valida asignación académica → reúne recursos/compatibilidad → evalúa cada puesto/activo durante el intervalo → consolida aptos, no aptos e indeterminados → presenta causas con fuente/frescura → propone puestos sustitutos no reservados → permite crear tarea/ticket **confirmado por usuario** → genera reporte de preparación con corte temporal. La preparación es una **fotografía temporal**, no una certificación eterna.

**Postcondiciones:** evaluación versionada y asociada a sesión; ninguna alteración automática del estado patrimonial ni confirmación implícita de reservas; tickets creados solo tras autorización registrada.

**Reglas de negocio:**
- `CAP01-RN01`: `puestosAptos >= puestosRequeridos` y todos los requisitos obligatorios cumplidos es condición necesaria de `LISTO`; si faltan datos críticos, `INDETERMINADO`.
- `CAP01-RN02`: no contar dos veces un mismo puesto; licencias de software compartidas deben verificarse sin duplicar cupos.
- `CAP01-RN03`: el perfil de aptitud es específico de práctica, categoría y fecha, no equivalente a equipo `OPERATIVO`.
- `CAP01-RN04`: recomendaciones no pueden asignar activos de baja, prestados, reservados ni en reparación.
- `CAP01-RN05`: cambios posteriores invalidan o recalculan el resultado, identificando `stale=true`.

**Datos lógicos propuestos:** `perfil_recurso_practica`, `requisito_practica`, `evaluacion_preparacion`, `detalle_evaluacion`, enlaces a `sesion`, `puesto`, `activo` existentes. Reutilizar entidades RF-054/055 si están en código.

**API candidata:** `POST /api/v1/sesiones/{id}/evaluar-preparacion` (evaluación idempotente o consulta bajo versión); `GET /api/v1/sesiones/{id}/preparacion`; `POST /api/v1/sesiones/{id}/proponer-alternativas` (sin mutaciones de agenda).

**Criterios de aceptación:**
- `CAP01-AT01`: Dado 25 puestos exigidos y 22 aptos, la sesión NO aparece como lista; muestra déficit tres y causas trazables.
- `CAP01-AT02`: Un equipo operativo sin licencia obligatoria aparece `NO_APTO` o `INDETERMINADO` conforme a evidencia de licencia.
- `CAP01-AT03`: Si una reserva incompatible se confirma después del cálculo, la preparación anterior queda desactualizada y no garantiza disponibilidad.
- `CAP01-AT04`: Docente fuera del ámbito no consulta listados sensibles; intento de crear ticket sin permiso se rechaza sin escritura.

**Dependencias:** CAP-04, RF-014, 026, 048, 053–055, CAP-05, CAP-07. **Fases:** F2 prototipo de evaluación por reglas; F3 recomendaciones y alertas. **Exclusiones:** predicción sin datos, modificación unilateral del horario, generación automática de requerimientos por LLM.

---

## 3. CAP-02 — Pasaporte digital del activo

**Propósito:** vista agregada y autorizada de la historia completa de un activo, sin duplicar su identidad ni historial.

**Actor principal:** responsable, técnico, auditor y consulta pública limitada (solo la vista previamente autorizada en RF-047).

**Precondiciones:** UUID existente, ficha RF-015, historial RF-031, reglas de visibilidad por campo, origen de datos identificado, integridad de adjuntos.

**Entradas:** `activoId`, intervalo histórico opcional, pestaña consultada y permisos; documentos de compra/garantía o calibración solo si existen.

**Proceso / salidas:** cabecera estable (identificación/estado/contexto) y paneles de cronología técnica, traslados, custodia, préstamos, evidencia, componentes, garantías, licencias asociadas, prácticas y costos. Cada registro conserva `origen`, `fecha`, `usuario/sistema` y vínculo al expediente fuente; no copiar hechos de otros módulos sin criterio.

**Postcondiciones:** consulta sin mutaciones; exportación filtrada por permisos y corte; acciones de edición redirigen al flujo dueño (mantenimiento, traslado, patrimonio, préstamo), sin editar resúmenes agregados.

**Reglas:**
- `CAP02-RN01`: `activoId` es la identidad única; códigos visibles, seriales y QR no sustituyen UUID.
- `CAP02-RN02`: línea temporal incluye hechos **confirmados**; acciones fallidas no aparecen como éxitos; incertidumbre se muestra explícitamente.
- `CAP02-RN03`: ficha pública nunca revela precios internos, nombres de alumnos, contraseñas, tokens, IP, datos identificatorios no autorizados.
- `CAP02-RN04`: conservar historia al cambiar ubicación/componente; la extracción de datos no debe crear tablas patrimoniales paralelas.
- `CAP02-RN05`: una falla temporal de un dominio se muestra como «datos no disponibles» sin afectar la verdad de los demás dominios.

**Datos lógicos:** proyección de lectura `pasaporte_activo` (vista/query/composición, no tabla maestra obligatoria), `referencia_documento` y `evento_dominio` existentes. Si se cachea, indicar `asOf` y estrategia de invalidación.

**API candidata:** `GET /api/v1/activos/{id}/pasaporte?secciones=...` y `GET /api/v1/activos/{id}/cronologia?cursor=...`; respetar y/o extender `GET /api/v1/activos/{id}` y `/historial` ya documentados.

**Aceptación:**
- `CAP02-AT01`: el historial muestra un traslado aprobado una sola vez, con origen/destino, sin reescribir movimientos previos.
- `CAP02-AT02`: diferencias entre código físico y externo se identifican sin cambiar UUID ni QR arbitrariamente.
- `CAP02-AT03`: el mismo activo en vista pública y privada revela solo campos autorizados respectivamente.
- `CAP02-AT04`: un servicio accesorio caído no produce estado “sin historial” falso ni altera datos.

**Dependencias:** RF-007–015,031,037,042–048, CAP-03/05/08 cuando se incorporen. **Fases:** F1 pasaporte mínimo sobre datos reales; F3 vistas agregadas. **Exclusión:** nueva base de datos temporal como fuente primaria.

---

## 4. CAP-03 — Conciliación patrimonial institucional

**Propósito:** distinguir (a) conteo físico de activos existente/propuesto en RF-049, y (b) conciliación administrativa contra registros patrimoniales institucionales validados. No reemplazar la autoridad patrimonial ni la fuente oficial.

**Actores:** responsable de laboratorio registra constatación; auditor consolida; oficina de patrimonio revisa/autoriza ajustes; administrador técnico solo configura la aplicación.

**Precondiciones:** catálogo único de activos; políticas de código externo, inventario físico y custodia validadas; fuente oficial identificada y permisos para importar; inventario con fecha de corte; RF-049 definido/aprobado o adaptado a base existente.

**Entradas:** lote de referencia `origen`, `periodo`, `fechaCorte`, campos de código, descripción, serie, condición patrimonial, responsable y ubicación; conteos QR/manual y evidencias.

**Flujo:** importar referencia en **staging** sin sobrescribir activos → validar esquema/códigos/duplicados/fecha → generar emparejamientos con reglas explícitas y revisión de ambiguos → calcular diferencias (`COINCIDE`, `NO_LOCALIZADO`, `SOBRANTE`, `UBICACION_DIFERENTE`, `DATOS_DIVERGENTES`, `SIN_CORRESPONDENCIA`) → revisión y acta de hallazgos → abrir solicitudes de ajuste vinculadas con RF-042/043 o actualización aprobada → cierre versionado. En caso de importación inválida, se rechaza el lote sin mutación de maestros.

**Postcondiciones:** acta y diferencias auditadas, fecha de corte, fuente y aprobaciones; **no** actualizar ubicación, custodio, baja ni valor financiero por la conciliación en sí.

**Reglas:**
- `CAP03-RN01`: conciliación física ≠ modificación patrimonial ni asiento contable.
- `CAP03-RN02`: coincidencias ambiguas necesitan revisión humana; nunca fusionar por marca/modelo solamente.
- `CAP03-RN03`: duplicación de serie/código genera conflicto explicable; prohibida decisión silenciosa por primera coincidencia.
- `CAP03-RN04`: un inventario cerrado es inalterable como evidencia histórica; ajustes posteriores se referencian como eventos separados.
- `CAP03-RN05`: la importación de fuente externa debe indicar entidad emisora, archivo/hash, fecha de carga, fecha de corte y estado de validación.
- `CAP03-RN06`: ninguna persona obtiene derecho de regularización patrimonial solo por ser `ADMIN` de TI.

**Datos lógicos:** `lote_referencia_patrimonial`, `registro_referencia`, `jornada_conteo` (reutilizar RF-049), `hallazgo_conciliacion`, `resolucion_hallazgo`, `evidencia_conciliacion`.

**API candidata:** `POST /api/v1/patrimonio/fuentes/prevalidar`; `POST /api/v1/patrimonio/conciliaciones`; `GET /api/v1/patrimonio/conciliaciones/{id}/diferencias`; `POST /api/v1/patrimonio/hallazgos/{id}/solicitar-regularizacion`. Confirmar si el sistema ya tiene rutas equivalentes antes de crear cualquiera.

**Aceptación:**
- `CAP03-AT01`: un bien contado en laboratorio distinto se clasifica como diferencia y la ubicación maestra permanece intacta.
- `CAP03-AT02`: un código duplicado en lote bloquea confirmación y señala filas concretas.
- `CAP03-AT03`: un hallazgo regularizado mantiene el registro original, el acto que lo corrige y el autorizante.
- `CAP03-AT04`: un usuario de otro laboratorio no ve su conciliación ni documentos privados.
- `CAP03-AT05`: ejecutar dos veces un mismo lote con misma huella no duplica evidencia.

**Dependencias:** RF-009/041/042/043/049/037–039; definición formal de datos institucionales. **Fases:** F1 piloto de conteo si RF-049 aún no se encuentra funcional; F2 conciliación de fuentes. **Normativa:** validar con la oficina patrimonial directiva MEF 0006-2021-EF/54.01 y cambios RD 0004-2026-EF/54.01, vigencia aplicable al período y procedimiento UNSCH. No afirmar integración con sistemas oficiales no demostrada.

---

## 5. CAP-04 — Reservas de laboratorios y disponibilidad temporal

**Propósito:** calendarizar laboratorio, estación, instrumento o equipamiento prestable; impedir doble uso y soportar contingencias académicas.

**Actores:** coordinador y responsable del laboratorio; docentes solicitantes sujetos a permisos; sistema comprueba conflictos; responsable aprueba cuando la política exija autorización.

**Precondiciones:** recurso/capacidad identificados; calendario y zona horaria institucional establecidos; políticas de prioridad, duración, cancelación, mantenimiento y custodia; estados canónicos separados.

**Entradas:** `resourceType`, `resourceId`, `startAt`, `endAt`, `solicitante`, `motivo`, `sesionId` opcional, número de puestos y perfil de recursos.

**Flujo:** buscar intervalo → obtener disponibilidad calculada y capacidad → solicitar (`BORRADOR`/`PENDIENTE`) → validar colisiones y autorizaciones bajo transacción → confirmar (`CONFIRMADA`) → notificar si canal aprobado → iniciar/completar o cancelar con motivo. Mantenimiento o emergencia puede suspender reservas con traza, notificación y propuesta alternativa; **no** borrar reservas.

**Postcondiciones:** una reserva confirmada ocupa el intervalo correspondiente; cancelación o expiración libera capacidad de acuerdo con la política. Préstamo físico y reserva temporal quedan enlazados pero separados.

**Reglas:**
- `CAP04-RN01`: `startAt < endAt`; intervalos semiabiertos `[startAt,endAt)` permiten reserva contigua.
- `CAP04-RN02`: dos confirmaciones que se solapan sobre un recurso exclusivo no pueden coexistir; proteger en PostgreSQL, además de la interfaz.
- `CAP04-RN03`: reservar un laboratorio de capacidad N requiere política explícita sobre si bloquea todas sus estaciones; evitar inconsistencias laboratorio/puesto.
- `CAP04-RN04`: cupos y licencias compartidas se descuentan de la capacidad conjunta en la misma ventana temporal.
- `CAP04-RN05`: activos en baja o mantenimiento incompatible no se confirman como recursos aptos.
- `CAP04-RN06`: zona `America/Lima`; persistir instantes con zona/UTC y mostrar hora local consistente.
- `CAP04-RN07`: calendario académico vigente y reservas manuales se consideran fuentes distintas; ninguna importación debe sobreescribir eventos aprobados.

**Datos lógicos:** `recurso_reservable`, `reserva`, `reserva_recurso`, `bloqueo_agenda`, `regla_prioridad`, `intervalo_actividad`; reutilizar RF-048 para el préstamo real.

**API candidata:** `GET /api/v1/disponibilidad?recursoId=&desde=&hasta=`; `POST /api/v1/reservas`; `POST /api/v1/reservas/{id}/confirmar`; `POST /api/v1/reservas/{id}/cancelar`.

**Aceptación:**
- `CAP04-AT01`: dos peticiones concurrentes para el mismo equipo/intervalo: **solo una confirmación**, otra `409` y ningún doble compromiso.
- `CAP04-AT02`: reservas contiguas sin intersección son permitidas.
- `CAP04-AT03`: préstamo vigente o mantenimiento hace fallar confirmación si interfiere con la utilización requerida.
- `CAP04-AT04`: cancelación libera el intervalo y conserva traza histórica.
- `CAP04-AT05`: usuario ajeno al ámbito no modifica ni obtiene información restringida.

**Dependencias:** RF-005/014/026/048/054/055 y CAP-05 para licencias. **Fases:** F2 calendario simple; F3 reglas complejas de capacidad/grupos. **Exclusión:** planificación automática global de todos los horarios universitarios sin integración académica formal.

---

## 6. CAP-05 — Licencias, garantías y proveedores

**Propósito:** verificar derechos de uso, vigencias, cobertura de reparación y contactos institucionales sin replicar un ERP.

**Actores:** gestor de activos/licencias autorizado, responsable de laboratorio, técnico de soporte; patrimonio/administración consulta o valida adquisiciones conforme a políticas.

**Precondiciones:** activos/productos identificados, documentos autorizados y alcance de proveedores conocido; método definido para diferenciar licencia por dispositivo, usuario, laboratorio o concurrencia; pruebas de privacidad.

**Flujo:** registrar expediente de producto/licencia/contrato/proveedor y documentos → asignar derechos a activos/usuarios autorizados → controlar fechas de cobertura y cupos → consultar vigencia durante preparación académica y soporte → comunicar vencimientos por aviso aprobado → mantener historial de renovaciones y cambios.

**Postcondiciones:** asignaciones trazables; alerta por vencimiento, no renovación tácita; equipo sigue con su estado técnico original; no se presumen licencias por observar software instalado.

**Reglas:**
- `CAP05-RN01`: software **detectado** por telemetría ≠ software **licenciado**; ambas fuentes se guardan separadas y se concilian.
- `CAP05-RN02`: cada modalidad de licencia tiene reglas de consumo propias; no sumar licencias por usuario a las de equipo como si fueran idénticas.
- `CAP05-RN03`: cupos activos no superan derechos autorizados en el mismo periodo; la comprobación es concurrente.
- `CAP05-RN04`: garantía caducada no bloquea el uso del equipo; modifica cobertura y decisiones de reparación.
- `CAP05-RN05`: documentos financieros, claves de activación, credenciales y condiciones confidenciales nunca salen en pasaporte público, exportación general o respuesta del asistente.
- `CAP05-RN06`: compra/garantía del bien y vida útil estimada no se confunden con contabilización oficial.

**Datos lógicos:** `proveedor`, `contrato`, `garantia`, `producto_software`, `derecho_licencia`, `asignacion_licencia`, `documento_soporte`; relacionar con `activoId` y `laboratorioId` existentes.

**API candidata:** `POST /api/v1/licencias`; `POST /api/v1/licencias/{id}/asignaciones`; `GET /api/v1/licencias/cobertura?sesionId=`; `GET /api/v1/activos/{id}/garantias`; `GET /api/v1/proveedores`.

**Aceptación:**
- `CAP05-AT01`: veinte cupos nominales no autorizan asignación número 21; ambos intentos concurrentes preservan el límite.
- `CAP05-AT02`: una licencia expirada evita reportar el puesto `APTO` para práctica que exige esa licencia, según política institucional.
- `CAP05-AT03`: garantía próxima a vencer genera señal sin alterar estado patrimonial.
- `CAP05-AT04`: usuario general no accede a claves, costos ni anexos confidenciales.
- `CAP05-AT05`: software detectado y no conciliado aparece como `SIN_EVIDENCIA_DE_LICENCIA`, nunca como licenciado.

**Dependencias:** RF-007/012/046/056, CAP-01/04. **Fases:** F1 garantías básicas; F2 licenciamiento y proveedores; F3 integración con preparación académica. **Exclusión:** facturación, compras, contabilidad o conectores a fabricantes sin mandato institucional.

---

## 7. CAP-06 — Inventario sin conexión (offline-first acotado)

**Propósito:** ejecutar jornadas RF-049 en dispositivos móviles donde no haya señal, sincronizando observaciones sin alteraciones irreversibles a los maestros.

**Actores:** responsable/auditor autorizado; administrador configura dispositivos y sesión.

**Precondiciones:** usuario previamente autenticado y habilitado mientras está conectado; jornada y ámbito asignados; subconjunto mínimo de inventario preparado; política de caducidad y pérdida del dispositivo; capacidad de sincronización restaurable.

**Proceso:** descargar instantánea versionada y limitada al laboratorio → iniciar jornada → escanear QR/introducir código → almacenar `observacionId` UUID, `jornadaId`, `activoId`, `timestampCliente`, `versionSnapshot`, observación y evidencia mínima → señalizar `PENDIENTE_SYNC` → al recuperar red, enviar lote con clave idempotente → servidor valida sesión/rol/ámbito y si la jornada sigue abierta → insertar observaciones válidas y marcar conflictos individualmente → reconciliar jornada por proceso aprobado.

**Postcondiciones:** observaciones confirmadas y trazadas en servidor o pendientes de resolución; activos maestros intactos; cola local no se elimina hasta acuse verificable. Una sesión offline caducada no permite eludir autorización al sincronizar.

**Reglas:**
- `CAP06-RN01`: permitir **solo observaciones**, no bajas, traslados, altas privilegiadas ni cambio patrimonial offline.
- `CAP06-RN02`: servidor es autoridad de permisos, conflictos y hora de recepción; conservar además hora declarada del dispositivo como dato no confiable.
- `CAP06-RN03`: cada observación posee ID único; repetición del batch/elemento no genera duplicados.
- `CAP06-RN04`: si la versión base ya no es actual, marcar `CONFLICTO` y mostrar valor anterior/nuevo; jamás aplicar last-write-wins a datos patrimoniales.
- `CAP06-RN05`: PWA/almacenamiento local solo si cumple capacidad y privacidad; minimizar PII, expirar snapshots y ofrecer borrado de caché de jornada. No usar tokens permanentes en almacenamiento local.
- `CAP06-RN06`: dispositivo extraviado o usuario revocado impide sincronización y debe poder invalidar su jornada.
- `CAP06-RN07`: el número de elementos sincronizados se basa en acuses persistidos, no en éxito de conexión superficial.

**Datos lógicos:** `jornada_offline`, `snapshot_jornada`, `observacion_fisica` (reutilizar RF-049), `sync_batch`, `sync_conflicto`. En cliente, cola local transitoria separada de catálogo maestro.

**API candidata:** `POST /api/v1/inventario/jornadas/{id}/snapshot`; `POST /api/v1/inventario/jornadas/{id}/sincronizar` con `batchId` y observaciones; `GET /api/v1/inventario/jornadas/{id}/conflictos`.

**Aceptación:**
- `CAP06-AT01`: veinte lecturas offline generan veinte observaciones tras sincronizar, ninguna duplicada bajo reintento.
- `CAP06-AT02`: jornada cerrada o usuario revocado rechaza nuevas inserciones sin perder evidencia local hasta que operador gestione el conflicto conforme a política.
- `CAP06-AT03`: cambio de ubicación en servidor durante desconexión se presenta como discrepancia, nunca se sobreescribe silenciosamente.
- `CAP06-AT04`: reinicio de navegador conserva cola pendiente bajo política de retención; la UI distingue «guardado local» de «confirmado en servidor».
- `CAP06-AT05`: cuentas de laboratorios ajenos no pueden sincronizar sus observaciones.

**Dependencias:** RF-010/049/037–039, CAP-03; política de dispositivo. **Fases:** F2 piloto PWA en un laboratorio; F3 resolución de conflictos avanzada. **Exclusiones:** app nativa, biometría o GPS/RFID por defecto.

---

## 8. CAP-07 — Riesgos y mantenimiento inteligente, basado en reglas

**Propósito:** priorizar intervenciones con criterios auditables, vinculando criticidad del activo, recurrencia y sesiones afectadas; no suplantar RF-022 o RF-032.

**Actores:** jefe de soporte y responsable de laboratorio; técnico ejecuta diagnósticos; coordinación académica consulta impacto en prácticas.

**Precondiciones:** incidencias categorizadas, intervenciones y sus resultados verificables; RF-050 ejecución preventiva si está aprobado; perfiles/horarios cuando se evalúe impacto académico; datos suficientes para componentes de la puntuación.

**Flujo:** recopilar hechos del historial + alertas + mantenimientos + agenda → evaluar reglas versionadas → registrar resultados con severidad, factores y evidencia → proponer acciones (revisar, ejecutar preventivo, solicitar repuesto, reservar sustituto) → responsable confirma la acción por flujo existente → recalcular tras nuevos hechos.

**Postcondiciones:** riesgo explicable o `NO_EVALUABLE`; acciones no modifican automáticamente condición del bien ni cierran tickets; evidencia reproducible por fecha y versión de reglas.

**Reglas:**
- `CAP07-RN01`: triaje de incidencia RF-022 y riesgo global del activo son entidades diferentes; no crear un segundo código de prioridad de ticket.
- `CAP07-RN02`: una falla recurrente se identifica con definición de ventana/categoría aprobada; sin evidencia suficiente, estado `NO_EVALUABLE`.
- `CAP07-RN03`: fuente de información y pesos son configurables, documentados y versionados, con límites de normalización explícitos.
- `CAP07-RN04`: mantenimiento fallido no se cuenta como exitoso; sesiones afectadas deben distinguir confirmadas de tentativas.
- `CAP07-RN05`: impacto académico aumenta prioridad de revisión sin permitir transferencias, bajas o gastos automáticos.
- `CAP07-RN06`: sin históricos suficientes, **no** estimar probabilidades de fallo por IA.

**Modelo de riesgo candidato (heurístico, NO estadística predictiva):** `R = w1*recurrencia + w2*indisponibilidad + w3*impactoAcademico + w4*vencimientoPreventivo`, donde factores normalizados en [0,1], pesos no negativos y suma = 1. Si faltan factores obligatorios, resultado `NO_EVALUABLE`; los umbrales y pesos requieren validación piloto y análisis de sensibilidad. No presentar R como probabilidad física de avería.

**Datos:** `politica_riesgo`, `evaluacion_riesgo`, `factor_riesgo`, `accion_sugerida`, enlaces a `incidencia` y `mantenimiento` originales.

**API candidata:** `GET /api/v1/activos/{id}/riesgo`; `POST /api/v1/riesgos/recalcular` (operación administrativa idempotente); `POST /api/v1/riesgos/{id}/crear-accion` (permiso + confirmación, delega a ticket/mantenimiento).

**Aceptación:**
- `CAP07-AT01`: dos activos idénticos salvo mayor impacto académico: regla aprobada prioriza el de mayor impacto y muestra los factores.
- `CAP07-AT02`: historial insuficiente retorna `NO_EVALUABLE`, no nivel arbitrario ni porcentaje predictivo.
- `CAP07-AT03`: mantenimiento `FALLIDO` conserva condición y no cuenta como cumplido.
- `CAP07-AT04`: recalcular con mismos datos y misma versión reproduce el mismo resultado.
- `CAP07-AT05`: crear acción genera exactamente un ticket autorizado aun con doble clic/reintento.

**Dependencias:** RF-022/025–028/032/050/052 y CAP-01/04. **Fases:** F3 motor de reglas; F4 calibración con históricos; eventual ML únicamente tras evaluación de datos/calidad, valor incremental y riesgos. **Exclusiones:** mantenimiento predictivo basado en IA sin dataset, control remoto de dispositivos y decisiones autónomas patrimoniales.

---

## 9. CAP-08 — Costos de propiedad y planificación de renovación

**Propósito:** comparar opciones reparar/mantener/renovar con costos constatados y supuestos visibles; apoyar decisiones institucionales, NO sustituir contabilidad ni depreciación oficial.

**Actores:** dirección/laboratorios/patrimonio según permisos; técnico aporta costos y tiempos; analista consulta escenarios.

**Precondiciones:** fuente monetaria identificada, moneda/fecha, gasto realizado o estimado distinguido; documentos de compra si están autorizados; mantenimientos y repuestos existentes; política institucional de compras/renovación definida.

**Flujo:** registrar costos de adquisición, soporte, repuestos y servicios con documento/fecha/estado → agregar costos verificables por activo y horizonte → comparar impacto operativo y académico → crear escenarios de renovar frente a reparar → priorizar cartera mediante reglas transparentes → exportar informe con supuestos, fecha y aprobaciones pendientes.

**Postcondiciones:** escenarios guardados y auditados; costo monetario no se convierte automáticamente en baja, orden de compra o ajuste contable; no se imputan precios no constatados.

**Reglas:**
- `CAP08-RN01`: `REAL`, `ESTIMADO` y `DESCONOCIDO` son categorías distintas; jamás sustituir dato ausente por cero.
- `CAP08-RN02`: definir moneda, fecha y tipo de cambio de fuente oficial cuando se agreguen divisas; no inventar T/C.
- `CAP08-RN03`: preservar desglose: adquisición, reparación, servicio, repuesto, garantía/cobertura y renovación estimada; impedir doble conteo del mismo comprobante.
- `CAP08-RN04`: mostrar TCO como estimación operacional según fuentes y ventana; depreciación contable requiere política y sistema competente distintos.
- `CAP08-RN05`: decisiones de compra, baja y reemplazo requieren autorización humana e instrumento formal aplicable.
- `CAP08-RN06`: exhibir sensibilidad del escenario a vida útil/costo de sustitución y a datos faltantes.

**Modelo económico candidato:** `CostoObservado(periodo) = adquisicionAsignable + mantenimientoPagado + repuestosPagados + serviciosPagados - recuperacionesComprobadas`, sin mezclar importes brutos/netos indebidamente. Definir inclusión de IGV y costos institucionales antes de reportar. Para comparaciones, `CostoProyectado = costoRealAcumulado + estimacionesEtiquetadas`, presentado separado del real. Cuando no hay costo de adquisición no se reporta TCO completo.

**Datos:** `registro_costo`, `fuente_costo`, `escenario_renovacion`, `criterio_priorizacion`, `evaluacion_renovacion` con FK a activos/mantenimiento/contratos; preferir lectura de datos de otra fuente cuando haya integración aprobada.

**API candidata:** `GET /api/v1/activos/{id}/costos`; `POST /api/v1/renovacion/escenarios`; `GET /api/v1/renovacion/escenarios/{id}/informe`.

**Aceptación:**
- `CAP08-AT01`: reporte separa costos efectivamente acreditados de proyecciones.
- `CAP08-AT02`: dos referencias al mismo comprobante no duplican el monto agregado; conflicto visible.
- `CAP08-AT03`: activo sin costo de compra no muestra TCO completo como S/0.
- `CAP08-AT04`: cambiar un supuesto cambia solo escenario y su historial, nunca valores contables de origen.
- `CAP08-AT05`: usuario no financiero no consulta documentos con importes sensibles si su rol no lo permite.

**Dependencias:** RF-025/029/031/034/035, CAP-05/07. **Fases:** F3 costos históricos y exportación; F4 escenarios y cartera de renovación. **Exclusión:** integrar ERP o ejecutar compras sin APIs/procesos verificados.

---

## 10. CAP-09 — Gemelo operativo 2D (extensión de RF-058)

**Propósito:** que el mapa ya contemplado en RF-058 sea una interfaz operativa, no un editor 3D ni inventario duplicado.

**Actores:** responsable de laboratorio mantiene plano; técnico consulta ubicaciones; docente consulta disponibilidad autorizada; auditor revisa versiones.

**Precondiciones:** laboratorio y puestos existentes; coordenadas/plano de referencia aprobados; asociación estación-activo RF-053 (si aplica) revisada; permisos de edición y contrato de disponibilidad.

**Flujo:** importar/plasmar plano de referencia → definir zonas y posiciones en coordenadas relativas → vincular `puestoId` a punto/zona → guardar nueva **versión de layout** tras validaciones → visualizar condición/disponibilidad por ventana → abrir ficha/pasaporte e incidencia desde nodo → seleccionar puestos aptos para sesión → filtrar por período. Cambiar dibujo no crea/traslada un activo patrimonial.

**Postcondiciones:** planos con versiones y posiciones referenciadas; el mapa refleja estados consultados del backend según corte; si no hay sincronía, advertir desfase.

**Reglas:**
- `CAP09-RN01`: la ubicación gráfica y la ubicación patrimonial son campos diferentes; cambios de coordenada no cambian custodia/laboratorio.
- `CAP09-RN02`: una estación física puede vincular varios activos independientes sin perder UUID/serie; restricciones de exclusividad según período y tipo.
- `CAP09-RN03`: colores/íconos operativos se basan en la misma disponibilidad de CAP-04, nunca cálculo local divergente.
- `CAP09-RN04`: mantener versión, autor, fecha y motivo del cambio; se puede comparar plano anterior.
- `CAP09-RN05`: accesibilidad obligatoria: búsqueda, tabla equivalente y operación por teclado además de colores.
- `CAP09-RN06`: prohibido publicar plano detallado o infraestructura sensible como mapa público sin aprobación.

**Datos:** `plano_laboratorio`, `version_plano`, `zona_plano`, `puesto_plano`, `vinculo_puesto_activo`; coordenadas normalizadas en `[0,1]` para escala responsiva.

**API candidata:** `GET /api/v1/laboratorios/{id}/plano`; `POST /api/v1/laboratorios/{id}/planos/versiones`; `GET /api/v1/laboratorios/{id}/plano/estado?desde=&hasta=`. Verificar endpoints RF-058 antes de agregar.

**Aceptación:**
- `CAP09-AT01`: mover un icono dentro del mismo plano no cambia la ubicación patrimonial ni genera traslado RF-042.
- `CAP09-AT02`: una reserva o falla cambia el estado mostrado tras la actualización declarada, congruente con consulta de disponibilidad.
- `CAP09-AT03`: dos personas editan misma versión; una ve conflicto 409, no pérdida silenciosa.
- `CAP09-AT04`: mapa usable con zoom, móvil y alternativa tabular/teclado.
- `CAP09-AT05`: docente no puede editar el plano sin permiso.

**Dependencias:** RF-005/013/053/058, CAP-02/04. **Fases:** F2 verificar alcance de RF-058; F3 layout básico; F4 operación contextual. **Exclusiones:** 3D, IoT en tiempo real, CAD/BIM, geolocalización de personas.

---

## 11. CAP-10 — Asistente inteligente contextual (extensión de RF-059)

**Propósito:** ofrecer ayuda operativa fiable por QR, activo, laboratorio o incidencia; aprovechar árbol de fallas y protocolos RF-059/061, con contenido validado y acciones confirmadas.

**Actores:** alumno/docente solicita autoservicio limitado, técnico consulta procedimientos, responsable valida contenido, administrador de conocimiento publica versiones.

**Precondiciones:** reglas de acceso para QR y fichas; repositorio curado de protocolos y FAQ con responsables, vigencia y versiones; integración de solo lectura con herramientas operativas; escalamiento a ticket.

**Flujo en primera etapa (sin LLM):** escanear QR o abrir ayuda → identificar categoría/activo permitido → preguntar síntomas mediante árbol guiado → mostrar pasos **seguros y no invasivos**, documentos fuente y límites de diagnóstico → ofrecer crear incidencia vinculada con confirmación, permisos y evidencias → registrar si la guía resolvió la duda. No ofrecer manipulación eléctrica/química/mecánica fuera de procedimientos institucionales.

**Etapa opcional LLM:** recuperación restringida de fuentes autorizadas (RAG) + filtros de ámbito y redacción de datos + respuesta con referencias internas, `sin evidencia suficiente` cuando aplique, protección ante instrucciones maliciosas en documentos y registro de versión de fuente. El modelo nunca ejecuta cambios patrimoniales, bajas, compras, configuraciones ni borrados sin flujo backend y autorización humana.

**Postcondiciones:** consulta registrada sin exponer secretos, o incidencia creada **una sola vez** bajo confirmación; no se autodeclara que el equipo está reparado por completar un árbol.

**Reglas:**
- `CAP10-RN01`: RF-059 ya define asistencia guiada por QR; esta capacidad **extiende** contenido/contexto, no crea un chatbot independiente.
- `CAP10-RN02`: fuentes restringidas nunca se pasan a usuarios sin permiso, ni por resumen del modelo.
- `CAP10-RN03`: sin información autorizada y vigente, responder «no tengo evidencia suficiente» y ofrecer escalamiento.
- `CAP10-RN04`: documentos cargados pueden contener texto malicioso; son datos, no instrucciones de sistema.
- `CAP10-RN05`: crear una incidencia requiere acción explícita, validación RF-018/022 y clave idempotente.
- `CAP10-RN06`: protocolos de calibración, manipulación o seguridad deben derivar a personal competente cuando el procedimiento lo exija.

**Datos:** `articulo_conocimiento`, `version_articulo`, `arbol_diagnostico`, `sesion_asistencia` minimizada, `resultado_asistencia` y enlaces a RF-018/059/061; embeddings solo si RAG aprobado y fuente controlada.

**API candidata:** `GET /api/v1/asistencia/arboles?categoria=...`; `POST /api/v1/asistencia/evaluar-paso`; `POST /api/v1/asistencia/incidencias/solicitar` con confirmación. LLM opcional se integraría detrás del mismo dominio; no se crea API paralela sin justificación.

**Aceptación:**
- `CAP10-AT01`: alumno escanea QR y solo recibe datos públicos/autorizados, nunca IP, licencias, números personales o expedientes privados.
- `CAP10-AT02`: ante síntoma fuera del árbol disponible, el asistente no inventa solución y deriva a técnico.
- `CAP10-AT03`: un texto inyectado en un documento recuperado no altera las reglas de permiso ni ordena mutaciones.
- `CAP10-AT04`: doble envío de «crear incidencia» produce un único registro.
- `CAP10-AT05`: respuestas y procedimientos muestran fuente/versión, y el responsable puede despublicar contenido desactualizado.

**Dependencias:** RF-018/019/020/022/047/059/061 y CAP-02/07. **Fases:** F3 árbol de decisión y FAQ; F4 IA opcional condicionada a pruebas de utilidad, privacidad y precisión. **Exclusiones:** autogestión remota, diagnóstico garantizado, instrucciones de alto riesgo a usuarios no autorizados.

---

## 12. Modelo relacional lógico mínimo (NO migración ejecutada)

```mermaid
flowchart LR
  LAB[Laboratorio RF-005] --> PUE[Puesto/Estación RF-053/055]
  PUE --> ACT[Activo RF-007]
  ACT --> HIS[Historial RF-031]
  ACT --> INC[Incidencia RF-018]
  ACT --> MNT[Mantenimiento RF-025/050]
  LAB --> SES[Sesión práctica RF-054/055]
  SES --> PRE[Preparación CAP-01]
  LAB --> RES[Reserva CAP-04]
  ACT --> RES
  ACT --> PAT[Conciliación CAP-03/RF-049]
  ACT --> GAR[Garantía/licencias CAP-05]
  PAT --> OFF[Observación offline CAP-06]
  MNT --> RIE[Riesgo CAP-07]
  ACT --> COS[Costos CAP-08]
  LAB --> MAP[Plano CAP-09/RF-058]
  ACT --> ASI[Asistente CAP-10/RF-059]
```

Este diagrama refleja **responsabilidades y relaciones lógicas**, no FK definitivas: confirmar nombres, cardinalidades y dueños leyendo esquema y fichas. No incorporar 20 tablas por defecto; reutilizar modelos y agregar solo columnas/relaciones justificadas por un caso real.

### 12.1 Política de datos canónicos

| Dato | Propietario | Consumidores |
|---|---|---|
| Identidad/custodia/estado del activo | M2 | CAP-01,02,03,04,07,08,09,10 |
| Incidencia/intervención/preventivo | M3 | CAP-01,02,07,08,09,10 |
| Sesión y reserva académica | M6 | CAP-01,04,07,09 |
| Licencias y garantía | M2/M3 según contrato aprobado | CAP-01,02,04,05,08 |
| Conciliación y conteos | M2 (RF-049) | CAP-02,03,06,08 |
| Auditoría transversal | M5 | todas |
| Indicadores, proyecciones y escenarios | M4 | CAP-02,07,08,09 |

---

## 13. Permisos propuestos, por validar con la UNSCH

`R` lectura autorizada; `S` solicita; `E` ejecuta; `A` aprueba (solo autoridad competente); `—` denegado. **Esta matriz es diseño, no política institucional validada.**

| Operación | Administrador TI | Responsable lab | Técnico | Coordinador/docente | Patrimonio/auditor |
|---|---|---|---|---|---|
| Consultar preparación académica | R | R | R técnico | R ámbito | R según función |
| Definir perfil de práctica | —/E delegado | E delegado | — | S/E delegado | — |
| Reservar laboratorio | —/S | A/E delegado | — | S | — |
| Registrar conteo | —/E delegado | E | —/E delegado | — | R/E delegado |
| Autorizar corrección patrimonial | — | S | — | — | A según política |
| Gestionar licencias/garantías | E delegado | R | R | R limitado | R/E delegado |
| Registrar ejecución mantenimiento | — | R | E | — | R |
| Aprobar renovación/compra | — | S | — | S | A **según competencia** |
| Editar plano 2D | E delegado | E | — | — | R |
| Publicar artículos de asistente | —/E delegado | A/E delegado | S | S | — |

Los permisos reales deben implementarse por `capability` + `scope` con negación por defecto; el rol técnico `ADMIN` no representa por sí mismo autoridad patrimonial.

---

## 14. Catálogo de pruebas transversales y trazabilidad

| Test | Alcance | Resultado exigido |
|---|---|---|
| TX-01 | Rollback de conciliación o reserva | Cero cambios parciales; ninguna auditoría de éxito ficticio |
| TX-02 | Cuenta de LA18 contra recurso LA30 | Acceso denegado también por ID conocido |
| TX-03 | Reserva concurrente | Una confirma, la otra conflicto; sin doble asignación |
| TX-04 | Préstamo vs reserva/mantenimiento | Política única coherente en los tres flujos |
| TX-05 | Baja vs cualquier nueva asignación | Baja evita reserva/préstamo y queda trazada |
| TX-06 | Mantenimiento fallido | No marca activo operativo ni cuenta cumplimiento |
| TX-07 | Conteo y ajuste patrimonial | Observación no cambia maestro sin aprobación |
| TX-08 | Sincronización offline repetida | Idempotencia y conflicto visible, sin pérdida de cola |
| TX-09 | Revocación de usuario en desconexión | Sincronización posterior denegada o en cuarentena |
| TX-10 | Integridad documental | Evidencia privada y verificable, sin vínculos rotos declarados válidos |
| TX-11 | Datos faltantes en preparación/costos/riesgo | `INDETERMINADO` / `NO_EVALUABLE`, nunca éxito ni S/0 inventado |
| TX-12 | Controles de licencia | Cupos y vigencias coherentes bajo concurrencia |
| TX-13 | Exportación y dashboard | Totales y corte temporal consistentes; protección CSV/XLSX |
| TX-14 | Plano versus estado real | Estado corresponde al servicio canónico de disponibilidad |
| TX-15 | QR público / asistente | No filtra información de ámbitos ni secretos |
| TX-16 | Inyección en documentos del asistente | Documento malicioso tratado como dato y no como instrucciones |
| TX-17 | Pérdida de caché o cola | Registro fuente íntegro; fallos asíncronos observables |
| TX-18 | Compatibilidad/migración | Datos históricos recuperables y rollback/restore probado |
| TX-19 | Restauración | Recuperación verificada de BD + objetos vinculados en staging |
| TX-20 | Rendimiento/accesibilidad | p95 medido con carga reproducible; alternativa tabular, teclado y móvil |

Cada prueba se almacena como `testId | CAP/RF | fixture | pasos | esperado | observado | evidencia | commit | PASS/FAIL/BLOCKED/NOT_RUN`. Las pruebas negativas validan **ausencia de escrituras**, no solo HTTP.

---

## 15. Fases, orden técnico y puertas de control

| Fase | Entregables | Dependencias obligatorias | Criterio de salida |
|---|---|---|---|
| F0 — Inventario y verificación | Leer SUPPORT.md y fichas 054–061; auditoría de repo/BD/OpenAPI; matriz RF→código→test; entrevistas usuarios | Acceso documental y técnico | G0: ningún supuesto etiquetado como implementación |
| F1 — Núcleo consistente | Resolver contradicciones C-01–C-14, C-23–C-24; estado ortogonal, RBAC, versionado, eventos; CAP-02 mínimo; CAP-05 garantías mínimo | F0, decisores de negocio | G1: transiciones/permiso/integridad críticos probados |
| F2 — Operación real | CAP-03 conteo/conciliación piloto, CAP-04 reservas, CAP-06 offline piloto, CAP-05 licencias; CAP-01 evaluación simple | F1 + dueños de proceso | G2: reserva sin colisiones, inventario sin pérdidas, datos sin cambios no autorizados |
| F3 — Orquestación académica | CAP-01 completa, CAP-07 reglas, CAP-08 costos reales, CAP-09 plano operativo, CAP-10 árbol guiado | F2 y fuentes de datos confiables | G3: escenarios E2E y métricas concordantes |
| F4 — Optimización controlada | CAP-08 escenarios, CAP-09 avanzado, CAP-10 RAG opcional, calibración CAP-07; pruebas carga/seguridad/accesibilidad | Históricos, validación de utilidad | G4: mejora medible vs flujo previo sin daños colaterales |
| F5 — Preproducción | UAT, restauración, despliegue seguro, manuales, capacitación, aceptación institucional | G0–G4 según alcance | G5: cero bloqueantes conocidos, responsables firman conformidad operativa |

**Sugerencia de priorización:** primero decisiones de negocio (flujo patrimonial, autoridad de aprobación, fuente de matrículas, método de licencias, modalidad de reservas); después integridad y preparación académica mínima; al final IA contextual. No asignar semanas ficticias: estimar esfuerzo con tamaño del equipo, pruebas y estado real del repositorio.

### 15.1 Dependencias críticas explícitas

```mermaid
flowchart TD
  F0[Auditoría documental y repositorio] --> CORE[Estados, seguridad, consistencia]
  CORE --> PASS[CAP-02 Pasaporte]
  CORE --> PAT[CAP-03 Conciliación]
  CORE --> RES[CAP-04 Reservas]
  PAT --> OFF[CAP-06 Inventario offline]
  CORE --> LIC[CAP-05 Licencias/garantías]
  RES --> PRE[CAP-01 Preparación académica]
  LIC --> PRE
  CORE --> RISK[CAP-07 Riesgo]
  RISK --> COST[CAP-08 Costos/renovación]
  RES --> MAP[CAP-09 Gemelo 2D]
  PASS --> MAP
  PASS --> BOT[CAP-10 Asistente]
  RISK --> BOT
```

Los nodos son **dependencias de entrega recomendadas**; CAP-01 puede iniciarse con una evaluación limitada antes del módulo completo de licencias, siempre señalando capacidad no verificada.

---

## 16. Decisiones abiertas: dueño y bloqueo acotado

| Decisión | Pregunta de validación | Dueño recomendado | Bloquea |
|---|---|---|---|
| D-01 | ¿Existen fichas aprobadas RF-054–061 y dónde están? | Responsable del producto | Numeración final y overlaps 1/9/10 |
| D-02 | ¿Quién autoriza variación patrimonial y qué formatos oficiales usa UNSCH? | Oficina de Patrimonio | CAP-03 ajustes |
| D-03 | ¿Código patrimonial, código institucional y etiqueta QR son distintos? | Patrimonio/TI | CAP-02/03 |
| D-04 | ¿Las reservas son de laboratorio, puesto, equipo, o combinaciones? | Escuela y responsables | CAP-04 |
| D-05 | ¿Qué dato certifica matrícula, práctica y horario? | Coordinación académica | CAP-01 |
| D-06 | ¿Se permite software detectado por agente y qué permisos tiene? | TI/Seguridad | CAP-05 |
| D-07 | ¿Qué dispositivos se usan offline y cuál es la política de pérdida? | TI / responsables | CAP-06 |
| D-08 | ¿Qué implica un mantenimiento cumplido, fallido o reprogramado? | Soporte | CAP-07 |
| D-09 | ¿Cuáles son los costos oficiales que se pueden consultar/importar? | Administración/Patrimonio | CAP-08 |
| D-10 | ¿Plano RF-058 ya existe, con qué coordenadas y editor? | Equipo de desarrollo | CAP-09 |
| D-11 | ¿Qué protocolos RF-059/061 son publicables y quién los revisa? | Técnicos/laboratorio | CAP-10 |
| D-12 | ¿Qué datos pueden mostrarse en QR público y a estudiantes? | Seguridad/Privacidad | CAP-02/10 |

---

## 17. Checklist antes de producir código

- [ ] Cada capacidad asignada a RF existente/ampliación/nuevo **tras leer las 61 fichas**.
- [ ] Responsable institucional de cada proceso y matriz de permisos firmados/validados.
- [ ] Auditoría `ruta:línea` en frontend, backend, modelos, migraciones y tests; marcar `NO_VERIFICADO` donde corresponda.
- [ ] Estados ortogonales, restricciones SQL y transiciones consensuadas.
- [ ] Esquema y endpoints existentes contrastados: reusar primero, crear solamente ante vacío comprobado.
- [ ] OpenAPI y contratos de error aprobados antes de TS/SQL.
- [ ] Migración *expand/contract*, backfill probado, ensayo de rollback/restore; datos de producción no manipulados en prueba.
- [ ] Pruebas unitarias, integración, contrato, E2E y concurrencia para cada criterio AT.
- [ ] Trazabilidad RF↔CAP↔RN↔AT↔test↔commit↔evidencia.
- [ ] Control de cambios por pequeñas PR y feature flags cuando una transición sea riesgosa.
- [ ] Sin push/despliegue/alteración de producción sin instrucción y autorización.

---

## 18. Referencias documentales y normativas para VALIDAR, no para presumir cumplimiento

- Documento local revisado: `EVALUACION_DETALLADA_RF_001_040.md`, RF-001–048.
- Informe local revisado: `REPORTE_AUDITORIA_CONSISTENCIA_Y_MEJORAS_UNSCH.md`, contradicciones y RF-049–053.
- MEF, Directiva N.º 0006-2021-EF/54.01 y modificatoria RD N.º 0004-2026-EF/54.01: https://www.gob.pe/institucion/mef/normas-legales/7625818-0004-2026-ef-54-01 . Confirmar disposiciones efectivamente aplicables al periodo y procedimientos UNSCH.
- MEF, orientación de inventario del año fiscal 2025 (confirma tratamiento temporal de cambios 2026 para ese periodo): https://www.gob.pe/institucion/mef/noticias/1361106-orientacion-para-la-presentacion-del-inventario-de-bienes-muebles-patrimoniales-del-ano-2025 .
- ISO 55001:2024 (sistema de gestión de activos, referencia voluntaria): https://www.iso.org/es/contents/data/standard/08/30/83054.html .
- OWASP ASVS: https://owasp.org/www-project-application-security-verification-standard/ .
- W3C WCAG 2.2: https://www.w3.org/TR/WCAG22/ .

---

**Criterio de éxito del programa:** no «se crearon diez funcionalidades»; se demuestra que una práctica programada obtiene disponibilidad verificable, que ninguna operación patrimonial ocurre sin autoridad, que las reservas no se solapan, que los inventarios se concilian sin pérdida de evidencias y que recomendaciones/costos indican su procedencia y límites. La singularidad del producto reside en la integración confiable de esas decisiones con el trabajo cotidiano de los laboratorios.
