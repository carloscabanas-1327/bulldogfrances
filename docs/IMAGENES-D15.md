# Imágenes: cómo cumple bulldogfrances.com la Directiva 15

Directiva 15 v1.00 de README_FIRST (27/11/2026, OBLIGATORIA, igual en todos los sitios de Carlos): estándar único de imágenes. Manda sobre las Directivas 2, 3, 6 y 12 en todo lo que sea imagen. El texto completo está en README_FIRST (se lee con la clave, ver [CLAVE-ANUNCIANTES.md](CLAVE-ANUNCIANTES.md)) y en los archivos del proyecto de Claude, `directivas/readme-first/directiva-15.md`.

## Lo que ya cumple (aplicado el 29/11/2026, sin cambiar lo que ve el lector, A8)

| Punto | Qué hace el sitio | Dónde |
|---|---|---|
| A1 · Imagen para compartir | 1200 × 630 JPEG, 300 KB como máximo, la misma foto que la principal | `scripts/social-images.mjs` (al construir) |
| A1 · Recortes para datos estructurados | 1600 × 900, 1200 × 900 y 1200 × 1200 WebP, 150 KB como máximo; si el original es más chico, el recorte sale más chico con la misma proporción (nunca se agranda) | `scripts/directiva6.mjs` |
| A1 · Peso de las imágenes visibles | 10 imágenes recomprimidas a 200 KB o menos, misma foto y misma medida (anotado en `data/imagenes/registro.json`, campo `peso_d15`) | `public/images/` |
| A3 · Etiquetas del `<head>` | `fb:app_id`, `og:*` completos (con `secure_url`, `type`, `width`, `height`, `alt`), `twitter:*` con `image:alt`, `link rel="image_src"`; sin JavaScript | `src/components/Seo.astro` + los dos scripts |
| A3 · Páginas sin foto propia | Usan la imagen para compartir de la portada de su idioma (`/img/sitio/portada-en-…`, `portada-es-…`; la raíz bilingüe, `portada-og-1200x630.jpg`) | `scripts/social-images.mjs` |
| A4 · Íconos | `/favicon.ico` (16, 32 y 48), `/favicon.svg`, `/icon-192.png`, `/icon-512.png`, `/apple-touch-icon.png` 180 × 180 sin transparencia. Es la misma huella gris de antes, redibujada en vector (la anterior era un ícono de 16 px agrandado) | `scripts/iconos/paw.svg`, `node scripts/iconos/generar.mjs` |
| A4 · Logo | `/img/sitio/logo.png` 512 × 512; una sola `Organization` con `@id` `https://bulldogfrances.com/#organization` y `logo` en todas las páginas; `author` y `publisher` apuntan a ella | `src/components/Seo.astro` |
| A5 · Carpeta y nombres (imágenes generadas al construir) | `/img/<slug>/<slug>-og-1200x630.jpg` y `/img/<slug>/<slug>-16x9.webp`, `-4x3.webp`, `-1x1.webp`. `<slug>` = último tramo de la URL de la página; si ya lo usa la página del otro idioma, se le suma `-en` o `-es` | los dos scripts |
| A5 · URL vieja → nueva | Las imágenes para compartir y los recortes que antes estaban en `/images/share/` responden 301 a su nombre nuevo (se agregan solas a `dist/_redirects` al construir) | los dos scripts |
| A6 · Registro | `data/imagenes.csv` con las columnas de la directiva, generado desde `data/imagenes/registro.json` (`node scripts/imagenes-csv.mjs`) | `data/` |
| A7 · Sitemap de imágenes | `xmlns:image` y un `<image:image><image:loc>` con la imagen principal en cada artículo (122 URLs); `robots.txt` no bloquea imágenes y tiene `Sitemap:` | `scripts/directiva6.mjs` |

## Lo que falta y cambia lo que ve el lector (necesita el paso de la Directiva 6: informe, 2 páginas de prueba y OK de Carlos)

1. **Imágenes visibles a `/img/<slug>/<slug>-hero.webp`** (A5) con sus versiones `-1280` y `-640` en `srcset` (A1). Hoy están en `/images/photos/`, `/images/hero/` y `/images/infographics/`. Cambia la URL de cada foto, así que va con 301 de la vieja a la nueva.
2. **Principales de menos de 1920 px de ancho**: 27 de 92. La 15 prohíbe agrandar originales chicos; el 21/11 Carlos aprobó agrandar con Real-ESRGAN 15 fotos propias a 1600 px. Esas fotos quedan como están hasta que Carlos diga qué vale.
3. **Principales verticales**: 12 de 92 (fotos propias de cachorros, 1600 × 2133). La 15 pide horizontal 16:9; recortarlas cambia lo que se ve.
4. **6 principales de más de 200 KB** que no bajan sin perder calidad visible (5 fotos propias verticales y `pied-french-bulldog-on-leash-commons.webp`): excepción anotada; se resuelve junto con el punto 3 (al recortar a 16:9 bajan de peso).
5. **Imágenes dentro del texto** (infografías): la 15 pide 1280 × 720 y 120 KB; hoy son más grandes para que el texto se lea bien. Se revisan con el punto 1.
