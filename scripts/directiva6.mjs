// Directive 6 (README_FIRST v1.02): how every page looks in Google. Runs after
// scripts/social-images.mjs on the built site (see package.json "build"):
//   1. <link rel="image_src"> = the page's og:image (1200x630, same image as when shared);
//   2. JSON-LD: WebPage.primaryImageOfPage = that same og:image, and every Article gets
//      three D15 crops (1600x900, 1200x900, 1200x1200 WebP in /img/<slug>/) of its main image (16:9, 4:3, 1:1) as `image`;
//   3. main image (first <img> after the H1, before the first H2) loads eagerly with
//      fetchpriority="high";
//   4. data-nosnippet on what is not content (header/menu, footer, breadcrumbs).
// Fails the build if a page has no og:image or an article image can't be cropped.
import { readFile, writeFile, readdir, stat, mkdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import sharp from 'sharp';

const SITE = 'https://bulldogfrances.com';
// Directive 15 (A1, A5): structured-data crops 1600x900, 1200x900, 1200x1200, WebP <=150 KB,
// in the page's own folder /img/<slug>/<slug>-16x9|4x3|1x1.webp (folder taken from og:image).
const CROPS = { '16x9': [1600, 900], '4x3': [1200, 900], '1x1': [1200, 1200] };
const MAX_CROP = 150 * 1024;
const dist = join(process.cwd(), process.argv[2] || 'dist');

async function* htmlFiles(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'go') yield* htmlFiles(p); }
    else if (e.name.endsWith('.html')) yield p;
  }
}
const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const metaContent = (html, prop) => (html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`)) || [])[1];
const isArticle = n => /^(Article|BlogPosting|NewsArticle)$/.test([].concat(n['@type'])[0] || '');
const isWebPage = n => /^(WebPage|CollectionPage|AboutPage|ContactPage|SearchResultsPage|FAQPage)$/.test([].concat(n['@type'])[0] || '');

const made = new Map();
async function crops(src, folder) {
  const key = src + ' ' + folder;
  if (made.has(key)) return made.get(key);
  if (!src.startsWith(SITE + '/')) throw new Error(`image not on ${SITE}: ${src}`);
  const path = decodeURIComponent(src.slice(SITE.length).split(/[?#]/)[0]);
  const file = join(dist, path);
  await stat(file);
  const { width: sw, height: sh } = await sharp(file).metadata();
  const urls = [];
  for (const [tag, [w, h]] of Object.entries(CROPS)) {
    // never enlarge (D15 A1): a smaller original gives a smaller crop with the same ratio
    const k = Math.min(1, sw / w, sh / h);
    const [cw, ch] = [Math.round(w * k), Math.round(h * k)];
    const rel = `img/${folder}/${folder}-${tag}.webp`;
    const img = sharp(file).resize(cw, ch, { fit: 'cover', position: sharp.strategy.attention });
    let buf;
    for (const quality of [82, 76, 70, 64, 58]) {
      buf = await img.clone().webp({ quality, effort: 5 }).toBuffer();
      if (buf.length <= MAX_CROP) break;
    }
    await mkdir(join(dist, 'img', folder), { recursive: true });
    await writeFile(join(dist, rel), buf);
    urls.push({ '@type': 'ImageObject', url: `${SITE}/${rel}`, width: cw, height: ch, encodingFormat: 'image/webp' });
  }
  made.set(key, urls);
  return urls;
}

const errors = [];
let pages = 0, articles = 0, heroes = 0;
const feedItems = new Map();
const lastmod = new Map(); // canonical URL -> dateModified (sitemap lastmod = dateModified, D6 point 11)
const sitemapImages = new Map(); // canonical URL -> main image (D15 A7)
const GENERAL_SHARE = /\/img\/sitio\//;
for await (const file of htmlFiles(dist)) {
  const page = '/' + relative(dist, file).split(sep).join('/');
  let html = await readFile(file, 'utf8');
  if (!/<head[\s>]/i.test(html)) continue;
  const og = metaContent(html, 'og:image');
  if (!og) { errors.push(`${page}: no og:image`); continue; }
  pages++;

  // 1. image_src next to og:image
  html = html.replace(/<link rel="image_src"[^>]*>/g, '');
  html = html.replace(/(<meta property="og:image" content="[^"]*">)/, `$1<link rel="image_src" href="${attr(og)}">`);

  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const folder = (og.match(/\/img\/([^/]+)\/[^/]+-og-1200x630\.jpg$/) || [])[1];
  if (canonical && !GENERAL_SHARE.test(og)) sitemapImages.set(canonical, og);

  // 2. JSON-LD images
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const m of scripts) {
    let data;
    try { data = JSON.parse(m[1]); } catch { errors.push(`${page}: invalid JSON-LD`); continue; }
    const graph = data['@graph'] || [data];
    for (const n of graph) {
      if (isWebPage(n) && n.primaryImageOfPage) n.primaryImageOfPage = { '@type': 'ImageObject', url: og, width: 1200, height: 630 };
      if (isArticle(n) && n.url && (n.dateModified || n.datePublished)) lastmod.set(n.url, n.dateModified || n.datePublished);
      if (isArticle(n)) {
        if (canonical && n.headline) {
          feedItems.set(canonical, { title: n.headline, date: n.datePublished });
        }
        const main = [].concat(n.image || [])[0];
        const src = typeof main === 'string' ? main : main?.url;
        if (!src) { errors.push(`${page}: Article without image`); continue; }
        if (!folder) { errors.push(`${page}: og:image is not in /img/<slug>/ (run scripts/social-images.mjs first)`); continue; }
        if (canonical) sitemapImages.set(canonical, src); // the visible main image
        try { n.image = await crops(src, folder); articles++; } catch (e) { errors.push(`${page}: ${e.message}`); }
      }
    }
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    html = html.replace(m[0], `<script type="application/ld+json">${json}</script>`);
  }

  // 3. main image: eager + fetchpriority=high
  const h1 = html.search(/<\/h1>/i);
  if (h1 !== -1) {
    const rest = html.slice(h1);
    // first real photo: skip SVG icons/flags and images narrower than 300px
    const img = [...rest.matchAll(/<img\b[^>]*>/gi)].find(m => !/\.svg["?#]/i.test(m[0]) && !(+((m[0].match(/\swidth="(\d+)"/) || [])[1] || 999) < 300));
    const h2 = rest.search(/<h2[\s>]/i);
    if (img && (h2 === -1 || img.index < h2)) {
      let tag = img[0].replace(/\s+loading="lazy"/i, '').replace(/\s+fetchpriority="[^"]*"/i, '');
      tag = tag.replace(/^<img\b/i, '<img fetchpriority="high"');
      html = html.slice(0, h1) + rest.slice(0, img.index) + tag + rest.slice(img.index + img[0].length);
      heroes++;
    }
  }

  const resources = '<div class="footer-resources"><a href="/rss.xml">RSS</a> · <a href="/llms.txt">llms.txt</a> · <a href="/sitemap.xml">Sitemap</a></div>';
  if (!/<footer\b[^>]*>(?:(?!<\/footer>)[\s\S])*?href="\/rss\.xml"/i.test(html)) {
    if (/<\/footer>/i.test(html)) html = html.replace(/<\/footer>(?![\s\S]*<\/footer>)/i, resources + '</footer>');
    else html = html.replace(/<\/body>/i, '<footer>' + resources + '</footer></body>');
  }

  // 4. data-nosnippet on non-content
  html = html.replace(/<(header|footer)\b(?![^>]*data-nosnippet)/g, '<$1 data-nosnippet');
  html = html.replace(/<(p|nav|div|ol)\b((?![^>]*data-nosnippet)[^>]*class="[^"]*\b(?:crumbs|breadcrumbs?|eyebrow)\b[^"]*")/g, '<$1 data-nosnippet$2');

  await writeFile(file, html);
}
// Build the bilingual RSS feed from the articles in the published HTML.
if (!feedItems.size) throw new Error('No articles found for RSS');
const items = [...feedItems.entries()]
  .sort(([aUrl, a], [bUrl, b]) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || aUrl.localeCompare(bUrl))
  .map(([url, article]) => {
    const date = new Date(article.date);
    const published = Number.isFinite(date.getTime()) ? '<pubDate>' + date.toUTCString() + '</pubDate>' : '';
    return '<item><title>' + attr(article.title) + '</title><link>' + attr(url) + '</link><guid>' + attr(url) + '</guid>' + published + '</item>';
  });
await writeFile(join(dist, 'rss.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>BulldogFrances.com</title><link>' + SITE + '/</link><description>French Bulldog guides / Guías del bulldog francés</description>\n' + items.join('\n') + '\n</channel></rss>\n');

// sitemap.xml: <lastmod> = the article's dateModified
try {
  const sm = join(dist, 'sitemap.xml');
  let xml = await readFile(sm, 'utf8');
  let n = 0;
  xml = xml.replace(/<url><loc>([^<]+)<\/loc>/g, (m, loc) => { const d = lastmod.get(loc); if (!d) return m; n++; return `${m}<lastmod>${d}</lastmod>`; });
  // D15 A7: image sitemap, only image:image + image:loc
  if (!xml.includes('xmlns:image=')) xml = xml.replace('<urlset ', '<urlset xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" ');
  let ni = 0;
  xml = xml.replace(/<url><loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g, (m, loc, rest) => {
    const img = sitemapImages.get(loc); if (!img) return m; ni++;
    return `<url><loc>${loc}</loc>${rest}<image:image><image:loc>${attr(img)}</image:loc></image:image></url>`;
  });
  await writeFile(sm, xml);
  console.log(`[directiva6] sitemap: lastmod on ${n} article URLs, image on ${ni} URLs`);
} catch (e) { errors.push('sitemap.xml: ' + e.message); }
if (errors.length) { console.error(`[directiva6] failed (${errors.length}):\n  ` + errors.join('\n  ')); process.exit(1); }
console.log(`[directiva6] OK: ${pages} pages, ${articles} articles with 16:9/4:3/1:1 images (${made.size} images, ${made.size * 3} crops), ${heroes} main images with fetchpriority=high`);
