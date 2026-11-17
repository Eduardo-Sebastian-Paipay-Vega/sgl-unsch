# Manifiesto de recursos — landing UNSCH Labs

## Recursos usados en la implementación

| Recurso | Ruta | Origen | Licencia / permiso |
|---|---|---|---|
| Logotipo UNSCH Labs | `apps/web/public/brand/unsch-labs.png` | Copia del logo que ya existía en este repositorio | Propio del proyecto |
| Inter (sans) | `next/font/google` (autoalojada en el build) | Google Fonts | SIL OFL 1.1 |
| Geist Mono | `next/font/google` (autoalojada en el build) | Google Fonts / Vercel | SIL OFL 1.1 |
| Iconos | `lucide-react`, dependencia ya instalada | npm | ISC |
| Maquetas de pantallas (`ScreenMock`) | `components/primitives.tsx` | HTML/CSS propio | Propio |
| Carpetas, papelera, etiquetas "hola, me llamo" y QR generado | `components/primitives.tsx` | SVG/CSS propio | Propio |
| Arcos de carpetas del manifiesto | `components/Manifesto.tsx` | SVG generado por código | Propio |
| Wordmark de carpetas del footer | `components/Footer.tsx` | Glifos de píxel propios | Propio |
| Fondo andino de la ventana de funcionalidades | `landing.module.css` (`.featDesktop`) | Gradientes CSS | Propio |
| Sticker "¡cero papeleo!" y gorro "¡a tu ritmo!" | CSS e icono lucide | Propio | Propio |

## Recursos de la referencia NO reutilizados

Ninguno de estos recursos se descargó, enlazó ni incrustó.

| Recurso de la referencia | Sustitución |
|---|---|
| Vídeos del hero y de funcionalidades, con sus pósters | `ScreenMock` con pantallas propias del sistema |
| Vídeo `man-arches` del manifiesto | SVG `Arches` generado |
| Foto de cielo con nubes (precios) | Gradiente `--sky` granate |
| Avatares de los testimonios | Iniciales sobre círculos de color |
| Stickers, gorra y PNG de brillo (gloss) | Pseudo-elementos CSS e iconos lucide |
| Animación Rive del wordmark del footer | Wordmark de carpetas propio (estático, con revelado) |
| Logotipo, nombre de marca y textos de la referencia | Marca "unsch labs" y copy propio |
| Archivos de fuente servidos por la referencia | Las mismas familias libres desde Google Fonts |

## Recursos que requieren autorización

**Ninguno.** El landing no depende de material de terceros que necesite permiso.

Antes de publicar conviene validar dos puntos de contenido:

- Los **testimonios** son ilustrativos y así se rotulan en la página. Habría que sustituirlos por testimonios reales con consentimiento de sus autores (Ley 29733).
- La sección **antes y después** describe el alcance funcional diseñado (PRESENTACION_PROYECTO.md §2 y §6), no métricas medidas. Si se publican cifras de impacto, deben salir del piloto en LA-18 y LA-30.
