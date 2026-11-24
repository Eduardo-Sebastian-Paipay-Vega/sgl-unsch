# Conciliación de conflictos de requisitos — SGL-UNSCH

**Identificador:** SGL-UNSCH-REQ-CC-001
**Versión:** 1.2.0
**Fecha:** 22 de noviembre de 2026 (estado actualizado el 24 de noviembre, sección 6)
**Paquete de trabajo:** WP-1 de `docs/plan/PLAN_CIERRE_F1_REQUISITOS.md` (tareas F1-03 y F1-04)
**Fuente de los conflictos:** `docs/fase de rfh/REPORTE_AUDITORIA_CONSISTENCIA_RF.md`, sección 2 (C-01 a C-28)
**Línea base revisada:** fichas `docs/fase de rfh/fichas_rf/` en la rama `dev`

Cada conflicto se verificó **leyendo las fichas implicadas**, no por las citas «Fuente: Hallazgo C-xx», porque 11 de los 24 conflictos no están citados en ninguna ficha y algunas citas apuntan a temas ajenos (por ejemplo, RF-023 RN-INC-12, sobre asignación de técnicos, cita C-07, que trata de importaciones).

## 1. Resumen

| Clase | Significado | Conflictos | Total |
|---|---|---|---|
| **R** | Resuelto en las fichas v2.0 | C-04, C-12, C-21 | 3 |
| **T** | Residual técnico: se corrige sin decisión de negocio | C-07, C-13, C-14, C-15, C-16, C-17, C-18, C-19, C-20, C-23, C-26, C-27, C-29 | 13 |
| **T + N** | Corrección técnica más una decisión de negocio | C-06, C-09, C-10 | 3 |
| **N** | Requiere decisión de negocio | C-08, C-11, C-22, C-24, C-25 | 5 |
| **D** | Se propone diferir a Release 2 | C-28 | 1 |
| | | **Total** (24 del reporte + C-29 nuevo) | **25** |

Los 4 conflictos BLOQUEANTES (C-01, C-02, C-03, C-05) se cerraron en el commit `8d80f9d` (ver `modelos-estado.md`, sección 4).

**Para pasar G1** deben quedar cerrados los ALTA: los T se corrigen en WP-3 sin esperar; los N y T+N dependen de las 9 preguntas de la sección 4 (WP-2).

---

## 2. Conflictos ALTA

| ID | RF | Evidencia en las fichas | Clase | Qué falta |
|---|---|---|---|---|
| C-04 | 009, 013, 042 | RF-009 desliga el código del laboratorio y trata los códigos con sala como alias (enunciado y descripción); RF-042 v2.1 conserva el código en el traslado. | **R** | — |
| C-06 | 043, 014 | RF-043 ya tiene tres etapas (solicitud, dictamen técnico, autorización con número de resolución, RN-ACT-26 y EX-01). | **T + N** | **T:** la vuelta a ACTIVO solo existe si el dictamen declara el equipo reparable (FA-01); falta la denegación por la autoridad en la etapa de autorización; SAL-02 dice «Aprobación legal», que el reporte pide no afirmar. **N:** PRE-02 dice «rol facultado» sin nombrar qué rol solicita, dictamina y registra la resolución (P-01). |
| C-07 | 041, 007, 038 | RF-041 ya es todo-o-nada (RN-ACT-20), con prevalidación sin escritura (RN-ACT-21) y hash de confirmación de 15 min (RN-ACT-22). Esto responde la decisión D-13. | **T** | POST-01 dice «todos los activos **válidos**», lo que contradice el todo-o-nada; falta qué pasa si se confirma dos veces el mismo hash (prueba T-09 del reporte). |
| C-08 | 010, 015, 047 | RF-047 fija los campos del DTO público (RN-ACT-32), prohíbe IP, MAC, series y costos (RN-ACT-33) y limita a 60 consultas por minuto por IP (RN-ACT-34); RF-015 exige sesión para la ficha completa. | **N** | RF-047 ofrece un «reporte guiado sin autenticación» desde el QR, pero ninguna ficha define si se acepta un reporte anónimo, qué datos pide ni cómo se evita el abuso (P-02). |
| C-09 | 002, 005, 018, 034 | RF-002 y RF-051 fijan 4 roles: ADMIN, RESPONSABLE_FACULTAD, RESPONSABLE_LAB y TECNICO. | **T + N** | Siguen apareciendo actores sin rol: «docente» que reporta averías (RF-018), «docente o estudiante» que pide préstamos (RF-048 PRE-02), «Auditor Externo» (RF-034) y «Responsable de Patrimonio» (RF-014). **T:** matriz rol × operación. **N:** si docentes y estudiantes tienen cuenta (P-03). |
| C-10 | 018, 023, 030, 045 | `modelos-estado.md` 2.1 ya fija actor y precondición por transición; RF-045 tiene reapertura con comentario obligatorio (RN-MNT-18). | **T + N** | **T:** llevar la tabla de actores a RF-030. **N:** RF-030 RN-INC-03 cierra por conformidad de RF-045 (Deseable) o por un «plazo de observación» sin definir, y RF-045 DP-01 pregunta por cierre tácito a 7 días (P-04). |
| C-11 | 026, 027, 028 | RF-050 (Esencial) ya registra la ejecución con checklist y prohíbe dar por cumplido un preventivo sin registro (RN-MAN-04). | **N** | Ninguna ficha asigna `EN_MANTENIMIENTO` (HN-05); falta decidir si un preventivo pone el activo en ese estado y si se programa por equipo o por laboratorio (P-05, D-14). |
| C-13 | 031, 037 | RF-031 es la lectura del historial de dominio; RF-037 escribe la auditoría técnica en la misma transacción. | **T** | Ninguna ficha dice qué eventos van al historial del activo y cuáles a la auditoría, ni quién escribe el historial. |
| C-14 | 038, 041 | RF-038 rechaza la misma clave con otro payload (RN-SEG-05). | **T** | La idempotencia depende solo de Redis durante 24 h (PRE-02, RN-SEG-04): si Redis cae o se reinicia, se pierde la protección. Definir almacenamiento durable para operaciones críticas o el comportamiento con Redis caído (ligado a ADR-002). |
| C-17 | 037 | RF-037 ya inserta la auditoría en la misma transacción y revierte si falla (POST-03, paso 4). El interceptor HTTP ya no es el mecanismo. | **T** | Falta cubrir mutaciones fuera de HTTP: importaciones confirmadas, procesos programados (RF-028) y notificaciones. |
| C-19 | 034 | RF-034 ya no menciona firma: exige membrete y usuario solicitante (RN-ANL-11). | **T** | RF-048 conserva «Firma la constancia digital» para el docente; aclarar que es una aceptación registrada, no una firma. No requiere la decisión D-15 prevista en el plan. |
| C-22 | 005, 013 | RF-013 FA-01 permite ubicación temporal por movimiento sin perder el laboratorio de origen. | **N** | RF-007 RN-ACT-04 obliga a que todo activo tenga laboratorio y RF-005 DP-01 sigue preguntando si depósitos o almacenes se registran como laboratorios (P-06). |
| C-23 | 001, 002 | RF-001 ya define cookie, sesión de 60 min, revocación en Redis al cerrar sesión y bloqueo tras 5 intentos. | **T** | No hay protección CSRF ni cierre por inactividad; definirlos en RF-001. |
| C-24 | 001–048 | 71 de las 89 fichas citan `SUPPORT.md` como fuente normativa. | **N** | `SUPPORT.md` no tiene aprobación formal (P-07, D-01). Se cierra con el acta de WP-10. |
| C-26 | Arquitectura | RF-040 y RF-044 mencionan Kubernetes o RabbitMQ; el código es un monolito modular NestJS desplegado con Docker Compose. | **T** | ADR-002 (WP-6) y ajuste de RF-040 y RF-044 al estilo aprobado. |

## 3. Conflictos MEDIA y nuevos

| ID | RF | Evidencia en las fichas | Clase | Qué falta |
|---|---|---|---|---|
| C-12 | 028, 044 | RF-028 y RF-044 usan la misma ventana de 7 días; RF-028 la hace configurable (EN-01). | **R** | — |
| C-15 | 035 | Ya no aparece la regla de cola para más de 1.000 filas; EN-02 usa `format=csv\|xlsx`. | **T** | El disparador (2.5) sigue admitiendo la cabecera `Accept` como alternativa; dejar un solo contrato. |
| C-16 | 033, 036 | RF-033 se llama «en tiempo real» pero usa caché de 60 s (RN-ANL-08); RF-036 propaga en 1 s o menos (RN-ANL-18). | **T** | Definir la frescura de cada indicador: RF-033 como refresco periódico de hasta 60 s y RF-036 como actualización en vivo. |
| C-18 | 040 | RF-040 separa `/health/live` y `/health/ready`. | **T** | Readiness exige PostgreSQL y Redis por igual; clasificar Redis como crítico o degradable según ADR-002. |
| C-20 | 009, 012, 021 | RF-012 normaliza la serie (RN-ACT-14); RF-021 usa secuencia de PostgreSQL. | **T** | RF-012 se contradice sobre el ámbito de unicidad de la serie: el paso 3 dice «misma marca y modelo» y EX-02 dice «misma categoría». Falta definir el trato de series nulas. |
| C-21 | 022 | RF-022 RN-INC-10 prohíbe fijar ALTA solo por el tipo de equipo. | **R** | — |
| C-25 | 020, 037, 047, 048 | RF-020 sirve evidencias con URL firmadas de corta duración (RN-EVI-02). | **N** | No hay política de retención ni borrado de evidencias y datos personales (P-08, D-11). |
| C-27 | 017, 033, 040 | `RNF-01` significa «< 500 ms» en RF-033 y «< 200 ms» en RF-040. | **T** | Se resuelve con el catálogo de RNF (WP-5): umbrales con percentil, entorno y método, provisionales hasta medirlos en F5. |
| C-28 | 048, 042 | RF-048 ya tiene devolución, devolución con daños y alerta de vencimiento; RF-042 v2.1 bloquea el traslado de activos prestados. | **D** | Falta cancelar un préstamo antes de la entrega. RF-048 es Opcional y no hay evidencia de demanda real (D-08): se propone diferirlo a Release 2. |
| **C-29** *(nuevo)* | Todas | 28 identificadores de regla de negocio se repiten en fichas distintas con significados diferentes (por ejemplo, `RN-SEG-04` y `RN-SEG-05` en RF-001 y RF-038; `RN-INC-04` en RF-018). | **T** | Renumerar las reglas para que cada identificador sea único en el catálogo, con una tabla de correspondencia, junto con WP-5. Sin esto, las pruebas no se pueden trazar a una regla sin ambigüedad. Severidad: MEDIA. |

**Corrección propia:** el commit `8d80f9d` introdujo 4 colisiones de este tipo (`RN-ACT-04` en RF-014, `RN-INC-04` en RF-030 y `RN-ACT-26`/`RN-ACT-27` en RF-042). Ya se renombraron a `RN-ACT-47`, `RN-INC-17`, `RN-ACT-48` y `RN-ACT-49`, que no se usan en ninguna otra ficha.

---

## 4. Preguntas para el área usuaria (entrada de WP-2)

| ID | Pregunta | Conflicto | Opciones (la recomendada primero) | Sesión |
|---|---|---|---|---|
| P-01 | ¿Qué rol solicita la baja, quién emite el dictamen técnico y quién registra la resolución? | C-06 | (a) RESPONSABLE_LAB solicita, TECNICO dictamina, ADMIN registra la resolución de la autoridad; (b) RESPONSABLE_FACULTAD solicita | S-A Control Patrimonial |
| P-02 | ¿Se acepta un reporte de avería anónimo desde el QR público? | C-08 | (a) No: el QR público solo muestra la ficha y pide iniciar sesión para reportar; (b) Sí, con datos de contacto obligatorios y límite por IP | S-B OTIC |
| P-03 | ¿Docentes y estudiantes tienen cuenta en el sistema? | C-09 | (a) No en el MVP: los reportes y préstamos los registra el RESPONSABLE_LAB en su nombre; (b) Rol nuevo DOCENTE solo para reportar | S-B OTIC |
| P-04 | Sin RF-045 en el MVP, ¿cómo se cierra una incidencia RESUELTA? | C-10 | (a) Cierre tácito a los 7 días sin observación, más cierre manual del RESPONSABLE_LAB; (b) Subir RF-045 a Esencial | S-C Soporte |
| P-05 | ¿Un preventivo pone el activo en `EN_MANTENIMIENTO`, y se programa por equipo o por laboratorio? | C-11 | (a) Sí, mientras dura la intervención, programado por equipo; (b) No: `EN_MANTENIMIENTO` sale del modelo | S-C Soporte |
| P-06 | ¿Depósitos y almacenes de tránsito se registran como laboratorios? | C-22 | (a) Sí, como tipo de ambiente «DEPÓSITO» sin capacidad de puestos; (b) No: solo ubicación temporal por movimiento | S-A Control Patrimonial |
| P-07 | ¿Se aprueba `SUPPORT.md` como fuente normativa de los requisitos? | C-24 | (a) Aprobarlo en el acta de línea base; (b) Sustituirlo por un documento oficial de la OTIC | S-B OTIC |
| P-08 | ¿Cuánto tiempo se conservan evidencias y datos personales de reportes y préstamos? | C-25 | (a) Mientras el activo esté de alta y 5 años después de la baja; (b) El plazo que fije la normativa de archivo de la UNSCH | S-B OTIC |
| P-09 | ¿Se confirma diferir los préstamos (RF-048) a Release 2? | C-28 | (a) Diferir; (b) Mantenerlo como Opcional en el MVP | S-C Soporte |

Las opciones de plazo (7 días en P-04, 5 años en P-08) son propuestas para la discusión, no datos de la UNSCH.

**Decisiones del reporte que ya no hace falta preguntar:** D-02 (código estable, resuelto en RF-009), D-03 para traslados (resuelto el 22-nov, DEC-04), D-13 (importación todo-o-nada, resuelto en RF-041) y la nueva D-15 sobre firma (C-19 no la necesita). Siguen vigentes, aunque no bloquean conflictos: D-07 (SMTP para RF-044), D-10 (fallas repetidas) y D-12 (topología y volumen, entrada de ADR-002).

---

## 5. Correcciones técnicas para WP-3 (sin esperar a WP-2)

| Orden | Conflicto | Fichas | Corrección |
|---|---|---|---|
| 1 | C-29 | Todas | Tabla de renumeración de reglas duplicadas (se hace junto con la de RNF de WP-5) |
| 2 | C-10 | RF-030 | Tabla de actor y precondición por transición, tomada de `modelos-estado.md` 2.1 |
| 3 | C-06 | RF-043 | Denegación por la autoridad con retorno a ACTIVO; quitar «Aprobación legal» de SAL-02 |
| 4 | C-07 | RF-041 | POST-01 coherente con el todo-o-nada; confirmación repetida idempotente |
| 5 | C-13, C-17 | RF-031, RF-037 | Separar historial de dominio y auditoría técnica; cubrir procesos sin HTTP |
| 6 | C-20 | RF-012 | Un solo ámbito de unicidad de serie y trato de nulos |
| 7 | C-23 | RF-001 | Protección CSRF y cierre por inactividad |
| 8 | C-15, C-16 | RF-035, RF-033 | Un solo contrato de exportación; frescura explícita del dashboard |
| 9 | C-19 | RF-048 | «Aceptación registrada» en lugar de «firma» |
| 10 | C-14, C-18, C-26 | RF-038, RF-040, RF-044 | Después de aprobar ADR-002 |
| 11 | C-27 | Varias | Con el catálogo de RNF (WP-5) |

---

## 6. Estado al 24 de noviembre de 2026

Se aplicaron todas las correcciones técnicas de la sección 5 (WP-3), el catálogo de RNF (WP-5) y el [ADR-002](../architecture/adr/ADR-002-estilo-arquitectonico.md) (WP-6, **propuesto**). `pnpm check:requirements` y `lint_rf.py` pasan sobre las 89 fichas.

| Conflicto | Sev. | Estado | Evidencia | Qué falta |
|---|---|---|---|---|
| C-04 | ALTA | ✅ Cerrado (R) | RF-009, RF-042 | — |
| C-06 | ALTA | ✅ Cerrado (provisional P-01) | RF-043 v2.2: RN-ACT-64, EX-02, CA-05; RF-014 v2.3 | Confirmar P-01 en la sesión S-A |
| C-07 | ALTA | ✅ Cerrado | RF-041 v2.2: POST-01, RN-ACT-61, RN-ACT-62, EX-02, CA-03 a CA-05 | — |
| C-08 | ALTA | ✅ Cerrado (provisional P-02) | RF-047 v2.2: RN-ACT-65, CA-03; RF-059 v2.2: RN-MNT-29, CA-03; endpoint de reporte con sesión | Confirmar P-02 en la sesión S-B |
| C-09 | ALTA | ✅ Cerrado (provisional P-03) | RF-002 v2.2: RN-SEG-24, CA-05; [`matriz-rol-operacion.md`](matriz-rol-operacion.md) generada desde `routes-map.json` | Confirmar P-03 en la sesión S-B |
| C-10 | ALTA | ✅ Cerrado (provisional P-04) | RF-030 v2.4: RN-INC-20, FA-03, CA-08; RF-045 v2.3; modelos-estado.md 1.1.0 (DEC-05) | Confirmar P-04 en la sesión S-C |
| C-11 | ALTA | ✅ Cerrado (provisional P-05) | RF-050 v2.2: RN-MAN-07, CA-05, CA-06; RF-026 v2.2: RN-MNT-30; modelos-estado.md 1.1.0 (DEC-06) | Confirmar P-05 en la sesión S-C |
| C-13 | ALTA | ✅ Cerrado | RF-031 v2.1 (RN-ANL-22, CA-03); RF-037 v2.1 (RN-SEG-20); RF-012 v2.1 (RN-ACT-15) | — |
| C-14 | ALTA | ✅ Cerrado, sujeto a ADR-002 | RF-038 v2.2: RN-SEG-23, EX-03, CA-03 | Aprobación de ADR-002 |
| C-17 | ALTA | ✅ Cerrado | RF-037 v2.1: RN-SEG-20, FA-01, FA-02, CA-03 | — |
| C-19 | ALTA | ✅ Cerrado | RF-048 v2.1: aceptación registrada, no firma | — |
| C-22 | ALTA | ✅ Cerrado (provisional P-06) | RF-005 v2.2: RN-ORG-09, CA-04; RF-007 v2.2 (RN-ACT-04); RF-013 v2.2 | Confirmar P-06 en la sesión S-A |
| C-23 | ALTA | ✅ Cerrado | RF-001 v2.1: RN-SEG-21 (CSRF), RN-SEG-22 (inactividad 30 min), CA-04, CA-05; CORS admite `X-CSRF-Token` | — |
| C-24 | ALTA | ✅ Cerrado (provisional P-07) | `SUPPORT.md` como fuente normativa | Ratificar en el acta de línea base |
| C-26 | ALTA | ✅ Cerrado, sujeto a ADR-002 | ADR-002; RF-040 v2.1 y RF-044 v2.1 sin Kubernetes ni RabbitMQ | Aprobación de ADR-002 |
| C-12 | MEDIA | ✅ Cerrado (R) | RF-028, RF-044 | — |
| C-15 | MEDIA | ✅ Cerrado | RF-035 v2.1: RN-ANL-23, CA-03 | — |
| C-16 | MEDIA | ✅ Cerrado | RF-033 v2.1: RN-ANL-24, CA-03 | — |
| C-18 | MEDIA | ✅ Cerrado, sujeto a ADR-002 | RF-040 v2.1: EX-02, CA-03 (Redis crítico) | Aprobación de ADR-002 |
| C-20 | MEDIA | ✅ Cerrado | RF-012 v2.1: RN-ACT-63, CA-03 | — |
| C-21 | MEDIA | ✅ Cerrado (R) | RF-022 | — |
| C-25 | MEDIA | ✅ Cerrado (provisional P-08) | RF-018 v2.3 (RN-INC-21), RF-020 v2.2 (RN-EVI-03), RF-037 v2.2 (RN-SEG-25); RNF-SEG-05 | Confirmar el plazo de 5 años (sesión S-B) |
| C-27 | MEDIA | ✅ Cerrado | [`catalogo-rnf.md`](catalogo-rnf.md): 33 RNF con métrica, umbral, entorno y método; 204 referencias renumeradas | Medir los umbrales provisionales en F5 |
| C-28 | MEDIA | ✅ Diferido (provisional P-09) | RF-048 sigue Opcional, fuera del MVP | Confirmar P-09 en la sesión S-C |
| C-29 | MEDIA | ✅ Cerrado | [`renumeracion-reglas.md`](renumeracion-reglas.md); `pnpm check:requirements` comprueba reglas únicas | — |

**Resumen:**
- **Cerrados:** 25 de 25. De ellos, 9 se cerraron con decisiones de negocio **provisionales** (P-01 a P-09, [`decisiones-negocio.md`](decisiones-negocio.md)) tomadas el 24-nov-2026 por la regla de desbloqueo, a instrucción del líder.
- **Dependen de ADR-002:** C-14, C-18 y C-26. ADR-002 está aceptado provisionalmente para F2–F3.
- **Lo que queda es confirmación, no diseño:** las sesiones S-A, S-B y S-C, la firma del acta y el tag `rf-baseline-v1.0`. Un cambio en una decisión entra por control de cambios.
