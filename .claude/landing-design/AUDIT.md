# AUDIT — landing UNSCH Labs (`/`)

> `/landing-aplicar` · 2026-11-17 · rama `feat/landing-unsch-labs` (último commit `52e5232`, árbol limpio antes de aplicar)
> Alcance confirmado por el usuario ("Only the landing /"): `allowedSourcePaths` = `apps/web/src/app/page.tsx`, `apps/web/src/modules/landing/`, `apps/web/public/brand/`.
> No había `AUDIT.md` previo ni ejecución de `/landing-auditar`. Las divergencias aplicadas son los hallazgos P7 de `DESIGN.md` §9.

## 1. Solicitud original rechazada

`/landing-aplicar http://localhost:3101/laboratorios` **no se ejecutó**. `/laboratorios` está en `excludedRoutes` y su código en `apps/web/src/app/(dashboard)/` es `protectedSourcePaths`. El usuario redirigió el alcance solo a `/`.

## 2. Cambios aplicados

Único archivo de producto modificado: `apps/web/src/modules/landing/landing.module.css` (+8 / −5 líneas).

| # | Divergencia (origen) | Cambio | Selectores afectados |
|---|---|---|---|
| A1 | Semáforo hardcoded (P7) | Nuevos tokens en `.root`: `--tl-close #ff5f57`, `--tl-min #febc2e`, `--tl-zoom #28c840` | `.statusDot`, `.dotClose`, `.dotMin`, `.dotZoom`, `.scanLine`, `.ring` |
| A2 | `#626262` hardcoded (P7) | Nuevo token `--neutral-edge #626262` | `.btnNeutral`, `.playCta` |
| A3 | Tokens declarados sin uso (P7) | Eliminados `--ink-75` y `--brand-ink` (verificado con grep: 0 usos en CSS y TSX del landing) | — |

**Sin cambio visual intencionado:** cada token conserva exactamente el valor que reemplaza.

## 3. Evidencia

| Prueba | Resultado |
|---|---|
| `guard-changes.mjs snapshot` → `verify` | **PASS**: 1 cambio, `ALLOW apps/web/src/modules/landing/landing.module.css` |
| `npm run lint` (apps/web) | OK, pero el script es solo `echo`, así que **no valida nada** |
| `tsc --noEmit` (apps/web) | exit 0 |
| `next build` | **No ejecutado**: comparte `.next/` con los dev servers vivos en :3100 y :3101, y un build concurrente ya los dejó en HTTP 500 en `/landing-recopilar`. El cambio es solo CSS y el dev server lo compiló sin errores |
| Captura `capture-landing.mjs` (servidor :3100) | OK en 1440×900, 1024×768, 768×1024, 390×844 → `evidence/home-*.png/json`. Revisé la de 1440 a ojo: render completo, sin errores |
| Computed styles a 1440 (`verify-tokens.mjs`, en el scratchpad) | Tokens resueltos en `.root`; `--ink-75` y `--brand-ink` ya no existen. Valores calculados iguales a los originales: statusDot `rgb(40,200,64)`; btnNeutral y playCta `rgb(98,98,98)`; dots `rgb(255,95,87)`, `rgb(254,188,46)` y `rgb(40,200,64)` en la parada del 60%; scanLine y ring `rgb(255,95,87)` |

**Limitación:** no hay captura *antes* del cambio a nivel de píxel (la de `/landing-recopilar` falló). La equivalencia se demuestra con los computed styles, no con un diff de imágenes.

## 4. Pendiente

| # | Tema | Nota |
|---|---|---|
| R1 | Semáforo en TSX (`primitives.tsx:79,154-165`, `Feedback.tsx:70-71`) | Siguen hardcoded: son datos de mocks y `stopColor` de SVG, que no admite `var()` como atributo. Se dejaron a propósito |
| R2 | Arcoíris `conic-gradient` (`css:735`) | Decorativo; se mantiene como excepción documentada |
| R3 | `rgba(40,200,64,.18)` en la sombra de `.statusDot` | Deriva de `--tl-zoom`; tokenizar requeriría `color-mix()`. Bajo valor |
| R4 | ~~`TOKENS.json`: campos `computed` y estados interactivos~~ | ✅ **Resuelto** el 2026-11-17: `evidence/measured-tokens.json`, `TOKENS.json › states`, `evidence/state-*.png`. FAQ y menú móvil medidos en `:3101` porque `:3100` no hidrata (404 en los chunks JS principales) |
| R7 | Reiniciar el dev server de `:3100` | Sigue sirviendo HTML y CSS, pero no JS. Ver P9 en `DESIGN.md` |
| R5 | `next build` completo | Ejecutarlo con los dev servers detenidos |
| R6 | No hay commit | Por regla de la guardian; los cambios quedan en el árbol de trabajo |

## 5. Revisión de capturas y activos del landing — 2026-12-10

El pedido del usuario se interpreta como mejora de la portada pública `/` y de sus capturas promocionales `public/brand/modulos/`. No se editaron ni inspeccionaron con sesión autenticada las pantallas internas: `/laboratorios` redirige a `/login` y está fuera del alcance de marketing.

| Hallazgo | Acción | Evidencia |
|---|---|---|
| Las capturas del portátil iniciaban un zoom continuo de 4.6 s aunque el carrusel cambia cada 4.2 s; también recibían un velo blanco de 16 %/4 %. | Retirada la escala animada, acortada la transición de opacidad a 0.25 s y reducido el reflejo a 7 %/2 %. | `components/laptop.module.css`; captura local desktop en `.playwright-mcp/landing-modules-desktop-final.png` |
| El hero era PNG de 1,872,031 B (1672×941). | Convertido a WebP 99,714 B; reducción de 94.7 % (1,772,317 B). Actualizada la referencia de la portada. | `public/brand/laboratorio-hero.webp`, `LandingPage.tsx` |
| Cinco capturas de módulos ya eran WebP de 800×500 (móvil 385×835). | Recodificadas con WebP quality 85 / method 6. Tamaño conjunto 171,828 → 139,716 B (−18.7 %). | `public/brand/modulos/*.webp` |
| La herramienta oficial de capturas no encuentra Playwright instalado en el workspace. | Revisión visual manual con navegador integrado a 1440×900, 768×1024 y 390×844; 9 imágenes cargadas, sin overflow horizontal. El carrusel cambia con Tab + Enter y conserva foco visible. | `.playwright-mcp/landing-modules-desktop-final.png`; medidas de navegador de esta sesión |

**Compuertas:** auditor PrimeReact 10.9.9: PASS (0 errores/avisos). ESLint: PASS (0 errores; dos avisos en `cloudflare-worker.ts` e `institution-emblem.tsx`). `typecheck` y `build`: FAIL por el `@ts-expect-error` no usado en `apps/web/cloudflare-worker.ts:1`, archivo no editado. Vitest: 194/195; el test de `AppSidebar` excedió 5 s. El guard de alcance rechazó 1,692 rutas respecto al snapshot del 20-nov-2026, anterior a cambios previos del árbol; la revisión del diff de esta tarea confirma que los cambios de producto están solo en `apps/web/src/modules/landing/` y `apps/web/public/brand/` (allowlist vigente).

**Limitaciones:** las capturas originales de pantalla tienen 800×500 px; no se pudieron generar capturas nuevas desde las pantallas autenticadas. La página local muestra el aviso de modo sin conexión porque el API de desarrollo en `localhost:3001` no está activo. No se midieron Lighthouse, Core Web Vitals ni diferencia de píxeles antes/después.
