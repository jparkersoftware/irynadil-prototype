import { COLLECTIONS, LOOKBOOKS, SOCIAL, HERO_IMAGE, thumb } from './data.js';
import { STRINGS } from './i18n.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------------- Language ---------------- */
let lang = localStorage.getItem('lang')
  || (/^(uk|ru)/i.test(navigator.language) ? 'uk' : 'en');
const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? '';

function applyLang() {
  document.documentElement.lang = lang === 'uk' ? 'uk' : 'en';
  document.title = t('meta.title');
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  renderCards();
  const status = $('#form-status');
  status.textContent = '';
  status.className = 'form-status';
  if (current) openGallery(current.id, { keepScroll: true });
}

$$('.lang button').forEach((b) => b.addEventListener('click', () => {
  lang = b.dataset.lang;
  localStorage.setItem('lang', lang);
  applyLang();
}));

/* ---------------- Collections & lookbooks ---------------- */
const ALL = [...COLLECTIONS.map((c) => ({ ...c, kind: 'col' })), ...LOOKBOOKS.map((c) => ({ ...c, kind: 'look' }))];
const seasonCode = (c) => `${c.season.toUpperCase()} ${c.years}`;
const seasonName = (c) => `${t('season.' + c.season)} ${c.years}`;

function card(c, featured = false) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'col-card reveal' + (featured ? ' featured' : '');
  btn.dataset.id = c.id;
  const unit = c.kind === 'col' ? t('looks') : t('images');
  btn.setAttribute('aria-label', `${t('view')}: ${seasonName(c)}`);
  btn.innerHTML = `
    <div class="frame" data-view="${t('view')} →">
      <img loading="lazy" decoding="async" alt="" src="${featured ? c.images[c.cover] : thumb(c.images[c.cover])}">
    </div>
    <div class="col-meta">
      <div>
        <span class="col-name">${seasonCode(c)}</span>
        <span class="col-season">${t('season.' + c.season)}</span>
      </div>
      <span class="col-count">${c.images.length} ${unit}</span>
    </div>`;
  btn.addEventListener('click', () => { location.hash = 'c/' + c.id; });
  return btn;
}

function renderCards() {
  const grid = $('#collection-grid');
  const strip = $('#lookbook-strip');
  grid.replaceChildren(...ALL.filter((c) => c.kind === 'col').map((c, i) => card(c, i === 0)));
  strip.replaceChildren(...ALL.filter((c) => c.kind === 'look').map((c) => card(c)));
  observeReveals();
}

/* ---------------- Gallery + lightbox ---------------- */
const gallery = $('#gallery');
const lightbox = $('#lightbox');
let current = null;
let lbIndex = 0;
let lastFocus = null;

function openGallery(id, { keepScroll = false } = {}) {
  const c = ALL.find((x) => x.id === id);
  if (!c) return;
  const wasOpen = !gallery.hidden;
  current = c;
  if (!wasOpen) lastFocus = document.activeElement;
  $('#gallery-kicker').textContent = c.kind === 'col' ? `${t('col.kicker')} · Ukrainian Fashion Week` : t('look.kicker');
  $('#gallery-title').textContent = (c.kind === 'look' ? t('look.one') + ' ' : '') + seasonName(c);
  $('#gallery-desc').textContent = t('desc.' + c.id);
  const grid = $('#gallery-grid');
  grid.replaceChildren(...c.images.map((src, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${seasonCode(c)}: ${i + 1} / ${c.images.length}`);
    const img = new Image();
    img.loading = 'lazy';
    img.decoding = 'async';
    img.alt = `IRYNA DIL ${seasonCode(c)}, ${i + 1}`;
    img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
    img.addEventListener('error', () => b.remove(), { once: true });
    img.src = thumb(src);
    b.append(img);
    b.addEventListener('click', () => openLightbox(i));
    return b;
  }));
  gallery.hidden = false;
  document.body.classList.add('locked');
  if (!keepScroll) gallery.scrollTop = 0;
  if (!wasOpen) $('#gallery-close').focus();
}

function closeGallery() {
  if (gallery.hidden) return;
  gallery.hidden = true;
  current = null;
  document.body.classList.remove('locked');
  lastFocus?.focus?.();
}

function openLightbox(i) {
  lbIndex = i;
  lightbox.hidden = false;
  showLb();
  $('#lb-close').focus();
}
function showLb() {
  const imgs = current.images;
  lbIndex = (lbIndex + imgs.length) % imgs.length;
  const img = $('#lb-img');
  img.src = imgs[lbIndex];
  img.alt = `IRYNA DIL ${seasonCode(current)}, ${lbIndex + 1}`;
  $('#lb-caption').textContent = `${seasonCode(current)} · ${lbIndex + 1} / ${imgs.length}`;
  [imgs[lbIndex + 1], imgs[lbIndex - 1]].forEach((s) => { if (s) new Image().src = s; });
}
function closeLightbox() {
  lightbox.hidden = true;
  $$('#gallery-grid button')[lbIndex]?.focus();
}

$('#gallery-close').addEventListener('click', () => {
  location.hash = current?.kind === 'look' ? 'lookbooks' : 'collections';
});
$('#lb-close').addEventListener('click', closeLightbox);
$('#lb-prev').addEventListener('click', () => { lbIndex--; showLb(); });
$('#lb-next').addEventListener('click', () => { lbIndex++; showLb(); });
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
$('#gallery-enquire').addEventListener('click', () => {
  const name = current ? seasonCode(current) : '';
  location.hash = 'contact';
  setTimeout(() => {
    $('#f-topic').value = 'collection';
    const msg = $('#f-message');
    if (!msg.value) msg.value = `IRYNA DIL ${name}: `;
    msg.focus();
  }, 50);
});

// Swipe in the lightbox
let touchX = null;
lightbox.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) { lbIndex += dx < 0 ? 1 : -1; showLb(); }
  touchX = null;
});

document.addEventListener('keydown', (e) => {
  if (!lightbox.hidden) {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight') { lbIndex++; showLb(); }
    if (e.key === 'ArrowLeft') { lbIndex--; showLb(); }
  } else if (!gallery.hidden && e.key === 'Escape') {
    $('#gallery-close').click();
  }
});

// Deep links: #c/<collection-id> opens that collection.
function route() {
  const m = location.hash.match(/^#c\/(.+)$/);
  if (m) openGallery(decodeURIComponent(m[1]));
  else { lightbox.hidden = true; closeGallery(); }
}
window.addEventListener('hashchange', route);

/* ---------------- Social links ---------------- */
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>',
};
const LABELS = { instagram: ['Instagram', '@irynadil'], facebook: ['Facebook', 'Iryna Dil'], youtube: ['YouTube', 'IRYNA DIL'] };

function renderSocial() {
  for (const [id, large] of [['social-footer', false], ['social-contact', true]]) {
    $('#' + id).replaceChildren(...Object.entries(SOCIAL).map(([k, url]) => {
      const li = document.createElement('li');
      const [label, handle] = LABELS[k];
      li.innerHTML = large
        ? `<a href="${url}" target="_blank" rel="noopener">${ICONS[k]}<span>${label}</span><span class="handle">${handle}</span></a>`
        : `<a href="${url}" target="_blank" rel="noopener" aria-label="${label}">${ICONS[k]}</a>`;
      return li;
    }));
  }
}

/* ---------------- Contact form ---------------- */
const form = $('#contact-form');
const status = $('#form-status');

$$('[data-topic]').forEach((a) => a.addEventListener('click', () => { $('#f-topic').value = a.dataset.topic; }));

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  status.className = 'form-status';
  status.textContent = '';
  if (form.website.value) return; // spam bot filled the hidden field

  const data = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    phone: form.phone.value.trim(),
    topic: form.topic.value,
    message: form.message.value.trim(),
    lang,
  };
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email);
  form.name.setAttribute('aria-invalid', String(!data.name));
  form.email.setAttribute('aria-invalid', String(!emailOk));
  form.message.setAttribute('aria-invalid', String(!data.message));
  if (!data.name || !emailOk || !data.message) {
    status.classList.add('err');
    status.textContent = t('form.invalid');
    return;
  }

  const btn = form.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = t('form.sending');
  try {
    const { sendEnquiry } = await import('./contact.js');
    await sendEnquiry(data);
    form.reset();
    status.classList.add('ok');
    status.textContent = t('form.ok');
  } catch (err) {
    console.error(err);
    status.classList.add('err');
    status.textContent = t(err.code === 'prototype' ? 'form.proto' : 'form.err');
  } finally {
    btn.disabled = false;
    btn.textContent = t('form.send');
  }
});

/* ---------------- Header, menu, hero, reveals ---------------- */
const header = $('.site-header');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const menuBtn = $('.menu-btn');
const nav = $('#nav');
function setMenu(open) {
  menuBtn.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
  header.classList.toggle('menu-open', open);
  document.body.classList.toggle('locked', open);
}
menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
$$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));

const hero = $('#hero-img');
hero.addEventListener('load', () => hero.classList.add('loaded'), { once: true });
hero.sizes = '(max-width: 900px) 100vw, 62vw';
hero.srcset = `${HERO_IMAGE.small} 1200w, ${HERO_IMAGE.large} 2400w`;
hero.src = HERO_IMAGE.large;

let io;
function observeReveals() {
  if (!('IntersectionObserver' in window)) { $$('.reveal').forEach((el) => el.classList.add('in')); return; }
  io ??= new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal:not(.in)').forEach((el) => io.observe(el));
}

$$('.sig-card, .atelier-grid > *, .atelier-facts > *, .bespoke-grid > div, .contact-grid > *').forEach((el) => el.classList.add('reveal'));
$('#year').textContent = new Date().getFullYear();

renderSocial();
applyLang();
route();
