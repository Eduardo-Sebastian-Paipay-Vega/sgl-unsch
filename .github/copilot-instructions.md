# GitHub Copilot & Codex Instructions — SGL-UNSCH

### Sistema de Gestión Escolar — Planteles de Aplicación "Guamán Poma de Ayala" (UNSCH)
**Servicio Social Universitario IS-480 (2026-II)**  
**Repositorio Oficial:** `https://github.com/Eduardo-Sebastian-Paipay-Vega/sgl-unsch`

Consulte las directivas maestras y catálogo de 25 skills en [AGENTS.md](../AGENTS.md) y [CODEX.md](../CODEX.md).

## 1. Principios de Desarrollo y Stack
- **Frontend:** Next.js 15 (App Router) + React 19 + TypeScript + PrimeReact 10.9.9 (modo styled, tema `unsch-lara.css`).
  - Todo cambio debe pasar `npm run lint` (0 errores) y `npm run build`.
  - Aplicar protocolo de calidad [`.agents/skills/primereact-guardian/SKILL.md`](../.agents/skills/primereact-guardian/SKILL.md).
- **Backend:** Node.js + Express/Nest + TypeScript + PostgreSQL 16 + Redis 7.
- **GitFlow:** La rama activa de trabajo es `dev`. `main` está blindada para releases y sustentaciones.

## 2. Los 5 Squads Técnicos
1. **Squad 1 - Core y Seguridad:** RF-01 al RF-14, RF-65 al RF-68, RF-72, RF-73, RF-75, RF-76 (JWT, RBAC, auditoría Ley 29733).
2. **Squad 2 - Matrícula y Asistencia:** RF-15 al RF-35, RF-74, RF-77, RF-78 (Kiosco offline IndexedDB, QR, WebSocket sync).
3. **Squad 3 - Calificaciones y Modo Excel:** RF-36 al RF-46, RF-79 al RF-82 (Planilla ágil a 60 FPS por teclado, conclusiones CNEB).
4. **Squad 4 - Analítica y Dashboards:** RF-47 al RF-58, RF-83, RF-89 (Mapas de calor, Ficha 360°, deserción escolar).
5. **Squad 5 - Secretaría y Portal Web:** RF-59 al RF-64, RF-69 al RF-71, RF-84 al RF-88 (Libretas PDF vectoriales, verificación QR SHA-256).

## 3. Catálogo de Skills en el Repositorio
El repositorio cuenta con 25 habilidades modulares ubicadas en `.agents/skills/` (y espejo en `.claude/skills/`). Al sugerir o implementar soluciones complejas, consulte:
- `make-rf`: Redacción y verificación de requisitos funcionales v2.0 (ISO 29148).
- `project-audit-status`: Medición de salud de proyecto 0-1000 y actualización de `PROJECT-HEALTH`.
- `primereact-guardian`: Protocolo estricto para componentes PrimeReact.
- `sdd-authoring`: Documentos de diseño de software (IEEE 1016).
- `security-ciberseguridad-appsec`: OWASP Top 10, sanitización, cookies HttpOnly, prevención SQLi/XSS.
- `director-de-arte` & `frontend-design`: Diseño visual de alta fidelidad, microinteracciones y layouts asimétricos Bento Box.
