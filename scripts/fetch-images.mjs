// Downloads every photo in image-manifest.json from irynadil.com, keeps the
// originals in /originals (not deployed), and writes web versions to
// /public/img/<set>/NN.webp (large, for the lightbox) and NN-s.webp (small,
// for grids). Safe to re-run: files that already exist are skipped.
//
//   cd scripts && npm install && npm run images
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORIGINALS = path.join(ROOT, 'originals');
const OUT = path.join(ROOT, 'public', 'img');
const manifest = JSON.parse(await readFile(path.join(ROOT, 'scripts', 'image-manifest.json'), 'utf8'));

const LARGE = { size: 1800, quality: 80 };
const SMALL = { size: 640, quality: 72 };
const HERO = [{ name: 'hero.webp', width: 2400, quality: 80 }, { name: 'hero-m.webp', width: 1200, quality: 78 }];
const CONCURRENCY = 6;

const exists = (p) => stat(p).then(() => true, () => false);
const pad = (n) => String(n).padStart(2, '0');

async function download(url, dest) {
  if (await exists(dest)) return readFile(dest);
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.hostname !== 'irynadil.com') throw new Error('unexpected host ' + u.hostname);
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'irynadil-site-migration' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const type = res.headers.get('content-type') || '';
      if (!type.startsWith('image/')) throw new Error('not an image: ' + type);
      const buf = Buffer.from(await res.arrayBuffer());
      await sharp(buf).metadata(); // throws if the bytes are not a valid image
      await mkdir(path.dirname(dest), { recursive: true });
      await writeFile(dest, buf);
      return buf;
    } catch (err) {
      lastErr = err;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw lastErr;
}

async function toWebp(buf, dest, { size, quality }) {
  if (await exists(dest)) return;
  await sharp(buf).rotate()
    .resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toFile(dest);
}

// Build the job list.
const jobs = [];
for (const set of manifest.sets) {
  set.images.forEach((url, i) => {
    const n = pad(i + 1);
    const ext = path.extname(new URL(url).pathname).toLowerCase() || '.jpg';
    jobs.push({ set: set.id, n, url, orig: path.join(ORIGINALS, set.id, n + ext) });
  });
}

const report = { ok: 0, failed: [], bytesIn: 0 };
let done = 0;

async function run(job) {
  try {
    const buf = await download(job.url, job.orig);
    report.bytesIn += buf.length;
    const dir = path.join(OUT, job.set);
    await mkdir(dir, { recursive: true });
    await toWebp(buf, path.join(dir, job.n + '.webp'), LARGE);
    await toWebp(buf, path.join(dir, job.n + '-s.webp'), SMALL);
    report.ok++;
  } catch (err) {
    report.failed.push({ set: job.set, n: job.n, url: job.url, error: String(err.message || err) });
  }
  if (++done % 25 === 0 || done === jobs.length) console.log(`${done}/${jobs.length}`);
}

// Hero image first.
const heroBuf = await download(manifest.hero, path.join(ORIGINALS, 'hero' + path.extname(new URL(manifest.hero).pathname)));
await mkdir(OUT, { recursive: true });
for (const h of HERO) {
  const dest = path.join(OUT, h.name);
  if (!(await exists(dest))) await sharp(heroBuf).rotate().resize({ width: h.width, withoutEnlargement: true }).webp({ quality: h.quality }).toFile(dest);
}
// Social share card (Facebook, Telegram, WhatsApp previews want a JPG, 1200×630).
const og = path.join(OUT, 'og.jpg');
if (!(await exists(og))) {
  await sharp(heroBuf).rotate().resize(1200, 630, { fit: 'cover', position: 'right' }).jpeg({ quality: 82, mozjpeg: true }).toFile(og);
}

// Then everything else, a few at a time.
const queue = [...jobs];
await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (queue.length) await run(queue.shift());
}));

report.counts = Object.fromEntries(manifest.sets.map((s) => [s.id, s.images.length]));
await writeFile(path.join(ROOT, 'scripts', 'image-report.json'), JSON.stringify(report, null, 2));
console.log(`done: ${report.ok} ok, ${report.failed.length} failed, ${(report.bytesIn / 1e6).toFixed(0)} MB of originals`);
for (const f of report.failed) console.log('FAILED', f.set, f.n, f.error, f.url);
