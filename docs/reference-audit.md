# Auditoría visual de la referencia

**Referencia:** https://www.heyclicky.com/ · **Destino:** landing público de UNSCH Labs (`apps/web/src/modules/landing/`)
**Método:** inspección con Playwright (Chromium) a 1440, 1024, 768 y 390 px. Se usaron el DOM, los estilos computados (`getComputedStyle`), las cajas medidas (`getBoundingClientRect`) y la hoja de estilos pública que entrega el sitio. No hubo autenticación ni se intentó eludir ningún control de acceso.

Leyenda de trazabilidad:

| Marca | Significado |
|---|---|
| **[O]** Observado | Valor leído del DOM o de los estilos computados de la referencia. |
| **[I]** Inferido | Valor deducido de medidas o capturas, sin una declaración CSS explícita. |
| **[A]** Adaptado | Decisión propia para la marca UNSCH Labs. |

---

## 1. Inventario de secciones

Offsets medidos a 1440 px con la barra de menú (53 px) incluida. En el escenario propio se restan esos 53 px.

| # | Sección (referencia) | Top ref. | Top propio | Componente | Contenido propio |
|---|---|---|---|---|---|
| 0 | Barra de menú tipo sistema operativo, sticky, 52 px + 1 px de borde | 0 | — | `Menubar.tsx` | Marca, enlaces, logo, estado, reloj y "ingresar" |
| 1 | Hero: escritorio con ventanas, iconos, kaomoji, titular, botones y vídeo | 53 | 0 (h 966) | `Hero.tsx` y `HeroVideo.tsx` | "unsch labs" con maquetas de pantallas del producto |
| 2 | Funcionalidades: 3 filas de texto y ventana, la del medio alineada a la derecha | 980 | 927 | `Features.tsx` | Inventario QR, reporte de fallas, evidencias |
| 3 | Manifiesto: arcos de carpetas y una ventana de notas con firma | 2733 | 2680 | `Manifesto.tsx` | Manifiesto de UNSCH Labs |
| 4 | Muro de testimonios: marquee, sticker y tarjetas en 3 columnas | 3511 | 3458 | `Feedback.tsx` | Testimonios ilustrativos (roles genéricos) |
| 5 | Precios: cielo, toggle, 3 tarjetas ventana y builder tipo terminal | 4730 | 4677 | `Impact.tsx` | **Antes y después** (`#impacto`): inventario, mesa de ayuda y acreditación, comparando el día a día "antes" y "con unsch labs" |
| 6 | FAQ: acordeón | 5972 | 5919 | `Faq.tsx` | 10 preguntas propias |
| 7 | Footer: columnas y wordmark de carpetas | 7239 | 7186 | `Footer.tsx` y `FooterReveal.tsx` | Wordmark "LABS" en píxeles propios |

La altura total a 1440 es de 7831 px, tanto en la referencia como en el resultado.

## 2. Tipografía

- **Familia [O]:** la referencia usa Inter (sans) y Geist Mono (mono) servidas desde su CDN. El resultado usa las **mismas familias libres (OFL)**, autoalojadas con `next/font/google`, sin descargar archivos del sitio de referencia.
- Todas las medidas usan la unidad `--u`: 1 px a 1440, escalada por debajo (ver §6).

| Rol | Tamaño | Peso | Interlineado | Tracking | Fuente |
|---|---|---|---|---|---|
| Titular hero `h1` | 88u | 500 | 1.1 | −0.03em | [O] |
| Subtítulo hero | 20u | 400 | 1.5 | −0.03em | [O] |
| Títulos de sección (marquee, precios, FAQ) | 56u | 500 | 1.2 | −0.03em | [O] |
| Título de funcionalidad (`feat-h`) | 20u | 500 | 1.5 | −0.03em | [O] |
| Texto de funcionalidad (`feat-d`) | 16u | 400 | 1.5 | −0.03em, ink .6 | [O] |
| Manifiesto | 20u | 400 | 1.5 | −0.03em | [O] |
| Pregunta FAQ | 20u | 500 | 1 | −0.03em | [O] |
| Respuesta FAQ | 16u | 400 | 1.5 | −0.03em, ink .5 | [O] |
| Ítems del menú y reloj | 14px | 400 | 1 | −0.42px | [O] |
| Leyendas de ventanas | 12u | 400 | — | −0.03em, ink .4 | [O] |
| Builder (terminal) | mono | 500 | — | — | [O] familia / [I] tamaños |

Todo el texto va en minúsculas, igual que la convención de la referencia **[O]**. El copy es íntegramente propio **[A]**.

## 3. Paleta

| Token | Valor | Origen | Uso |
|---|---|---|---|
| `--bg` | `#f5f5f5` | [O] | Fondo de página |
| `--ink` y alfas .75/.6/.55/.5/.45/.4/.3 | `rgba(0,0,0,α)` | [O] | Jerarquía de texto |
| `--hairline` | `rgba(0,0,0,.05)` | [O] | Borde de la barra de menú |
| `--dotted` | `rgba(0,0,0,.15)` | [O] | Trazos punteados entre secciones |
| `--grid-dot` | `rgba(0,0,0,.13)` | [O] | Retícula de puntos |
| `--neutral-glass`, `--label-glass`, `--frost`, `--chrome` | gradientes | [O] | Botones neutros, etiquetas, vidrio y cromo de ventanas |
| `--ok` | `#0f9d3a` | [O] | Insignia de ahorro |
| `--brand` | `#5e0000` | [A] | Granate muestreado del logo UNSCH Labs |
| `--accent` | `#a3201f` | [A] | Sustituye al azul de enlaces de la referencia |
| `--brand-glass`, `--brand-pill` | gradientes rosados | [A] | Sustituyen el botón azul "mac" y la píldora azul |
| `--sky` | `#8c2a2c → #c4807d → #f4e4e1` | [A] | Sustituye el cielo azul de precios (en la referencia era una foto de nubes) |

**Confirmados:** los valores [O] salen de los estilos computados. **Inferidos:** las paradas exactas de algunos gradientes de cromo se aproximaron a partir de capturas.

## 4. Escala de espaciado

La referencia no expone una escala de tokens. Las distancias medidas se agrupan en múltiplos de 4 **[I]**:
`4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80 · 128`.

- Separación entre bloques de una fila de funcionalidad: 64u.
- Tarjetas del muro: 24u de padding y 16u de separación.
- Precios: cabecera a 128u del top de la sección, toggle a 305u, tarjetas a 417u, builder a 1042u.

## 5. Geometría

| Elemento | Medida | Origen |
|---|---|---|
| Barra de menú | 52 px de alto más 1 px de borde | [O] |
| Ventanas del hero | (527,25) 182×135 · (996,62) 250×152 · (125,75) 123×239 · (1262,378) 147×282 · (38,405) 222×157 | [O] posición y tamaño |
| Vídeo del hero | 800×440, radio 12 | [O] |
| Ventana de funcionalidad | 640×400 | [O] |
| Ventana del manifiesto | ancho 720 | [O] / [I] alto |
| Muro de testimonios | 1090×734 | [O] |
| Tarjetas de precios | 3 columnas desde left 179 | [O] |
| Wordmark del footer | top 292, left 253, 934×244 | [O] caja |
| Radios | botones 999 (píldora) · ventanas 10–12 · tarjetas 16 | [O] |
| Sombras | `0 10px 24px rgba(0,0,0,.12)` (grande) · `0 4px 12px rgba(0,0,0,.08)` (tarjetas) | [O] |

## 6. Responsive

| Rango | Referencia [O] | Implementación |
|---|---|---|
| ≥1440 | Escenario fijo de 1440 centrado | `--u = 1px` |
| 1024–1439.98 | `zoom: calc(100vw / 1440px)` | `--u: min(1px, 100cqw / 1440)` sobre un contenedor `container-type: inline-size` (mismo efecto, sin `zoom` ni JS) |
| ≤1023 | Reflujo en una columna; el menú pasa a un panel tipo "centro de control" | Reflujo en una columna; panel `#landing-mcc` |
| 768–1023 | El muro de testimonios pasa a 2 columnas | Igual |

Las alturas de página resultantes se recogen en `docs/visual-comparison.md`.

## 7. Recursos de la referencia

Ver `docs/assets-manifest.md`. **No se reutilizó ningún recurso de la referencia** (vídeos, pósters, avatares, stickers, PNG de brillo, animación Rive del wordmark ni logos). Todo se sustituyó por HTML/CSS/SVG propio y por el logo del repositorio.

## 8. Interacciones y animaciones observadas

| Interacción | Referencia [O] | Implementación |
|---|---|---|
| Entrada escalonada de los elementos del hero | Aparición con retardo incremental | `@keyframes heroIn` con `--d` = 0.11 s + i·0.016 s |
| Brillo y presión de los botones | Pseudo-elementos de brillo, `scale` al pulsar | `.btn::before/::after`, `:active` |
| Cursor de texto parpadeante en el manifiesto | Sí | `@keyframes caretblink` |
| Modal del vídeo del hero | Diálogo modal con punto de cierre | `HeroVideo.tsx`: portal, `role="dialog"`, Escape, devolución de foco |
| Toggle de precios con número animado | Sí | `Impact.tsx`: `radiogroup` "antes / con unsch labs" que anima el valor (`@keyframes priceIn`), cambia la lista (✕ frente a ✓) y atenúa las tarjetas en "antes" |
| Acordeón FAQ | Con el icono + rotando | `grid-template-rows` 0fr→1fr, `aria-expanded` |
| Marquee y revelado del footer | Revelado al hacer scroll | `FooterReveal.tsx` con IntersectionObserver (solo si el footer empieza fuera de la vista) |
| Animaciones dentro de los vídeos | Contenido de vídeo | Sustituidas por maquetas CSS con `scan`, `pointerMove` y `ringDraw`, que **reinterpretan** el contenido sin copiarlo |
| `prefers-reduced-motion` | — | Se desactivan todas las animaciones |

No se añadieron animaciones que no aparezcan en la referencia, salvo las que sustituyen el contenido de sus vídeos.

## 9. Limitaciones de la inspección

- Los **vídeos** y la **animación Rive** de la referencia no se descargaron. Su contenido se describió a partir de capturas en pantalla.
- Varios bloques de la referencia se **revelan al hacer scroll**. Las capturas `fullPage` a 1024, 768 y 390 los muestran vacíos (por ejemplo, las tarjetas de precios). Para inspeccionar en móvil se usaron capturas por viewport.
- Las fuentes de la referencia se identificaron por el nombre de familia en el CSS computado. No se descargaron sus archivos.
- Los estados *hover* de elementos pequeños se infirieron del CSS ([I]) y no se capturaron uno por uno.

## 10. Decisiones de adaptación

1. **Marca:** "unsch labs", con el logo `UNSCH-labs` del repositorio copiado a `public/brand/`. El azul de la referencia pasa a granate institucional (`--brand`, `--accent`, `--sky`).
2. **Media:** los vídeos y fotos se sustituyen por `ScreenMock` (pantallas HTML/CSS del propio producto: dashboard, QR, aforo, tickets, kardex y escaneo). Es la causa principal de las diferencias de píxeles en el hero y en funcionalidades.
3. **Contenido:** todo el copy es propio y refleja los módulos reales del sistema. Los testimonios se rotulan como ilustrativos y las cifras de precios como referenciales.
4. **Formularios:** el builder de convenio solo abre un `mailto:`. No hay API ni almacenamiento.
5. **Escalado:** se usa `cqw` en lugar de `zoom`, por compatibilidad y para que no dependa de JS.
6. **Accesibilidad añadida:** enlace "saltar al contenido", foco visible, `aria-expanded` y `aria-controls`, `inert` en el menú móvil cerrado y diálogo modal accesible.
