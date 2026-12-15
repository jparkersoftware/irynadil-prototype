// Collections and lookbooks. Photos live in /public/img/<id>/NN.webp (large)
// and NN-s.webp (small, for grids), made by scripts/fetch-images.mjs.
// The original source URL of every photo is in scripts/image-manifest.json.
//
// To add a season: put its photos in public/img/<new-id>/ as 01.webp, 01-s.webp,
// 02.webp, … and add an entry at the top of COLLECTIONS with the right `count`.

const set = (id, season, years, count, cover = 1) => ({
  id, season, years, cover: cover - 1,
  images: Array.from({ length: count }, (_, i) => `img/${id}/${String(i + 1).padStart(2, '0')}.webp`),
});

/** Small grid version of a large image path. */
export const thumb = (src) => src.replace(/\.webp$/, '-s.webp');

export const SOCIAL = {
  instagram: 'https://www.instagram.com/irynadil/',
  facebook: 'https://www.facebook.com/Iryna-Dil-402811889808045/',
  youtube: 'https://www.youtube.com/channel/UC2hTWRlZpWC-E2djInEYarQ',
};

export const HERO_IMAGE = { large: 'img/hero.webp', small: 'img/hero-m.webp' };

// Runway collections shown at Ukrainian Fashion Week, newest first.
// The last argument is which photo (1-based) to use on the collection card.
export const COLLECTIONS = [
  set('aw-2022-23', 'aw', '2022–23', 41, 3),
  set('ss-2022', 'ss', '2022', 34),
  set('aw-2020-21', 'aw', '2020–21', 35),
  set('ss-2020', 'ss', '2020', 41),
  set('aw-2019-20', 'aw', '2019–20', 42),
  set('ss-2019', 'ss', '2019', 37),
  set('aw-2018-19', 'aw', '2018–19', 36),
  set('ss-2018', 'ss', '2018', 34),
  set('aw-2017-18', 'aw', '2017–18', 32),
  set('ss-2017', 'ss', '2017', 36),
  set('aw-2016-17', 'aw', '2016–17', 47),
  set('ss-2016', 'ss', '2016', 36),
  set('aw-2014-15', 'aw', '2014–15', 45),
  set('ss-2014', 'ss', '2014', 20),
];

// Studio lookbooks (editorial shoots rather than runway).
export const LOOKBOOKS = [
  set('lookbook-aw-2017-18', 'aw', '2017–18', 9),
  set('lookbook-aw-2016-17', 'aw', '2016–17', 9),
  set('lookbook-ss-2016', 'ss', '2016', 9, 2),
  set('lookbook-aw-2015-16', 'aw', '2015–16', 9),
  set('lookbook-ss-2015', 'ss', '2015', 9),
  set('lookbook-ss-2014', 'ss', '2014', 9),
];
