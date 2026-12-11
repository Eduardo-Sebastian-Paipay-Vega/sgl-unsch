# Verificación del landing — 2026-12-10

## Alcance

- Ruta pública verificada: `/`.
- Capturas revisadas: escritorio 1440×900, tableta 768×1024 y móvil 390×844.
- Cambios productivos limitados a `apps/web/src/modules/landing/` y `apps/web/public/brand/`.
- Las pantallas autenticadas redirigen a `/login`; no se modificaron.

## Resultados visuales

| Comprobación | Resultado |
|---|---|
| Carrusel de capturas en escritorio, tapa abierta y escala estática | PASS |
| Carga de las 9 imágenes promocionales en el landing | PASS |
| Overflow horizontal en 1440, 768 y 390 px | PASS |
| Selección de módulos con teclado (Tab y Enter); foco visible | PASS |
| Captura manual de navegador | [landing-modules-desktop-final.png](../../.playwright-mcp/landing-modules-desktop-final.png) |
| Herramienta `capture-landing.mjs` | NOT_RUN: Playwright no instalado como dependencia del workspace |
| Visita de dashboards internos | NOT_RUN: fuera de alcance; requiere autenticación |

## Activos

- Hero: PNG 1,872,031 B → WebP 99,714 B, 1672×941 (−94.7 %).
- Cinco capturas de módulos: 171,828 B → 139,716 B total (−18.7 %), tamaños conservados en 800×500 y 385×835.
- Next.js sirve las imágenes con su optimizador estándar WebP y calidad predeterminada 75.

## Calidad de código

- Auditor PrimeReact 10.9.9: PASS, 0 errores/avisos.
- ESLint: PASS, 0 errores y 2 avisos preexistentes fuera del landing.
- Typecheck: FAIL en `apps/web/cloudflare-worker.ts:1`, `@ts-expect-error` no usado.
- Build: FAIL por el mismo error de tipos.
- Vitest web: 194/195; un test de `AppSidebar` excedió el timeout de 5 s. No se modificó ese módulo.
- Guard de alcance: no concluyente; el snapshot del 20-nov-2026 registra 1,692 rutas previas fuera del alcance actual. La revisión directa del diff de esta tarea confirma solo archivos bajo la allowlist de la portada.

## Riesgos y límites

- Las fuentes promocionales son capturas de 800×500 px; no hay una fuente de mayor resolución en el repo y el área interna exige autenticación. La mejora visual proviene de eliminar el zoom continuo y reducir el reflejo; las imágenes fuente no se inventaron ni regeneraron.
- El API local `localhost:3001` no responde; la portada muestra su aviso offline durante la captura.
- Sin medición Lighthouse/CWV ni comparación de píxeles antes/después.

**Veredicto: CONDICIONAL.** La portada y las imágenes se verificaron visualmente; typecheck/build y una prueba existente bloquean un PASS completo.
