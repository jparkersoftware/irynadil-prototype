// Dev helper: numbered contact sheet of a collection's small images, for picking shop photos.
// node contact-sheet.mjs <collection-id> <out.png>
import sharp from 'sharp';
import { readdirSync } from 'node:fs';
import path from 'node:path';
const [id, out] = process.argv.slice(2);
const dir = path.resolve('../public/img', id);
const files = readdirSync(dir).filter((f) => f.endsWith('-s.webp')).sort();
const W = 150, H = 225, COLS = 8;
const rows = Math.ceil(files.length / COLS);
const tiles = await Promise.all(files.map(async (f, i) => {
  const img = await sharp(path.join(dir, f)).resize(W, H, { fit: 'cover', position: 'top' }).toBuffer();
  const label = Buffer.from(`<svg width="${W}" height="${H}"><rect width="34" height="22" fill="#000"/><text x="4" y="16" font-size="15" font-family="Arial" fill="#ff0">${f.slice(0, 2)}</text></svg>`);
  return { input: await sharp(img).composite([{ input: label, top: 0, left: 0 }]).toBuffer(), left: (i % COLS) * W, top: Math.floor(i / COLS) * H };
}));
await sharp({ create: { width: COLS * W, height: rows * H, channels: 3, background: '#fff' } }).composite(tiles).png().toFile(out);
console.log(out, files.length);
