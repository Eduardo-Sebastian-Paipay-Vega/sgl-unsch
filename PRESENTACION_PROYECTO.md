# SGL-UNSCH: presentación del proyecto

**Sistema de Gestión de Laboratorios: activos TI, instrumental científico, continuidad operativa y acreditación**
Universidad Nacional de San Cristóbal de Huamanga (UNSCH), Ayacucho, Perú · Curso IS-488
Líder de proyecto y arquitectura: Eduardo Sebastián Paipay Vega ([@Eduardo-Sebastian-Paipay-Vega](https://github.com/Eduardo-Sebastian-Paipay-Vega))
Repositorio: `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch` · Corte de este resumen: 2026-11-05

---

## 1. En una frase

Una plataforma web para que la universidad sepa **qué equipos tiene cada laboratorio, en qué estado están, quién los custodia y si una práctica puede dictarse**. Además, genera la evidencia que piden SUNEDU e ICACIT y cumple la normativa peruana de patrimonio, seguridad laboral y datos personales.

## 2. El problema que resuelve

| Problema actual | Cómo responde SGL |
|---|---|
| El inventario físico no coincide con el contable (Directiva MEF 0006-2021-EF/54.01) | Código patrimonial único, QR por activo, conteos físicos y conciliación |
| Los equipos averiados quedan sin reporte ni plazos de atención | Mesa de ayuda con OTIC, triaje automático, mantenimiento preventivo y correctivo |
| La evidencia para acreditación se reúne a mano y tarde | Indicadores y dossier automático para SUNEDU, ICACIT y ABET |
| Falta control de bioseguridad, reactivos y residuos (Ley 29783) | Hojas MSDS, EPP, kardex de reactivos, residuos RESPEL y RAEE |
| Datos personales sin trazabilidad (Ley 29733) | Bitácora de auditoría inmutable (WORM) y RBAC por ámbito |

## 3. Alcance funcional: 89 requisitos en 6 módulos

| Módulo | Qué cubre | RFs |
|---|---|---|
| **M1 `identity`**: identidad y gobierno | Login `@unsch.edu.pe`, roles por facultad, escuela y laboratorio, ciclo de vida de cuentas, interoperabilidad | 001–006, 051, 077 |
| **M2 `assets`**: activos y patrimonio | Registro, UUID, código y QR, ficha técnica JSONB, búsqueda, traslados, bajas en 3 etapas, carga masiva, licencias, garantías, pasaporte digital, modo offline, kardex, residuos, cadena de custodia | 007–017, 041–043, 046, 047, 049, 053, 057, 060, 064–067, 069, 078, 081, 086 |
| **M3 `support`**: mesa de ayuda y SST | Tickets, triaje, diagnóstico, mantenimiento, máquina de estados, fallas recurrentes, préstamos, calibración ISO 17025, riesgos, base de conocimiento, MSDS y EPP, inspecciones de emergencia | 018–032, 044, 045, 048, 050, 059, 061, 068, 071–073, 075, 080, 082, 084 |
| **M4 `analytics`**: analítica y calidad | Dashboards en tiempo real, reportes CSV/XLSX, telemetría, costo total de propiedad (TCO), anomalías, dossier de acreditación, encuestas, sensores IoT | 033–036, 056, 070, 072, 074, 087–089 |
| **M5 `integrity`**: integridad del núcleo | Auditoría inmutable, idempotencia (`Idempotency-Key`), concurrencia optimista, health checks, auditoría de consistencia | 037–040, 052 |
| **M6 `academic`**: prácticas académicas | Matrícula por puesto, asistencia, plano 2D de sala, reservas, verificación previa a la práctica (*Lab Readiness*), plan B ante fallas, Open Lab, bitácora de investigación | 054, 055, 058, 062, 063, 076, 079, 083, 085 |

Las 89 fichas están en [docs/fase de rfh/fichas_rf/](docs/fase%20de%20rfh/fichas_rf/) con plantilla RF v2.0 (ISO/IEC/IEEE 29148). Prioridad: **47 esenciales, 35 deseables y 7 opcionales**. Las 89 están en estado **"Propuesto"**.

### Reglas de negocio no negociables
- **Estados separados (CR-01):** la condición técnica (`OPERATIVO`, `EN_FALLA`, `EN_MANTENIMIENTO`, `DESCONOCIDO`), la situación patrimonial (`ACTIVO`, `BAJA_EN_TRAMITE`, `DE_BAJA`), la custodia y las reservas se registran por separado. Una reserva no cambia la condición del equipo.
- **Mantenimiento fallido (CR-02):** si el resultado es `FALLIDO`, el activo no puede volver a `OPERATIVO` ni el ticket cerrarse.
- **Idempotencia (CR-06):** los traslados, bajas, calibraciones y despachos exigen `Idempotency-Key`.
- **QR público seguro:** solo muestra la ficha técnica. Nunca muestra nombres, DNI, IP ni costos.

### Roles
`ADMIN_GENERAL_OTIC` · `DECANO_FACULTAD` · `DIRECTOR_ESCUELA` · `RESPONSABLE_LABORATORIO` · `TECNICO_SOPORTE_OTIC` · `DOCENTE_UNSCH` · `ESTUDIANTE_UNSCH` · `CONTROL_PATRIMONIAL`

## 4. Arquitectura y stack

```
Next.js 15 · React 19 · PrimeReact 10.9.9 (Lara) · Tailwind 3.4 · Lucide      apps/web   :3000
                    │  tipos compartidos: packages/contracts
NestJS 10 · Node 22 · monolito modular (6 dominios) · Swagger /api/docs       apps/api   :3001/api/v1
                    │
PostgreSQL 16 (UUID, JSONB, auditoría append-only)  +  Redis 7 (revocación JWT, colas)
```

- **Monorepo** con pnpm workspaces (`pnpm@11.3.0`). Infraestructura en Docker Compose: postgres, redis, api y web.
- **Monolito modular, no microservicios:** límites claros entre módulos con transacciones ACID nativas. Ningún módulo depende de `analytics`. `integrity` es transversal.
- **ADR-001:** PrimeReact + Tailwind + Lucide. Ant Design queda excluido.
- **White-label:** colores UNSCH por defecto (verde `#00482B`, azul `#002855`, dorado `#D4AF37`) inyectados como variables `--brand-*` desde `InstitutionProvider`. Otra universidad cambia la marca con variables `NEXT_PUBLIC_INSTITUTION_*`, sin tocar código.
- **Comercialización:** dos modalidades. *On-premise* con una instancia por universidad, o SaaS multi-tenant con PostgreSQL RLS por `tenant_id`.

## 5. Marco normativo

Ley 29733 y D.S. 016-2024-JUS (datos personales) · Ley 30220 (Universitaria) · Directiva MEF 0006-2021-EF/54.01 (bienes patrimoniales) · Ley 29783 (Seguridad y Salud en el Trabajo) · licenciamiento SUNEDU (Res. 050-2018-SUNEDU/CD, en [docs/docs entrada/](docs/docs%20entrada/)) · ICACIT/ABET.

## 6. Estado real a la fecha

**Etapa: cimientos.** La arquitectura, los contratos y la documentación están definidos. La lógica de negocio todavía no está implementada.

| Pieza | Estado verificado en el código |
|---|---|
| Documentación | Completa en diseño: blueprint, 7 documentos de arquitectura, ADR-001, 89 fichas RF, auditoría de consistencia, especificación de 10 capacidades estratégicas |
| Contratos (`packages/contracts`) | DTOs y enums de los 6 dominios |
| Backend (`apps/api`) | 7 módulos con unas 25 rutas declaradas. **Todos los servicios de negocio lanzan `NotImplementedException` (27 métodos)**. Solo `/health` responde, y devuelve los servicios como "up" de forma fija, sin consultar la BD |
| Seguridad | Guard RBAC, interceptor de auditoría, filtro de errores. Login y JWT sin implementar |
| Frontend (`apps/web`) | Login y pantallas de activos, laboratorios, incidencias y analítica como **maquetas estáticas** (botones deshabilitados). 3 componentes reutilizables: `StatusBadge`, `EmptyState`, `LoadingSkeleton` |
| Base de datos | Migración `001` con **11 tablas** núcleo (facultades, escuelas, laboratorios, puestos, usuarios, roles, activos, tickets, auditoría…). Seed de catálogo institucional |
| Pruebas | 1 prueba estructural (verifica que `AppModule` existe) |
| CI | GitHub Actions: lint, typecheck y build en `dev` y `main` |
| Salud del proyecto (README) | "N/D — no verificable" (última auditoría: 2026-10-23) |

### Hoja de ruta (blueprint, 8 sprints)
1. **Núcleo y acceso** (S1–2): monorepo, catálogo institucional, login y RBAC. *Hoy se tienen la estructura y el esquema, falta la autenticación.*
2. **Inventario, QR y mesa de ayuda** (S3–4): laboratorios piloto **LA-18 y LA-30**.
3. **Prácticas, plano 2D y SST** (S5–6).
4. **Analítica, acreditación e IoT** (S7–8).

**Criterio de éxito:** en el LA-18, un docente confirma en el plano 2D que sus 30 puestos están aptos. Un alumno reporta una falla por QR y el técnico la resuelve con el historial íntegro. Al final del semestre, el director genera con un clic el dossier para ICACIT.

## 7. Cómo ejecutarlo

```bash
cp .env.example .env
pnpm install
pnpm docker:up        # PostgreSQL 16 + Redis 7
pnpm db:migrate
pnpm dev              # web :3000 · api :3001/api/v1 · Swagger :3001/api/docs
pnpm typecheck && pnpm build && pnpm test
```

Ramas: `main` (protegida, solo releases) ← `dev` (integración) ← `feature/*`, `fix/*`. Commits con Conventional Commits.

## 8. Mapa del repositorio

```
apps/api           Backend NestJS (modules/: identity, assets, support, academic, analytics, integrity, health)
apps/web           Frontend Next.js (app/(auth), app/(dashboard), shared/, modules/)
packages/contracts Tipos compartidos front ↔ back
database/          migrations/001_initial_schema.sql · seeds/
infra/docker/      docker-compose.yml + Dockerfiles
docs/architecture/ 00 auditoría · 01 mapa modular · 02 dependencias · 03 frontend · 04 backend · 05 BD · 06 multi-universidad · adr/
docs/fase de rfh/  89 fichas RF + evaluación, auditoría de consistencia, 10 capacidades, diagnóstico SUNEDU
docs/requirements/ Matriz RF → arquitectura
.agents/ .claude/  25 skills para agentes de IA (make-rf, project-audit-status, primereact-guardian, sdd-authoring…)
```

**Lectura recomendada:** este archivo → [README.md](README.md) → [SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md](SGL_UNSCH_BLUEPRINT_ARQUITECTURA.md) → [01-mapa-modular](docs/architecture/01-mapa-modular.md) → fichas RF del módulo que te toque.

## 9. Inconsistencias que conviene corregir

1. **[AGENTS.md](AGENTS.md) describe otro proyecto:** un "Sistema de Gestión Escolar Guamán Poma de Ayala" (IS-480, 5 squads, matrícula, notas CNEB, rutas `frontend/` y `backend/`) que no corresponde a este repositorio (SGL de laboratorios, IS-488, `apps/web` y `apps/api`). Cualquier agente de IA que lo lea recibirá instrucciones equivocadas.
2. **Licencia:** [LICENSE](LICENSE) y el README dicen MIT, pero `package.json` dice `UNLICENSED`.
3. **Conteos de RF por módulo:** [01-mapa-modular](docs/architecture/01-mapa-modular.md) indica M2=27, M3=26, M4=10 y M6=13, pero las listas suman 28, 29, 11 y 9. Además, **RF-072 aparece en M3 y en M4**.
4. **Health check:** reporta BD, Redis y almacenamiento como "up" sin comprobarlos. Contradice el RF-040.
