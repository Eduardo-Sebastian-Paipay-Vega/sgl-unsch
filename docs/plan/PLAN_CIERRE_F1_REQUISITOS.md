# SGL-UNSCH — Plan de cierre de la Fase F1 (Ingeniería de Requisitos)

**Identificador:** SGL-UNSCH-PLN-2026-002
**Versión:** 1.0.0 (propuesta)
**Fecha:** 22 de noviembre de 2026
**Plan padre:** `docs/plan/PLAN_IMPLEMENTACION_SGL-UNSCH.md` (SGL-UNSCH-PLN-2026-001), sección 2
**Línea base evaluada:** rama `dev`, commit `8d80f9d`
**Objetivo:** pasar la compuerta **G1** (línea base de requisitos v1.0 aprobada y tag `rf-baseline-v1.0`).
**Fecha objetivo de G1:** viernes 11 de diciembre de 2026 (fin de S5)

---

## 1. Punto de partida

### 1.1 Hecho

| Tarea | Resultado | Evidencia |
|---|---|---|
| F1-01 (parcial) | Los 4 conflictos BLOQUEANTES (C-01, C-02, C-03, C-05) cerrados en las fichas | Commit `8d80f9d`; RF-014, 017, 024, 025, 030, 042 y 045 en v2.1 |
| F1-02 | Modelos de estado canónicos del activo, de la incidencia y del traslado | `docs/requirements/modelos-estado.md` |
| — | 89/89 fichas pasan `lint_rf.py` con 0 errores y 0 `[PENDIENTE]` | Ejecución del 22-nov-2026 |

### 1.2 Pendiente

| Tarea | Pendiente | Esfuerzo |
|---|---|---|
| F1-03 | 15 conflictos ALTA | Alto |
| F1-04 | 9 conflictos MEDIA | Medio |
| F1-05 | Validación con el área usuaria de todas las fichas modificadas | Depende de agenda |
| F1-06 | Catálogo canónico de módulos | Bajo |
| F1-07 | Catálogo de RNF | Alto (ver 1.3) |
| F1-08 | Matriz de trazabilidad v2.0 generada desde las fichas | Medio |
| F1-09 | ADR de estilo arquitectónico | Bajo |
| F1-10 | Acta de priorización MoSCoW (47 / 35 / 7) | Depende de agenda |
| F1-11 | Acta de aprobación y tag `rf-baseline-v1.0` | Bajo |
| F1-12 | Corregir `AGENTS.md`, `GEMINI.md`, `CODEX.md` y `.github/copilot-instructions.md` | Bajo |

### 1.3 Hallazgos nuevos que cambian el alcance

| ID | Hallazgo | Evidencia | Efecto en el plan |
|---|---|---|---|
| HN-01 | 11 de los 24 conflictos restantes no aparecen citados en ninguna ficha (C-06, C-12, C-14, C-15, C-16, C-18, C-19, C-24, C-26, C-27 y C-28), aunque algunos parecen atendidos en el texto (p. ej. C-06 en RF-043). Una cita tampoco prueba que el conflicto esté resuelto. | `grep -lE "(^\|[^A-Z-])C-06([^0-9]\|$)" fichas_rf/*.md` | WP-1 verifica cada conflicto leyendo las fichas implicadas, no solo las citas. |
| HN-02 | Los RNF no tienen significado estable: solo hay 14 identificadores y `RNF-01` aparece con 38 redacciones distintas (`RNF-02` con 15, `RNF-03` con 11). | `grep -ohE "^- RNF-01: .*" fichas_rf/*.md \| sort -u` | F1-07 no es «consolidar»: hay que definir el catálogo por significado y **renumerar** las referencias de las 89 fichas (WP-5). |
| HN-03 | Hay 16 nombres de módulo para 6 módulos; en M1 conviven «Estructura Organizacional» e «Identidad y Seguridad», y RF-052 aparece en «M4: Auditoría y Calidad». | Campo «Módulo / submódulo» | WP-4 necesita una decisión del líder sobre M1. |
| HN-04 | `ADR-001` ya está ocupado (stack visual PrimeReact + Tailwind). | `docs/architecture/adr/` | El ADR de estilo arquitectónico será **ADR-002**; el de persistencia (F2-05), **ADR-003**. |
| HN-05 | Ninguna ficha define qué lleva un activo a `EN_MANTENIMIENTO`. | `modelos-estado.md`, sección 1.1 | Se resuelve junto con C-11 y C-22 en WP-1/WP-3. |
| HN-06 | RF-030 (Esencial) exige la conformidad de RF-045 (Deseable) para cerrar incidencias, o un «plazo de observación» que no está definido. Sin RF-045 en el MVP, las incidencias no se pueden cerrar. | RF-030 RN-INC-03 | Decisión obligatoria en WP-2 (C-10 / D-09). |

---

## 2. Paquetes de trabajo

**Quién ejecuta:** **Agente** = redacción y verificación con IA, revisada por el líder · **Líder** = líder del proyecto · **Área usuaria** = OTIC, Control Patrimonial, responsables de laboratorio y Coordinación de Soporte.

### WP-1 — Conciliación de los 24 conflictos restantes (F1-03, F1-04: diagnóstico)

**Ejecuta:** Agente · **Salida:** `docs/requirements/conciliacion-conflictos.md`

Para cada conflicto, leer las fichas implicadas y clasificarlo en una de tres categorías:

- **R — Resuelto en v2.0:** las fichas ya lo corrigen; se anota la regla y el CA que lo prueban.
- **T — Residual técnico:** se corrige sin decisión de negocio (contrato, redacción, consistencia).
- **N — Requiere decisión de negocio:** pasa a WP-2 con la pregunta y las opciones.

Clasificación preliminar, a confirmar en WP-1:

| Conflicto | Sev. | RF | Tema | Clase probable | Decisión ligada |
|---|---|---|---|---|---|
| C-04 | ALTA | 009, 013, 042 | Código patrimonial estable tras traslado | R (RF-009 RN-ACT-08) | D-02 |
| C-06 | ALTA | 043, 014 | Baja en etapas con autoridad | R/N (verificar quién autoriza) | D-03 |
| C-07 | ALTA | 041, 007, 038 | Importación: filas inválidas y reintentos | N | D-13 |
| C-08 | ALTA | 010, 015, 047 | Campos públicos del QR | N | D-06, D-11 |
| C-09 | ALTA | 002, 005, 018, 034 | Roles sin autorización uniforme | T + N | D-05 |
| C-10 | ALTA | 018, 023, 030, 045 | Quién ejecuta cada transición; cierre sin RF-045 | T (tabla 2.1 del modelo) + N (HN-06) | D-09 |
| C-11 | ALTA | 026–028 | Ejecución de preventivos | N (+ HN-05) | D-14 |
| C-13 | ALTA | 031, 037 | Historial de dominio vs auditoría técnica | T | — |
| C-14 | ALTA | 038, 041 | Idempotencia durable | T | — |
| C-17 | ALTA | 037 | Auditoría ligada a la transacción | T | — |
| C-19 | ALTA | 034 | Nivel de firma exigido | N | — (nueva D-15) |
| C-22 | ALTA | 005, 013 | Ubicación excepcional (tránsito, reparación externa) | N (+ HN-05) | — (nueva D-16) |
| C-23 | ALTA | 001, 002 | Sesión, CSRF, revocación | T | D-05 |
| C-24 | ALTA | 001–048 | Fuente normativa no aprobada | N (acta) | D-01 |
| C-26 | ALTA | Arquitectura | Microservicios y K8s sin estudio | T (ADR-002, WP-6) | D-12 |
| C-12 | MEDIA | 028, 044 | Ventanas de aviso 7 y 3 días | T | — |
| C-15 | MEDIA | 035 | Contrato de exportación | T | — |
| C-16 | MEDIA | 033, 036 | «Tiempo real» vs caché 60 s | T | — |
| C-18 | MEDIA | 040 | Liveness y readiness | T | — |
| C-20 | MEDIA | 009, 012, 021 | Unicidad y normalización | T | — |
| C-21 | MEDIA | 022 | Prioridad inflada por tipo de equipo | R (RF-022 RN-INC-10) | — |
| C-25 | MEDIA | 020, 037, 047, 048 | Minimización y retención de datos personales | N | D-11 |
| C-27 | MEDIA | 017, 033, 040 | Umbrales sin percentil ni entorno | T (WP-5) | — |
| C-28 | MEDIA | 048, 042 | Ciclo de préstamo | N | D-08 |

**Criterio de terminado:** los 24 conflictos clasificados con evidencia (ficha y línea); lista final de preguntas para WP-2.

### WP-2 — Decisiones de negocio con el área usuaria (F1-03, F1-04: decisiones)

**Ejecuta:** Líder + Área usuaria (el Agente prepara el material) · **Salida:** `docs/requirements/decisiones-negocio.md` (acta con fecha, asistentes y decisión por pregunta)

1. El Agente prepara un cuestionario con una pregunta por decisión, opciones concretas, la recomendada primero y el impacto de cada una.
2. Se agrupan las preguntas por responsable, para una sola sesión por área:

| Sesión | Responsable | Decisiones |
|---|---|---|
| S-A | Control Patrimonial | P-01 (roles de la baja), P-06 (depósitos como laboratorios) |
| S-B | OTIC / TI | P-02 (reporte anónimo desde el QR), P-03 (cuentas de docentes y estudiantes), P-07 (fuente normativa), P-08 (retención de datos); además D-07 (SMTP) y D-12 (topología y volumen, para ADR-002) |
| S-C | Coordinación de Soporte y responsables de laboratorio | P-04 (cierre sin RF-045), P-05 (preventivos y `EN_MANTENIMIENTO`), P-09 (diferir préstamos); además D-10 (fallas repetidas) |

Las preguntas P-01 a P-09, con sus opciones, están en `docs/requirements/conciliacion-conflictos.md`, sección 4 (resultado de WP-1).

3. **Regla de desbloqueo (riesgo R-01 del plan padre):** si un área no responde en 5 días hábiles, el líder decide con la opción recomendada, la registra como decisión provisional en el acta y la marca para revisión en F5 (UAT).

**Criterio de terminado:** cada pregunta tiene respuesta firmada o decisión provisional del líder.

### WP-3 — Aplicar resoluciones a las fichas (F1-03, F1-04: edición)

**Ejecuta:** Agente con la skill `make-rf` · **Depende de:** WP-1 (clase T) y WP-2 (clase N)

1. Corregir primero los residuales técnicos (clase T), sin esperar a WP-2.
2. Aplicar las decisiones de WP-2 en cuanto se firmen.
3. Cada ficha modificada sube de versión, registra la decisión en su historial y añade un CA por regla nueva.
4. Actualizar `modelos-estado.md` si cambia un estado o una transición.
5. Ejecutar `lint_rf.py` sobre las 89 fichas.

**Criterio de terminado:** 0 conflictos BLOQUEANTE o ALTA abiertos; MEDIA resueltos o diferidos a R2 con justificación; 89/89 fichas con 0 errores y 0 `[PENDIENTE]`.

### WP-4 — Catálogo canónico de módulos (F1-06)

**Ejecuta:** Agente (el Líder decide M1) · **Salida:** `docs/requirements/catalogo-modulos.md`

Propuesta inicial, con el nombre más usado en las fichas:

| Módulo | Nombre canónico propuesto | Fichas con el nombre exacto |
|---|---|---|
| M1 | Identidad, Seguridad y Estructura Organizacional | 1 de 8 (decisión del Líder: unir o separar) |
| M2 | Inventario y Activos TI | 22 de 31 |
| M3 | Soporte y Mantenimiento | 18 de 24 |
| M4 | Analítica y Reportes | 7 de 14 |
| M5 | Seguridad, Integridad y Observabilidad | 4 de 4 |
| M6 | Gestión Académica de Laboratorios | 5 de 8 |

Pasos: definir propósito y submódulos de cada módulo; reasignar RF-052; normalizar el campo «Módulo / submódulo» de las 89 fichas con un script y verificar con `grep` que solo quedan 6 nombres.

**Criterio de terminado:** exactamente 6 nombres de módulo en las 89 fichas.

### WP-5 — Catálogo de RNF (F1-07)

**Ejecuta:** Agente · **Salida:** `docs/requirements/catalogo-rnf.md` y tabla de renumeración

1. Extraer todas las redacciones de RNF de las 89 fichas (con su ficha de origen).
2. Agruparlas por significado según las características de ISO/IEC 25010 (seguridad, fiabilidad, eficiencia, mantenibilidad, usabilidad, compatibilidad).
3. Asignar identificadores nuevos y estables (`RNF-SEG-01`, `RNF-REN-01`, etc.), cada uno con métrica, umbral, percentil, entorno de medición y método de verificación. Los umbrales sin evidencia de carga (C-27) se declaran **provisionales** hasta medirlos en F5.
4. Reemplazar la sección 6.2 de las 89 fichas usando la tabla de renumeración, con un script.
5. Verificar que toda referencia a RNF en las fichas existe en el catálogo.

**Criterio de terminado:** cada RNF citado en las fichas existe en el catálogo con método de verificación; ningún identificador tiene dos significados.

### WP-6 — ADR-002: estilo arquitectónico (F1-09)

**Ejecuta:** Agente (redacta) + Líder (aprueba) · **Salida:** `docs/architecture/adr/ADR-002-estilo-arquitectonico.md`

Contenido: monolito modular NestJS + PostgreSQL 16 + Redis 7 para el MVP, desplegado con Docker Compose en OTIC; RabbitMQ y Kubernetes descartados para el MVP, con criterios medibles de activación (volumen, concurrencia, equipos independientes). Cierra C-26 y depende de D-12 (topología y volumen reales); si D-12 no llega a tiempo, se aprueba con los supuestos explícitos.

**Criterio de terminado:** ADR aprobado por el Líder.

### WP-7 — Matriz de trazabilidad v2.0 (F1-08)

**Ejecuta:** Agente · **Depende de:** WP-3, WP-4 y WP-5 · **Salida:** `docs/requirements/matriz-rf-arquitectura.md` v2.0 y `scripts/requirements/check-matriz.mjs`

1. Generar la matriz **desde las fichas**: RF → título → prioridad → módulo → ruta web → endpoint → tabla → contrato → prueba.
2. Script de verificación que compara la matriz con las fichas (títulos, módulos y prioridades 1:1) y falla ante cualquier diferencia; se ejecuta en CI.

**Criterio de terminado:** el script pasa sin diferencias.

### WP-8 — Directivas de agentes alineadas (F1-12)

**Ejecuta:** Agente + Líder · **Salida:** `AGENTS.md`, `GEMINI.md`, `CODEX.md` y `.github/copilot-instructions.md` corregidos

Reemplazar la descripción del sistema escolar «Guamán Poma de Ayala» (carpetas `frontend/` y `backend/`, 5 squads, 89 RF de otro dominio) por SGL-UNSCH: activos TI y laboratorios (IS-488), `apps/web`, `apps/api`, `packages/contracts`, roles RBAC reales y equipo real. Conservar las secciones vigentes (§4 ramas, §5 PrimeReact, §11 toolkit).

**Criterio de terminado:** ningún archivo de directivas menciona el sistema escolar ni rutas inexistentes. **Necesita del Líder:** la lista real del equipo y sus responsabilidades.

### WP-9 — Validación y priorización (F1-05, F1-10)

**Ejecuta:** Líder + Área usuaria · **Depende de:** WP-3 · **Salida:** acta de validación y acta de priorización

1. Recorrer con el área usuaria las fichas Esenciales modificadas desde v2.0 (las Deseables y Opcionales, por muestreo).
2. Confirmar el alcance del MVP = 47 Esenciales, o mover RF por control de cambios. Revisar en particular RF-045 (HN-06) y RF-048 (D-08).

**Criterio de terminado:** actas firmadas.

### WP-10 — Línea base y control de cambios (F1-11)

**Ejecuta:** Líder (el Agente prepara) · **Depende de:** todos los anteriores

1. Acta de aprobación de la línea base y de la fuente normativa (C-24).
2. Etiqueta `change-request` y plantilla de issue de control de cambios (impacto en RF, módulo, prueba y plan).
3. Tag `rf-baseline-v1.0` sobre el commit aprobado en `dev`.

**Criterio de terminado:** checklist G1 completo (sección 4).

---

## 3. Cronograma

| Semana | Fechas | Paquetes | Hito |
|---|---|---|---|
| S3 | 23–27 nov | WP-1, WP-4, WP-6, WP-8; inicio de WP-5; cuestionario de WP-2 listo el miércoles 25 | Conciliación publicada y sesiones S-A, S-B y S-C agendadas |
| S4 | 30 nov – 4 dic | Sesiones WP-2; WP-3 (residuales técnicos y decisiones firmadas); fin de WP-5 | 0 conflictos ALTA abiertos |
| S5 | 7–11 dic (8 y 9 de diciembre son feriados) | WP-7, WP-9, WP-10 | **G1: viernes 11 de diciembre** |

```
S3  WP-1 ──┬──────────────► WP-3 (técnicos) ─┐
           └─► WP-2 (prep) ─► WP-2 (sesiones) ┴─► WP-3 (decisiones) ─┐
S3  WP-4 ───────────────────────────────────────────────────────────┤
S3  WP-5 ──────────────────────────────────────────────────────────┤─► WP-7 ─► WP-9 ─► WP-10 ─► G1
S3  WP-6 ─────────────────────────────────────────────────────────────────────────────┘
S3  WP-8 ─────────────────────────────────────────────────────────────────────────────┘
```

**Impacto en el plan padre:** G1 estaba previsto para el fin de S2 (20-nov). El cierre el 11-dic supone **3 semanas de retraso**. F2 (fundación técnica) no depende de G1 y debe avanzar en paralelo para no trasladar el retraso entero a F4. La sección 1 del plan padre debe actualizarse cuando se apruebe este plan.

---

## 4. Checklist de la compuerta G1

| Criterio G1 (plan padre §2.2) | Paquete | Verificación |
|---|---|---|
| 0 conflictos BLOQUEANTE o ALTA abiertos; MEDIA resueltos o diferidos | WP-1, WP-2, WP-3 | `conciliacion-conflictos.md` sin filas abiertas |
| 89/89 fichas con 0 errores y 0 `[PENDIENTE]` | WP-3 | `python .claude/skills/make-rf/scripts/lint_rf.py "docs/fase de rfh/fichas_rf/"*.md` |
| Catálogo RNF con método de verificación por RNF | WP-5 | Revisión del catálogo + script de referencias |
| Matriz v2.0 coincide 1:1 con las fichas | WP-7 | `node scripts/requirements/check-matriz.mjs` |
| ADR de estilo arquitectónico aprobado | WP-6 | `ADR-002` con estado «Aceptado» |
| Acta firmada y tag `rf-baseline-v1.0` | WP-10 | Acta en `docs/requirements/` y `git tag -l rf-baseline-v1.0` |
| *(Adicional)* Directivas de agentes alineadas | WP-8 | `grep -ri "Guamán Poma" AGENTS.md GEMINI.md CODEX.md .github/` sin resultados |

---

## 5. Riesgos

| ID | Riesgo | Mitigación |
|---|---|---|
| RC-01 | El área usuaria no agenda las sesiones antes del 4-dic. | Regla de desbloqueo de WP-2: decisión provisional del líder a los 5 días hábiles. |
| RC-02 | La renumeración de RNF (WP-5) rompe referencias en las 89 fichas. | Cambio por script con tabla de correspondencia y verificación automática de referencias. |
| RC-03 | WP-1 descubre más conflictos de los 24 registrados. | Se registran como C-29 en adelante; solo los BLOQUEANTE y ALTA bloquean G1. |
| RC-04 | Las decisiones de WP-2 obligan a cambiar RF Esenciales y el MVP crece. | Se evalúan en WP-9 contra la capacidad; lo que exceda pasa a R2 por control de cambios. |
| RC-05 | Los feriados del 8 y 9 de diciembre reducen S5 a tres días. | WP-7 se prepara en S4 con los datos disponibles y solo se regenera en S5. |
