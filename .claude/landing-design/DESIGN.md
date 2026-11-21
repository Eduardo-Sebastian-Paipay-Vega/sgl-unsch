# DESIGN — contrato visual del landing UNSCH Labs (`/`)

> `/landing-recopilar` · 2026-11-17 · referencia: `http://localhost:3100/` → `apps/web/src/modules/landing/`
> Archivos hermanos: `TOKENS.json` (valores), `COMPONENTS.md` (anatomía), `PAGE-INVENTORY.md` (rutas y alcance), `scope.json`.

## 0. Cobertura de la evidencia (leer primero)

| Fuente | Estado | Detalle |
|---|---|---|
| Código (CSS Module, TSX, fuentes, assets) | ✅ **Completo** | Leí `landing.module.css` entero (2.737 líneas), los 12 componentes, `content.ts` y `fonts.ts`. Es evidencia de nivel **A-código** (valor *declarado*) |
| Captura con navegador (`capture-landing.mjs`) | ✅ **Completo** (2026-11-17, después de `/landing-aplicar`) | `evidence/home-{desktop,desktop-scaled,tablet,mobile}.png/json` en `:3100` |
| Computed styles | ✅ **Completo** | `evidence/measured-tokens.json`: tokens resueltos, escala tipográfica, radios, sombras, menubar y cotas de sección en los 4 viewports. En `TOKENS.json` ya no queda ningún `computed: null` |
| Estados interactivos en vivo | ✅ **Completo** | Hover, active, focus por teclado, sticky y reduced-motion en `:3100`. FAQ y menú móvil en `:3101` (`next start`), porque en `:3100` los chunks JS principales dan 404 y la página no hidrata. Ver `TOKENS.json › states` y `evidence/state-*.png` |

Hallazgos que solo dio la medición:
- **La u no llega a 1px con una ventana de 1440.** Con la barra de desplazamiento clásica (16px), el contenedor mide 1424 y `u = 0.9889`, así que el titular mide 87.02px y no 88. `1u = 1px` solo a partir de una ventana de unos 1456px. La fila "≥1440px" de §4 se corrige abajo.
- **La altura de la página a 1440 es de 7761px** (7778u × 0.9889 + la menubar de 53px), no 7831 como decían los documentos previos (P4).
- **El acordeón del FAQ es exclusivo:** abrir una pregunta cierra la anterior. La menubar mide 53px (52 + 1 de borde) y sigue en `top: 0` al hacer scroll. Con `prefers-reduced-motion`, las 38 animaciones y todas las transiciones pasan a ~0s.

**Historial: por qué estuvo pendiente la captura en la primera ejecución:**
1. A las 02:09, `GET http://localhost:3100/` respondía 200. Unos minutos después ya no había ningún proceso escuchando en `:3100`.
2. Playwright no está en el proyecto. Usé el que trae el `@playwright/mcp` global (por `NODE_PATH`) con el Chrome del sistema, a través de un wrapper en el scratchpad, sin modificar el script de la skill ni instalar nada.
3. Levanté `next dev --port 3100` en `apps/web`. A las 02:13 **otro proceso ajeno a esta sesión lanzó `next build` en `apps/web`**, que comparte `.next/`. El servidor de desarrollo quedó con `.next` inconsistente (`ENOENT routes-manifest.json`, `Cannot find module './313.js'`) → `HTTP 500` en los 4 viewports, también después de que terminara el build.
4. Para recuperarlo había que reiniciar ese proceso o borrar `.next`. El clasificador de permisos denegó detener los procesos y no borré `.next` (es destructivo y podía afectar al otro proceso). **El servidor de desarrollo que lancé (PIDs 32372/30548/33332) sigue vivo en `:3100` devolviendo 500.**

`evidence/manifest.json` registra los 4 intentos `FAILED`. Para completar: reiniciar el servidor en `:3100` y volver a ejecutar `/landing-recopilar` (o solo la captura, §9).

Leyenda de certeza: **A-código** = declarado en el código · **A-medido** = medido en el navegador (no hay en esta ejecución) · **B** = inferido por repetición · **C** = falta.

---

## 1. Identidad en una frase

Un **escritorio de sistema operativo de los 2000** sobre gris claro `#f5f5f5`: ventanas con cromo metálico y semáforo, botones glossy tipo píldora, iconos de carpeta y papelera, stickers rotados y kaomojis. Texto negro en minúsculas con jerarquía por **opacidad del negro**, no por color. La marca es un solo **granate** (`#5e0000` / acento `#a3201f`) que aparece en el botón principal, la burbuja de marca, las barras laterales de los mocks, el foco y el cielo de "antes y después". [A-código, `css:14-61`]

## 2. Paleta (valores en `TOKENS.json › color/gradient`)

- **Lienzo:** `--bg #f5f5f5`. Superficies de contenido en **blanco puro** (`.doc`, `.card`, `.faqItem`). Pantallas en `#e9e8ea`.
- **Texto:** `--ink #000` y una escala de alfas `.6 / .55 / .5 / .45 / .4 / .3` (sin grises opacos). `.75` está declarada pero no se usa.
- **Marca:** `--brand #5e0000` (bordes, rellenos sólidos) · `--accent #a3201f` (enlaces de acción, foco, línea de gráficos). `--brand-ink #3d0000` está declarada pero no se usa.
- **Vidrios (degradados verticales de 3 paradas):** `--brand-glass` y `--brand-pill` (rosas), `--neutral-glass`, `--label-glass`, `--frost` (blanco al 30% + `backdrop-filter`).
- **Cromo de ventana:** `--chrome` (horizontal `#d6d5d7↔#f0f0f0`) + `--chrome-border` (negro → 10%).
- **Funcionales:** `--ok #0f9d3a`; semáforo hardcoded `#28c840 / #febc2e / #ff5f57` (B: conviene tokenizarlo).
- **Sección con color:** `--sky` granate → rosa → crema, solo en `#impacto`, con texto blanco encima.
- **Acentos lúdicos (excepciones deliberadas):** azul carpeta `#5fb8f4…`, rojo/azul de nametag, rosa `#ff4f8b` del sticker, amarillo nota `rgba(254,234,61,…)`, arcoíris (`.ball`, sticker, arcos en `hsl`).
- **Independiente del sistema:** el dashboard y el login usan `--brand-primary #00482B` (verde) y `--brand-secondary #002855` (azul) de `globals.css`. **El landing no los usa** y no tiene que hacerlo.

## 3. Tipografía

- **Inter** (sans, 100–900 variable) para todo; **Geist Mono** solo en el bloque terminal y `.btnMono`. Ambas por `next/font`, autoalojadas, `display: swap`. [A-código `fonts.ts`]
- Excepciones decorativas con fuentes del **sistema**: script (`Segoe Script`…) en nametag y `.shipSticker`; Georgia itálica en stickers. Se ven distintas según el sistema operativo [C: sin medir].
- Escala en `u` (escala con el escenario): **88 / 56 / 28 / 24 / 20 / 18 / 16 / 14 / 12**. Los pesos dominantes son **400 y 500**; 300 solo en el texto de testimonios.
- Tracking **−0.03em** en casi todo; la UI del menú va en px fijos (14px, −0.42px) y **no escala**.
- Interlineado: 1.1 en el display, 1.2 en los títulos de sección, 1.5 en el cuerpo y **1** en las etiquetas compactas (faqQ, prName, prTagline, whoCol, captions).
- **Convención de caja:** copy en minúsculas en `content.ts` (incluso los nombres propios: "sunedu", "icacit", "otic"). Mayúsculas solo por CSS en `.plabel`, `.cardTime`, `.av` y `.nametagBig`.

## 4. Unidad, retícula y responsive

| Rango | Comportamiento | Fuente |
|---|---|---|
| ≥~1456px de ventana | Escenario fijo de 1440u centrado, `--u = 1px`. Medido: con una ventana de 1440 y barra de desplazamiento, `u = 0.9889` | `css:51`; `evidence/measured-tokens.json` |
| 1024–1439px (medido a 1024: `u = 0.7`) | Todo escala de forma proporcional: `--u = 100cqw/1440` (contenedor `.root`) | `css:51-53` |
| ≤1023px | **Reflujo** a una columna: `--u = 1px`, secciones `relative`, decoración oculta, menú → panel "centro de control" | `css:2375-2727` |
| 768–1023px | Igual, pero el muro de testimonios en 2 columnas | `css:2729` |

- **Columna de contenido:** 1090u a left 175u (trazos, muro, banner, footer). Hay columnas más estrechas por sección: FAQ 834u, manifiesto 480u, titular 520u.
- **Gutters en móvil:** 20px (menú, features, footer) y 26px (manifiesto, testimonios, impacto, FAQ). Son dos valores distintos a propósito: **no unificarlos**.
- **Espaciado (B):** se repiten 4·8·12·16·20·24·32·48·64·104·128u; hay excepciones reales (6, 10, 31, 47).
- **Composición absoluta:** en desktop cada sección tiene un `top` fijo en u (hero 0 · features 927 · manifiesto 2680 · testimonios 3458 · impacto 4677 · FAQ 5919 · footer 7186; escenario de 7778u). **Riesgo:** si cambia la altura de una sección, las siguientes no se desplazan solas, así que hay que reajustar `top` a mano (B).

## 5. Superficies, elevación y formas

- **Ventana (`.win`)** = el patrón base: cromo + borde degradado + radio 8u + semáforo + glint interior + `drop-shadow(0 10px 12px /.12)`. Reaparece como tarjeta de testimonio, tarjeta de impacto, nota del manifiesto y terminal.
- **Sombras:** `--shadow-lg 0 10px 24px /.12` (botones, ventanas, paneles) y `--shadow-md 0 4px 12px /.08` (tarjetas). Las sombras de la decoración van aparte.
- **Radios:** píldora 999 (botones, etiquetas, burbujas) · 16u (video, escritorio de features) · 8u (ventanas y tarjetas) · 4u (pantallas, tiles) · 24 (toggle y teselas del menú móvil). *`docs/design-tokens.json` dice 12/16 para ventana/tarjeta: es un valor obsoleto; el código usa 8u.*
- **Vidrio:** `--frost` + `backdrop-filter` de 8–12px. Se usa en el banner, el toggle, las tarjetas de impacto y las teselas del menú móvil.
- **Textura:** retícula de puntos (`--grid-dot`, 34.238u × 34u) en el hero y en el panel móvil. Divisores punteados de 2px (`--dotted`).

## 6. Componentes clave (detalle en `COMPONENTS.md`)

Menubar sticky de 52px · Hero escritorio + titular + 2 botones + "video" modal · 3 filas de features alternadas · Manifiesto en ventana de notas · Muro de testimonios con marquee estático · **Antes/después** con toggle radiogroup y 3 tarjetas · Terminal de convenio · FAQ en acordeón (uno abierto, el primero por defecto) · Footer de 4 columnas + wordmark de carpetas con revelado.

**Botones:** solo hay 2 variantes de color (Brand rosa / Neutral gris) con la misma geometría: 40u, píldora, 18u/500. **Hover = opacidad .8; active = scale(.97)**. No hay estado `disabled`.

## 7. Movimiento

- Tokens: `--ease-out-soft (0.22,1,0.36,1)` para UI y `--ease-spring (0.2,0.9,0.25,1)` para el revelado. El modal usa su propia curva hardcoded.
- Duraciones: 0.12s presión · 0.15s fundidos · 0.3s acordeón · 0.35s cambio de valor · 0.45s entrada del hero · 0.55–0.62s revelado del footer.
- Entrada escalonada del hero: `0.11s + i·0.016s`. Bucles decorativos dentro de los mocks: scan 2.4s, puntero/anillo 5s, carets.
- `prefers-reduced-motion`: anula **todas** las animaciones y transiciones bajo `.root` (`css:2363`). [A-código; comprobación en navegador pendiente]

## 8. Contenido y tono

- Español de Perú, en minúsculas, cercano ("tus laboratorios, en un solo lugar") y con humor de escritorio (kaomojis, "¡cero papeleo!", "¡a producción!").
- Todo el copy vive en `content.ts`; los textos de identidad legal salen de `getInstitutionConfig()`.
- Avisos que se deben conservar: testimonios **ilustrativos** (`.demoNote`) y la nota de que "con unsch labs" describe el alcance funcional y no métricas (`.builderFoot`). No inventar cifras ni claims nuevos.

## 9. Ambigüedades y pendientes

| # | Tema | Estado |
|---|---|---|
| P1 | Computed styles y capturas a 1440/1024/768/390 | ✅ **Resuelto** (A-medido, `evidence/measured-tokens.json`) |
| P2 | Hover, focus y menú móvil reales; sticky; reduced-motion | ✅ **Resuelto** (`TOKENS.json › states`). Lo con JS, medido en `:3101` |
| P3 | Render real de las fuentes script/Georgia (dependen del sistema operativo) | C (en este Windows se ven en las capturas; en otros sistemas operativos no se comprobó) |
| P4 | Altura real de la página | ✅ Medido: 7761px a una ventana de 1440 (u = 0.9889), 5514 a 1024, 9089 a 768 y 8934 a 390. El 7831 de los docs previos supone u = 1 |
| P9 | `:3100` (dev) no hidrata: 404 en `main-app.js`, `polyfills.js` y `app-pages-internals.js` desde que un `next build` concurrente pisó `.next` | Reiniciar ese servidor. `:3101` es un `next start` con el build de las 02:18 |
| P5 | `docs/reference-audit.md` y `docs/design-tokens.json` desactualizados (Pricing → Impact, radios) | Informativo; no se editaron |
| P6 | `AGENTS.md` describe `frontend/…`, pero el código real está en `apps/web/…` | Informativo |
| P7 | Tokens declarados sin uso: `--ink-75`, `--brand-ink`. Semáforo y `#626262` hardcoded | ✅ Resuelto en CSS por `/landing-aplicar` (`AUDIT.md` A1–A3). En TSX sigue hardcoded (R1) |
| P8 | `allowedSourcePaths` | ✅ Confirmado por el usuario el 2026-11-17 |
