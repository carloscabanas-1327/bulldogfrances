// Directive 13 (README_FIRST v1.00, 2026-11-29): technical files linked from the footer.
// Runs last in `npm run build`, on dist/:
//   /en/rss.xml and /es/rss.xml  RSS 2.0, latest 50 articles per language (languages never mix),
//                                real pubDate = schema.org datePublished, atom:link rel=self;
//   /llms.txt                    llmstxt.org format, built only from titles/descriptions already published;
// and FAILS the build if a footer/head link to a technical file points to a file that is not in dist.
// /go/ belongs to ANUNCIANTES and is never read or written.
import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const SITE = 'https://bulldogfrances.com';
const dist = join(process.cwd(), process.argv[2] || 'dist');
const MAX_ITEMS = 50;

async function* htmlFiles(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) { if (!(dir === dist && e.name === 'go')) yield* htmlFiles(p); }
    else if (e.name === 'index.html') yield p;
  }
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = s => String(s).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, key) => { const m = html.match(new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`)); return m ? unesc(m[1]) : null; };

const articles = { en: [], es: [] };
const sections = { en: [], es: [] };
const linked = new Set();
const errors = [];
for await (const file of htmlFiles(dist)) {
  const page = '/' + relative(dist, file).split(sep).join('/').replace(/index\.html$/, '');
  const html = await readFile(file, 'utf8');
  for (const m of html.matchAll(/href="((?:https:\/\/bulldogfrances\.com)?\/(?:(?:en|es)\/rss\.xml|llms\.txt|sitemap\.xml|\.well-known\/security\.txt))"/g)) linked.add(m[1].replace(SITE, ''));
  if (/noindex/.test(meta(html, 'robots') || '')) continue;
  const lang = page.startsWith('/es/') ? 'es' : page.startsWith('/en/') ? 'en' : null;
  if (!lang) continue;
  for (const s of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data; try { data = JSON.parse(s[1]); } catch { continue; }
    for (const n of data['@graph'] || [data]) {
      if (!/^(Article|BlogPosting|NewsArticle)$/.test([].concat(n['@type'])[0] || '')) continue;
      articles[lang].push({ url: new URL(n.url || page, SITE).href, title: n.headline || meta(html, 'og:title'), description: n.description || meta(html, 'description') || '', published: n.datePublished, modified: n.dateModified || n.datePublished });
    }
  }
  if (page.split('/').filter(Boolean).length === 2 && meta(html, 'og:type') !== 'article') {
    sections[lang].push({ url: SITE + page, title: unesc((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]+>/g, '').trim() || meta(html, 'og:title')), description: meta(html, 'description') || '' });
  }
}

const NAME = { en: 'BulldogFrances.com (English)', es: 'BulldogFrances.com (español)' };
const DESC = {
  en: 'Sourced French Bulldog guides for US owners: health, puppy care, training, feeding, colors and genetics.',
  es: 'Guías sobre el bulldog francés con fuentes: salud, cachorros, educación, alimentación, colores y genética.',
};
for (const lang of ['en', 'es']) {
  const t = d => new Date(d).getTime();
  const list = articles[lang].filter(a => a.published && !isNaN(t(a.published))).sort((a, b) => t(b.published) - t(a.published) || a.url.localeCompare(b.url)).slice(0, MAX_ITEMS);
  if (!list.length) { errors.push(`no articles for ${lang} RSS`); continue; }
  const self = `${SITE}/${lang}/rss.xml`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n` +
    `<title>${esc(NAME[lang])}</title>\n<link>${SITE}/${lang}/</link>\n<description>${esc(DESC[lang])}</description>\n` +
    `<language>${lang === 'es' ? 'es' : 'en-us'}</language>\n<atom:link href="${self}" rel="self" type="application/rss+xml"/>\n` +
    `<lastBuildDate>${new Date(Math.max(...list.map(a => t(a.modified)))).toUTCString()}</lastBuildDate>\n` +
    list.map(a => `<item><title>${esc(a.title)}</title><link>${esc(a.url)}</link><guid isPermaLink="true">${esc(a.url)}</guid>` +
      `<pubDate>${new Date(a.published).toUTCString()}</pubDate><description>${esc(a.description)}</description></item>`).join('\n') +
    `\n</channel>\n</rss>\n`;
  await writeFile(join(dist, lang, 'rss.xml'), xml);
}

const md = s => String(s).replace(/([\[\]])/g, '\\$1');
const lines = [
  '# BulldogFrances.com',
  '',
  '> Independent bilingual site about the French Bulldog: sourced guides on health, breathing (BOAS), puppy care, training, feeding, colors and genetics for owners in the United States (English, /en/) and Spanish-speaking readers (/es/). Educational content, not veterinary advice.',
  '',
];
for (const [lang, head] of [['en', '## English sections'], ['es', '## Secciones en español']]) {
  lines.push(head, '');
  for (const s of sections[lang].sort((a, b) => a.url.localeCompare(b.url))) lines.push(`- [${md(s.title)}](${s.url})${s.description ? ': ' + s.description : ''}`);
  lines.push('');
}
lines.push('## Feeds and sitemap', '', `- [RSS (English)](${SITE}/en/rss.xml)`, `- [RSS (español)](${SITE}/es/rss.xml)`, `- [Sitemap XML](${SITE}/sitemap.xml)`, '');
await writeFile(join(dist, 'llms.txt'), lines.join('\n'));

const REQUIRED = ['/en/rss.xml', '/es/rss.xml', '/llms.txt', '/sitemap.xml', '/.well-known/security.txt'];
for (const p of REQUIRED) if (!linked.has(p)) errors.push(`no page links ${p} (footer tech line missing?)`);
for (const p of linked) { try { if (!(await stat(join(dist, p))).isFile()) throw 0; } catch { errors.push(`linked technical file missing: ${p}`); } }
if (errors.length) { console.error('[pie-d13] failed:\n  ' + errors.join('\n  ')); process.exit(1); }
console.log(`[pie-d13] OK: RSS en ${Math.min(articles.en.length, MAX_ITEMS)} / es ${Math.min(articles.es.length, MAX_ITEMS)} items, llms.txt ${sections.en.length + sections.es.length} sections, ${linked.size} technical links checked`);
