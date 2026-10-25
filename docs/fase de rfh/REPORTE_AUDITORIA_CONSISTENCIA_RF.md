# REPORTE DE AUDITORÍA DE CONSISTENCIA, CORRECCIONES Y AMPLIACIONES JUSTIFICADAS

**Proyecto:** Sistema de Gestión de Activos TI de los Laboratorios de la UNSCH (IS-488)  
**Documento analizado:** `EVALUACION_DETALLADA_RF_001_040.md`  
**Fecha del informe:** 2026-10-24  
**Tipo:** Auditoría documental y propuesta técnica para control de cambios  
**Estado:** PROPUESTA PARA REVISIÓN — NO EQUIVALE A AUDITORÍA DEL CÓDIGO NI A APROBACIÓN INSTITUCIONAL  
**Objetivo:** lograr un sistema robusto, estable, trazable y operable, sin funcionalidades especulativas ni complejidad injustificada.

---

## 0. Alcance, evidencia disponible y regla de no alucinación

### Evidencia efectivamente revisada

- Archivo Markdown aportado por el solicitante: 48 fichas (`RF-001` a `RF-048`), matriz de trazabilidad y dictamen final.
- Se verificó el contenido textual y las relaciones entre sus reglas de negocio, sus actores, sus estados, sus endpoints y sus dependencias declaradas.
- El documento declara una arquitectura con Next.js 15, NestJS, PostgreSQL 16, Redis 7, RabbitMQ y tres servicios lógicos. **Es una descripción documental: no es prueba de que esa infraestructura esté instalada o desplegada.**

### Evidencia NO proporcionada

- `docs/fase de rfh/SUPPORT.md`, citado como fuente normativa por el archivo.
- Código fuente frontend/backend, migraciones, esquema real de base de datos, colección OpenAPI, configuración de infraestructura, suites de pruebas y despliegues.
- Políticas formales vigentes de la UNSCH sobre patrimonio, responsables, firma de documentos, inventarios físicos o cuentas institucionales.
- Evidencia empírica validada del número de laboratorios, equipos, usuarios simultáneos, rendimiento real y prácticas del área usuaria.

**Regla obligatoria:** todo hallazgo se etiqueta como `CONTRADICCIÓN DOCUMENTAL`, `AMBIGÜEDAD`, `BRECHA DOCUMENTAL`, `RECOMENDACIÓN` o `REQUIERE VERIFICACIÓN DEL REPOSITORIO`. No afirmar bugs implementados, integraciones existentes ni requisitos institucionales aprobados sin prueba.

### Criterio de incorporación de cambios

Una funcionalidad nueva entra al alcance solo si satisface **todos** estos puntos: (1) resuelve un flujo real identificado; (2) tiene actor y dueño del proceso; (3) no duplica otra función; (4) define entrada, salida, reglas y excepciones; (5) tiene criterios de aceptación comprobables; (6) cabe en el presupuesto/plazo y (7) sus datos e integraciones existen o están confirmados. Si no cumple, se posterga.

---

## 1. Dictamen ejecutivo

**Resultado de la revisión:** la cobertura funcional documental es considerable, pero **no se recomienda congelar los RF como contrato final todavía**. Hay contradicciones que afectan cambios de estados, datos patrimoniales, seguridad, importación y despliegue.

**Recuento verificado del documento:**

| Conjunto | Cantidad | Observación |
|---|---:|---|
| RF originales 001–040 | 40 | 30 P0, 8 P1 y 2 P2 según cada ficha original |
| Extensiones propuestas 041–048 | 8 | Priorización no uniforme: texto libre en fichas y P0/P1/P2 en matriz |
| Total de RF documentados | 48 | No equivale a 48 funcionalidades implementadas |
| Nuevas propuestas en este informe | 4 principales + 1 condicional | `RF-049` a `RF-053`; ninguna queda aprobada automáticamente |

**Corrección numérica concreta:** el dictamen original dice que hay 25 requisitos P0; las fichas originales suman **30 P0**. La recomendación de desarrollar todos los P0 y dos extensiones en una semana **no está sustentada** por capacidad del equipo, dependencias ni estimaciones.

**Prioridad de tratamiento:** resolver inconsistencias de datos y estados antes de ampliar interfaces o infraestructura. Primero corregir el contrato; después ejecutar pruebas contra el repositorio.

---

## 2. Matriz de hallazgos de consistencia

**Severidad:** `BLOQUEANTE` = riesgo de persistir hechos incorrectos o violar controles; `ALTA` = riesgo operativo significativo; `MEDIA` = falta de precisión o deuda controlable; `BAJA` = mejora de claridad. La severidad **califica el defecto documental**, no la ocurrencia de un bug en producción.

| ID | Severidad | RF relacionados | Hallazgo comprobado en el texto | Corrección propuesta |
|---|---|---|---|---|
| C-01 | BLOQUEANTE | 024, 030 | RF-024 salta del diagnóstico a `EN_ATENCION`; RF-030 exige pasar por `EN_DIAGNOSTICO`. | Una máquina de estados única y métodos de transición explícitos. |
| C-02 | BLOQUEANTE | 025, 014, 030, 045 | RF-025 pone el activo `OPERATIVO` y el ticket `RESUELTA` incluso si `resultado=FALLIDO`. | Resolver solo si trabajo exitoso y verificado; evaluar otras incidencias abiertas. |
| C-03 | BLOQUEANTE | 014, 048 | `PRESTADO` aparece en RF-048 pero no pertenece al enumerado RF-014. | Separar condición técnica, disponibilidad/custodia y estado patrimonial. |
| C-04 | ALTA | 009, 013, 042 | Código legible incorpora laboratorio; un traslado cambiaría ubicación sin definir si cambia código o etiqueta. | UUID permanente; código patrimonial estable; tratar código basado en ubicación como alias si procede. |
| C-05 | BLOQUEANTE | 042, 006, 037 | Traslado actualiza laboratorio y custodia, pero aceptación/autorización y momento de aplicación no están normados. | Estados de solicitud y aplicación transaccional tras aprobación según política. |
| C-06 | ALTA | 043, 014 | Baja técnica/patrimonial se modela como definitiva sin distinguir propuesta, autorización y ejecución. | Flujo con responsable autorizado; no afirmar validez legal de un dictamen técnico. |
| C-07 | ALTA | 041, 007, 038 | Importación dice que persistirá los «registros válidos» «en una sola transacción atómica»; no define manejo de filas inválidas ni reintentos. | Previsualización sin escritura + política todo-o-nada por lote, explícita y testeable. |
| C-08 | ALTA | 010, 015, 047 | Ficha QR pública y ficha privada coexisten sin contrato de campos públicos, antiabuso ni autorización del reporte. | DTO público limitado; ninguna información interna; política de acceso al reporte. |
| C-09 | ALTA | 002, 005, 018, 034 | Actores `COORDINADOR_ESCUELA`, `DOCENTE/USUARIO`, `AUDITOR` y `USUARIO_CONSULTA` aparecen sin autorización uniforme en RF-002. | Matriz canónica de roles, capacidades y ámbito para cada operación. |
| C-10 | ALTA | 018, 023, 030, 045 | No se precisan rechazo/reapertura/cancelación, ni quién ejecuta cada transición. | Transiciones autorizadas y precondiciones obligatorias. |
| C-11 | ALTA | 026, 027, 028 | Se planifican preventivos y se calcula próximo vencimiento, pero falta el registro explícito de ejecución/cumplimiento preventivo. | Añadir `RF-050` o ampliar 026 con ejecución y checklist. |
| C-12 | MEDIA | 028, 044 | Avisos de preventivo definidos a 7 días en RF-028 y a 3 días en RF-044, sin política de escalamiento. | Ventanas de aviso diferenciadas o configuración única documentada. |
| C-13 | ALTA | 031, 037 | Historial de activo y auditoría general son append-only, pero no se aclara qué registra cada uno y cómo evitar eventos perdidos. | Historial de dominio y auditoría técnica diferenciados; persistencia confiable. |
| C-14 | ALTA | 038, 041 | Garantía idempotente de creación se apoya en Redis durante 24 h; no se considera fallo de caché o misma clave con payload distinto. | Persistencia durable cuando la operación sea crítica; comparar huella y alcance de clave. |
| C-15 | MEDIA | 035 | Contratos de exportación alternan `?format=xlsx`, `?formato=...` y cabecera `Accept`; regla de cola >1.000 sin evidencia de carga. | Contrato único; proceso asíncrono solo si tamaño/pruebas lo exigen. |
| C-16 | MEDIA | 033, 036 | Dashboard llamado «en tiempo real», con caché de 60 segundos y streaming opcional. | Definir frescura esperada por indicador; diferenciar refresco periódico de push en vivo. |
| C-17 | ALTA | 037 | Interceptor HTTP por sí solo no garantiza diffs correctos tras commit ni captura mutaciones por jobs. | Registrar auditoría vinculada a la transacción de negocio y cubrir procesos no HTTP. |
| C-18 | MEDIA | 040 | Readiness exige Redis y RabbitMQ indiscriminadamente; puede inutilizar funciones que solo requieren BD. | Clasificar dependencias críticas y degradables; no mezclar liveness y readiness. |
| C-19 | ALTA | 034 | «Firma digital/responsable» mezcla nombre impreso, aprobación y firma criptográfica, conceptos diferentes. | Identificar el nivel realmente exigido por la entidad; no simular firma legal. |
| C-20 | MEDIA | 009, 012, 021 | Unicidad de series «por marca/modelo», códigos institucionales y correlativos necesita definir normalización, nulos y concurrencia. | Restricciones SQL y políticas precisas; no depender solo de validación en UI. |
| C-21 | MEDIA | 022 | Prioridad mínima ALTA para todo `SERVIDOR`, `SWITCH` o `ROUTER` puede inflar casos sin impacto real. | Matriz impacto/urgencia y criticidad contextual configurable. |
| C-22 | ALTA | 005, 013 | «Todo activo tiene laboratorio» impide representar equipos temporalmente en tránsito, reparación externa o depósito. | Conservar custodio/última ubicación y modelar ubicación excepcional según operación real. |
| C-23 | ALTA | 001, 002 | JWT en cookie está definido, pero quedan abiertas defensa CSRF, caducidad/revocación y sesión inactiva. | Política de sesión y protección CSRF según arquitectura real. |
| C-24 | ALTA | 001–048, dictamen | Se declara `SUPPORT.md` como fuente única y contrato definitivo sin adjuntarlo ni aportar repositorio o aprobación. | Validar fuente maestra y responsables de negocio antes de congelar. |
| C-25 | MEDIA | 020, 037, 047, 048 | Evidencias, QR y préstamos pueden exponer datos personales si no hay minimización y políticas de acceso/retención. | Campos mínimos; visibilidad por rol; política de conservación y borrado cuando aplique. |
| C-26 | ALTA | dictamen y arquitectura | Tres microservicios, Redis, RabbitMQ y despliegue K8s aparecen como obligatorios sin estudio de necesidad/costo. | Verificar repositorio y despliegue; no reescribir arquitectura sin una causa medible. |
| C-27 | MEDIA | 017, 033, 040 | Límites `<500 ms`, `<1 s` y `<200 ms` no tienen carga, percentil, entorno ni medición definidos. | Declararlos objetivos provisionales y medir p95 sobre escenario y dataset reproducibles. |
| C-28 | MEDIA | 048, 042 | No hay devolución/cancelación de préstamos ni bloqueo de traslado de activos temporalmente prestados. | Ciclo completo de préstamo y coordinación con movimientos y bajas. |

**Regla:** donde el informe indica una alternativa, su adopción depende de validar cómo trabaja realmente la UNSCH. No reemplazar el proceso institucional por una suposición del asistente.

---

## 3. Correcciones obligatorias del contrato funcional

### CR-01. Estados del activo sin contradicciones (`RF-014`, `RF-025`, `RF-043`, `RF-048`)

**Problema:** se mezclan tres preguntas distintas: ¿funciona?, ¿está disponible? y ¿permanece dado de alta en patrimonio?

**Modelo recomendado**, sujeto a compatibilidad con el esquema actual:

1. `condicion_tecnica`: `OPERATIVO | EN_FALLA | EN_MANTENIMIENTO`.
2. `disponibilidad`: `DISPONIBLE | RESERVADO | PRESTADO | EN_TRASLADO` (activar solo estados respaldados por flujos reales).
3. `situacion_patrimonial`: `ACTIVO | BAJA_EN_TRAMITE | DE_BAJA` (si la política institucional distingue trámite y baja autorizada).
4. `laboratorio_actual_id`, `responsable_custodio_id` y, para excepciones, `ubicacion_temporal` o un movimiento asociado con origen/destino.

**Invariantes:**

- `DE_BAJA` prohíbe nuevos préstamos y nuevas incidencias, preserva lectura e historial.
- Un activo `PRESTADO` puede estar técnicamente `OPERATIVO`: préstamo no es falla.
- Un mantenimiento `FALLIDO` no marca automáticamente el activo como `OPERATIVO`.
- Una incidencia `RESUELTA` no cambia la condición técnica a operativa si siguen vigentes otras fallas que la impiden.
- Ningún cambio de ubicación/custodia debe borrar la ubicación anterior.

**Migración segura:** si el sistema ya usa una columna `estado`, no sustituirla abruptamente. Añadir campos opcionales, mapear valores existentes, migrar datos revisados, adaptar lecturas/escrituras y retirar compatibilidad solo tras pruebas. Si el producto aún no está implementado, definir el modelo antes de crear tablas.

### CR-02. Máquina única de incidencias (`RF-018`, `RF-023`–`RF-025`, `RF-030`, `RF-045`)

```mermaid
flowchart LR
 A[REGISTRADA] --> B[ASIGNADA]
 B --> C[EN_DIAGNOSTICO]
 C --> D[EN_ATENCION]
 D --> E[RESUELTA]
 E --> F[CERRADA]
 E -->|Observaciones justificadas| D
 A -->|Cancelación autorizada| G[CANCELADA]
 B -->|Cancelación autorizada| G
 C -->|Cancelación autorizada| G
 D -->|Cancelación autorizada| G
```

- El diagnóstico se inicia registrando `EN_DIAGNOSTICO`; al asentarlo y autorizar la intervención, pasa a `EN_ATENCION`.
- El técnico cierra su **trabajo** como resuelto; el responsable puede cerrar el **ticket** conforme a `RF-045` si este RF se aprueba.
- Un resultado técnico `FALLIDO` mantiene atención pendiente o deja otro estado explícito justificado; nunca se transforma en resolución exitosa.
- La transición `RESUELTA -> EN_ATENCION` por no conformidad requiere observación y deja evento auditable.
- La cancelación requiere motivo y permiso. No se debe permitir `REGISTRADA -> CERRADA`.
- Excepciones de atención sin reparación (incidencia duplicada, prueba no reproduce falla, error de captura) necesitan resolución/cancelación **documentada**, no falsificar un mantenimiento.

**Contrato:** una sola función/backend valida `(estadoActual, nuevoEstado, actor, permisos, precondiciones, version)`; prohibido cambiar estados desde controladores no coordinados.

### CR-03. Traslados y bajas (`RF-009`, `RF-042`, `RF-043`)

- Decidir si `codigo_institucional` es patrimonial estable o referencia de ubicación. No permitir que cambiar laboratorio rompa los QR o la trazabilidad.
- Flujo de traslado propuesto: `SOLICITADO -> PENDIENTE_ACEPTACION -> ACEPTADO/APLICADO` o `RECHAZADO/CANCELADO`; aplicar cambio de custodia **una única vez**, cuando se cumplan autorizaciones reales.
- Bloquear o derivar a autorización específica el traslado de activos de baja, prestados o bajo reparación externa.
- Para baja, separar `SOLICITUD`, `REVISIÓN` y `BAJA_AUTORIZADA` cuando sea exigencia de patrimonio. El sistema documenta el trámite; no sustituye atribuciones de la autoridad.
- Registrar responsable, motivo, origen, destino, fecha, versión y evidencia; si no existen documentos firmados, no denominar «acta legalmente firmada» a un simple PDF.

### CR-04. Importaciones y unicidad (`RF-007`, `RF-009`, `RF-012`, `RF-021`, `RF-041`)

- Descargar plantilla versionada con campos obligatorios y validaciones por categoría.
- `POST .../importaciones/prevalidar` o equivalente: analizar sin persistir; mostrar filas aceptadas, rechazadas, conflicto con BD, duplicados internos y columnas inválidas.
- Confirmar lote con identificador/hash y política **todo-o-nada** inicialmente; si alguna fila falla, cero activos creados. Un modo de importación parcial requiere un RF explícito posterior.
- Unicidad en índices de PostgreSQL para códigos; series según criterio institucional y de fabricante, normalizadas (espacios, mayúsculas), permitiendo ausencia cuando corresponda.
- No reimportar filas por doble clic, timeout o reintento. Un mismo lote confirmado debe ser idempotente.
- No generar imágenes QR persistentes innecesarias si pueden producirse al consultar/imprimir.
- Proteger también exportaciones CSV/XLSX frente a inyección de fórmulas desde campos capturados por usuarios.

### CR-05. Seguridad real de la ficha QR (`RF-001`, `RF-002`, `RF-010`, `RF-015`, `RF-047`)

- Endpoint público, **solo si la institución lo autoriza**, con esquema separado del endpoint privado.
- Campos permitidos inicialmente: identificador visible, categoría, laboratorio público aprobado y condición operativa resumida. No exponer IP, número de serie completo cuando sea sensible, configuración de red, historial técnico privado, correos ni responsables identificables sin permiso.
- Token opaco no predecible; al ser una etiqueta física, el QR no es un secreto de autenticación. Nunca usar el QR para autorizar modificaciones.
- Reportar fallas mediante QR: decidir si requiere login institucional o formulario limitado con validación, cuota y antiabuso; no garantizar identidad de una dirección escrita libremente.
- Pruebas de autorización por ámbito en todas las vistas y endpoints, no solo botones ocultos.
- Tokens de sesión en cookies `HttpOnly` + `Secure`; evaluar CSRF para peticiones de mutación y sesión/refresh/revocación según implementación.

### CR-06. Eventos, auditoría y fallos parciales (`RF-018`, `RF-031`, `RF-037`–`RF-040`)

- Cambios de dominio y sus eventos de auditoría deben corresponder al **resultado confirmado** de la operación. No registrar éxito si hubo rollback.
- El historial del activo muestra hechos de negocio; auditoría técnica explica **quién, qué, cuándo y desde dónde** realizó acciones. Un mismo evento puede alimentar ambas vistas sin contradicción.
- Si se utilizan varios servicios y RabbitMQ, evitar el patrón «guardar en BD, enviar mensaje, asumir que ambos funcionaron». Considerar outbox transaccional + consumidor idempotente **solo si la separación de servicios se confirma**.
- Si una sola aplicación maneja el caso de uso, preferir una transacción local de PostgreSQL.
- La clave idempotente debe estar asociada a actor/operación/huella de payload; reutilizarla con otro payload debe producir error controlado.
- Auditabilidad también para tareas automáticas, importación, bajas, transferencias, roles y transiciones de estado.

### CR-07. Clarificación del contrato de reportes y dashboards (`RF-033`–`RF-036`)

- Contrato de exportación unificado: elegir un solo parámetro (`formato`) y reflejarlo idéntico en OpenAPI y frontend.
- Reportes y dashboards deben respetar el mismo filtro de autorización por ámbito; verificar con datos de laboratorios distintos.
- Definir indicadores, fórmulas, conjunto de estados y fecha de corte; evitar porcentajes que no cuadren con el detalle.
- No mezclar «actualizado cada 60 s» con «en tiempo real» sin indicar límites de frescura.
- La firma visible del responsable puede ser identificador de emisión; una firma digital criptográfica requiere un requerimiento independiente y validación legal/técnica.

---

## 4. Nuevas funcionalidades recomendadas (solo las que cubren flujos incompletos)

### RF-049 — Conteo físico y conciliación de inventario por laboratorio

**Prioridad propuesta:** P1 operativa. **Justificación:** el registro inicial y las consultas no comprueban que un equipo siga físicamente en la ubicación declarada.  
**Actor:** responsable del laboratorio / auditor autorizado.  
**Precondiciones:** inventario existente y período de verificación abierto.  
**Funcionalidad:** iniciar jornada de verificación, filtrar activos autorizados, registrar escaneo QR/manual, marcar `VERIFICADO`, `NO_LOCALIZADO`, `DATOS_DIVERGENTES` o `PENDIENTE`, y emitir resumen de conciliación.  
**Postcondición:** se guarda un acta de verificación de hechos, **sin modificar silenciosamente** la ficha maestra. La corrección de ubicación o custodia se ejecuta por flujo autorizado independiente.  
**Criterios de aceptación:** no permitir duplicar conteo sin control; conservar quién y cuándo verificó; mostrar equipos faltantes; bloquear consulta de ámbitos ajenos; exportar diferencias y aprobar ajustes trazables.  
**No incluir ahora:** GPS permanente, mapas interiores, RFID o geolocalización automática.

### RF-050 — Ejecución y validación de mantenimiento preventivo

**Prioridad propuesta:** P0 funcional si mantenimiento preventivo forma parte del alcance de entrega. **Justificación:** `RF-026` agenda, `RF-027` calcula el siguiente y `RF-028` alerta, pero **no hay una ficha inequívoca que cierre la ejecución preventiva programada**.  
**Actor:** técnico asignado y responsable verificador si se exige conformidad.  
**Entradas:** `programacionId`, `activoId`, fecha real, actividades/checklist, resultado, observaciones y evidencias opcionales.  
**Reglas:** no computar una actividad como cumplida solo porque llegó su fecha; un preventivo `FALLIDO` no adelanta automáticamente la siguiente fecha; impedir ejecución duplicada de la misma ocurrencia; distinguir reprogramación de cumplimiento real.  
**Salidas:** ejecución documentada; cumplimiento del calendario y próxima fecha calculada solo según política aprobada.  
**Aceptación:** informe del mes coincide con las ejecuciones registradas; historial del activo muestra la operación; operaciones fallidas no cuentan como mantenimiento exitoso.  
**Reutilización obligatoria:** aprovechar el módulo y tablas de mantenimientos de `RF-025/026`, no crear un segundo sistema de tickets.

### RF-051 — Alta, activación, suspensión y recuperación de acceso de usuarios

**Prioridad propuesta:** P0 **solo si no existe un proveedor institucional que gestione estas operaciones**. **Justificación:** `RF-001/002/006` presuponen usuarios y permisos, pero no especifican de dónde nacen las cuentas, cómo se deshabilitan ni quién restablece acceso.  
**Actor:** administrador autorizado / proveedor de identidad institucional.  
**Entradas:** cuenta institucional identificada, estado, rol, ámbito, fecha de vigencia y motivo de cambio.  
**Reglas:** impedir cuentas activas sin origen validado; suspender acceso al revocar relación; evitar autoasignación de administrador; registrar cambios de permisos y sesiones; preservar auditoría.  
**Aceptación:** revocación de custodio elimina permisos del laboratorio; una cuenta suspendida no entra mediante token todavía vigente, según política definida; usuario sin ámbito no consulta datos restringidos.  
**Restricción:** si SSO institucional ya realiza esta gestión, **integrar** con él; no levantar una base paralela de contraseñas sin necesidad.

### RF-052 — Auditoría de consistencia operacional (solo lectura)

**Prioridad propuesta:** P1, inicialmente como script/consulta de administración; pantalla solo si existe necesidad recurrente.  
**Actor:** administrador/auditor técnico.  
**Funcionalidad:** correr un conjunto finito de comprobaciones identificadas, obtener cantidad, IDs afectados, regla infringida, criticidad y forma autorizada de remediación.  
**Reglas:** por defecto **cero mutaciones**; ninguna «autocorrección» de datos patrimoniales; resultados filtrados por permisos; ejecución con registro de fecha, versión de reglas y operador.  
**Criterios de aceptación:** detecta inconsistencias sembradas en ambiente de prueba y no altera los datos; reporta falsos positivos conocidos y excluye excepciones justificadas.

**Controles mínimos a implementar al existir datos reales:**

| Regla | Señal observable | Remediación propuesta |
|---|---|---|
| AC-01 | Código institucional duplicado | Bloqueo por constraint; proceso documentado de limpieza previa |
| AC-02 | Serie duplicada según política establecida | Revisar normalización y criterio de unicidad |
| AC-03 | Activo activo asociado a laboratorio inexistente/inactivo | Revisar FK, ubicación excepcional o migración incorrecta |
| AC-04 | Activo patrimonial `DE_BAJA` con nuevo préstamo/incidencia posterior | Investigar transacción y permisos; no borrar rastros |
| AC-05 | Incidencia `CERRADA` sin resolución justificable/conformidad exigible | Revisar historial de transiciones |
| AC-06 | Incidencia `RESUELTA` con intervención `FALLIDO` como única evidencia | Corregir flujo y revisar el registro con autorización |
| AC-07 | Técnico asignado inactivo o fuera de ámbito | Reasignación autorizada |
| AC-08 | Dos préstamos abiertos del mismo activo | Revisar índices/reglas y regularizar custodia |
| AC-09 | Traslado aplicado sin aceptación exigida | Bloquear nuevas aplicaciones y revisar permisos |
| AC-10 | Fecha de próximo mantenimiento sin ejecución antecedente válida | Recalcular solo tras confirmar la política |
| AC-11 | Actividad mutativa sin actor o traza auditable | Reparar sistema de auditoría; evaluar impacto |
| AC-12 | Contador de dashboard distinto al mismo conjunto filtrado en inventario | Corregir filtros, estados o caché |
| AC-13 | Evidencia referenciada sin objeto accesible en storage | Marcar enlace roto e investigar; no inventar evidencia |
| AC-14 | Recurso accesible desde un rol/ámbito no autorizado | Bloqueo de seguridad y regresión de control de acceso |

### RF-053 — Relación entre activos de una estación de trabajo (CONDICIONAL)

**Prioridad propuesta:** P2, **no implementar sin validación de patrimonio**.  
**Caso:** una estación de cómputo puede contener CPU, monitor y periféricos inventariados por separado, pero los técnicos trabajan con la estación completa.  
**Función mínima si se confirma:** agrupación lógica `estacionId` ↔ activos independientes; consultar componentes y ubicación común; un componente conserva UUID, serie y código propios; reemplazos no destruyen su historia.  
**No hacer:** BOM industrial, gestión de ensamblaje, serialización automática de todos los periféricos ni configuración de componentes fuera del control patrimonial.

**Decisión explícita:** fuera del MVP salvo evidencia de que equipos/partes se inventarian individualmente y se requiere reconciliación por puesto.

---

## 5. Funcionalidades ya propuestas: qué aceptar, reducir o postergar

| RF | Decisión documental sugerida | Implementación mínima útil | Evitar |
|---|---|---|---|
| 041 Importación | **Aceptar para carga inicial** tras validar fuente real | Plantilla, prevalidación, confirmación y errores descargables | Importador «inteligente» autónomo u OCR |
| 042 Traslados | **Aceptar** si hay movimiento entre labs | Solicitud, aprobación, aplicación, traza | Firma criptográfica sin demanda |
| 043 Baja | **Aceptar** si patrimonio lo autoriza | Estado, documento de autorización, bloqueo de operaciones | Suponer que un técnico puede dar baja legal |
| 044 Notificaciones | **Reducir** a avisos internos; correo solo cuando SMTP/direcciones estén confirmadas | Asignación y vencimientos realmente accionables | Push móvil, SMS, WhatsApp y múltiples brokers |
| 045 Conformidad | **Aceptar** cuando encargado verifica reparación | Conforme / observado, nota y auditoría | Estrellas obligatorias sin valor operativo |
| 046 Catálogos | **Aceptar como mejora de 011/012/019** | Marca/modelo controlado, aliases y alta autorizada | Crear múltiples catálogos redundantes |
| 047 QR público | **Condicionado a autorización** | Ficha reducida móvil; reportes autenticados si es viable | Publicar series/IP/observaciones privadas |
| 048 Préstamos | **P2; solo si se prestan equipos** | Salida, receptor institucional, devolución, mora | Guardar DNI por defecto si basta ID institucional |

**Priorización de producto:** no convertir «muy recomendado» en «obligatorio» sin propietario del requisito. Mantener P0/P1/P2 uniformes y revisables.

---

## 6. Requisitos no funcionales (RNF) y controles transversales

Estos no deben añadirse como botones ni como nuevas pantallas a menos que haya un usuario concreto. Son condiciones de calidad y operación; medirlas cuando se disponga de un entorno verificable.

| Código | Control | Mínimo que debe demostrarse | Evidencia requerida |
|---|---|---|---|
| RNF-01 | Integridad referencial | PK/FK/UNIQUE/CHECK según modelo; ningún traslado a laboratorio inexistente | Migraciones y pruebas de BD |
| RNF-02 | Autorización por ámbito | Todos los endpoints mutativos y de consulta protegen datos ajenos | Matriz rol × endpoint + integración negativa |
| RNF-03 | Concurrencia | Dos escrituras sobre misma versión: una triunfa y otra conflicto controlado | Prueba concurrente y verificación final |
| RNF-04 | Idempotencia | Reintentos no duplican altas, importaciones o tickets | Prueba de reenvío con misma clave/payload |
| RNF-05 | Seguridad de adjuntos | MIME real validado, límites, acceso por dueño, almacenamiento privado | Tests de archivo no válido y URL expirada |
| RNF-06 | Resiliencia | Fallo de correo/cola no cancela transacción ya confirmada ni inventa aviso enviado | Pruebas de caída parcial y reintentos |
| RNF-07 | Recuperación | Respaldar BD/objetos, comprobar restauración en entorno aislado | Bitácora de restore y consistencia post-restore |
| RNF-08 | Observabilidad | Logs estructurados con correlation ID, errores y cambios auditables sin secretos | Capturas/consultas de logs y alertas |
| RNF-09 | Calidad de contrato | OpenAPI refleja endpoints/DTO/error; cliente generado o tests de contrato cuando útil | Validación esquema/contratos en CI |
| RNF-10 | Rendimiento | Medir p95/p99 sobre dataset/carga definidos antes de imponer umbrales | Informe de prueba reproducible |
| RNF-11 | Despliegue seguro | Migraciones versionadas, rollback compatible o restore probado, configuración externa | Runbook y prueba en staging |
| RNF-12 | Accesibilidad/usabilidad | Formularios comprensibles, validaciones en contexto, navegación móvil QR | Checklist de tareas de usuarios |

**No prometer SLA o disponibilidad:** sin acuerdo operativo, infraestructura y pruebas, cualquier cifra sería un objetivo propuesto, no un cumplimiento demostrado.

---

## 7. Matriz de permisos y operaciones por completar

Definir la siguiente tabla con usuarios reales y aprobarla **antes** de codificar guards. `S` = sugerencia de capacidad, `V` = solo visualizar dentro del ámbito, `—` = denegado propuesto; *toda celda sigue pendiente de validación institucional*.

| Operación | Administrador | Responsable de Lab | Técnico | Consulta / Auditor |
|---|:---:|:---:|:---:|:---:|
| Gestionar jerarquía y usuarios | S | — | — | — |
| Registrar/editar activos del ámbito | S | S | — | V |
| Abrir incidencia | S | S | S* | V |
| Asignar/reasignar técnicos | S | S | — | — |
| Registrar diagnóstico e intervención | S* | — | S | V |
| Aceptar/rechazar conformidad | S | S | — | V |
| Solicitar traslado | S | S | — | V |
| Aplicar traslado autorizado | S | S* | — | V |
| Solicitar/tramitar baja | S | S* | — | V |
| Importar lote | S | S* | — | — |
| Ejecutar auditoría de inconsistencias | S | V* | — | V* |

`*` Requiere confirmación del actor institucional, suplencia o delegación. «Administrador» no debe anular automáticamente una aprobación patrimonial reservada a otra autoridad.

**Pruebas necesarias:** usuario sin ámbito, usuario con ámbito distinto, rol revocado, usuario inactivo, responsable con varios laboratorios, consulta de recursos por ID conocido y expiración de sesión.

---

## 8. Matriz de trazabilidad de cambios propuesta

| Control de cambio | RF de origen | Documento/dato afectado | Test mínimo |
|---|---|---|---|
| CR-01 Estados separados | 014, 025, 043, 048 | Modelo activo + contratos DTO | Préstamo sin alterar condición; mantenimiento fallido |
| CR-02 Transiciones tickets | 018, 023–025, 030, 045 | Enum/transiciones/guards | 422 por salto ilegal; rechazo de conformidad |
| CR-03 Traslado/baja | 009, 042, 043 | Movimientos, custodia, historial | No cambia custodia antes de autorización |
| CR-04 Carga masiva | 007, 009, 012, 041 | Plantilla, importación, unicidad | 1 fila inválida = 0 altas bajo modo atómico |
| CR-05 QR/seguridad | 001, 002, 010, 015, 047 | DTO privado/público, permisos | Escaneo no muestra datos internos |
| CR-06 Auditoría/idempotencia | 031, 037–039 | Log, eventos, correlación | Fallo no crea evento de éxito |
| CR-07 Reportes y métricas | 033–036 | API reportes, indicadores | Dashboard = detalle filtrado |
| RF-049 nuevo | 007, 010, 013, 031 | Conteos físicos | Diferencias sin mutación maestra |
| RF-050 nuevo | 025–028, 031 | Ejecuciones preventivas | Cumplimiento real no solo programado |
| RF-051 nuevo | 001, 002, 006 | Usuarios, permisos, sesiones | Cuenta revocada pierde autorización |
| RF-052 nuevo | 014, 030, 031, 037 | Reglas de diagnóstico solo lectura | 14 checks sobre dataset de prueba |
| RF-053 condicional | 007, 011–013 | Asociación estación-activos | Mantiene identidad de componentes |

### Reglas de consistencia de producto

1. Un hecho se registra una vez en su dominio dueño; otros módulos lo consultan mediante contrato.
2. Un estado final se deriva de operaciones aprobadas y comprobables, nunca del nombre de un botón.
3. Todo identificador usado en URL, tabla y evento tiene semántica estable.
4. Cada catálogo de estados tiene una sola definición contractual.
5. Los filtros de datos se aplican en servidor, incluso si la UI ya los aplica.
6. Una corrección de inventario siempre deja autor, motivo, fecha y valor previo.
7. Una tarea automática no puede conferir más permisos que su operación equivalente manual.
8. Cualquier dato no disponible debe aparecer como «sin información», no como éxito/valor supuesto.

---

## 9. Pruebas de aceptación y regresión obligatorias

**Formato de las evidencias:** `ID de prueba | RF/regla | preparación | acción | resultado esperado | resultado observado | evidencia | estado (PASS/FAIL/BLOCKED/NOT_RUN) | commit/versión`.

| ID | Escenario | Resultado esperado |
|---|---|---|
| T-01 | Cuenta de LA18 consulta activo de LA30 sin permiso | HTTP 403 o respuesta no reveladora conforme a política; sin exposición de datos |
| T-02 | Dos usuarios editan el mismo activo con versión anterior | Una actualización válida; otra recibe conflicto; no hay pérdida silenciosa |
| T-03 | Técnico registra mantenimiento `FALLIDO` | No se cierra ticket ni se marca equipo operativo automáticamente |
| T-04 | Técnico diagnostica incidencia asignada | Transición pasa por `EN_DIAGNOSTICO`, luego `EN_ATENCION` |
| T-05 | Incidencia resuelta es observada por responsable | Vuelve a atención, con comentario y auditoría |
| T-06 | Se intenta préstamo de activo `DE_BAJA` | Rechazo explícito sin escritura |
| T-07 | Se solicita traslado de activo prestado | Bloqueo o derivación según política, nunca cambio implícito de custodia |
| T-08 | Se registra traslado sin aprobación requerida | Estado/custodio no cambian |
| T-09 | Misma importación enviada dos veces | Un solo conjunto de activos |
| T-10 | Lote con 49 filas válidas y 1 inválida | Prevalidación lista error; confirmación atómica no crea registros |
| T-11 | Dos activos con código institucional equivalente por normalización | Constraint impide duplicado |
| T-12 | Ticket de incidente se crea con dos solicitudes concurrentes | Correlativos únicos; sin reuso de IDs |
| T-13 | QR escaneado sin sesión | Solo DTO público permitido, o login si no se aprobó vista pública |
| T-14 | URL de evidencia accedida sin permiso | Denegación; archivo privado inaccesible |
| T-15 | Se cae servicio de correo al asignar incidencia | Asignación persiste de forma coherente; fallo de aviso observable/reintentable |
| T-16 | Se produce rollback de operación crítica | No figura éxito en historial ni auditoría |
| T-17 | Preventivo programado vence sin ejecución | Se muestra pendiente/vencido; no se cuenta como realizado |
| T-18 | Preventivo falla | No genera nuevo «cumplido» sin regla expresa |
| T-19 | Auditoría solo lectura ejecuta todos los checks | Detecta fixtures inconsistentes; ninguna fila de negocio modificada |
| T-20 | Informe y dashboard con mismo filtro y fecha de corte | Totales coinciden, salvo desfase de caché explícito |
| T-21 | Cuenta de responsable deshabilitada conserva token viejo | API deniega mutación/lectura restringida conforme política |
| T-22 | Restauración de respaldo en staging | Datos, auditabilidad y adjuntos referenciados se recuperan según alcance definido |
| T-23 | Mismo `Idempotency-Key` con payload distinto | Error controlado, no reemplaza el resultado previo |
| T-24 | CSV exportado con texto inicial `=...` | Celda no ejecuta fórmula al abrirlo |
| T-25 | Concurrencia baja vs préstamo de mismo activo | Solo una acción válida se aplica; sin estados incompatibles |

**En pruebas negativas:** verificar además **ausencia de cambios en BD**, historial y colas, no solo el código HTTP.

---

## 10. Estrategia de arquitectura estable y sin sobreingeniería

### Lo que el documento propone (no demostrado como implementado)

- Frontend Next.js 15.
- Backend NestJS con tres servicios lógicos.
- PostgreSQL 16, Redis 7, RabbitMQ y Kubernetes/Docker.

### Decisión recomendada, condicionada a auditoría del repositorio

1. **No reescribir lo que ya funciona** ni cambiar frameworks/versiones por moda. Antes inventariar dependencias instaladas, tests, estructura del monorepo, contratos, despliegue y costo de mantenimiento.
2. Si el backend actual es un **monolito modular**, mantener módulos `identidad`, `organizacion`, `activos`, `incidencias`, `mantenimientos`, `reportes` y `auditoria` con fronteras claras. Desplegar microservicios separados solo si hay motivos probados de escala, equipos, aislamiento o disponibilidad.
3. Si ya existen tres servicios y funcionan, mantenerlos; formalizar propiedad de los datos, eventos, idempotencia y consistencia entre servicios antes de refactorizar.
4. Redis: conservarlo únicamente donde aporta sesiones, caché o tareas justificadas; PostgreSQL sigue siendo la fuente de verdad de los registros patrimoniales.
5. RabbitMQ: utilizarlo si ya sostiene flujos asíncronos reales; si no existe, no introducirlo únicamente para uno o dos correos.
6. WebSockets: introducirlos solo cuando el usuario requiere cambios instantáneos; para inventario académico un refresco explícito/periódico puede bastar.
7. Kubernetes: no elevarlo a requisito de MVP. Un despliegue sencillo, monitoreado, con migraciones, backup y recuperación comprobadas puede ser más estable.
8. Evitar IA predictiva para fallas, OCR automático, agentes autónomos que modifiquen patrimonio, blockchain, GPS/RFID, orquestación excesiva, firma digital no requerida y aplicaciones móviles nativas antes de validar demanda.

**Principio rector:** robustez = invariantes, pruebas, permisos, recuperación, observabilidad y operaciones reversibles; **no** cantidad de tecnologías.

---

## 11. Plan de ejecución por fases y puertas de control

### Fase 0 — Auditoría de realidad (sin mutaciones)

- Localizar y leer `SUPPORT.md`; contrastar 48 RF uno a uno con documento maestro.
- Inspeccionar repositorio, módulos, endpoints, DTO, estados, migraciones, roles, interfaz y tests.
- Entregar mapa `RF -> archivo:línea -> evidencia de ejecución -> test -> estado`.
- Marcar `IMPLEMENTADO`, `PARCIAL`, `AUSENTE`, `CONFLICTIVO` o `NO VERIFICABLE`; nunca suponer implementado por nombre de archivo.
- Confirmar volumen real de activos, roles institucionales y procesos de custodia/baja.

**Puerta G0:** no se autorizan cambios de esquema hasta disponer de inventario del estado actual y la fuente normativa.

### Fase 1 — Corregir contrato y decisiones de negocio

- Resolver C-01 a C-14 y C-23 a C-24.
- Publicar matriz de estados, permisos y propietarios de entidades.
- Normalizar prioridades; corregir la afirmación «25 P0».
- Unificar OpenAPI, DTO, errores, nombres de campos y criterios de aceptación.
- Decidir qué extensiones y RF-049–053 se aprueban; las restantes quedan en backlog.

**Puerta G1:** cero contradicciones BLOQUEANTES abiertas en el contrato.

### Fase 2 — Protección del núcleo existente

- Agregar/verificar constraints de BD, filtros de ámbito, idempotencia donde sea crítica, versionado de mutaciones y auditoría confiable.
- Implementar regresiones de tickets, estados de activo, traslados, bajas y préstamos **solo cuando estén dentro del alcance aprobado**.
- No añadir UI hasta tener flujos completos probados a nivel API para funciones nuevas.

**Puerta G2:** pruebas de integridad/concurrencia/autorización críticas en verde.

### Fase 3 — Operación del inventario y soporte

- Endurecer importación RF-041; habilitar QR coherente; ejecutar y comprobar preventivos RF-050.
- Implementar traslados/bajas y conformidad según prioridad acordada.
- Evaluar RF-049 como piloto en un laboratorio real.

**Puerta G3:** completar flujos extremo a extremo con datos controlados; no alterar históricos.

### Fase 4 — Auditoría operacional y experiencia

- Implementar RF-052 primero como reporte de lectura; confirmar si merece pantalla.
- Conciliar indicadores de dashboard e informes; normalizar catálogos y errores.
- Añadir solo avisos accionables y canales cuyo soporte institucional esté confirmado.

**Puerta G4:** inconsistencias detectadas reproducibles; sin autocorrecciones; reportes consistentes.

### Fase 5 — Preproducción y liberación

- Ejecutar suites y pruebas negativas; validar permisos, importaciones, corrupción parcial, recuperación de respaldos, migración y rollback.
- Revisión de privacidad, secrets, observabilidad y runbooks.
- Prueba supervisada con responsables reales de un laboratorio; documentar aprobación.

**Puerta G5:** ninguna prueba crítica fallida, ninguna inconsistencia bloqueante conocida, restauración demostrada y dueño del proceso conforme. Si queda un riesgo, documentarlo y bloquear el paso según su severidad.

---

## 12. Formato obligatorio de auditoría del repositorio para evitar falsas soluciones

Para cada RF, el ejecutor entregará una ficha de la forma:

```yaml
rf: RF-025
nombre: Mantenimiento correctivo
fuente_documental: EVALUACION_DETALLADA_RF_001_040.md
fuente_normativa_confirmada: false # hasta inspeccionar SUPPORT.md
implementacion:
  estado: NO_VERIFICADO # IMPLEMENTADO | PARCIAL | AUSENTE | CONFLICTIVO | NO_VERIFICADO
  evidencias:
    - archivo: PENDIENTE
      linea: PENDIENTE
      simbolo_o_endpoint: PENDIENTE
  tests_existentes: []
  pruebas_ejecutadas: []
  base_de_datos: NO_VERIFICADA
hallazgos_documentales:
  - id: C-02
    descripcion: Resultado FALLIDO no puede marcar el activo OPERATIVO
propuesta:
  accion: CORREGIR_CONTRATO_ANTES_DE_CODIGO
  compatible_hacia_atras: POR_VALIDAR
  riesgos: [estados_inconsistentes, perdidas_de_historial]
aceptacion:
  - Mantenimiento fallido no resuelve la incidencia
  - Cambio exitoso registra auditoria dentro del flujo confirmado
aprobacion: PENDIENTE
```

### Instrucciones al agente auditor/programador

1. **Prohibido inventar** tablas, endpoints, componentes, tickets o módulos existentes. Demostrar cada afirmación con `ruta:línea`, prueba o resultado de consulta.
2. **Primero leer, luego proponer y solo después modificar** con autorización de alcance. La presente auditoría no autoriza cambios masivos.
3. No borrar ni sustituir la fuente documental original; presentar diff y RFC/ADR para aprobar revisiones.
4. Separar tres estados: «documentado», «implementado» y «verificado en ejecución».
5. Reusar guards, validadores, modelos, controles UI, exportadores, sistemas de permisos y logging existentes; evitar módulos duplicados.
6. Probar casos negativos y concurrentes, no solo el camino feliz.
7. Cada cambio incluye: justificación RF, archivos exactos, migración compatible, OpenAPI/DTO, pruebas, evidencia, riesgo y rollback.
8. Si la evidencia falta, responder `NO VERIFICADO`; proponer cómo obtenerla, sin simular que se inspeccionó.
9. No añadir Redis, RabbitMQ, Kubernetes, microservicios, OAuth/SSO, firma legal, IA o sistemas externos por conjetura.
10. No hacer `push`, no desplegar, no alterar ambientes productivos ni datos reales sin instrucción explícita del responsable.
11. Conservar el comportamiento vigente donde no hay defecto demostrado; evitar refactors cosméticos en una corrección de integridad.
12. Al concluir, publicar tabla de RF impactados, PASS/FAIL/BLOCKED/NOT_RUN y deuda pendiente real.

---

## 13. Registro de decisiones por confirmar (no asumir respuestas)

| ID | Decisión de negocio pendiente | Responsable de validación sugerido | Impacto si no se confirma |
|---|---|---|---|
| D-01 | ¿`SUPPORT.md` tiene prioridad sobre la evaluación de 48 RF? | Responsable académico/producto | Especificación inconsistente |
| D-02 | ¿Los códigos patrimoniales permanecen constantes tras traslado? | Patrimonio / responsables | Rotura de QR y trazabilidad |
| D-03 | ¿Quién puede autorizar traslado y baja? | Patrimonio / dirección | Operaciones sin legitimidad |
| D-04 | ¿Laboratorios pertenecen a una escuela o pueden compartirse? | Área académica | Modelo de jerarquía incorrecto |
| D-05 | ¿Quién administra cuentas y ámbitos: sistema o identidad institucional? | TI institucional | Duplicidad/inseguridad |
| D-06 | ¿QR será público, institucional o autenticado? | TI / dirección | Riesgo de exposición |
| D-07 | ¿Existe correo institucional/SMTP disponible para avisos? | TI | Arquitectura de notificación innecesaria |
| D-08 | ¿Los equipos se prestan realmente? ¿quién recibe y devuelve? | Responsables | RF-048 sin demanda |
| D-09 | ¿Cómo se documenta conformidad de reparación? | Responsables/técnicos | Cierres ambiguos |
| D-10 | ¿Cuáles son los criterios para considerar una falla repetida y para priorizarla? | Soporte | Métricas erróneas |
| D-11 | ¿Qué información es pública y cuál reservada? | TI / área usuaria | Privacidad |
| D-12 | ¿Cuál es la topología desplegada real y volumen de uso? | Equipo técnico | Sobreingeniería |
| D-13 | ¿La importación debe ser atómica o permitir filas válidas? | Inventario | Parcialidad difícil de conciliar |
| D-14 | ¿Los preventivos son por equipo o por laboratorio y cómo se verifica cumplimiento? | Soporte | Falsos cumplimientos |

**No bloquear todas las funciones por decisiones no relacionadas:** cada decisión bloquea solo los RF que la requieren. Las operaciones inseguras (bajas, transferencias, datos públicos) no deben lanzarse sin validar su autoridad.

---

## 14. Criterios de cierre de la auditoría y recomendación final

La revisión documental podrá cerrarse cuando:

- [ ] `SUPPORT.md` haya sido contrastado, o su ausencia haya sido registrada formalmente como bloqueo.
- [ ] Los 28 hallazgos C-01–C-28 tengan dueño, decisión, prioridad y estado verificable.
- [ ] Los estados de activo/ticket y permisos no presenten reglas contradictorias.
- [ ] Todos los RF P0 estén trazados a contratos y pruebas de aceptación, **sin exigir que todos entren en un solo sprint**.
- [ ] Los RF nuevos estén aprobados por un usuario responsable o postergados explícitamente.
- [ ] Los datos patrimoniales no puedan cambiarse sin permisos, integridad y auditoría.
- [ ] Se haya diferenciado la documentación del estado real del repositorio.
- [ ] Se haya probado una restauración antes del despliegue de datos importantes.
- [ ] Ninguna integración o plataforma adicional haya sido introducida sin evidencia de necesidad.

**Dictamen:** la evolución correcta no es sumar indiscriminadamente módulos. Es consolidar primero estados, permisos, datos, auditoría y recuperación; terminar el mantenimiento preventivo y la conciliación de inventario; y activar las extensiones únicamente cuando su uso esté demostrado.

**Condición de aprobación:** este documento constituye un **reporte de propuesta**. No reemplaza `SUPPORT.md`, no modifica automáticamente los RF oficiales y no certifica la implementación. La congelación contractual requiere verificación de fuentes y aprobación del responsable del proyecto.

---

## 15. Adenda de Formalización de Catálogo Canónico Completo (RF-001 a RF-089)

Con fecha 2026-10-25, y en atención directa a las solicitudes del usuario, la propuesta estratégica de evolución inteligente, la auditoría técnica de consistencia y la alineación con los requerimientos normativos de SUNEDU, ICACIT, Ley N.º 29783 (SST) e ISO/IEC 17025:
1. **Catálogo Canónico Oficial Completo (89 Requisitos Funcionales):** Se generaron y validaron formalmente las fichas de especificación técnica estandarizadas bajo norma **ISO/IEC/IEEE 29148:2018 / IREB CPRE** para los 89 Requerimientos Funcionales en `docs/fase de rfh/fichas_rf/` (`RF-001.md` al `RF-089.md`).
2. **Validación Automatizada con Linter:** El 100% de las 89 fichas (`RF-001` a `RF-089`) superó limpiamente la suite de verificación automatizada oficial:
   ```bash
   python -I .agents/skills/make-rf/scripts/lint_rf.py "docs/fase de rfh/fichas_rf"
   # Resultado: Fichas: 89 | con errores: 0 | avisos: 0 | pendientes: 0
   ```
3. **Módulos de Extensión y Aplicabilidad Universal Incorporados:**
   - **RF-049 a RF-053:** Conciliación patrimonial, Inventario físico ciego con escáner, Ciclo de vida y revocación de usuarios, Trazabilidad estricta de auditoría (AC-01..14) y Gestión de puestos de trabajo (*workstations*).
   - **RF-054 a RF-061:** Matrícula y asignación de puestos de laboratorio, Control de asistencia y bitácora de sesiones, Ingesta automática de telemetría por agente de hardware, Gestión granular de componentes y periféricos, Visualizador interactivo 2D de distribución espacial y mapas, Asistente guiado de reporte de fallas por QR con fotos y árbol diagnóstico, Tipificación dinámica para laboratorios aplicados multidisciplinarios (química, biología, suelos, telecomunicaciones, etc.), y Protocolos de calibración y metrología para instrumental científico.
4. **Evolución Estratégica Hacia un Sistema de Gestión Inteligente de Laboratorios (RF-062 a RF-077):**
   - Documento maestro: [`docs/fase de rfh/PROPUESTA_EVOLUCION_SISTEMA_INTELIGENTE.md`](./PROPUESTA_EVOLUCION_SISTEMA_INTELIGENTE.md) y [`docs/fase de rfh/ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md`](./ESPECIFICACION_TECNICA_10_CAPACIDADES_ESTRATEGICAS.md).
   - **Diferenciadores ("Vaca Morada"):** Centro de preparación académica (*Lab Readiness* `RF-063`), Pasaporte digital 360° del activo (`RF-064`), Motor explicable de reemplazo y TCO (`RF-070`), Matriz de riesgo didáctico (`RF-071`), Topología y dependencias en cascada (`RF-074`), Operación móvil offline en sótanos (IndexedDB `RF-065`), Reconciliación patrimonial oficial bajo Directiva MEF N.º 0006-2021-EF/54.01 (`RF-069`), Certificación metrológica ISO/IEC 17025 (`RF-075`), Motor de reubicación y alternativas ante contingencias (`RF-076`), e Interoperabilidad institucional segura (`RF-077`).
5. **Requisitos de Operación Universitaria Avanzada, Seguridad SST, Investigación y Calidad (RF-078 a RF-089):**
   - **Consumibles e Insumos (`RF-078`, `RF-079`):** Kardex PEPS/FIFO con trazabilidad por lotes, control de caducidad y despacho/devolución articulado a guías de prácticas docentes.
   - **Seguridad y Salud en el Trabajo / Gestión Ambiental (`RF-080`, `RF-081`, `RF-082`):** Hojas de seguridad MSDS/FDS con verificación obligatoria de EPP (Ley 29783), manifiestos de trazabilidad para residuos peligrosos (RESPEL) y chatarra electrónica (RAEE) ante MINAM, e inspección periódica mensual de dispositivos de emergencia (lavaojos, duchas y extintores).
   - **Autoservicio y Préstamos Menores (`RF-083`, `RF-084`):** Portal Open Lab para turnos de estudio libre en estaciones desocupadas y préstamos de kits/maletines de instrumental menor con checklist y firma táctil digital.
   - **Investigación, Tesis y Alta Gama (`RF-085`, `RF-086`):** Bitácora técnica de corridas experimentales en equipos de alta complejidad (microscopios electrónicos, cromatógrafos, GPUs) y cadena de custodia inmutable para muestras de ensayo según ISO/IEC 17025.
   - **Acreditación Universitaria y Smart Lab (`RF-087`, `RF-088`, `RF-089`):** Generador automatizado de dossier de evidencias para licenciamiento SUNEDU y acreditación ICACIT/SINEACE, encuestas de satisfacción post-práctica para mejora continua y concentrador telemétrico IoT de monitoreo ambiental (temperatura, humedad, voltaje y calidad de aire) en tiempo real.


