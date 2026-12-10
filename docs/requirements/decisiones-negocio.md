# Decisiones de negocio para la línea base — SGL-UNSCH

**Identificador:** SGL-UNSCH-REQ-DEC-001
**Versión:** 0.2.0 (decisiones provisionales aplicadas; pendientes de confirmar en las sesiones)
**Fecha de preparación:** 23 de noviembre de 2026
**Paquete de trabajo:** WP-2 de [`PLAN_CIERRE_F1_REQUISITOS.md`](../plan/PLAN_CIERRE_F1_REQUISITOS.md) (tareas F1-03 y F1-04)
**Origen de las preguntas:** [`conciliacion-conflictos.md`](conciliacion-conflictos.md), sección 4

Este documento es a la vez el **cuestionario** que se lleva a cada sesión y el **acta** donde se anota la respuesta. Los conflictos técnicos (clase T) ya se corrigieron en las fichas el 23-nov-2026; lo que queda abierto para pasar G1 depende de estas respuestas.

## Cómo se usa

1. Una sesión por área (S-A, S-B, S-C). En cada pregunta, la opción **(a)** es la recomendada.
2. Se marca la opción elegida, o se escribe otra en «Decisión», y firma quien decide.
3. **Regla de desbloqueo (riesgo RC-01):** si un área no responde en 5 días hábiles desde su sesión, el líder decide con la opción recomendada y la registra como **provisional**, marcada para revisión en la UAT de F5.
4. Tras cada decisión, el agente actualiza las fichas afectadas con `make-rf`, ejecuta `pnpm check:requirements` y cierra el conflicto en `conciliacion-conflictos.md`.

Las cifras propuestas (7 días en P-04, 5 años en P-08) son puntos de partida para la discusión, **no datos de la UNSCH**.

---

## Sesión S-A — Unidad de Control Patrimonial

**Fecha:** ____ · **Asistentes:** ____

### P-01 · Roles en la baja patrimonial (C-06)

¿Qué rol solicita la baja, quién emite el dictamen técnico y quién registra la resolución de la autoridad?

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | RESPONSABLE_LAB solicita, TECNICO dictamina y ADMIN registra la resolución en nombre de la autoridad | Sin roles nuevos; mismo criterio que los traslados (INV-TRA-02) |
| ☐ (b) | RESPONSABLE_FACULTAD solicita; el resto igual que (a) | Las bajas suben de nivel; el responsable de laboratorio solo propone |

**Fichas afectadas:** RF-043 (PRE-02, actores), RF-014. **Decisión:** (a), **provisional** · aplicada en RF-043 v2.2 (RN-ACT-64) y RF-014 v2.3 · **Firma:** pendiente

### P-06 · Depósitos y almacenes de tránsito (C-22)

¿Los depósitos y almacenes de tránsito se registran como laboratorios?

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | Sí, como tipo de ambiente «DEPÓSITO» sin puestos | Todo activo tiene ubicación (RN-ACT-04 se cumple); un campo nuevo `tipo_ambiente` en RF-005 |
| ☐ (b) | No: solo ubicación temporal por movimiento (RF-013) | Hay que admitir activos sin laboratorio fijo y cambiar RN-ACT-04 de RF-007 |

**Fichas afectadas:** RF-005, RF-007, RF-013. **Decisión:** (a), **provisional** · aplicada en RF-005 v2.2 (RN-ORG-09), RF-007 v2.2 y RF-013 v2.2 · **Firma:** pendiente

---

## Sesión S-B — OTIC / TI

**Fecha:** ____ · **Asistentes:** ____

### P-02 · Reporte de avería anónimo desde el QR público (C-08)

¿Se acepta un reporte de avería sin iniciar sesión desde el QR público?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | No: el QR público muestra la ficha reducida y pide iniciar sesión para reportar | Sin superficie anónima de escritura; RF-047 y RF-059 pierden el «reporte guiado sin autenticación» |
| ☒ (b) | Sí: reporte **anónimo** desde el QR público (sin requerir sesión ni registro por el técnico), con límite por IP y protección anti-abuso | Mantiene `RF-047` y `RF-059` como reporte guiado sin autenticación; requiere rate limiting (WAF/Edge) y moderación |

**Fichas afectadas:** RF-047, RF-059, RF-018. **Decisión:** (b) — **aprobada el 06-dic-2026** (reportes anónimos sin intervención del técnico). Pendiente propagar a las fichas RF afectadas · **Firma:** pendiente acta G1

### P-03 · Cuentas de docentes y estudiantes (C-09)

¿Docentes y estudiantes tienen cuenta en el sistema?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | No en el MVP: el RESPONSABLE_LAB registra reportes y préstamos en su nombre | Se mantienen los 4 roles; «docente» y «estudiante» quedan como datos, no como actores con acceso |
| ☒ (b) | Sí: roles `DOCENTE` y `ESTUDIANTE` con **auto-registro automático (JIT)** mediante correo institucional `@unsch.edu.pe`, sin requerir aprobación previa de un administrador | Amplía el catálogo de 4 a **6 roles** (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`); acceso automático con la información del propio usuario vinculada a su cuenta `@unsch.edu.pe`; requiere envío de correo (`D-07`) |

**Fichas afectadas:** RF-002, RF-018, RF-034, RF-048, RF-083. **Decisión:** (b) — **aprobada el 06-dic-2026** (auto-registro automático `@unsch.edu.pe` para `DOCENTE` y `ESTUDIANTE`, sin aprobación del `ADMIN`). Pendiente propagar a `RF-002`, `matriz-rol-operacion.md` y fichas afectadas · **Firma:** pendiente acta G1

### P-07 · Fuente normativa (C-24)

¿Se aprueba `SUPPORT.md` como fuente normativa de los requisitos (lo citan 71 de las 89 fichas)?

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | Aprobarlo en el acta de línea base | Las 71 citas quedan válidas sin editar fichas |
| ☐ (b) | Sustituirlo por un documento oficial de la OTIC | Hay que reemplazar las citas y revisar las reglas que dependan de él |

**Decisión:** (a), **provisional** · se ratifica al firmar el [acta de línea base](acta-linea-base-g1.md) · **Firma:** pendiente

### P-08 · Retención de evidencias y datos personales (C-25)

¿Cuánto tiempo se conservan evidencias y datos personales de reportes y préstamos?

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | Mientras el activo esté de alta y 5 años después de la baja | Fija RNF-SEG-05; proceso programado de depuración |
| ☐ (b) | El plazo que fije la normativa de archivo de la UNSCH | Requiere citar la norma; RNF-SEG-05 queda provisional hasta tenerla |

**Fichas afectadas:** RF-020, RF-037, RF-047, RF-048. **Decisión:** (a), **provisional** · aplicada en RF-018 v2.3 (RN-INC-21), RF-020 v2.2 (RN-EVI-03), RF-037 v2.2 (RN-SEG-25) y RNF-SEG-05 · **Firma:** pendiente

### D-07 · Correo institucional para avisos

¿Hay un servidor SMTP institucional para las notificaciones de RF-044? Datos necesarios: host, puerto, remitente y límite de envíos por hora. **Respuesta:** pendiente. No bloquea F2–F3: el diseño usa un adaptador de correo configurable por variables `SMTP_*` y, sin ellas, deja las notificaciones solo en el sistema.

### D-12 · Topología y volumen reales (entrada de ADR-002)

Confirmar o corregir los supuestos de [ADR-002](../architecture/adr/ADR-002-estilo-arquitectonico.md) §5:
- 10.000 activos, 50 laboratorios y 150 usuarios.
- Pico de 100 usuarios simultáneos.
- Servidor de 4 vCPU y 8 GB.
- Disponibilidad ≥ 99 % en horario académico.
- RPO de 24 h y RTO de 4 h.

**Respuesta:** pendiente. Se diseña con estos supuestos como **provisionales** (ADR-002 §5); se revisan antes de F5.

---

## Sesión S-C — Coordinación de Soporte y responsables de laboratorio

**Fecha:** ____ · **Asistentes:** ____

### P-04 · Cierre de incidencias sin RF-045 en el MVP (C-10, HN-06)

RF-030 (Esencial) cierra por conformidad de RF-045 (Deseable). Sin RF-045 en el MVP, ninguna incidencia puede pasar a CERRADA.

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | Cierre tácito a los 7 días en RESUELTA sin observación, más cierre manual del RESPONSABLE_LAB | Proceso programado; cambia RN-INC-03 de RF-030 |
| ☐ (b) | Subir RF-045 a Esencial | El MVP pasa a 48 Esenciales (control de cambios en WP-9) |

**Fichas afectadas:** RF-030, RF-045. **Decisión:** (a), **provisional** · aplicada en RF-030 v2.4 (RN-INC-20) y RF-045 v2.3 · **Firma:** pendiente

### P-05 · Preventivos y estado `EN_MANTENIMIENTO` (C-11, HN-05)

¿Un preventivo pone el activo en `EN_MANTENIMIENTO`, y se programa por equipo o por laboratorio?

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | Sí, mientras dura la intervención, y se programa por equipo | Transición nueva en `modelos-estado.md` 1.1; RF-026, RF-027 y RF-050 |
| ☐ (b) | No: `EN_MANTENIMIENTO` sale del modelo | Cambio en el modelo de estados, RF-014 y RF-017 |

**Decisión:** (a), **provisional** · aplicada en RF-050 v2.2 (RN-MAN-07), RF-026 v2.2 (RN-MNT-30) y [modelos-estado.md](modelos-estado.md) 1.1.0 · **Firma:** pendiente

### P-09 · Préstamos (C-28, D-08)

¿Se confirma diferir los préstamos de RF-048 a Release 2?

| Opción | Detalle | Impacto |
|---|---|---|
| ☒ (a) | Diferir a Release 2 | C-28 se cierra como diferido; RF-084 (préstamo de instrumental, Esencial) no cambia |
| ☐ (b) | Mantenerlo como Opcional en el MVP | Hay que añadir la cancelación antes de la entrega |

**Decisión:** (a), **provisional** · RF-048 sigue Opcional y fuera del MVP; C-28 se cierra como diferido · **Firma:** pendiente

### D-10 · Fallas repetidas

¿Qué cuenta como falla repetida (por ejemplo, N incidencias del mismo activo en M días) y cómo afecta a su prioridad? Entrada de RF-032 y RF-022. **Respuesta (provisional):** se adopta la definición vigente de RF-032: 3 o más incidencias no canceladas en 60 días (RN-ANL-04 y RN-ANL-05). La recurrencia **no** sube la prioridad por sí sola, para respetar RN-INC-10 de RF-022; se muestra como dato al priorizar y al asignar.

---

## Registro de decisiones

| ID | Opción | Decidió | Fecha | Provisional | Fichas actualizadas |
|---|---|---|---|---|---|
| P-01 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | RF-043, RF-014 |
| P-02 | (b) | Reporte anónimo por QR público (sin técnico) | 06-dic-2026 | No (aprobada; pendiente propagar a fichas) | RF-047, RF-059, RF-018 |
| P-03 | (b) | Roles `DOCENTE` y `ESTUDIANTE` vía `@unsch.edu.pe` (JIT) | 06-dic-2026 | No (aprobada; pendiente propagar a fichas/matriz) | RF-002, RF-018, RF-059, RF-083; matriz rol × operación |
| P-04 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | RF-030, RF-045; modelos-estado.md |
| P-05 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | RF-050, RF-026; modelos-estado.md |
| P-06 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | RF-005, RF-007, RF-013 |
| P-07 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí, hasta la firma del acta | — |
| P-08 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | RF-018, RF-020, RF-037, RF-047, RF-059; RNF-SEG-05 |
| P-09 | (a) | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | — (RF-048 sigue Opcional) |
| D-10 | Definición de RF-032 | Regla de desbloqueo, por instrucción del líder | 24-nov-2026 | Sí | — |

**Cómo se tomaron.** El 24-nov-2026 el líder del proyecto pidió avanzar hasta el cierre de F3 sin más consultas. Se aplicó la regla de desbloqueo (riesgo RC-01) con la opción recomendada (a) de cada pregunta. Todas quedan **provisionales**: las sesiones S-A, S-B y S-C pueden confirmarlas o cambiarlas, y cualquier cambio entra por control de cambios (issue `change-request`). Hasta entonces, la revisión obligatoria es la UAT de F5.