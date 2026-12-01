// Directive 15, A6: one row per image in data/imagenes.csv, generated from the detailed
// register data/imagenes/registro.json (single source; edit the JSON, then run
// `node scripts/imagenes-csv.mjs`). Columns fixed by the directive.
import { readFile, writeFile } from 'node:fs/promises';

const { imagenes } = JSON.parse(await readFile('data/imagenes/registro.json', 'utf8'));
const COLS = ['archivo', 'pagina', 'alt', 'tipo', 'autor', 'herramienta_ia', 'licencia', 'url_licencia', 'url_fuente', 'fecha_consulta', 'modificaciones'];
const TIPO = { propia: 'propia', generada_con_ia: 'IA', libre_con_credito: 'CC', infografia_editorial_original: 'propia (infografía)', 'infografía original': 'propia (infografía)' };
const csv = v => { const s = String(v ?? '').replace(/\s+/g, ' ').trim(); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const rows = imagenes.map(x => {
  const rights = x.rights_status || '';
  const tipo = /^dominio p[úu]blico/i.test(rights) ? 'dominio público' : (TIPO[x.source_type] || x.source_type || '');
  const autor = (rights.match(/Autor(?:a)?:\s*(.+?)\.(?:\s|$)/) || [])[1]
    || (tipo.startsWith('propia') ? 'BulldogFrances.com (propia)' : tipo === 'IA' ? 'BulldogFrances.com (generada con IA)' : '');
  const urlLic = (rights.match(/https?:\/\/creativecommons\.org\/[^\s)]+/) || [])[0]?.replace(/[.,]$/, '') || '';
  const lic = (rights.match(/\b(CC[- ]BY(?:[- ]SA)?[- ]\d\.\d|CC0[^.]*|dominio p[úu]blico)/i) || [])[1]
    || (tipo.startsWith('propia') ? 'propia del sitio' : tipo === 'IA' ? 'propia del sitio (IA)' : rights);
  const fuente = (String(x.master_file || '').match(/https?:\/\/\S+/) || [])[0] || '';
  const paginas = [].concat(x.articulos || x.article_id || []).join(' | ');
  const alt = [x.alt_es && `es: ${x.alt_es}`, x.alt_en && `en: ${x.alt_en}`].filter(Boolean).join(' / ') || x.alt || '';
  const mods = [x.upscale, x.peso_d15, x.social_file && `para compartir: ${x.social_file}`].filter(Boolean).join(' · ');
  return [x.web_file, paginas, alt, tipo, autor, x.model || '', lic, urlLic, fuente, x.created_at || '', mods];
});
await writeFile('data/imagenes.csv', [COLS, ...rows].map(r => r.map(csv).join(',')).join('\n') + '\n');
console.log(`data/imagenes.csv: ${rows.length} images`);
