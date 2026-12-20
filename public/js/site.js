// Shared by every page: language, header, mobile menu, social links, reveal
// animations and the footer year. Page scripts import from here.
import { STRINGS } from './i18n.js';
import { SOCIAL } from './data.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------------- Language ---------------- */
let lang = localStorage.getItem('lang')
  || (/^(uk|ru)/i.test(navigator.language) ? 'uk' : 'en');
const listeners = [];

export const getLang = () => lang;
export const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? '';
/** "41 образ", "34 образи", "3 pieces": picks key.one / key.few / key.many / key.other by the language's plural rules. */
export const count = (n, key) => `${n} ${t(`${key}.${new Intl.PluralRules(lang === 'uk' ? 'uk' : 'en').select(n)}`) || t(key)}`;
/** Run `fn` now-ish (on first applyLang) and whenever the language changes. */
export const onLangChange = (fn) => listeners.push(fn);

export function applyLang() {
  document.documentElement.lang = lang === 'uk' ? 'uk' : 'en';
  const titleKey = document.body.dataset.titleKey || 'meta.title';
  document.title = t(titleKey);
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach((el) => el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder)));
  $$('[data-i18n-aria]').forEach((el) => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  $$('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  listeners.forEach((fn) => fn(lang));
  observeReveals();
}

/* ---------------- Reveal on scroll ---------------- */
let io;
export function observeReveals() {
  if (!('IntersectionObserver' in window)) { $$('.reveal').forEach((el) => el.classList.add('in')); return; }
  io ??= new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal:not(.in)').forEach((el) => io.observe(el));
}

/* ---------------- Social links ---------------- */
const ICONS = {
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21h3z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>',
};
const LABELS = { instagram: ['Instagram', '@irynadil'], facebook: ['Facebook', 'Iryna Dil'], youtube: ['YouTube', 'IRYNA DIL'] };

function renderSocial() {
  for (const [id, large] of [['social-footer', false], ['social-contact', true]]) {
    const ul = $('#' + id);
    if (!ul) continue;
    ul.replaceChildren(...Object.entries(SOCIAL).map(([k, url]) => {
      const li = document.createElement('li');
      const [label, handle] = LABELS[k];
      li.innerHTML = large
        ? `<a href="${url}" target="_blank" rel="noopener">${ICONS[k]}<span>${label}</span><span class="handle">${handle}</span></a>`
        : `<a href="${url}" target="_blank" rel="noopener" aria-label="${label}">${ICONS[k]}</a>`;
      return li;
    }));
  }
}

/* ---------------- Header & menu ---------------- */
function initHeader() {
  const header = $('.site-header');
  if (!header) return; // e.g. the owner area, which has its own layout
  // Pages without a dark hero keep the solid header all the time.
  const solid = document.body.classList.contains('solid-header');
  const onScroll = () => header.classList.toggle('scrolled', solid || scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const menuBtn = $('.menu-btn');
  const nav = $('#nav');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    header.classList.toggle('menu-open', open);
    document.body.classList.toggle('locked', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  $$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
}

/** Call once per page, after the page has registered its onLangChange handlers. */
export function initSite() {
  $$('.lang button').forEach((b) => b.addEventListener('click', () => {
    lang = b.dataset.lang;
    localStorage.setItem('lang', lang);
    applyLang();
  }));
  initHeader();
  renderSocial();
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
  applyLang();
}
