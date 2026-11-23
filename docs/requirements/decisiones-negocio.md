# Decisiones de negocio para la línea base — SGL-UNSCH

**Identificador:** SGL-UNSCH-REQ-DEC-001
**Versión:** 0.1.0 (cuestionario, sin respuestas)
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
| ☐ (a) | RESPONSABLE_LAB solicita, TECNICO dictamina y ADMIN registra la resolución en nombre de la autoridad | Sin roles nuevos; mismo criterio que los traslados (INV-TRA-02) |
| ☐ (b) | RESPONSABLE_FACULTAD solicita; el resto igual que (a) | Las bajas suben de nivel; el responsable de laboratorio solo propone |

**Fichas afectadas:** RF-043 (PRE-02, actores), RF-014. **Decisión:** ____ · **Firma:** ____

### P-06 · Depósitos y almacenes de tránsito (C-22)

¿Los depósitos y almacenes de tránsito se registran como laboratorios?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | Sí, como tipo de ambiente «DEPÓSITO» sin puestos | Todo activo tiene ubicación (RN-ACT-04 se cumple); un campo nuevo `tipo_ambiente` en RF-005 |
| ☐ (b) | No: solo ubicación temporal por movimiento (RF-013) | Hay que admitir activos sin laboratorio fijo y cambiar RN-ACT-04 de RF-007 |

**Fichas afectadas:** RF-005, RF-007, RF-013. **Decisión:** ____ · **Firma:** ____

---

## Sesión S-B — OTIC / TI

**Fecha:** ____ · **Asistentes:** ____

### P-02 · Reporte de avería anónimo desde el QR público (C-08)

¿Se acepta un reporte de avería sin iniciar sesión desde el QR público?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | No: el QR público muestra la ficha reducida y pide iniciar sesión para reportar | Sin superficie anónima de escritura; RF-047 y RF-059 pierden el «reporte guiado sin autenticación» |
| ☐ (b) | Sí, con nombre y correo institucional obligatorios y límite por IP | Hay que definir datos, verificación del correo y moderación |

**Fichas afectadas:** RF-047, RF-059, RF-018. **Decisión:** ____ · **Firma:** ____

### P-03 · Cuentas de docentes y estudiantes (C-09)

¿Docentes y estudiantes tienen cuenta en el sistema?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | No en el MVP: el RESPONSABLE_LAB registra reportes y préstamos en su nombre | Se mantienen los 4 roles; «docente» y «estudiante» quedan como datos, no como actores con acceso |
| ☐ (b) | Rol nuevo DOCENTE, solo para reportar averías | Cierra parte de PM-01 con un quinto rol; afecta RF-002, RF-018, RF-048 y RF-083 |

**Fichas afectadas:** RF-002, RF-018, RF-034, RF-048, RF-083. **Decisión:** ____ · **Firma:** ____

### P-07 · Fuente normativa (C-24)

¿Se aprueba `SUPPORT.md` como fuente normativa de los requisitos (lo citan 71 de las 89 fichas)?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | Aprobarlo en el acta de línea base | Las 71 citas quedan válidas sin editar fichas |
| ☐ (b) | Sustituirlo por un documento oficial de la OTIC | Hay que reemplazar las citas y revisar las reglas que dependan de él |

**Decisión:** ____ · **Firma:** ____

### P-08 · Retención de evidencias y datos personales (C-25)

¿Cuánto tiempo se conservan evidencias y datos personales de reportes y préstamos?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | Mientras el activo esté de alta y 5 años después de la baja | Fija RNF-SEG-05; proceso programado de depuración |
| ☐ (b) | El plazo que fije la normativa de archivo de la UNSCH | Requiere citar la norma; RNF-SEG-05 queda provisional hasta tenerla |

**Fichas afectadas:** RF-020, RF-037, RF-047, RF-048. **Decisión:** ____ · **Firma:** ____

### D-07 · Correo institucional para avisos

¿Hay un servidor SMTP institucional para las notificaciones de RF-044? Datos necesarios: host, puerto, remitente y límite de envíos por hora. **Respuesta:** ____

### D-12 · Topología y volumen reales (entrada de ADR-002)

Confirmar o corregir los supuestos de [ADR-002](../architecture/adr/ADR-002-estilo-arquitectonico.md) §5:
- 10.000 activos, 50 laboratorios y 150 usuarios.
- Pico de 100 usuarios simultáneos.
- Servidor de 4 vCPU y 8 GB.
- Disponibilidad ≥ 99 % en horario académico.
- RPO de 24 h y RTO de 4 h.

**Respuesta:** ____

---

## Sesión S-C — Coordinación de Soporte y responsables de laboratorio

**Fecha:** ____ · **Asistentes:** ____

### P-04 · Cierre de incidencias sin RF-045 en el MVP (C-10, HN-06)

RF-030 (Esencial) cierra por conformidad de RF-045 (Deseable). Sin RF-045 en el MVP, ninguna incidencia puede pasar a CERRADA.

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | Cierre tácito a los 7 días en RESUELTA sin observación, más cierre manual del RESPONSABLE_LAB | Proceso programado; cambia RN-INC-03 de RF-030 |
| ☐ (b) | Subir RF-045 a Esencial | El MVP pasa a 48 Esenciales (control de cambios en WP-9) |

**Fichas afectadas:** RF-030, RF-045. **Decisión:** ____ · **Firma:** ____

### P-05 · Preventivos y estado `EN_MANTENIMIENTO` (C-11, HN-05)

¿Un preventivo pone el activo en `EN_MANTENIMIENTO`, y se programa por equipo o por laboratorio?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | Sí, mientras dura la intervención, y se programa por equipo | Transición nueva en `modelos-estado.md` 1.1; RF-026, RF-027 y RF-050 |
| ☐ (b) | No: `EN_MANTENIMIENTO` sale del modelo | Cambio en el modelo de estados, RF-014 y RF-017 |

**Decisión:** ____ · **Firma:** ____

### P-09 · Préstamos (C-28, D-08)

¿Se confirma diferir los préstamos de RF-048 a Release 2?

| Opción | Detalle | Impacto |
|---|---|---|
| ☐ (a) | Diferir a Release 2 | C-28 se cierra como diferido; RF-084 (préstamo de instrumental, Esencial) no cambia |
| ☐ (b) | Mantenerlo como Opcional en el MVP | Hay que añadir la cancelación antes de la entrega |

**Decisión:** ____ · **Firma:** ____

### D-10 · Fallas repetidas

¿Qué cuenta como falla repetida (por ejemplo, N incidencias del mismo activo en M días) y cómo afecta a su prioridad? Entrada de RF-032 y RF-022. **Respuesta:** ____

---

## Registro de decisiones

| ID | Opción | Decidió | Fecha | Provisional | Fichas actualizadas |
|---|---|---|---|---|---|
| P-01 | | | | | |
| P-02 | | | | | |
| P-03 | | | | | |
| P-04 | | | | | |
| P-05 | | | | | |
| P-06 | | | | | |
| P-07 | | | | | |
| P-08 | | | | | |
| P-09 | | | | | |
