# Pie de página: cómo cumple bulldogfrances.com la Directiva 13

Directiva 13 v1.00 de README_FIRST (publicada el 29/11/2026). Texto completo en los archivos del proyecto de Claude, `directivas/readme-first/directiva-13.md`.

| Punto | Qué hace el sitio | Dónde |
|---|---|---|
| A1-A2 · Bloque legal | Todas las páginas con pie enlazan Privacidad, Términos, aviso de afiliación ("cómo gana dinero el sitio") y Contacto | `src/components/PieD13.astro` (con `legal={false}` donde la plantilla ya tenía esos enlaces) |
| A2 · Cookies | **Falta:** no hay página de cookies ni botón de consentimiento. Se propone a Carlos (no se publica texto legal sin su OK) | — |
| A3 · Contacto | `info@bulldogfrances.com`, la dirección que el sitio ya usa | `PieD13.astro` |
| A5-A7 · Línea técnica | RSS · llms.txt · Sitemap XML · security.txt, enlaces normales sin nofollow, contraste ≥ 4.5:1, zona de toque ≥ 44 px | `PieD13.astro` |
| B8 · Feed en el `<head>` | `<link rel="alternate" type="application/rss+xml">` al feed del idioma de la página (la portada bilingüe, a los dos) | `src/components/Seo.astro` |
| C11 · robots.txt | Ya tenía `Sitemap:` y no bloquea nada; no se tocó | `src/pages/robots.txt.js` |
| C12 · sitemap.xml | Ya cumple (lastmod real, imágenes D15) | `src/pages/sitemap.xml.js` + `scripts/directiva6.mjs` |
| C14 · RSS | `/en/rss.xml` y `/es/rss.xml` (los idiomas no se mezclan), RSS 2.0, últimos 50 artículos, `pubDate` = `datePublished`, `atom:link rel="self"` | `scripts/pie-d13.mjs` (al construir) |
| C15 · llms.txt | `/llms.txt` con las secciones y páginas que el sitio ya publica (títulos y descripciones existentes), los feeds y el sitemap | `scripts/pie-d13.mjs` |
| C16 · security.txt | `/.well-known/security.txt`, **Expires 2027-11-29**: renovar antes del 29/10/2027 | `public/.well-known/security.txt` |
| C13, C17-C19 | news-sitemap no (no es sitio de noticias); humans.txt y accesibilidad no existen, no se enlazan | — |
| D21 · Control | El build falla si el pie o el `<head>` enlazan un archivo técnico que no está en `dist/` | `scripts/pie-d13.mjs` |
