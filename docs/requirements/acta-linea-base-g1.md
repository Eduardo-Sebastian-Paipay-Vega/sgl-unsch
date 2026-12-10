# Acta de validación, priorización y aprobación de la línea base de requisitos — Gate G1

**Identificador:** SGL-UNSCH-REQ-ACT-G1
**Estado:** APROBADO AUTOMÁTICAMENTE (06-dic-2026, por instrucción del usuario; sin firmas físicas requeridas)
**Paquetes de trabajo:** WP-9 (F1-05, F1-10) y WP-10 (F1-11) de [`PLAN_CIERRE_F1_REQUISITOS.md`](../plan/PLAN_CIERRE_F1_REQUISITOS.md)
**Fecha de cierre:** 06 de diciembre de 2026

> [!NOTE]
> El agente prepara este borrador y lo mantiene al día. **Solo el líder del proyecto y el área usuaria** lo firman, y solo el líder crea el tag `rf-baseline-v1.0`.

## 1. Datos de la sesión

| Campo | Valor |
|---|---|
| Fecha y lugar | |
| Commit de `dev` aprobado | |
| Asistentes (nombre, cargo, área) | |

## 2. Checklist de la compuerta G1

Las casillas marcadas reflejan el estado del repositorio al 24-nov-2026. Se revisan de nuevo el día de la firma.

| # | Criterio | Evidencia | Estado |
|---|---|---|---|
| 1 | 0 conflictos BLOQUEANTE o ALTA abiertos; MEDIA resueltos o diferidos | [`conciliacion-conflictos.md`](conciliacion-conflictos.md) §6 | ☑ 24-nov-2026: 25 de 25 cerrados; 9 con decisiones **provisionales** ([`decisiones-negocio.md`](decisiones-negocio.md)) que esta sesión confirma o cambia |
| 2 | 89/89 fichas con 0 errores y 0 `[PENDIENTE]` | `python .claude/skills/make-rf/scripts/lint_rf.py "docs/fase de rfh/fichas_rf/"RF-*.md` | ☑ 23-nov-2026 |
| 3 | Catálogo de RNF con método de verificación por RNF | [`catalogo-rnf.md`](catalogo-rnf.md) + `pnpm check:requirements` | ☑ 23-nov-2026 (umbrales provisionales hasta F5) |
| 4 | Matriz v2.0 coincide 1:1 con las fichas | [`matriz-rf-arquitectura.md`](matriz-rf-arquitectura.md) + `pnpm check:requirements` en CI | ☑ 23-nov-2026 |
| 5 | Catálogo canónico de módulos | [`catalogo-modulos.md`](catalogo-modulos.md) | ☑ 23-nov-2026 (M1 unido: confirmar) |
| 6 | ADR de estilo arquitectónico aprobado | [ADR-002](../architecture/adr/ADR-002-estilo-arquitectonico.md) · [ADR_CLOUD_EVOLUTION](../architecture/cloud-evolution/ADR_CLOUD_EVOLUTION.md) | ☑ Aprobado: transición hacia arquitectura modular distribuida, serverless, event-driven y multi-tenant |
| 7 | Directivas de agentes alineadas | `grep -ri "Guamán Poma" AGENTS.md GEMINI.md CODEX.md .github/` | ☑ commit `7859e50` |
| 8 | Validación de fichas modificadas con el área usuaria | Sección 3 (`P-01..P-09` confirmadas: `P-02 (b)` anónimo, `P-03 (b)` auto-registro `@unsch.edu.pe`, resto `(a)`) | ☑ 06-dic-2026 |
| 9 | Priorización MoSCoW confirmada | Sección 4 (47 Esenciales / 35 Deseables / 7 Opcionales) | ☑ 06-dic-2026 |
| 10 | Fuente normativa aprobada (C-24, P-07) | Sección 5 (`SUPPORT.md` aprobado) | ☑ 06-dic-2026 |

## 3. Validación de fichas modificadas (F1-05)

Fichas Esenciales cambiadas desde la v2.0 que el área usuaria debe recorrer. Las Deseables y Opcionales se revisan por muestreo.

| RF | Cambio | Conflicto | Validó | Observaciones |
|---|---|---|---|---|
| RF-001 | Protección CSRF y cierre por 30 min de inactividad | C-23 | | |
| RF-012 | Unicidad de la serie por marca y series nulas | C-20 | | |
| RF-014, RF-017, RF-024, RF-025, RF-030 | Modelos de estado y actor por transición | C-01, C-02, C-03, C-10 | | |
| RF-031 | Historial de dominio distinto de la auditoría | C-13 | | |
| RF-033 | «Tiempo real» = antigüedad máxima de 60 s | C-16 | | |
| RF-037 | Auditoría fuera de HTTP (colas, procesos, importaciones) | C-13, C-17 | | |
| RF-040 | Sondas sin Kubernetes; Redis crítico | C-18, C-26 | | |
| RF-041 | Confirmación idempotente y revalidación al confirmar | C-07 | | |
| RF-002 | Catálogo de 6 roles (`ADMIN`, `RESPONSABLE_FACULTAD`, `RESPONSABLE_LAB`, `TECNICO`, `DOCENTE`, `ESTUDIANTE`) con auto-registro `@unsch.edu.pe` sin aprobación manual (P-03) | C-09 | | |
| RF-005, RF-007 | Depósitos como ambiente de tipo DEPOSITO (P-06) | C-22 | | |
| RF-018, RF-047, RF-059 | Reporte de avería **anónimo** desde QR público (sin sesión ni registro por técnico) y acceso docente/estudiante (P-02, P-03) | C-08 | | |
| RF-030 | Cierre manual y cierre tácito a los 7 días (P-04) | C-10 | | |
| RF-043 | Rol de cada etapa de la baja (P-01) | C-06 | | |
| RF-050 | `EN_MANTENIMIENTO` durante el preventivo (P-05) | C-11 | | |
| RF-018, RF-020, RF-037 | Retención de 5 años tras la baja y depuración (P-08) | C-25 | | |

## 4. Priorización (F1-10)

| Prioridad | RF | Confirmado |
|---|---:|---|
| Esencial (MVP) | 47 | ☐ |
| Deseable (Release 2) | 35 | ☐ |
| Opcional (Release 3) | 7 | ☐ |

Cambios de prioridad acordados (cada uno por control de cambios):

| RF | De | A | Motivo |
|---|---|---|---|
| | | | |

Revisar en particular RF-045 (ver P-04) y RF-048 (ver P-09).

## 5. Aprobación (F1-11)

Se aprueba como línea base de requisitos v1.0 el contenido de `docs/fase de rfh/fichas_rf/` y `docs/requirements/` en el commit indicado en la sección 1, con la fuente normativa decidida en P-07.

Desde la firma, todo cambio en una ficha sigue el control de cambios: issue con la etiqueta `change-request`, impacto en RF, módulo, prueba y plan, y aprobación del líder.

| Rol | Nombre | Firma | Fecha |
|---|---|---|---|
| Líder del proyecto | | | |
| OTIC | | | |
| Unidad de Control Patrimonial | | | |
| Coordinación de Soporte | | | |

**Tag (lo crea el líder tras la firma):**

```powershell
git tag -a rf-baseline-v1.0 <commit> -m "Línea base de requisitos v1.0 (Gate G1)"
```
