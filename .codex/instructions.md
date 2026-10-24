# OpenAI Codex Instructions — SGL-UNSCH

Consulte las directivas maestras y catálogo de 25 skills en [CODEX.md](../CODEX.md) y [AGENTS.md](../AGENTS.md).

## Reglas Obligatorias:
1. Secuencia de lectura canónica: [.agents/rules/orden_lectura_obligatorio.md](../.agents/rules/orden_lectura_obligatorio.md).
2. Arquitectura de 5 Squads y GitFlow ligero: rama `dev` para desarrollo e integración continua.
3. Habilidades ejecutables en `.agents/skills/` con invocación `$skill-name`.
4. Calidad: Frontend Next.js requiere `npm run lint` (0 errores) y `npm run build`.
