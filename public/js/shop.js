// PROTOTYPE shop: catalogue, filters, product view and a bag kept in
// localStorage. Checkout deliberately goes nowhere.
import { PRODUCTS, CATEGORIES } from './products.js';
import { COLLECTIONS, thumb } from './data.js';
import { $, $$, t, count, getLang, onLangChange, initSite } from './site.js';

/* ---------------- State ---------------- */
const state = {
  cat: 'all',
  sort: 'featured',
  currency: localStorage.getItem('currency') || (getLang() === 'uk' ? 'UAH' : 'EUR'),
};
let bag = JSON.parse(localStorage.getItem('bag') || '[]').filter((i) => PRODUCTS.some((p) => p.id === i.id));
const saveBag = () => localStorage.setItem('bag', JSON.stringify(bag));

/* ---------------- Helpers ---------------- */
const img = (p, size = 'l') => `img/${p.img}.webp`.replace(/\.webp$/, size === 's' ? '-s.webp' : '.webp');
const L = (obj) => obj[getLang()] ?? obj.en;

// Illustrative conversion from the EUR list price, rounded to tidy numbers.
const RATES = { EUR: [1, 10], USD: [1.1, 10], UAH: [46, 100] };
function price(eur) {
  const [rate, step] = RATES[state.currency];
  const value = Math.round((eur * rate) / step) * step;
  return new Intl.NumberFormat(getLang() === 'uk' ? 'uk-UA' : 'en-GB', {
    style: 'currency', currency: state.currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0,
  }).format(value);
}

function collectionLabel(p) {
  const id = p.img.split('/')[0];
  const c = COLLECTIONS.find((x) => x.id === id);
  return c ? `${t('season.' + c.season)} ${c.years}` : '';
}

function badges(p) {
  // At most two badges, most special first; "made to order" fills any gap.
  const list = ['unique', 'new', 'redcarpet'].filter((x) => p.tags.includes(x)).concat('mto');
  return list.slice(0, 2).map((b) => `<span class="badge badge-${b}">${t('badge.' + b)}</span>`).join('');
}

/* ---------------- Catalogue ---------------- */
function renderChips() {
  $('#chips').replaceChildren(...CATEGORIES.map((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.role = 'tab';
    b.className = 'chip';
    b.textContent = t('shop.cat.' + c);
    b.setAttribute('aria-selected', String(state.cat === c));
    b.addEventListener('click', () => { state.cat = c; renderChips(); renderGrid(); });
    return b;
  }));
}

function visibleProducts() {
  let list = PRODUCTS.filter((p) => state.cat === 'all'
    || (state.cat === 'redcarpet' ? p.tags.includes('redcarpet') : p.cat === state.cat));
  if (state.sort === 'asc') list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === 'desc') list = [...list].sort((a, b) => b.price - a.price);
  return list;
}

function productCard(p, i) {
  const el = document.createElement('article');
  el.className = 'p-card';
  el.style.setProperty('--i', i);
  el.innerHTML = `
    <button type="button" class="p-media" aria-label="${t('shop.quick')}: ${L(p.name)}">
      <img class="p-img" src="${img(p, 's')}" alt="${L(p.name)}" loading="lazy" decoding="async">
      <img class="p-detail" data-src="${img(p)}" alt="" aria-hidden="true">
      <span class="p-badges">${badges(p)}</span>
      <span class="p-quick">${t('shop.quick')}</span>
    </button>
    <div class="p-info">
      <h3 class="p-name">${L(p.name)}</h3>
      <p class="p-colour">${L(p.colour)}</p>
      <p class="p-price">${price(p.price)}</p>
    </div>`;
  const media = el.querySelector('.p-media');
  // Load the sharp detail image only when someone hovers, then cross-fade to an embroidery close-up.
  media.addEventListener('pointerenter', () => {
    const d = el.querySelector('.p-detail');
    if (!d.src) d.src = d.dataset.src;
  }, { once: true });
  media.addEventListener('click', () => openProduct(p.id));
  el.querySelector('.p-img').addEventListener('load', (e) => e.target.classList.add('loaded'), { once: true });
  return el;
}

function renderGrid() {
  const list = visibleProducts();
  $('#p-grid').replaceChildren(...list.map(productCard));
  $('#result-count').textContent = count(list.length, 'shop.pieces');
}

$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });
$('#currency').addEventListener('change', (e) => {
  state.currency = e.target.value;
  localStorage.setItem('currency', state.currency);
  renderAll();
});

/* ---------------- Product view ---------------- */
const pd = $('#pd');
let currentProduct = null;
let selectedSize = null;
let lastFocus = null;
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'mtm'];
// Three ways to look at one runway photo: the full look, then two close-ups.
const VIEWS = [
  { scale: 1, x: 50, y: 50 },
  { scale: 2.3, x: 50, y: 30 },
  { scale: 2.1, x: 50, y: 58 },
];

function setView(i) {
  const v = VIEWS[i];
  const stageImg = $('#pd-img');
  stageImg.style.transformOrigin = `${v.x}% ${v.y}%`;
  stageImg.style.transform = `scale(${v.scale})`;
  $$('#pd-views button').forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
}

function fillProduct(p) {
  $('#pd-collection').textContent = `${t('pd.from')} · ${collectionLabel(p)}`;
  $('#pd-name').textContent = L(p.name);
  $('#pd-price').textContent = price(p.price);
  $('#pd-badges').innerHTML = badges(p);
  $('#pd-desc').textContent = L(p.desc);
  $('#pd-colour').textContent = L(p.colour);
  $('#pd-sizes').replaceChildren(...SIZES.map((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'size' + (s === 'mtm' ? ' size-wide' : '');
    b.textContent = s === 'mtm' ? t('pd.mtm') : s;
    b.setAttribute('aria-pressed', String(selectedSize === s));
    b.addEventListener('click', () => {
      selectedSize = s;
      $('#pd-error').textContent = '';
      $$('#pd-sizes .size').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    return b;
  }));
}

function openProduct(id) {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return;
  if (pd.hidden) lastFocus = document.activeElement;
  currentProduct = p;
  selectedSize = null;
  $('#pd-error').textContent = '';
  const stageImg = $('#pd-img');
  stageImg.src = img(p);
  stageImg.alt = L(p.name);
  $('#pd-views').replaceChildren(...VIEWS.map((v, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `${L(p.name)} ${i + 1}`);
    b.innerHTML = `<img src="${img(p, 's')}" alt="" style="transform-origin:${v.x}% ${v.y}%;transform:scale(${v.scale})">`;
    b.addEventListener('click', () => setView(i));
    return b;
  }));
  setView(0);
  fillProduct(p);
  pd.hidden = false;
  document.body.classList.add('locked');
  history.replaceState(null, '', '#p/' + p.id);
  $('.pd-close').focus();
}

function closeProduct() {
  if (pd.hidden) return;
  pd.hidden = true;
  currentProduct = null;
  document.body.classList.remove('locked');
  history.replaceState(null, '', location.pathname + location.search);
  lastFocus?.focus?.();
}

$$('[data-close]', pd).forEach((el) => el.addEventListener('click', closeProduct));

// Mouse-follow zoom on the product photo.
const stage = $('#pd-stage');
stage.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  const r = stage.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 100;
  const y = ((e.clientY - r.top) / r.height) * 100;
  const im = $('#pd-img');
  im.style.transformOrigin = `${x}% ${y}%`;
  im.style.transform = 'scale(2)';
});
stage.addEventListener('pointerleave', () => {
  const pressed = $$('#pd-views button').findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  setView(Math.max(0, pressed));
});

$('#pd-add').addEventListener('click', () => {
  if (!selectedSize) { $('#pd-error').textContent = t('pd.chooseSize'); return; }
  const line = bag.find((i) => i.id === currentProduct.id && i.size === selectedSize);
  if (line) line.qty += 1; else bag.push({ id: currentProduct.id, size: selectedSize, qty: 1 });
  saveBag();
  renderBag();
  toast(`${t('pd.added')} · ${L(currentProduct.name)}`);
  bump();
});

/* ---------------- Bag ---------------- */
const bagEl = $('#bag');

function renderBag() {
  const count = bag.reduce((n, i) => n + i.qty, 0);
  const badge = $('#bag-count');
  badge.textContent = count;
  badge.hidden = count === 0;

  $('#bag-items').replaceChildren(...bag.map((line, idx) => {
    const p = PRODUCTS.find((x) => x.id === line.id);
    const li = document.createElement('li');
    li.className = 'bag-line';
    li.innerHTML = `
      <img src="${img(p, 's')}" alt="">
      <div class="bag-line-info">
        <p class="bag-line-name">${L(p.name)}</p>
        <p class="bag-line-meta">${line.size === 'mtm' ? t('pd.mtm') : t('pd.size') + ': ' + line.size} · ${L(p.colour)}</p>
        <div class="qty" role="group" aria-label="${t('bag.qty')}">
          <button type="button" data-d="-1" aria-label="−">−</button><span>${line.qty}</span><button type="button" data-d="1" aria-label="+">+</button>
        </div>
      </div>
      <div class="bag-line-right">
        <p class="bag-line-price">${price(p.price * line.qty)}</p>
        <button type="button" class="bag-remove">${t('bag.remove')}</button>
      </div>`;
    li.querySelectorAll('.qty button').forEach((b) => b.addEventListener('click', () => {
      line.qty += Number(b.dataset.d);
      if (line.qty < 1) bag.splice(idx, 1);
      saveBag(); renderBag();
    }));
    li.querySelector('.bag-remove').addEventListener('click', () => { bag.splice(idx, 1); saveBag(); renderBag(); });
    return li;
  }));

  const total = bag.reduce((n, i) => n + PRODUCTS.find((p) => p.id === i.id).price * i.qty, 0);
  $('#bag-subtotal').textContent = price(total);
  $('#bag-empty').hidden = bag.length > 0;
  $('#bag-foot').hidden = bag.length === 0;
}

function openBag() {
  closeProduct();
  $('#toast').classList.remove('show'); // the bag itself confirms what was added; don't cover its checkout button
  lastFocus = document.activeElement;
  bagEl.hidden = false;
  document.body.classList.add('locked');
  requestAnimationFrame(() => bagEl.classList.add('open'));
  $('.bag-head .icon-btn').focus();
}
function closeBag() {
  if (bagEl.hidden) return;
  bagEl.classList.remove('open');
  document.body.classList.remove('locked');
  setTimeout(() => { bagEl.hidden = true; }, 350);
  lastFocus?.focus?.();
}
$('#bag-open').addEventListener('click', openBag);
$$('[data-close]', bagEl).forEach((el) => el.addEventListener('click', closeBag));

function bump() {
  const b = $('#bag-open');
  b.classList.remove('bump');
  void b.offsetWidth;
  b.classList.add('bump');
}

/* ---------------- Prototype checkout ---------------- */
const protoModal = $('#proto-modal');
$('#bag-checkout').addEventListener('click', () => {
  protoModal.hidden = false;
  $('#proto-ok').focus();
});
$('#proto-ok').addEventListener('click', () => { protoModal.hidden = true; closeBag(); });

/* ---------------- Toast ---------------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ---------------- Keyboard & deep links ---------------- */
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!protoModal.hidden) protoModal.hidden = true;
  else if (!bagEl.hidden) closeBag();
  else if (!pd.hidden) closeProduct();
});

/* ---------------- Boot ---------------- */
function renderAll() {
  $('#currency').value = state.currency;
  renderChips();
  renderGrid();
  renderBag();
  if (currentProduct) fillProduct(currentProduct);
}
onLangChange(renderAll);
initSite();

const deep = location.hash.match(/^#p\/(.+)$/);
if (deep) openProduct(decodeURIComponent(deep[1]));
