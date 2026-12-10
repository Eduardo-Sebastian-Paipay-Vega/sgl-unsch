# Modelos de estado canónicos — SGL-UNSCH

**Identificador:** SGL-UNSCH-REQ-ME-001
**Versión:** 1.1.0 (propuesta para la línea base `rf-baseline-v1.0`)
**Fecha:** 24 de noviembre de 2026 (1.0.0: 22-nov-2026)
**Tarea del plan:** F1-01 y F1-02 (`docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md`)
**Conflictos que cierra:** C-01, C-02, C-03 y C-05 (`docs/fase de rfh/REPORTE_AUDITORIA_CONSISTENCIA_RF.md`)
**Estado:** PROPUESTA — pendiente de validación con el área usuaria (tarea F1-05) y del acta de línea base (F1-11)

Este documento es la **fuente única** de los estados del activo, de la incidencia y de la solicitud de traslado. Si una ficha RF contradice este documento, prevalece este documento y la ficha debe corregirse por control de cambios.

---

## 1. Activo: tres ejes independientes

Un activo tiene tres estados que se guardan en columnas separadas. Cada eje responde a una pregunta distinta y cambiar uno no modifica los otros dos, salvo las reglas indicadas en 1.4.

| Eje | Pregunta | Valores (MVP) | Valor inicial |
|---|---|---|---|
| `condicion_tecnica` | ¿Funciona? | `OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO` | `OPERATIVO` |
| `disponibilidad` | ¿Se puede usar o mover ahora? | `DISPONIBLE`, `PRESTADO`, `EN_TRASLADO` | `DISPONIBLE` |
| `situacion_patrimonial` | ¿Sigue dado de alta? | `ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA` | `ACTIVO` |

Además: `laboratorio_actual_id`, `responsable_custodio_id` y `version` (concurrencia optimista, RF-039). Ningún cambio de ubicación o custodia borra la anterior: se conserva en el historial (RF-031).

**`RESERVADO` queda fuera del MVP.** Ningún RF define un flujo de reserva que lo active o lo libere; un valor sin flujo produce activos bloqueados sin causa. Se reincorporará solo cuando un RF de reservas lo respalde (Release 2).

### 1.1 Transiciones de `condicion_tecnica`

| Desde | Hacia | Disparador | RF |
|---|---|---|---|
| `OPERATIVO` | `EN_FALLA` | Registro de cualquier incidencia (RN-INC-05) o devolución de préstamo con daños | RF-018, RF-048 |
| `EN_FALLA` | `OPERATIVO` | Mantenimiento correctivo `EXITOSO` **y** sin otras incidencias abiertas de prioridad `ALTA`/`CRITICA` | RF-025, RF-014 |
| `OPERATIVO` | `EN_FALLA` | Reapertura por disconformidad del responsable | RF-045 |
| `OPERATIVO` | `EN_MANTENIMIENTO` | El técnico asignado inicia un preventivo (solo desde `OPERATIVO`, RN-MAN-07) | RF-050 |
| `EN_MANTENIMIENTO` | `OPERATIVO` | Registro del resultado del preventivo, `EXITOSO` o `FALLIDO` | RF-050 |
| `EN_MANTENIMIENTO` | `EN_FALLA` | El técnico registra una incidencia durante el preventivo (RN-INC-05) | RF-018 |

`EN_MANTENIMIENTO` es exclusivo del mantenimiento **preventivo** (decisión P-05, provisional): la orden es de un solo activo (RN-MNT-30) y la condición dura lo que dura la intervención. El flujo correctivo usa solo `EN_FALLA` y `OPERATIVO`.

### 1.2 Transiciones de `disponibilidad`

| Desde | Hacia | Disparador | RF |
|---|---|---|---|
| `DISPONIBLE` | `PRESTADO` | Registro de préstamo (exige `OPERATIVO`) | RF-048 |
| `PRESTADO` | `DISPONIBLE` | Devolución registrada | RF-048 |
| `DISPONIBLE` | `EN_TRASLADO` | Creación de solicitud de traslado | RF-042 |
| `EN_TRASLADO` | `DISPONIBLE` | Traslado aplicado, rechazado o cancelado | RF-042 |

### 1.3 Transiciones de `situacion_patrimonial`

| Desde | Hacia | Disparador | RF |
|---|---|---|---|
| `ACTIVO` | `BAJA_EN_TRAMITE` | Solicitud de baja | RF-043 |
| `BAJA_EN_TRAMITE` | `DE_BAJA` | Resolución de autoridad con dictamen técnico previo | RF-043 |
| `BAJA_EN_TRAMITE` | `ACTIVO` | Solicitud de baja denegada o desistida | RF-043 |

`DE_BAJA` es terminal.

### 1.4 Invariantes del activo

| ID | Invariante |
|---|---|
| INV-ACT-01 | `DE_BAJA` prohíbe préstamos, traslados y nuevas incidencias; conserva lectura e historial. |
| INV-ACT-02 | `PRESTADO` no altera `condicion_tecnica`: un préstamo no es una falla. |
| INV-ACT-03 | Un mantenimiento `FALLIDO` nunca pone el activo en `OPERATIVO`. |
| INV-ACT-04 | El activo vuelve a `OPERATIVO` solo si no le quedan otras incidencias abiertas (no `RESUELTA`, `CERRADA` ni `CANCELADA`) con prioridad `ALTA` o `CRITICA` según RF-022. Las de prioridad `BAJA` o `MEDIA` no lo impiden. |
| INV-ACT-05 | Resolver una incidencia no cambia `disponibilidad` ni `situacion_patrimonial`. |
| INV-ACT-06 | Solo se presta o se traslada un activo con `disponibilidad = DISPONIBLE`; un traslado exige además que el activo no tenga incidencias en `EN_ATENCION` (reparación en curso). |
| INV-ACT-07 | Todo cambio en cualquiera de los tres ejes incrementa `version` y deja un evento inmutable con actor, fecha, valores previos y motivo. |

---

## 2. Incidencia: máquina de estados única

```mermaid
stateDiagram-v2
  [*] --> REGISTRADA
  REGISTRADA --> ASIGNADA: asignar técnico (RF-023)
  ASIGNADA --> EN_DIAGNOSTICO: iniciar diagnóstico (RF-024)
  EN_DIAGNOSTICO --> EN_ATENCION: asentar diagnóstico (RF-024)
  EN_ATENCION --> RESUELTA: mantenimiento EXITOSO (RF-025)
  RESUELTA --> CERRADA: cierre del responsable o cierre tácito a los 7 días (RF-030)
  RESUELTA --> EN_ATENCION: disconformidad con motivo (RF-045)
  REGISTRADA --> CANCELADA: motivo + permiso
  ASIGNADA --> CANCELADA: motivo + permiso
  EN_DIAGNOSTICO --> CANCELADA: motivo + permiso
  EN_ATENCION --> CANCELADA: motivo + permiso
  CERRADA --> [*]
  CANCELADA --> [*]
```

### 2.1 Tabla de transiciones autorizadas

| Desde | Hacia | Actor autorizado | Precondición | Motivo obligatorio |
|---|---|---|---|---|
| `REGISTRADA` | `ASIGNADA` | `RESPONSABLE_LAB`, `ADMIN` | Técnico activo con ámbito en el laboratorio | No |
| `ASIGNADA` | `EN_DIAGNOSTICO` | Técnico asignado, `ADMIN` | — | No |
| `EN_DIAGNOSTICO` | `EN_ATENCION` | Técnico asignado, `ADMIN` | Diagnóstico registrado y sin repuestos pendientes | No |
| `EN_ATENCION` | `RESUELTA` | Técnico asignado, `ADMIN` | Al menos un mantenimiento con resultado `EXITOSO` | No |
| `RESUELTA` | `CERRADA` | `RESPONSABLE_LAB` del laboratorio | — (en Release 2, conformidad de RF-045) | No |
| `RESUELTA` | `CERRADA` | `SISTEMA:cierre-tacito` | 7 días naturales en `RESUELTA` sin observación (RN-INC-20) | No (motivo fijo) |
| `RESUELTA` | `EN_ATENCION` | `RESPONSABLE_LAB` del laboratorio | Observación técnica | Sí |
| `REGISTRADA`, `ASIGNADA`, `EN_DIAGNOSTICO`, `EN_ATENCION` | `CANCELADA` | `RESPONSABLE_LAB`, `ADMIN` | — | Sí |

Cualquier otro par se rechaza con HTTP 422 `ILLEGAL_STATE_TRANSITION` (por ejemplo, `REGISTRADA → CERRADA` o `ASIGNADA → EN_ATENCION`).

### 2.2 Reglas de la máquina

| ID | Regla |
|---|---|
| INV-INC-01 | Un único servicio de backend valida `(estado_actual, nuevo_estado, actor, permisos, precondiciones, version)`. Ningún otro componente escribe el estado. |
| INV-INC-02 | **Sin saltos:** una operación que avanza más de un estado (por ejemplo, asentar un diagnóstico desde `ASIGNADA`) recorre cada transición del grafo dentro de la misma transacción y deja un evento de auditoría por cada una. |
| INV-INC-03 | Un mantenimiento `FALLIDO` deja la incidencia en `EN_ATENCION`; nunca la lleva a `RESUELTA`. |
| INV-INC-04 | La reapertura `RESUELTA → EN_ATENCION` devuelve el activo a `EN_FALLA` y deja evento auditable con la observación. |
| INV-INC-05 | Las incidencias duplicadas, no reproducibles o mal registradas se **cancelan** con motivo; no se simula un mantenimiento para cerrarlas. |

---

## 3. Solicitud de traslado (RF-042)

```mermaid
stateDiagram-v2
  [*] --> PENDIENTE_APROBACION: entre facultades
  [*] --> PENDIENTE_RECEPCION: misma facultad
  PENDIENTE_APROBACION --> PENDIENTE_RECEPCION: Control Patrimonial aprueba
  PENDIENTE_APROBACION --> RECHAZADO: Control Patrimonial deniega
  PENDIENTE_RECEPCION --> APLICADO: destino acepta
  PENDIENTE_RECEPCION --> RECHAZADO: destino rechaza
  PENDIENTE_APROBACION --> CANCELADO: origen desiste
  PENDIENTE_RECEPCION --> CANCELADO: origen desiste
  APLICADO --> [*]
  RECHAZADO --> [*]
  CANCELADO --> [*]
```

| ID | Regla |
|---|---|
| INV-TRA-01 | La facultad de un laboratorio se obtiene por `laboratorio → escuela → facultad`. Si origen y destino pertenecen a facultades distintas, la solicitud nace en `PENDIENTE_APROBACION`; si no, en `PENDIENTE_RECEPCION`. |
| INV-TRA-02 | La aprobación de Control Patrimonial la registra un usuario con rol `ADMIN` en representación de la Unidad de Control Patrimonial, con el número del documento que la sustenta. No se crea un rol nuevo. |
| INV-TRA-03 | Al crear la solicitud, todos los activos pasan a `disponibilidad = EN_TRASLADO`, lo que impide préstamos y otros traslados mientras dura el trámite. |
| INV-TRA-04 | Laboratorio y custodio cambian **una sola vez**, en la transición a `APLICADO`, dentro de una transacción. |
| INV-TRA-05 | `RECHAZADO` y `CANCELADO` devuelven los activos a `DISPONIBLE` en el laboratorio de origen, sin cambiar laboratorio ni custodio. |
| INV-TRA-06 | Una solicitud con varios activos es atómica: si uno no cumple las precondiciones, no se crea ninguna parte de la solicitud. |
| INV-TRA-07 | El código patrimonial del activo no cambia con el traslado (RF-009, RN-ACT-08). |

---

## 4. Registro de decisiones (F1-01)

| ID | Conflicto | Decisión | Fichas modificadas | Decidió |
|---|---|---|---|---|
| DEC-01 | C-01 | El diagnóstico (RF-024) no salta de `ASIGNADA` a `EN_ATENCION`: recorre `ASIGNADA → EN_DIAGNOSTICO → EN_ATENCION` con un evento por transición (INV-INC-02). Si faltan repuestos, se queda en `EN_DIAGNOSTICO`. | RF-024, RF-030 | Derivado de CR-02 |
| DEC-02 | C-02 | El umbral único para impedir el retorno a `OPERATIVO` es «otras incidencias abiertas con prioridad `ALTA` o `CRITICA` (RF-022)» (INV-ACT-04); antes RF-014 decía «crítica» y RF-025 mezclaba «otras incidencias abiertas» con «ALTA o CRITICA». La incidencia pasa a `RESUELTA` por su propio mantenimiento `EXITOSO`, aunque el activo siga en `EN_FALLA` por otras incidencias. Cerrar un mantenimiento no cambia la disponibilidad. | RF-014, RF-025, RF-045 | Derivado de CR-01 y CR-02 |
| DEC-03 | C-03 | Se confirma el modelo de tres ejes; `PRESTADO` es un valor de `disponibilidad`, no de condición técnica. `RESERVADO` sale del MVP por no tener flujo. | RF-014, RF-017 | Derivado de CR-01 |
| DEC-04 | C-05 / D-03 | Traslados: en la misma facultad bastan el responsable de origen (solicita) y el de destino (acepta); entre facultades se exige además la aprobación previa de Control Patrimonial (INV-TRA-01, INV-TRA-02). | RF-042 | Líder del proyecto, 22-nov-2026 |

| DEC-05 | C-10 / HN-06 | Sin RF-045 en el MVP, la incidencia `RESUELTA` la cierra el `RESPONSABLE_LAB` o, a los 7 días naturales sin observación, el proceso de cierre tácito (RN-INC-20). | RF-030, RF-045 | Decisión P-04 (a), **provisional** desde el 24-nov-2026 |
| DEC-06 | C-11 / HN-05 | `EN_MANTENIMIENTO` solo lo asigna el inicio de un preventivo sobre un activo `OPERATIVO`; el registro del resultado lo devuelve a `OPERATIVO`. La orden preventiva es por equipo. | RF-026, RF-050 | Decisión P-05 (a), **provisional** desde el 24-nov-2026 |

Las decisiones provisionales siguen la regla de desbloqueo de [`decisiones-negocio.md`](decisiones-negocio.md) y se revisan en la UAT de F5. Sigue abierta D-08 (si los préstamos de RF-048 ocurren realmente); RF-048 queda diferido a Release 2 (P-09).
