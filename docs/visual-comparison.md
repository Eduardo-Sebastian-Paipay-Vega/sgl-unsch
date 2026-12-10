# Comparación visual: referencia vs. resultado

> **No se afirma coincidencia perfecta.** El landing reemplaza a propósito la marca, el copy, los colores de acento y todos los recursos multimedia de la referencia. Las métricas de píxeles miden la cercanía de la composición y no la calidad. Donde la diferencia se debe a esas sustituciones, se indica.

## Método

- **Herramientas:** Playwright con Chromium (`docs/visual/capture.js`) y un comparador basado en `sharp` (`docs/visual/compare.cjs`).
- **Estado estabilizado:** build de producción (`next start --port 3100`), espera a `networkidle` y a las fuentes, animaciones terminadas y barra de desplazamiento oculta mediante CSS inyectado.
- **Viewports:** 1440, 1024, 768 y 390 px, con el mismo ancho en la referencia y en el resultado.
- **Métricas por sección:**
  - **MAE:** error absoluto medio de luminancia (0–255).
  - **diff%:** porcentaje de píxeles cuya luminancia difiere más de 32.
- **Secciones:** coordenadas en `docs/visual/sections-*.json`. A 768 y 390 se compara en bloques fijos (`p01…`) porque las alturas difieren.
- **Geometría DOM:** `docs/visual/measure.js` compara las cajas `getBoundingClientRect` de los elementos equivalentes.

### Problema de método corregido (entre las rondas 1 y 2)

Una captura `fullPage` de Playwright oculta la barra de desplazamiento, así que la página se renderiza a 1440 px reales, mientras que la captura medida quedaba recortada a 1425 px. El primer comparador **reescalaba** el resultado y eso generaba una deriva vertical falsa que crecía con `y`. Desde entonces el comparador **rellena** en vez de escalar, y `capture.js` oculta la barra para que la altura medida y la capturada coincidan. Las cifras de la ronda 1 de este documento están **recalculadas** con el comparador corregido.

## Evolución a 1440 px (MAE / diff%)

| Sección | R1 (inicial) | R2 (1.ª corrección) | R3 (2.ª corrección, final) | Causa del residuo |
|---|---|---|---|---|
| hero | — / — | 47.16 / 30.2 | **47.18 / 30.3** | Maquetas CSS en lugar de vídeos e imágenes; marca distinta |
| features | — / — | 40.62 / 33.7 | **40.62 / 33.7** | Fondo andino y maquetas propias frente a vídeo y foto |
| manifesto | — / 14.9 | 11.22 / 12.4 | **11.22 / 12.4** | Arcos SVG propios frente al vídeo `man-arches` |
| feedback | — / 11.6 | 7.34 / 7.6 | **7.32 / 7.3** | Avatares de iniciales, copy propio |
| pricing | — / 49.2 | 29.64 / 43.8 | **17.22 / 7.9** | Cielo granate frente a foto azul de nubes |
| faq | — / — | 3.74 / 3.5 | **3.74 / 3.5** | Copy propio |
| footer | — / — | 8.42 / 13.4 | **7.80 / 12.4** | Wordmark "LABS" frente a la animación Rive de la referencia |

"—": valor no conservado de esa ronda. Correcciones aplicadas entre rondas:

- **R1 → R2:**
  - salto de línea de los títulos de funcionalidad
  - altura del manifiesto
  - texto de las tarjetas
  - altura del muro (que recolocaba el banner)
  - ancho del toggle
  - caja del wordmark
- **R2 → R3:**
  - desfase de +24 px en precios (cabecera, toggle y tarjetas recolocados en 128, 305 y 417)
  - posición del builder
  - revelado del footer limitado a cuando empieza fuera de la vista

## Ronda final (R3) en los demás viewports

| Viewport | hero | features | manifesto | feedback | pricing | faq | footer |
|---|---|---|---|---|---|---|---|
| 1024 (diff%) | 29.0 | 22.0 | 16.1 | 9.3 | **54.4\*** | 3.7 | 10.5 |

- **768:** bloques de 1200 px entre 6.7 y 40.5 %, salvo p05 (58.3 %\*) y p06 (56.0 %\*).
- **390:** bloques de 1100 px entre 10 y 38.8 %, salvo p05 (68.1 %\*), p06 (50.7 %\*) y p07 (26.3 %\*).

\* **Artefacto de captura, no un error de maquetación.** En la referencia, las tarjetas de precios se revelan al hacer scroll. En las capturas `fullPage` a 1024, 768 y 390, la referencia muestra **solo el cielo, sin tarjetas** (ver `docs/visual/compare/r3-1024-pricing.png` y `r3-390-p05.png`), mientras que el resultado sí las muestra. A eso se suma el cielo azul frente al granate. A 1440, donde el revelado sí se dispara, la diferencia en precios es de 7.9 %.

> **Nota posterior (R3+):** la sección de precios se reconvirtió en "antes y después" (`#impacto`) sin cambiar su geometría. Las cajas, el toggle y las tarjetas siguen en las mismas posiciones, y las métricas de arriba corresponden al contenido anterior. Capturas de los dos estados: `docs/visual/result/impacto-{1440,390}-{antes,despues}.png`.

## Alturas de página

| Viewport | Referencia | Resultado | Δ |
|---|---|---|---|
| 1440 | 7831 | 7831 | 0 |
| 1024 | 5569 | 5584 | +15 (+0.3 %) |
| 768 | 9499 | 9058 | −441 (−4.6 %) |
| 390 | 9136 | 8839 | −297 (−3.3 %) |

En móvil el resultado es algo más corto: el copy propio es más breve y las maquetas sustituyen a vídeos con otra proporción. Por eso las secciones inferiores se desplazan hacia arriba en la comparación por bloques.

No hay **desbordamiento horizontal** en ninguno de los cuatro anchos (`scrollWidth === clientWidth`).

## Geometría DOM a 1440 (`measure.js`)

| Elemento | Resultado frente a referencia |
|---|---|
| Titular `h1`, subtítulo y botones del hero | ±0–1 px |
| Vídeo del hero (800×440) | ±0–1 px |
| Ventana de funcionalidad | ±0–1 px |
| Marquee de testimonios | ±0–1 px |
| Título e ítems de la FAQ | ±0–1 px |
| Enlaces del footer | ±0–1 px |
| Tarjetas de precios (tras R3) | top ±1 px |

## Diferencias pendientes (no resueltas, con su causa)

1. **Hero y funcionalidades (≈30 %):** se sustituyó el material audiovisual por maquetas propias, a propósito y por derechos de autor. Solo se cerraría con material propio grabado del sistema real.
2. **Color de marca:** todos los azules de la referencia (botón principal, píldoras y cielo) pasan a granate UNSCH. Es intencional.
3. **Wordmark del footer:** la referencia usa una animación Rive; aquí es un wordmark estático de carpetas.
4. **Altura móvil (−3 a −5 %):** por las diferencias de copy. Se aceptó para no rellenar con texto artificial.

## Archivos

- `docs/visual/reference/ref-{1440,1024,768,390}-full.png`: capturas de la referencia (solo para comparación local; no se publican).
- `docs/visual/result/res-*-full-r{1,2,3}.png`: capturas del resultado por ronda.
- `docs/visual/compare/r{1,1fix,2,3}-*.png`: comparaciones lado a lado (izquierda referencia, derecha resultado).
