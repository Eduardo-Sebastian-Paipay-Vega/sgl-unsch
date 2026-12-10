# COMPONENTS — landing UNSCH Labs

Fuente: `apps/web/src/modules/landing/` (árbol de trabajo, 2026-11-17). Las líneas `css:NNN` son de `landing.module.css`.
Certeza: **A-código** = leído del código (valor declarado). Los valores medidos en el navegador están en `evidence/` (ver `DESIGN.md` §0 para saber qué se pudo capturar).

Todas las medidas `Nu` = `calc(var(--u) * N)`, donde `--u` vale 1px a ≥1440, escala entre 1024 y 1439 y vale 1px fijo a ≤1023 (`css:51`, `css:2377`).

---

## 1. Primitivas compartidas (`components/primitives.tsx`)

| Componente | Props | Clases | Anatomía y valores | Usado en |
|---|---|---|---|---|
| `vars(o)` | objeto de custom properties | — | Pasa `--x/--y/--s/--r/--d…` por `style` | todos |
| `cx(...)` | clases | — | une las clases con un espacio | todos |
| `Dots` | `className?` | `.dots .dot .dotClose/.dotMin/.dotZoom` | 3 círculos de 12u, gap 5u, margen −1u, degradados radiales rojo/ámbar/verde (`css:523-543`). Variante 10u en `.manBar` y `.builderBar` (`css:1048`, `css:1761`) | MacWindow, Feedback, Manifesto, Impact |
| `MacWindow` | `title?`, `className?`, `screenClassName?`, `style?`, `showClose=true` | `.win .bar .winTitle .winX .screen` | Cromo `--chrome` con borde degradado `--chrome-border`, radio 8u, padding 8u/4u/4u, `drop-shadow(0 10px 12px rgba(0,0,0,.12))`, glint interior (`css:498-567`). Pantalla `#e9e8ea`, radio 4u | Hero, Features |
| `ScreenMock` | `kind` ∈ dashboard·qr·seats·tickets·chart·kardex·scan, `fs`, `annotate`, `subtitle` | `.mock*`, `.qrBox`, `.seatGrid`, `.scanLine`, `.pointer`, `.ring`, `.subtitleBar` | Pantallas de producto en HTML/CSS; barra lateral `--brand`; píldoras verde/ámbar/rojo; `font-size: --mfs·u` (`css:2094-2360`) | Hero, Features, Feedback, Faq, Manifesto, HeroVideo |
| `Folder` | `size` | `.folder` | Degradado `#8fd2fb→#5fb8f4`, pestaña `#6fbff6` (`css:707-726`) | Hero, Manifesto, Footer |
| `Trash` | `size` | `.trash` | Rayas `#e8e8ea/#bdbdc2`, tapa `#cfcfd3` (`css:743-762`) | Hero, Manifesto, Footer |
| `Nametag` | `text`, `blue?`, `rotate?` | `.nametag*` | 96u de ancho, cabecera `#ed1b26` (azul `#1b49ed`), cuerpo en fuente script del sistema (`css:651-697`) | Hero |
| `CheckDot` / `CrossDot` | `className?` | `.check` | SVG 16u, círculo negro / negro .45 con trazo blanco | Impact |

## 2. Secciones (en orden de `LandingPage.tsx`)

### 2.0 Envoltorio — `LandingPage.tsx`
`div.root` + variables de las dos fuentes → `a.skip` ("saltar al contenido", `css:94-108`) → `Menubar` → `main#contenido.stage` (escenario de 1440u × 7778u, `css:300-305`) con todas las secciones posicionadas en `absolute` dentro de él.

### 2.1 `Menubar` (client) — barra tipo sistema operativo
- `header.menubar`: `sticky; top:0; z-index:200`, fondo `--bg`, borde inferior `1px --hairline`, padding 0 24px (≤1023: 20px). La fila mide **52px** de alto (`css:111-125`).
- Izquierda `nav[aria-label=Principal]`: marca `.navBrand` (ink, 500) + 5 enlaces (14px, −0.42px, `--ink-55`; hover → `--ink`; active `scale(.97)`).
- Centro: logo PNG de 26px de alto (`Image priority`).
- Derecha: píldora "operativo" (punto verde `#28c840` con halo), 3 iconos de 14px, reloj `es-PE` (cada 15 s, `--ink-30`, cifras tabulares), enlace "ingresar" (`--accent`, 500).
- ≤1023: se ocultan la izquierda, los iconos, el reloj y el estado; el logo pasa a la izquierda (`order:-1`) y aparece `.menuToggle` de 32×32 (`SlidersHorizontal`/`X`).
- **Panel móvil `#landing-mcc`** (centro de control): `fixed; inset:53px 0 0`, `z-index:190`, retícula de puntos, cuadrícula de 2 columnas con gap 6px. Teselas `.mccTile`: 80px de alto mínimo, radio 24, borde `#c9c9c9`, fondo `--frost` y sombras interiores; `.mccPill` de 53.5px; `.mccCta` en acento; `.mccWide` ocupa toda la fila. Se abre con un fundido de opacidad de 0.24s. Escape lo cierra; `inert` y `aria-hidden` cuando está cerrado (`css:231-297`).

### 2.2 `Hero` + `HeroVideo` — escritorio
- `section.hero`: 966u (≤1023: 618px, `overflow:hidden`), retícula de puntos `radial-gradient(--grid-dot 1px…)` cada 34.238u × 34u (`css:348-355`).
- **Decoración `.abs`** (todo `aria-hidden`): 5 tiles de icono (`.tile`, radio 4u, degradados granate/azul petróleo/gris), 2 papeleras, 2 carpetas, 1 bola cónica arcoíris (gira en hover), 2 mini pantallas, 4 kaomoji, 2 nametags y 5 `MacWindow` con leyenda `.caption` (las coordenadas están en `content.ts:HERO_WINDOWS/HERO_KAOMOJI`). Entrada `heroIn` 0.45s ease-out con retardo `0.11s + i·0.016s`.
  - ≤1023: se ocultan todos los `.abs` salvo los `.absMobile` (carpeta, bola y las 2 nametags) recolocados con `--mx/--my`.
- **Titular `.headWrap`** (top 236u, ancho 520u, gap 32u): `h1.headline` "unsch labs" 88u/500/1.1/−0.03em (≤1023: 56px); `.subtitle` 20u (≤1023: 18px, ancho 315).
- **Botones `.btns`**: dos `.btnCol` (botón + `.btnSub` de 12u `--ink-40`). Ver §3.
- **`HeroVideo`** (client): botón `.bigVideo` de 800×440u, borde 1px negro, radio 16u (≤1023: 353×224, radio 12) con `ScreenMock dashboard` y `.playCta` (píldora oscura de vidrio con `backdrop-filter:blur(4px)`; opacidad .92 → 1 en hover). Abre un modal por portal: `.modalBackdrop` (`rgba(0,0,0,.45)` con blur de 2px, `fadeIn` 0.18s) y `.modalWin` con `--u:1px` y ancho `min(92vw,720px)` (`modalIn` 0.36s). El punto rojo hace de botón de cierre; Escape cierra y el foco vuelve al disparador.

### 2.3 `Features` — `#modulos`
- 3 `article.featRow` (gap 64u, separados 48u); la 2.ª fila invertida (`.featRowRight`). Padding de la sección: 128u.
- Columna `.featTrans` (320×474u): onda de 11 barras `.wbars` (8u, radio 24u, opacidad variable), burbuja `.bubble` con la marca (47u de alto, borde `--brand`, fondo `--brand-pill`, cola SVG y caret que parpadea a 0.8s) y bloque de texto `.featH` 20u/500 + `.featD` 16u `--ink-60`.
- Ventana `.featWin` (706×474u) → `.featDesktop` (borde negro, radio 16u, fondo de cielo con colinas en degradados) → `MacWindow` sin X + `VolumeX`.
- ≤1023: una columna, padding 40px 20px, borde superior `rgba(0,0,0,.08)` entre filas, `featH` 24px y la ventana con `aspect-ratio 706/474`.

### 2.4 `Manifesto` — "la visión"
- `section.man`: 768u. Etiqueta `.plabel` centrada (top 61u). Arcos SVG de carpetas en `hsl()` con desvanecido lateral `.sideFade` hacia `--bg`.
- Ventana de notas `.manifesto` (480u, left 480u): cromo con un velo amarillo `rgba(254,234,61,.2)`, cuerpo blanco `.doc` (padding 20u/24u), párrafos `.txt` 20u en `--ink-50`, resaltado `.ink` amarillo .35, caret de 1.06s y firma (avatar "SGL" granate de 40u + logo PNG rotado −4°).
- ≤1023: sin arcos ni decoración; ventana al 100% hasta 480px; `.txt` 17px.

### 2.5 `Feedback` — `#testimonios`
- Padding 104u/175u, gap 64u. Etiqueta, **marquee** de 56u/500 (5 repeticiones; la central en negro y el resto `--ink-40`; máscara lateral 14%/86%; **estático**, sin animación) y `h2` sr-only.
- Sticker SVG arcoíris "¡cero papeleo!" (Georgia itálica, −12°).
- Muro `.wall` de 1090×734u, 3 columnas (la central sube 12u), máscara inferior 60%→90%. Tarjeta `.card`: blanca, radio 8u, `--shadow-md`, borde degradado por máscara; barra `.cardBar` teñida con `rgba(--tint,.2)`; avatar de iniciales de 40u con radio 8u; botón "seguir" decorativo `#c97a7a`/`--accent`; texto de 16u en **peso 300**; fecha de 12u en mayúsculas `--ink-30`.
- Banner `.banner` de vidrio (`--frost`, `blur(12px) saturate(1.4)`) que sube 134u sobre el muro, con enlace subrayado en acento. Nota `.demoNote` de 12u.
- ≤1023: 1 columna (la 3.ª oculta) y marquee de 36px; **768–1023: 2 columnas** (`css:2729-2736`).

### 2.6 `Impact` (client) — `#impacto` "antes y después" *(nuevo, sin commitear; reutiliza las clases `.pr*` del antiguo Pricing)*
- `section.pr`: 1196u. Cielo `.sky` (`--sky` granate → rosa) de ancho `100cqw` y radio 16px, nubes en degradados radiales y `.skyOverlay` que funde hacia `--bg`.
- Cabecera: `.plabel` + `h2.prTitle` de 56u en **blanco** con sombra granate + `.prSub` de 20u en blanco.
- **Toggle `role=radiogroup`** (`.toggle` de vidrio, 48u): 2 `.seg` de 18u en blanco; el activo `.segOn` pasa a negro/500 sobre `--label-glass`. Valor inicial: "con unsch labs" (`despues`), con el icono `Sparkles`.
- 3 tarjetas `.prCard` (350u, `--frost` con blur y borde por máscara). La destacada `.prCardPop` tiene un velo `rgba(163,32,31,.6)` y la insignia `.badge` "día a día". En "antes" se aplica `.prCardBefore` = `grayscale(.9) contrast(.92)` con transición de filtro de 0.35s.
  - Anatomía: barra con `Dots` → `prName` 28u → `prTagline` 20u + `prBest` 12u → `.divider` → valor `.price` de 56u (anima `priceIn` 0.35s al cambiar, gracias a `key`) + `.save` verde `--ok` → `.priceNote` 14u → CTA `.btn` (Brand si es destacada, si no Neutral) → `.divider` → lista `.incRow` de 16u/500 con `CheckDot`/`CrossDot`.
  - `aria-live="polite"` en el contenedor de tarjetas.
- Sticker `.capSticker` (FlaskConical + "¡por fin!" en Georgia itálica).
- **Bloque `#contacto` `.builder`** (terminal): fondo `rgba(26,26,26,.9)`, texto en Geist Mono, título blanco de 20u con caret, sub de 16u en blanco .5, botón "escríbenos" `.btnNeutral.btnMono` → `mailto:`. Sticker `.shipSticker` "¡a producción!" en script rosa `#ff4f8b` con sombra azul. Nota `.builderFoot` de 12u.
- ≤1023: columna centrada, tarjetas apiladas (máx. 341px), título de 36px y sin sticker.

### 2.7 `Faq` (client) — `#faq`
- `section.faq` de 1153u con trazo punteado superior `.stroke` (2px dotted `--dotted`, 1090u). Etiqueta + título de 56u + sub de 20u.
- Lista `.faqList` (834u, left 303u, gap 8u): ítems blancos con radio 8u; `button.faqBtn` (padding 20u, `aria-expanded`, `aria-controls`); pregunta `.faqQ` 20u/500/1; respuesta con altura animada por `grid-template-rows 0fr→1fr` en 0.3s `--ease-out-soft`; icono `Plus` que gira 45° al abrir. **El primer ítem empieza abierto.** Solo uno abierto a la vez.
- Decoración `.faqGif` (ScreenMock scan, rotada 6°).
- ≤1023: título de 36px, preguntas de 18px/1.25, padding 16px, ancho máx. 688.

### 2.8 `Footer` + `FooterReveal` (client)
- `footer.section.footer` de 592u. `nav[aria-label="Pie de página"]` con 4 columnas `.footCol` de 249u (gap 31u): producto · recursos · contacto · aviso. Cabeceras `.footHead` de 16u/400; enlaces `.footLink` de 16u en `--ink-60` → negro en hover, `scale(.97)` al pulsar.
- Wordmark `.mark` "unsch labs": un SVG de carpetas en una retícula de píxeles 5×7 propia (celda 20, fila 26, degradado `#9bd8fc→#58b2f2`), caja de 934×244u.
- Revelado: si el pie empieza por debajo del 85% del viewport, `.hidden` pone `.mark` en scale .82/opacidad 0 y `.footDecor` en scale .4; un IntersectionObserver (umbral .25) lo revela con `--ease-spring` en 0.62s / 0.55s. Sin JS se muestra completo.
- `.copy` "© {legalName} · {year}" de 12u/16px, −0.02em, `--ink-45`.
- ≤1023: grid de 2 columnas (gap 32/16), wordmark de 584px máximo, sin decoración.

## 3. Variantes de botón (`.btn`, `css:429-495`)

| Variante | Clases | Fondo | Borde | Uso |
|---|---|---|---|---|
| Brand | `.btn.btnBrand` | `--brand-glass` (rosa) | `1px var(--brand)` | Hero "ingresar al sistema", CTA de la tarjeta destacada de Impact |
| Neutral | `.btn.btnNeutral` | `--neutral-glass` (gris) | `1px #626262` | Hero "ver laboratorios", CTAs de Impact |
| Neutral mono | `.btn.btnNeutral.btnMono` | igual | igual | "escríbenos" (builder) |
| Compacto | `+ .prCta` | — | — | `margin-top:16u`, padding 0 20u |
| Play (no es `.btn`) | `.playCta` | oscuro .55→.5 + blur 4px | `1px #626262` | HeroVideo |

Común a todas: 40u de alto, píldora de 999px, 18u/500/−0.03em, texto negro con `text-shadow 0 2px 2px --white-glint`, `--shadow-lg`, brillo `::before` (blanco .95→0, 12u, mix-blend screen) y `::after` (inset `#b3b3b3`, color-burn). **Hover: opacidad .8 · Active: scale(.97)** en 0.12s/0.15s. Icono de 20u. No hay estado `disabled` definido. Foco: el global `.root :focus-visible` (2px `--accent`, offset 2, radio 6).

## 4. Otros patrones reutilizables

| Patrón | Clase | Valores | Dónde |
|---|---|---|---|
| Etiqueta de sección | `.plabel` | 28u, padding 0 12u, píldora, borde `rgba(0,0,0,.3)`, `--label-glass`, 12u/500 **en MAYÚSCULAS** (el copy va en minúsculas, lo convierte el CSS), `--ink-50` | Manifesto, Feedback, Impact, Faq |
| Trazo divisor | `.stroke` | 2px dotted `--dotted`, left 175u, ancho 1090u | Feedback (−8u), Faq (0) |
| Vidrio esmerilado | `--frost` + `backdrop-filter` | blur 8–12px, saturate 1.3–1.4 | banner, toggle, prCard, mccTile |
| Divisor difuminado | `.divider` | línea de 1px `rgba(0,0,0,.1)` que se desvanece en los extremos | Impact |
| Caret parpadeante | `caretblink` | step-end, 0.8s (bubble) / 1.06s (manifesto, builder) | Features, Manifesto, Impact |
| Stickers | `.fbSticker`, `.capSticker`, `.shipSticker` | rotados entre −8 y −14°, tipografía Georgia itálica / script del sistema | Feedback, Impact |

## 5. Estados interactivos inventariados (desde el código)

| Elemento | hover | active | focus | abierto/seleccionado |
|---|---|---|---|---|
| Enlaces del menú | color → `--ink` | scale .97 | `:focus-visible` global | — |
| `.getLink`, `.bannerLink` | opacidad .8 | scale .97 | global | — |
| `.btn` | opacidad .8 | scale .97 | global | — |
| `.footLink` | color → `#000` | scale .97 | global | — |
| `.ball` | gira en bucle (0.8s) | — | — | — |
| `.bigVideo` | `.playCta` opacidad 1 | — | global | modal |
| `.mccTile` | — | brightness .97 | global | `.mccOpen` |
| `.menuToggle` | — | opacidad .55 | global | icono X |
| `.seg` | — | — | global | `.segOn` + `aria-checked` |
| `.faqBtn` | — | — | global | `.faqOpen` (Plus a 45°) |
| `.skip` | — | — | `top:10px` | — |
