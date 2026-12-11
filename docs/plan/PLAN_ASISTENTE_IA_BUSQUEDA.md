# Plan de implementación — Buscador inteligente y Asistente con IA (Cloudflare Workers AI + Vectorize)

**Fecha:** 11-dic-2026 · **Estado:** PROPUESTO (CHG redactado: [CHG-0007](../../.change-management/changes/CHG-0007.md), `PROPOSED`, pendiente de aprobación del líder; preparación de la F0 en [FASE0_ASISTENTE_IA_BUSQUEDA.md](FASE0_ASISTENTE_IA_BUSQUEDA.md)) · **Release sugerida:** R2
**Base de alcance:** RF-073 *Base de Conocimientos Técnicos y Autoservicio de Diagnóstico* (Deseable, M3) y la restricción del `PLAN_MAESTRO.md` §VI.4: *«el asistente documental (RAG) solo recupera documentos autorizados»*; **excluidos** el entrenamiento de modelos propios y las decisiones automáticas de baja o diagnóstico final por IA.

> [!IMPORTANT]
> Las partes 1 y 2 amplían el alcance de RF-073 (portal público y búsqueda transversal). Antes de implementarlas hay que abrir un **CHG** en `.change-management/changes/` y, si el líder lo aprueba, reflejarlo en las fichas RF. No se crean roles, estados ni tablas fuera de lo aprobado.

---

## 0. Qué es y cómo funciona (RAG)

1. **Indexar:** los textos autorizados (artículos de conocimiento, procedimientos, fichas públicas de laboratorios, FAQ) se dividen en fragmentos. Un modelo de *embeddings* de Workers AI convierte cada fragmento en un vector, que se guarda en **Vectorize** con metadatos: `facultad_id`/`laboratorio_id` (ámbito; el MVP no es multi-tenant, PLAN_MAESTRO §VI.5, ver D-IA-03 del CHG-0007), `tipo`, `visibilidad`, `roles`, `url`, `actualizado_en`.
2. **Buscar:** la pregunta del usuario se convierte en vector y Vectorize devuelve los fragmentos más parecidos, **filtrados por permisos**.
3. **Responder (asistente):** un modelo de texto de Workers AI redacta la respuesta **solo con esos fragmentos** y **cita las fuentes**. Si no hay fragmentos relevantes, responde «No encuentro información sobre eso» en lugar de inventar.

**Componentes Cloudflare:** Workers AI (embeddings multilingües y modelo de texto con buen español, a elegir en la Fase 0), Vectorize (índice), Queues y Workflows (reindexado; ya existen), KV (caché de respuestas frecuentes; ya existe), AI Gateway (límites, caché y registro de uso; gratuito) y Turnstile en lo público (ya existe).
**Alternativa gestionada:** *AI Search* de Cloudflare, que indexa desde R2 sin código de indexado. Es más rápida de montar, pero da menos control de permisos por fila. Se evalúa en la Fase 0.

---

## Parte 1 — Landing: buscador y asistente públicos

**Usuario:** visitante anónimo, estudiante o docente sin iniciar sesión.
**Qué ve:** en `/`, un buscador destacado («¿Qué laboratorio tiene microscopios?», «¿Cómo reporto una falla?») y un botón **Preguntar al asistente** que abre un panel lateral de chat.

| Paso | Entregable |
|---|---|
| 1.1 | Corpus **solo público**: directorio de laboratorios (`/api/v1/public/laboratorios`), FAQ del landing y guías de uso publicadas. Nada con `visibilidad ≠ PUBLICA` |
| 1.2 | Endpoint `POST /api/v1/public/asistente` en un Worker (sin Container, para evitar el arranque en frío), con Turnstile y rate limiting por IP |
| 1.3 | UI en `apps/web/src/modules/landing/` (ruta permitida por `scope.json`): caja de búsqueda y panel de chat con *streaming*, citas enlazadas y aviso «Respuestas generadas por IA; verifique en la fuente» |
| 1.4 | Accesibilidad WCAG 2.2 AA: foco, `aria-live` para la respuesta y compatibilidad con teclado |

**Criterio:** responde en < 3 s, siempre con al menos una cita, y nunca muestra datos internos.

## Parte 2 — Búsqueda inteligente en el sistema (dashboard)

**Usuario:** cualquier rol autenticado.
**Qué ve:** un buscador global (atajo `Ctrl+K`) que entiende lenguaje natural y devuelve resultados mezclados y agrupados: activos, laboratorios, incidencias, artículos de conocimiento y procedimientos.

| Paso | Entregable |
|---|---|
| 2.1 | Indexado por dominio: artículos y procedimientos (RF-073), fichas de activos y laboratorios (solo campos descriptivos) e incidencias cerradas con su solución |
| 2.2 | **Seguridad:** cada consulta filtra en Vectorize por los ámbitos del usuario (facultad/laboratorio), igual que RLS. Después se **revalida en PostgreSQL** que el usuario puede ver cada resultado antes de mostrarlo |
| 2.3 | Búsqueda híbrida: vectorial y por palabras clave (código patrimonial, n.º de serie), porque los códigos exactos no se encuentran bien solo con vectores |
| 2.4 | Reindexado por eventos: al crear o editar un registro, el Outbox publica en Queues y un consumidor actualiza Vectorize. Además, un Workflow nocturno reconcilia el índice |
| 2.5 | UI PrimeReact (protocolo G0–G6): `AutoComplete`/`Dialog` con resultados por categoría y estados vacío y error |

**Criterio:** un registro sin permiso nunca aparece (prueba automatizada por rol), y un registro nuevo aparece en ≤ 1 min.

## Parte 3 — Asistente técnico (dashboard)

**Usuario:** TÉCNICO, RESPONSABLE_LAB y DOCENTE.
**Qué hace:** chat que responde con la base de conocimientos y los procedimientos («El espectrofotómetro da error E-12, ¿qué reviso?»), propone pasos de diagnóstico citando artículos y ofrece **«Crear incidencia con este resumen»**. El usuario siempre confirma.

| Paso | Entregable |
|---|---|
| 3.1 | Endpoint `POST /api/v1/asistente/consultas` (Worker de soporte, sesión vía SessionDO), con historial corto por conversación en un Durable Object |
| 3.2 | *Prompt* de sistema fijo: responder solo con el contexto recuperado, citar, no decidir bajas ni diagnósticos finales y derivar a un técnico ante riesgo SST |
| 3.3 | Acciones sugeridas como botones (crear incidencia, abrir artículo), nunca ejecutadas por la IA |
| 3.4 | Valoración 👍/👎 por respuesta, guardada para mejorar artículos (no para entrenar modelos) |
| 3.5 | Auditoría: pregunta, fuentes usadas y usuario, en `auditoria` (M5) |

**Criterio:** ≥ 80 % de respuestas útiles en un set de 30 preguntas reales de OTIC; 0 respuestas sin cita.

---

## Fases y orden

| Fase | Contenido | Duración estimada |
|---|---|---|
| **F0** | CHG de alcance; elegir modelos (prueba con 30 preguntas en español); decidir Vectorize propio o AI Search; métricas base | 2–3 días |
| **F1** | Infra: índice Vectorize, AI Gateway, bindings `AI`/`VECTORIZE` en Workers, pipeline de indexado y reindexado | 3–4 días |
| **F2** | Parte 1 (landing público) — el corpus es el más pequeño y no tiene datos sensibles | 3 días |
| **F3** | Parte 2 (búsqueda global con permisos) | 5 días |
| **F4** | Parte 3 (asistente técnico) | 5 días |
| **F5** | Evaluación, ajuste de *prompts*, pruebas de seguridad (inyección de instrucciones, fuga entre facultades) y manual de usuario | 3 días |

**Requisito previo:** la Base de Conocimientos (RF-073) necesita **artículos cargados**; hoy la base de producción está vacía. Sin contenido, el asistente no tiene de dónde responder.

## Costos (verificar en la página de precios vigente)

- **Workers AI:** cuota diaria gratuita de *neurons*; con un piloto universitario se espera estar dentro o muy cerca de ella. Una caché de respuestas frecuentes en KV reduce el consumo.
- **Vectorize:** incluido con límites en Workers Paid; un corpus de miles de fragmentos es pequeño.
- **AI Gateway:** gratuito; se usa para limitar el gasto por día.
- **Control:** alerta de gasto en Billing → Notifications y límite diario de consultas por usuario.

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| La IA inventa datos | Respuesta solo con contexto recuperado, citas obligatorias y «no encuentro información» como salida válida |
| Fuga de datos entre facultades | Filtro por metadatos, revalidación en PostgreSQL con RLS y pruebas automatizadas por rol |
| Inyección de instrucciones en documentos | Tratar el contenido indexado como datos; *prompt* de sistema fijo; las acciones nunca se ejecutan sin confirmación |
| Costo descontrolado | AI Gateway con límites, rate limiting, caché y alerta de gasto |
| Calidad en español técnico | Selección de modelo en F0 con preguntas reales; glosario de términos UNSCH en el *prompt* |
