// Directive 15, A4: the same icon and logo files on every site of Carlos.
// Source: scripts/iconos/paw.svg (vector paw, the site's existing grey-paw favicon redrawn).
// Run: node scripts/iconos/generar.mjs  -> writes the files into public/ (committed).
//   /favicon.svg, /favicon.ico (16+32+48), /icon-192.png, /icon-512.png,
//   /apple-touch-icon.png (180, no transparency), /img/sitio/logo.png (512, Organization.logo)
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const svg = await readFile(new URL('./paw.svg', import.meta.url));
const png = (size) => sharp(svg, { density: Math.ceil(72 * size / 64) * 2 })
  .resize(size, size).flatten({ background: '#ffffff' }).png({ compressionLevel: 9 }).toBuffer();

// ICO container with embedded PNGs (supported by every current browser and by Google).
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, buf }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o); head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt8(0, o + 2); head.writeUInt8(0, o + 3);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(buf.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...images.map(x => x.buf)]);
}

await mkdir('public/img/sitio', { recursive: true });
await writeFile('public/favicon.svg', svg);
await writeFile('public/favicon.ico', ico(await Promise.all([16, 32, 48].map(async size => ({ size, buf: await png(size) })))));
await writeFile('public/icon-192.png', await png(192));
await writeFile('public/icon-512.png', await png(512));
await writeFile('public/apple-touch-icon.png', await png(180));
await writeFile('public/img/sitio/logo.png', await png(512));
console.log('icons OK');
