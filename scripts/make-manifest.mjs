// One-off: snapshot every source image URL from public/js/data.js into
// scripts/image-manifest.json, so the download script keeps working after
// data.js is switched to local paths.
import { writeFileSync } from 'node:fs';
import { COLLECTIONS, LOOKBOOKS, HERO_IMAGE } from '../public/js/data.js';
const sets = [...COLLECTIONS, ...LOOKBOOKS].map(({ id, images }) => ({ id, images }));
writeFileSync(new URL('./image-manifest.json', import.meta.url),
  JSON.stringify({ hero: HERO_IMAGE, sets }, null, 2));
console.log(sets.map((s) => `${s.id}: ${s.images.length}`).join('\n'));
console.log('total', sets.reduce((n, s) => n + s.images.length, 0) + 1);
