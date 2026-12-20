// PROTOTYPE owner area. Demo sign-in and demo data only: nothing here talks to
// a server. Changes the owner makes (order statuses, answered messages, hidden
// pieces) are kept in this browser's localStorage so the demo feels real, and
// "Reset demo data" in Settings clears them.
import { STRINGS } from './i18n.js';
import { ADMIN_STRINGS } from './admin-i18n.js';
import { $, $$, t, getLang, onLangChange, initSite } from './site.js';
import { PRODUCTS } from './products.js';
import {
  TODAY, COUNTRIES, CITIES, CUSTOMERS, ORDERS, SOURCES, DEVICES, PAGES,
  VISITS_DAILY, visitsByCity, ENQUIRIES, APPOINTMENTS, WEEK_START, PRODUCT_STATS,
} from './admin-data.js';

for (const l of Object.keys(ADMIN_STRINGS)) Object.assign(STRINGS[l], ADMIN_STRINGS[l]);

/* =============== Helpers =============== */
const DAY = 864e5;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tf = (key, vars = {}) => t(key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const L = () => (getLang() === 'uk' ? 'uk-UA' : 'en-GB');
const loc = (o) => (o ? o[getLang()] ?? o.en : '');
const money = (n) => new Intl.NumberFormat(L(), { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(n);
const moneyShort = (n) => new Intl.NumberFormat(L(), { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', notation: 'compact', maximumFractionDigits: 1 }).format(n);
const num = (n) => new Intl.NumberFormat(L()).format(n);
const pct = (n, digits = 1) => new Intl.NumberFormat(L(), { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
const time = (ts) => new Intl.DateTimeFormat(L(), { hour: '2-digit', minute: '2-digit' }).format(ts);
const dayMonth = (ts) => new Intl.DateTimeFormat(L(), { day: 'numeric', month: 'short' }).format(ts);
const longDate = (ts) => new Intl.DateTimeFormat(L(), { day: 'numeric', month: 'long', year: 'numeric' }).format(ts);
const weekday = (ts, style = 'short') => new Intl.DateTimeFormat(L(), { weekday: style }).format(ts);
const dayStart = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
function when(ts) {
  const diff = Math.round((TODAY - dayStart(ts)) / DAY);
  if (diff === 0) return `${t('common.today')}, ${time(ts)}`;
  if (diff === 1) return `${t('common.yesterday')}, ${time(ts)}`;
  return diff < 7 ? `${weekday(ts)}, ${time(ts)}` : dayMonth(ts);
}
const ICON_ARROW = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
const ICON_SEARCH = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';

/* =============== Demo state (kept in this browser) =============== */
const STORE = 'irynadil-admin-demo';
const SESSION = 'irynadil-owner-demo';
let demo;
function loadDemo() {
  try { demo = JSON.parse(localStorage.getItem(STORE)) || {}; } catch { demo = {}; }
  demo.orders ??= {}; demo.enq ??= {}; demo.hidden ??= {};
  demo.notify ??= { orders: true, enquiries: true, bookings: true, summary: false, telegram: true };
}
const saveDemo = () => localStorage.setItem(STORE, JSON.stringify(demo));
loadDemo();

const state = { orderStatus: 'all', orderQuery: '', period: 30, mapMode: 'world', enqTab: 'waiting', enqSel: null, week: 0 };

/* =============== Lookups =============== */
const customerById = Object.fromEntries(CUSTOMERS.map((c) => [c.id, c]));
const productById = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
const FLOW = ['new', 'confirmed', 'production', 'ready', 'shipped', 'delivered'];
const STEP_HOURS = { confirmed: 5, production: 30, ready: 24 * 16, shipped: 24 * 20, delivered: 24 * 24 };

function baseEvents(o) {
  const ev = [{ type: 'placed', at: o.placed }, { type: 'paid', at: o.placed + 2 * 6e4 }];
  if (o.status === 'cancelled') return [...ev, { type: 'cancelled', at: o.placed + 20 * 36e5 }];
  const upTo = FLOW.indexOf(o.status);
  for (let i = 1; i <= upTo; i++) {
    const type = FLOW[i];
    ev.push({ type, at: Math.min(o.placed + STEP_HOURS[type] * 36e5, Date.now() - 36e5), carrier: o.carrier });
  }
  return ev;
}
function orderOf(o) {
  const ov = demo.orders[o.id] || {};
  return { ...o, ...ov, events: [...baseEvents(o), ...(ov.events || [])] };
}
const allOrders = () => ORDERS.map(orderOf);
const getOrder = (id) => { const o = ORDERS.find((x) => x.id === id); return o && orderOf(o); };
const paid = (o) => o.status !== 'cancelled';
const ordersOf = (cid) => allOrders().filter((o) => o.customerId === cid);
const enqHandled = (e) => demo.enq[e.id] ?? e.handled;
const place = (city) => `${loc(city)}, ${loc(COUNTRIES[city.c])}`;
const thumb = (p) => `img/${p.img}-s.webp`;
const statusChip = (s) => `<span class="st st-${s}">${esc(t('status.' + s))}</span>`;
const sizeLabel = (it) => (it.size === 'mtm' ? t('od.mtm') : tf('od.size', { size: it.size }));

/* =============== UI plumbing: timers, redraws, toast, tooltip, modal, drawer =============== */
const timers = new Set();
const every = (fn, ms) => timers.add(setInterval(fn, ms));
const clearTimers = () => { timers.forEach(clearInterval); timers.clear(); };
let redraws = [];
let resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => redraws.forEach((fn) => fn()), 180); });

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

const tip = $('#tip');
function showTip(html, x, y) {
  tip.innerHTML = html; tip.hidden = false;
  const r = tip.getBoundingClientRect();
  let left = x + 14, top = y - r.height - 12;
  if (left + r.width > innerWidth - 8) left = x - r.width - 14;
  if (top < 50) top = y + 16;
  tip.style.left = left + 'px'; tip.style.top = top + 'px';
}
const hideTip = () => { tip.hidden = true; };

function openModal(html) {
  $('#modal-card').innerHTML = html;
  $('#modal').hidden = false;
  ($('#modal-card [autofocus]') || $('#modal-card button'))?.focus();
}
const closeModal = () => { $('#modal').hidden = true; };
function protoModal(msgKey = 'proto.generic') {
  openModal(`<span class="proto-stamp-sm">${esc(t('proto.title'))}</span>
    <p>${esc(t(msgKey))}</p>
    <div class="btn-row"><button class="btn btn-dark btn-sm" data-action="close-modal">${esc(t('proto.ok'))}</button></div>`);
}

let drawerItem = null; // { type, id } so it can be redrawn after a language switch
let drawerReturn = null;
function openDrawer(type, id) {
  const html = { order: drawerOrder, customer: drawerCustomer, appt: drawerAppt }[type]?.(id);
  if (!html) return;
  if (!drawerItem) drawerReturn = document.activeElement;
  drawerItem = { type, id };
  $('#drawer-body').innerHTML = html;
  $('#drawer').classList.add('open');
  $('.drawer-scrim').classList.add('open');
  $('#drawer').scrollTop = 0;
  $('#drawer').focus({ preventScroll: true });
}
function closeDrawer() {
  if (!drawerItem) return;
  drawerItem = null;
  $('#drawer').classList.remove('open');
  $('.drawer-scrim').classList.remove('open');
  drawerReturn?.focus?.({ preventScroll: true });
}
const refreshDrawer = () => { if (drawerItem) openDrawer(drawerItem.type, drawerItem.id); };

/* =============== Charts (hand-made SVG) =============== */
const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v)), n = v / p;
  return [1, 1.2, 1.6, 2, 2.4, 3, 4, 5, 6, 8, 10].find((s) => n <= s) * p;
};

/** Vertical bars, one series. data: [{ label, value, tip }] */
function barChart(el, data, yFmt) {
  const draw = () => {
    if (!el.isConnected) return;
    const W = Math.max(280, el.clientWidth), H = 230, m = { t: 10, r: 4, b: 26, l: 46 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = niceMax(Math.max(...data.map((d) => d.value)));
    const step = iw / data.length, gap = Math.max(3, step * 0.3), bw = step - gap;
    const y = (v) => m.t + ih - (v / max) * ih;
    let s = '';
    for (let i = 0; i <= 4; i++) {
      const v = (max * i) / 4, yy = y(v);
      s += `<line class="grid-line" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/><text class="axis-text" x="${m.l - 8}" y="${yy + 4}" text-anchor="end">${esc(yFmt(v))}</text>`;
    }
    data.forEach((d, i) => {
      const x = m.l + i * step + gap / 2, h = Math.max(0, (d.value / max) * ih), top = m.t + ih - h, r = Math.min(4, h, bw / 2);
      if (h > 0) s += `<path class="bar" data-i="${i}" d="M${x},${m.t + ih}V${top + r}Q${x},${top} ${x + r},${top}H${x + bw - r}Q${x + bw},${top} ${x + bw},${top + r}V${m.t + ih}Z"/>`;
      if (i % 2 === (data.length - 1) % 2) s += `<text class="axis-text" x="${x + bw / 2}" y="${H - 6}" text-anchor="middle">${esc(d.label)}</text>`;
      s += `<rect class="hit" data-i="${i}" x="${m.l + i * step}" y="${m.t}" width="${step}" height="${ih}"/>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(el.dataset.label || '')}">${s}</svg>`;
    const svg = el.firstChild;
    svg.addEventListener('pointermove', (e) => {
      const i = e.target.dataset?.i; $$('.bar', svg).forEach((b) => b.classList.toggle('on', b.dataset.i === i));
      if (i == null) return hideTip();
      showTip(data[i].tip, e.clientX, e.clientY);
    });
    svg.addEventListener('pointerleave', () => { hideTip(); $$('.bar', svg).forEach((b) => b.classList.remove('on')); });
  };
  draw(); redraws.push(draw);
}

/** Area + line with a crosshair. data: [{ date, value }] */
function lineChart(el, data, fmtTip) {
  const draw = () => {
    if (!el.isConnected) return;
    const W = Math.max(280, el.clientWidth), H = 240, m = { t: 12, r: 10, b: 26, l: 42 };
    const iw = W - m.l - m.r, ih = H - m.t - m.b;
    const max = niceMax(Math.max(...data.map((d) => d.value)) * 1.05);
    const x = (i) => m.l + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
    const y = (v) => m.t + ih - (v / max) * ih;
    const pts = data.map((d, i) => [x(i), y(d.value)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
    const area = `${line}L${x(data.length - 1)},${m.t + ih}L${x(0)},${m.t + ih}Z`;
    let s = `<defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b2338" stop-opacity=".2"/><stop offset="1" stop-color="#5b2338" stop-opacity="0"/></linearGradient></defs>`;
    for (let i = 0; i <= 4; i++) {
      const v = (max * i) / 4, yy = y(v);
      s += `<line class="grid-line" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/><text class="axis-text" x="${m.l - 8}" y="${yy + 4}" text-anchor="end">${num(Math.round(v))}</text>`;
    }
    const ticks = 5;
    for (let k = 0; k < ticks; k++) {
      const i = Math.round((k / (ticks - 1)) * (data.length - 1));
      s += `<text class="axis-text" x="${x(i)}" y="${H - 6}" text-anchor="${k === 0 ? 'start' : k === ticks - 1 ? 'end' : 'middle'}">${esc(dayMonth(data[i].date))}</text>`;
    }
    s += `<path d="${area}" fill="url(#ag)"/><path class="line" d="${line}"/>
      <line class="cross" y1="${m.t}" y2="${m.t + ih}" x1="-10" x2="-10"/><circle class="dot" r="4.5" cx="-10" cy="-10"/>
      <rect class="hit" x="${m.l}" y="${m.t}" width="${iw}" height="${ih}"/>`;
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(el.dataset.label || '')}">${s}</svg>`;
    const svg = el.firstChild, cross = $('.cross', svg), dot = $('.dot', svg);
    svg.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(data.length - 1, Math.round(((px - m.l) / iw) * (data.length - 1))));
      const [cx, cy] = pts[i];
      cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); dot.setAttribute('cx', cx); dot.setAttribute('cy', cy);
      svg.classList.add('hovering');
      showTip(fmtTip(data[i]), e.clientX, e.clientY);
    });
    svg.addEventListener('pointerleave', () => { hideTip(); svg.classList.remove('hovering'); });
  };
  draw(); redraws.push(draw);
}

const hbars = (rows) => {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return `<div class="hbars">${rows.map((r) => `<div>
      <div class="hbar-top"><span>${esc(r.label)}</span><span><b>${esc(r.display)}</b>${r.sub ? ' · ' + esc(r.sub) : ''}</span></div>
      <div class="hbar-track"><div class="hbar-fill" style="width:${((r.value / max) * 100).toFixed(1)}%"></div></div></div>`).join('')}</div>`;
};

/* =============== Map (d3-geo + world-atlas, loaded on demand) =============== */
let geoPromise;
function loadGeo() {
  geoPromise ??= Promise.all([
    import('https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/+esm'),
    import('https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm'),
    fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }),
  ]).then(([d3, topo, world]) => ({
    d3,
    land: topo.feature(world, world.objects.countries).features.filter((f) => f.id !== '010'), // no Antarctica
    borders: topo.mesh(world, world.objects.countries, (a, b) => a !== b),
  })).catch((e) => { geoPromise = null; throw e; });
  return geoPromise;
}
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pathCache = new Map();

/** points: [{ city, visits }] */
function mapView(el, { mode, points, live, soft }) {
  let proj = null, W = 0, H = 0;
  const draw = async () => {
    if (!el.isConnected) return;
    if (!el.firstChild) el.innerHTML = `<p class="map-msg">${esc(t('map.loading'))}</p>`;
    let g;
    try { g = await loadGeo(); } catch { el.innerHTML = `<p class="map-msg">${esc(t('map.failed'))}</p>`; return; }
    if (!el.isConnected) return;
    const { d3 } = g;
    W = Math.max(280, Math.round(el.clientWidth)); H = Math.round(W * (mode === 'world' ? 0.5 : 0.68));
    proj = mode === 'world'
      ? d3.geoNaturalEarth1().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'FeatureCollection', features: g.land })
      : d3.geoConicEqualArea().parallels([40, 60]).rotate([-16, 0])
        .fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: [[-9, 34], [41, 34], [-9, 60], [41, 60], [16, 33], [16, 61]] });
    const key = `${mode}-${W}`;
    if (!pathCache.has(key)) {
      const path = d3.geoPath(proj);
      pathCache.set(key, { land: g.land.map((f) => [f.id, path(f)]), borders: path(g.borders) });
    }
    const paths = pathCache.get(key);
    const has = new Set(points.map((p) => COUNTRIES[p.city.c].id));
    const max = Math.max(...points.map((p) => p.visits), 1), maxR = mode === 'world' ? 17 : 24;
    const total = points.reduce((s, p) => s + p.visits, 0);
    const bubbles = points.map((p, i) => {
      const xy = proj([p.city.lon, p.city.lat]);
      if (!xy || xy[0] < -20 || xy[0] > W + 20 || xy[1] < -20 || xy[1] > H + 20) return '';
      return `<circle class="bubble" data-i="${i}" cx="${xy[0].toFixed(1)}" cy="${xy[1].toFixed(1)}" r="${(3 + Math.sqrt(p.visits / max) * maxR).toFixed(1)}"/>`;
    }).join('');
    el.classList.toggle('soft', !!soft);
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('map.title'))}">
      <g>${paths.land.map(([id, d]) => `<path class="land${has.has(id) ? ' has' : ''}" d="${d}"/>`).join('')}</g>
      <path class="borders" d="${paths.borders}"/><g class="bubbles">${bubbles}</g><g class="pulses"></g></svg>`;
    const svg = el.firstChild;
    svg.addEventListener('pointermove', (e) => {
      const i = e.target.dataset?.i;
      if (i == null) return hideTip();
      const p = points[i];
      showTip(`<strong>${esc(place(p.city))}</strong>${esc(tf('map.visits', { n: num(p.visits) }))} <span>· ${pct(p.visits / total)}</span>`, e.clientX, e.clientY);
    });
    svg.addEventListener('pointerleave', hideTip);
  };
  draw(); redraws.push(draw);

  if (live && !reduceMotion) {
    const totalW = CITIES.reduce((s, c) => s + c.w, 0);
    every(() => {
      const g = el.querySelector('.pulses');
      if (!g || !proj || document.hidden) return;
      let r = Math.random() * totalW, c = CITIES[0];
      for (const x of CITIES) { r -= x.w; if (r <= 0) { c = x; break; } }
      const xy = proj([c.lon, c.lat]);
      if (!xy || xy[0] < 0 || xy[0] > W || xy[1] < 0 || xy[1] > H) return;
      const ns = 'http://www.w3.org/2000/svg';
      const ring = document.createElementNS(ns, 'circle'), dot = document.createElementNS(ns, 'circle');
      ring.setAttribute('class', 'pulse'); dot.setAttribute('class', 'pulse-dot');
      for (const n of [ring, dot]) { n.setAttribute('cx', xy[0]); n.setAttribute('cy', xy[1]); }
      ring.setAttribute('r', 4); dot.setAttribute('r', 3);
      g.append(ring, dot);
      setTimeout(() => { ring.remove(); dot.remove(); }, 2300);
    }, 1100);
  }
}

/* Visitors on the site "now": a gently wandering demo number. */
let liveNow = 12;
const tickLive = () => {
  liveNow = Math.max(5, Math.min(23, liveNow + Math.round((Math.random() - 0.45) * 3)));
  $$('[data-live]').forEach((el) => { el.textContent = liveNow; });
};

/* =============== Period maths =============== */
/** Start of the last n days, today included. */
const since = (n) => TODAY - (n - 1) * DAY;
function periodStats(days) {
  const os = allOrders().filter(paid);
  const cur = os.filter((o) => o.placed >= since(days));
  const prev = os.filter((o) => o.placed >= since(days * 2) && o.placed < since(days));
  const v = VISITS_DAILY.slice(-days).reduce((s, d) => s + d.visits, 0);
  const vPrev = VISITS_DAILY.slice(-days * 2, -days).reduce((s, d) => s + d.visits, 0);
  const rev = cur.reduce((s, o) => s + o.total, 0), revPrev = prev.reduce((s, o) => s + o.total, 0);
  return { orders: cur.length, ordersPrev: prev.length, rev, revPrev, visits: v, visitsPrev: vPrev };
}
const delta = (a, b, days) => {
  if (!b) return '';
  const d = (a - b) / b, up = d >= 0;
  return `<span class="delta ${up ? 'up' : 'down'}"><b>${up ? '↑' : '↓'} ${pct(Math.abs(d), 0)}</b><span>${esc(tf('kpi.vsPrev', { n: days }))}</span></span>`;
};
const kpi = (label, value, extra = '', cls = '') => `<div class="card kpi ${cls}"><p class="kpi-label">${esc(label)}</p><p class="kpi-value">${value}</p>${extra}</div>`;

/* =============== Views =============== */
const VIEWS = {
  overview: { title: () => greeting(), sub: () => t('ov.sub'), render: viewOverview },
  orders: { title: () => t('nav.orders'), sub: () => t('orders.sub'), render: viewOrders },
  visitors: { title: () => t('nav.visitors'), sub: () => t('vis.sub'), render: viewVisitors },
  enquiries: { title: () => t('nav.enquiries'), sub: () => t('enq.sub'), render: viewEnquiries },
  fittings: { title: () => t('nav.fittings'), sub: () => t('fit.sub'), render: viewFittings },
  products: { title: () => t('nav.products'), sub: () => t('prod.sub'), render: viewProducts },
  customers: { title: () => t('nav.customers'), sub: () => t('cust.sub'), render: viewCustomers },
  settings: { title: () => t('nav.settings'), sub: () => t('set.sub'), render: viewSettings },
};
function greeting() {
  const h = new Date().getHours();
  return `${t(h < 12 ? 'greet.morning' : h < 18 ? 'greet.afternoon' : 'greet.evening')}, ${t('owner.first')}`;
}

/* ----- Overview ----- */
function viewOverview(view) {
  const s = periodStats(30);
  const os = allOrders();
  const waitingEnq = ENQUIRIES.filter((e) => !enqHandled(e)).length;
  const todayAppts = APPOINTMENTS.filter((a) => dayStart(a.start) === TODAY).sort((a, b) => a.start - b.start);
  const att = [
    { n: os.filter((o) => o.status === 'new').length, label: 'att.newOrders', action: 'go-orders', status: 'new' },
    { n: os.filter((o) => o.status === 'ready').length, label: 'att.toShip', action: 'go-orders', status: 'ready' },
    { n: waitingEnq, label: 'att.enquiries', href: '#/enquiries' },
    { n: todayAppts.length, label: 'att.today', href: '#/fittings' },
  ];
  const top = [...PRODUCTS].sort((a, b) => PRODUCT_STATS[b.id].views - PRODUCT_STATS[a.id].views).slice(0, 4);

  view.innerHTML = `
    <div class="grid kpis">
      ${kpi(t('kpi.revenue'), money(s.rev), delta(s.rev, s.revPrev, 30))}
      ${kpi(t('kpi.orders'), num(s.orders), delta(s.orders, s.ordersPrev, 30))}
      ${kpi(t('kpi.visitors'), num(s.visits), delta(s.visits, s.visitsPrev, 30))}
      ${kpi(t('kpi.conversion'), pct(s.orders / s.visits, 2), `<span class="delta"><span>${esc(t('kpi.last30'))}</span></span>`)}
      ${kpi(t('kpi.aov'), money(s.orders ? s.rev / s.orders : 0), `<span class="delta"><span>${esc(t('kpi.last30'))}</span></span>`)}
    </div>
    <div class="grid ov-grid">
      <div class="stack">
        <section class="card">
          <div class="card-head"><div><h2>${esc(t('ov.sales'))}</h2><p class="card-sub">${esc(t('ov.salesSub'))}</p></div></div>
          <div class="chart" id="sales-chart" data-label="${esc(t('ov.sales'))}"></div>
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t('ov.recent'))}</h2><a class="card-link" href="#/orders">${esc(t('ov.viewAll'))}</a></div>
          ${ordersTable(os.slice(0, 6), true)}
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t('ov.topPieces'))}</h2><a class="card-link" href="#/products">${esc(t('nav.products'))}</a></div>
          <div class="top-pieces">${top.map((p) => `<div class="piece-cell"><img src="${thumb(p)}" alt="" loading="lazy"><div><strong>${esc(loc(p.name))}</strong><span>${esc(tf('ov.views', { n: num(PRODUCT_STATS[p.id].views) }))}</span></div></div>`).join('')}</div>
        </section>
      </div>
      <div class="stack">
        <section class="card">
          <div class="card-head"><h2>${esc(t('ov.attention'))}</h2></div>
          <div class="attention">${att.map((a) => `
            <${a.href ? `a href="${a.href}"` : `button type="button" data-action="${a.action}" data-status="${a.status}"`} class="att-row${a.n ? '' : ' zero'}" style="text-decoration:none">
              <span class="att-n">${a.n}</span><span class="att-label">${esc(t(a.label))}</span>${ICON_ARROW}
            </${a.href ? 'a' : 'button'}>`).join('')}
          </div>
        </section>
        <section class="card">
          <div class="card-head"><div><h2>${esc(t('ov.liveMap'))}</h2><p class="card-sub">${esc(t('ov.liveSub'))}</p></div>
            <p class="kpi-live" style="margin:0"><span class="kpi-value" style="font-size:1.8rem;margin:0"><i class="live-dot"></i><span data-live>${liveNow}</span></span></p></div>
          <div class="map" id="mini-map"></div>
          <a class="card-link" href="#/visitors" style="display:inline-block;margin-top:.8rem">${esc(t('nav.visitors'))} →</a>
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t('ov.today'))}</h2><a class="card-link" href="#/fittings">${esc(t('nav.fittings'))}</a></div>
          ${todayAppts.length ? `<div class="agenda-mini">${todayAppts.map(apptRow).join('')}</div>` : `<p class="muted">${esc(t('ov.noToday'))}</p>`}
        </section>
      </div>
    </div>`;

  // Weekly sales, last 12 weeks (Mon–Sun)
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = WEEK_START - (11 - i) * 7 * DAY;
    const wk = os.filter((o) => paid(o) && o.placed >= start && o.placed < start + 7 * DAY);
    const value = wk.reduce((sum, o) => sum + o.total, 0);
    return { label: dayMonth(start), value, tip: `<strong>${esc(tf('ov.weekOf', { date: dayMonth(start) }))}</strong>${esc(money(value))} <span>· ${esc(tf('ov.ordersN', { n: wk.length }))}</span>` };
  });
  barChart($('#sales-chart'), weeks, moneyShort);
  mapView($('#mini-map'), { mode: 'europe', points: visitsByCity(s.visits), live: true, soft: true });
}

function apptRow(a) {
  const c = customerById[a.customerId];
  return `<button type="button" data-action="open-appt" data-id="${a.id}"><time>${time(a.start)}</time>
    <span><strong>${esc(t('ap.' + a.type))}</strong><small>${esc(loc(c.name))} · ${esc(tf('fit.min', { n: a.dur }))}${a.video ? ' · ' + esc(t('fit.video')) : ''}</small></span></button>`;
}

/* ----- Orders ----- */
function ordersTable(list, compact = false) {
  if (!list.length) return `<p class="empty">${esc(t('orders.empty'))}</p>`;
  return `<table class="tbl"><thead><tr>
      <th>${esc(t('col.order'))}</th><th>${esc(t('col.customer'))}</th>${compact ? '' : `<th>${esc(t('col.destination'))}</th>`}
      <th>${esc(t('col.pieces'))}</th><th class="num">${esc(t('col.total'))}</th><th>${esc(t('col.status'))}</th></tr></thead><tbody>
    ${list.map((o) => {
      const c = customerById[o.customerId];
      return `<tr class="row" tabindex="0" data-action="open-order" data-id="${o.id}">
        <td><span class="order-id">${o.id}</span><br><small class="muted">${esc(when(o.placed))}</small></td>
        <td class="who-cell" data-m="right"><strong>${esc(loc(c.name))}</strong>${compact ? `<small>${esc(loc(c.city))}</small>` : ''}</td>
        ${compact ? '' : `<td class="muted" data-m="hide">${esc(place(c.city))}</td>`}
        <td data-m="hide"><div class="thumbs">${o.items.map((it) => `<img src="${thumb(productById[it.productId])}" alt="" loading="lazy">`).join('')}</div></td>
        <td class="num">${money(o.total)}</td>
        <td data-m="right">${statusChip(o.status)}</td></tr>`;
    }).join('')}</tbody></table>`;
}

function filteredOrders() {
  const q = state.orderQuery.trim().toLowerCase();
  return allOrders().filter((o) => {
    if (state.orderStatus !== 'all' && o.status !== state.orderStatus) return false;
    if (!q) return true;
    const c = customerById[o.customerId];
    return [o.id, c.name.en, c.name.uk, c.city.en, c.city.uk, c.email].some((s) => s.toLowerCase().includes(q));
  });
}

function viewOrders(view) {
  const os = allOrders();
  const counts = Object.fromEntries(['all', ...FLOW, 'cancelled'].map((s) => [s, s === 'all' ? os.length : os.filter((o) => o.status === s).length]));
  view.innerHTML = `
    <section class="card">
      <div class="toolbar">
        <div class="chips">${Object.entries(counts).map(([s, n]) => `<button type="button" class="chip" data-action="filter-status" data-status="${s}" aria-pressed="${state.orderStatus === s}">${esc(s === 'all' ? t('filter.all') : t('status.' + s))}<b>${n}</b></button>`).join('')}</div>
        <div class="btn-row">
          <label class="search">${ICON_SEARCH}<input type="search" id="order-search" value="${esc(state.orderQuery)}" placeholder="${esc(t('orders.search'))}" aria-label="${esc(t('orders.search'))}"></label>
          <button type="button" class="btn btn-line btn-sm" data-action="export-csv">${esc(t('orders.export'))}</button>
        </div>
      </div>
      <div id="orders-table">${ordersTable(filteredOrders())}</div>
    </section>`;
  $('#order-search').addEventListener('input', (e) => {
    state.orderQuery = e.target.value;
    $('#orders-table').innerHTML = ordersTable(filteredOrders());
  });
}

function drawerOrder(id) {
  const o = getOrder(id);
  if (!o) return '';
  const c = customerById[o.customerId];
  const idx = FLOW.indexOf(o.status);
  const next = idx >= 0 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
  const canCancel = !['shipped', 'delivered', 'cancelled'].includes(o.status);
  const m = o.measurements;
  const events = [...o.events].sort((a, b) => b.at - a.at);
  return `
    <div class="d-head">
      <p class="kicker">${esc(t('col.order'))}</p>
      <h2>${o.id}</h2>
      ${statusChip(o.status)}
      <p class="muted">${esc(tf('od.placed', { date: `${longDate(o.placed)}, ${time(o.placed)}` }))}</p>
      ${o.status !== 'cancelled' ? `<div class="next-step">
        ${next ? `<p class="kpi-label" style="margin:0">${esc(t('od.next'))}</p>` : ''}
        <div class="btn-row">
          ${next ? `<button type="button" class="btn btn-dark btn-sm" data-action="status" data-id="${o.id}" data-to="${next}">${esc(t('act.' + next))}</button>` : ''}
          <button type="button" class="btn btn-line btn-sm" data-action="email-order" data-id="${o.id}">${esc(t('act.email'))}</button>
          <button type="button" class="btn btn-line btn-sm" data-action="print-order" data-id="${o.id}">${esc(t('act.print'))}</button>
          ${canCancel ? `<button type="button" class="btn btn-danger btn-sm" data-action="cancel-order" data-id="${o.id}">${esc(t('act.cancel'))}</button>` : ''}
        </div></div>` : ''}
    </div>
    <div class="d-sec">
      <h3>${esc(t('od.pieces'))}</h3>
      <div class="items">${o.items.map((it) => {
        const p = productById[it.productId];
        return `<div class="item"><img src="${thumb(p)}" alt=""><div><strong>${esc(loc(p.name))}</strong><small>${esc(sizeLabel(it))} · ${esc(loc(p.colour))}</small></div><span>${money(it.price * it.qty)}</span></div>`;
      }).join('')}</div>
      <div class="totals">
        <div><span>${esc(t('od.subtotal'))}</span><span>${money(o.subtotal)}</span></div>
        <div><span>${esc(t('od.shipping'))}</span><span>${o.shipping ? money(o.shipping) : esc(t('od.free'))}</span></div>
        <div class="grand"><span>${esc(t('od.total'))}</span><span>${money(o.total)}</span></div>
      </div>
    </div>
    ${m ? `<div class="d-sec"><h3>${esc(t('od.measurements'))}</h3><div class="measure">
      ${['height', 'bust', 'waist', 'hips', 'sleeve'].map((k) => `<div><small>${esc(t('m.' + k))}</small><b>${m[k]}</b> <small style="display:inline">${esc(t('od.cm'))}</small></div>`).join('')}
    </div></div>` : ''}
    ${o.note ? `<div class="d-sec"><h3>${esc(t('od.note'))}</h3><p class="quote">${esc(loc(o.note))}</p></div>` : ''}
    <div class="d-sec kv">
      <div><h3>${esc(t('od.customer'))}</h3><p><strong>${esc(loc(c.name))}</strong>${c.vip ? ' <span class="tag tag-vip">VIP</span>' : ''}<br>
        <a href="mailto:${esc(c.email)}">${esc(c.email)}</a><br>${esc(c.phone)}<br>${esc(place(c.city))}</p>
        <button type="button" class="card-link" data-action="open-customer" data-id="${c.id}" style="margin-top:.6rem">${esc(t('od.openCustomer'))} →</button></div>
      <div><h3>${esc(t('od.delivery'))}</h3><p>${esc(t('carrier.' + o.carrier))}${o.tracking ? `<br><span class="muted">${esc(t('od.tracking'))}:</span> ${esc(o.tracking)}` : ''}</p>
        <h3 style="margin-top:1.2rem">${esc(t('od.payment'))}</h3><p>${esc(t('method.' + o.method))} · ${esc(t('pay.' + o.payment))}</p></div>
    </div>
    <div class="d-sec"><h3>${esc(t('od.history'))}</h3><ol class="timeline">
      ${events.map((e) => `<li>${esc(tf('ev.' + e.type, { carrier: t('carrier.' + (e.carrier || o.carrier)) }))}<time>${esc(longDate(e.at))}, ${time(e.at)}</time></li>`).join('')}
    </ol></div>`;
}

function setStatus(id, status, extra = {}) {
  const prev = demo.orders[id] || {};
  demo.orders[id] = { ...prev, ...extra, status, events: [...(prev.events || []), { type: status, at: Date.now(), carrier: extra.carrier }] };
  if (status === 'cancelled') demo.orders[id].payment = 'refunded';
  saveDemo();
  toast(tf('toast.status', { id, status: t('status.' + status) }));
  rerender();
}

function openShip(id) {
  const o = getOrder(id);
  openModal(`<form data-form="ship" data-id="${id}">
    <h2>${esc(tf('ship.title', { id }))}</h2>
    <label class="field"><span>${esc(t('ship.carrier'))}</span><select name="carrier">
      ${['novaposhta', 'dhl'].map((c) => `<option value="${c}" ${c === o.carrier ? 'selected' : ''}>${esc(t('carrier.' + c))}</option>`).join('')}</select></label>
    <label class="field"><span>${esc(t('ship.tracking'))}</span><input name="tracking" autofocus autocomplete="off" placeholder="${o.carrier === 'novaposhta' ? '20450000000000' : '1234567890'}"></label>
    <p class="form-error" id="ship-error" hidden>${esc(t('ship.need'))}</p>
    <div class="btn-row"><button type="button" class="btn btn-line btn-sm" data-action="close-modal">${esc(t('common.cancel'))}</button>
      <button class="btn btn-dark btn-sm">${esc(t('act.shipped'))}</button></div></form>`);
}

function openCancel(id) {
  const o = getOrder(id);
  openModal(`<h2>${esc(tf('cancel.title', { id }))}</h2><p>${esc(tf('cancel.text', { amount: money(o.total) }))}</p>
    <div class="btn-row"><button type="button" class="btn btn-line btn-sm" data-action="close-modal" autofocus>${esc(t('cancel.keep'))}</button>
    <button type="button" class="btn btn-danger btn-sm" data-action="confirm-cancel" data-id="${id}">${esc(t('cancel.confirm'))}</button></div>`);
}

/** Ukrainian greetings need the vocative: Олена → Олено, Анастасія → Анастасіє. Other names are left as they are. */
function vocative(name, l) {
  if (l !== 'uk' || !/[а-яіїєґ]$/i.test(name)) return name;
  return name.replace(/ія$/, 'іє').replace(/([жчшщ])а$/, '$1е').replace(/а$/, 'о').replace(/я$/, 'е');
}

function openEmail(id) {
  const o = getOrder(id), c = customerById[o.customerId];
  const first = loc(c.name).split(' ')[0];
  const body = [tf('tmpl.hello', { name: vocative(first, getLang()) }), '', tf('tmpl.' + o.status, { tracking: o.tracking || '—' }), '', t('tmpl.sign')].join('\n');
  openModal(`<form data-form="email">
    <h2>${esc(tf('email.title', { name: loc(c.name) }))}</h2>
    <label class="field"><span>${esc(t('email.to'))}</span><input value="${esc(c.email)}" readonly></label>
    <label class="field"><span>${esc(t('email.subject'))}</span><input value="${esc(tf('tmpl.subject', { id }))}"></label>
    <label class="field"><span>${esc(t('email.body'))}</span><textarea autofocus>${esc(body)}</textarea></label>
    <div class="btn-row"><button type="button" class="btn btn-line btn-sm" data-action="close-modal">${esc(t('common.cancel'))}</button>
      <button class="btn btn-dark btn-sm">${esc(t('email.send'))}</button></div></form>`);
}

function printSlip(id) {
  const o = getOrder(id), c = customerById[o.customerId];
  $('#slip').innerHTML = `<p class="wordmark">IRYNA DIL</p><h1>${esc(t('slip.title'))} · ${o.id}</h1>
    <p>${esc(longDate(o.placed))}</p>
    <table><thead><tr><th>${esc(t('col.piece'))}</th><th>${esc(tf('od.size', { size: '' }).trim())}</th><th>${esc(t('od.total'))}</th></tr></thead><tbody>
    ${o.items.map((it) => { const p = productById[it.productId]; return `<tr><td>${esc(loc(p.name))}<br><small>${esc(loc(p.colour))}</small></td><td>${esc(sizeLabel(it))}</td><td>${money(it.price)}</td></tr>`; }).join('')}
    </tbody></table>
    <div class="ship"><strong>${esc(t('slip.shipTo'))}</strong><br>${esc(loc(c.name))}<br>${esc(place(c.city))}<br>${esc(c.phone)}<br>${esc(t('carrier.' + o.carrier))}${o.tracking ? ' · ' + esc(o.tracking) : ''}</div>
    <p class="thanks">${esc(t('slip.thanks'))}</p>`;
  print();
}

function exportCsv() {
  const head = ['Order', 'Date', 'Customer', 'Email', 'City', 'Country', 'Pieces', 'Total EUR', 'Status', 'Carrier', 'Tracking'];
  const rows = filteredOrders().map((o) => {
    const c = customerById[o.customerId];
    return [o.id, new Date(o.placed).toISOString().slice(0, 16).replace('T', ' '), c.name.en, c.email, c.city.en, COUNTRIES[c.city.c].en,
      o.items.map((it) => `${productById[it.productId].name.en} (${it.size === 'mtm' ? 'made to measure' : it.size})`).join('; '),
      o.total, o.status, ADMIN_STRINGS.en['carrier.' + o.carrier], o.tracking];
  });
  const csv = [head, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'irynadil-orders-DEMO.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ----- Visitors ----- */
function viewVisitors(view) {
  const days = state.period;
  const s = periodStats(days);
  const cities = visitsByCity(s.visits);
  const byCountry = {};
  cities.forEach(({ city, visits }) => { byCountry[city.c] = (byCountry[city.c] || 0) + visits; });
  const countries = Object.entries(byCountry).sort((a, b) => b[1] - a[1]);
  const shopV = Math.round(s.visits * 0.38), prodV = Math.round(shopV * 0.64), bagV = Math.round(prodV * 0.085);
  const checkoutV = Math.max(Math.round(bagV * 0.52), s.orders * 2), orderV = s.orders;
  const avgTime = { 7: '2:51', 30: '2:48', 90: '2:36' }[days];

  view.innerHTML = `
    <div class="toolbar"><div class="seg" role="group">${[7, 30, 90].map((p) => `<button type="button" data-action="period" data-p="${p}" aria-pressed="${p === days}">${esc(t('period.' + p))}</button>`).join('')}</div></div>
    <div class="grid kpis">
      ${kpi(t('kpi.visitors'), num(s.visits), delta(s.visits, s.visitsPrev, days))}
      ${kpi(t('kpi.live'), `<i class="live-dot"></i><span data-live>${liveNow}</span>`, '', 'kpi-live')}
      ${kpi(t('kpi.countries'), num(countries.length))}
      ${kpi(t('kpi.time'), avgTime)}
      ${kpi(t('kpi.conversion'), pct(s.orders / s.visits, 2))}
    </div>
    <section class="card" style="margin-bottom:1.25rem">
      <div class="card-head"><div><h2>${esc(t('map.title'))}</h2><p class="card-sub">${esc(t('ov.liveSub'))}</p></div>
        <div class="seg" role="group">${['world', 'europe'].map((m) => `<button type="button" data-action="map-mode" data-m="${m}" aria-pressed="${state.mapMode === m}">${esc(t('map.' + m))}</button>`).join('')}</div></div>
      <div class="map" id="big-map"></div>
      <div class="map-legend"><i style="width:8px;height:8px"></i><i style="width:14px;height:14px"></i><i style="width:22px;height:22px"></i><span>${esc(t('map.legend'))}</span><span class="pl"></span><span>${esc(t('ov.liveSub'))}</span></div>
      <p class="note">${esc(t('vis.note'))}</p>
    </section>
    <div class="grid cols-2">
      <section class="card"><div class="card-head"><h2>${esc(t('vis.byDay'))}</h2></div><div class="chart" id="visits-chart" data-label="${esc(t('vis.byDay'))}"></div></section>
      <section class="card"><div class="card-head"><h2>${esc(t('vis.topCountries'))}</h2></div>
        ${hbars(countries.slice(0, 7).map(([c, v]) => ({ label: loc(COUNTRIES[c]), value: v, display: num(v), sub: pct(v / s.visits) })))}</section>
      <section class="card"><div class="card-head"><h2>${esc(t('vis.topCities'))}</h2></div>
        <table class="tbl"><thead><tr><th>${esc(t('col.city'))}</th><th>${esc(t('col.country'))}</th><th class="num">${esc(t('col.visitors'))}</th><th class="num">${esc(t('col.share'))}</th></tr></thead><tbody>
        ${cities.slice(0, 10).map(({ city, visits }) => `<tr><td><strong style="font-weight:500">${esc(loc(city))}</strong></td><td class="muted" data-m="right">${esc(loc(COUNTRIES[city.c]))}</td><td class="num">${num(visits)}</td><td class="num muted" data-m="right">${pct(visits / s.visits)}</td></tr>`).join('')}
        </tbody></table></section>
      <section class="card"><div class="card-head"><h2>${esc(t('vis.sources'))}</h2></div>
        ${hbars(SOURCES.map((x) => ({ label: t('src.' + x.key), value: x.share, display: pct(x.share, 0), sub: num(Math.round(s.visits * x.share)) })))}</section>
      <section class="card"><div class="card-head"><div><h2>${esc(t('vis.funnel'))}</h2><p class="card-sub">${esc(t('vis.funnelSub'))}</p></div></div>
        ${hbars([['shop', shopV], ['product', prodV], ['bag', bagV], ['checkout', checkoutV], ['order', orderV]].map(([k, v]) => ({ label: t('funnel.' + k), value: v, display: num(v), sub: pct(v / shopV) })))}</section>
      <section class="card"><div class="card-head"><h2>${esc(t('vis.devices'))}</h2></div>
        ${hbars(DEVICES.map((x) => ({ label: t('dev.' + x.key), value: x.share, display: pct(x.share, 0) })))}
        <div class="card-head" style="margin:1.8rem 0 1.1rem"><h2>${esc(t('vis.pages'))}</h2></div>
        ${hbars(PAGES.map((x) => ({ label: t('page.' + x.key), value: x.share, display: num(Math.round(s.visits * x.share * 1.6)), sub: x.path })))}</section>
    </div>`;
  mapView($('#big-map'), { mode: state.mapMode, points: cities, live: true });
  lineChart($('#visits-chart'), VISITS_DAILY.slice(-days).map((d) => ({ date: d.date, value: d.visits })),
    (d) => `<strong>${esc(weekday(d.date, 'long'))}, ${esc(dayMonth(d.date))}</strong>${esc(tf('map.visits', { n: num(d.value) }))}`);
}

/* ----- Enquiries ----- */
function viewEnquiries(view) {
  const list = [...ENQUIRIES].sort((a, b) => b.received - a.received);
  const waiting = list.filter((e) => !enqHandled(e)), answered = list.filter(enqHandled);
  const shown = state.enqTab === 'waiting' ? waiting : answered;
  if (!state.enqSel && matchMedia('(min-width: 761px)').matches) state.enqSel = shown[0]?.id ?? null;
  const sel = list.find((e) => e.id === state.enqSel);
  const c = sel && customerById[sel.customerId];
  view.innerHTML = `
    <div class="inbox${sel ? ' has-sel' : ''}">
      <section class="card inbox-list" style="padding:0">
        <div class="inbox-tabs">
          <button type="button" class="chip" data-action="enq-tab" data-tab="waiting" aria-pressed="${state.enqTab === 'waiting'}">${esc(t('enq.waiting'))}<b>${waiting.length}</b></button>
          <button type="button" class="chip" data-action="enq-tab" data-tab="answered" aria-pressed="${state.enqTab === 'answered'}">${esc(t('enq.answered'))}<b>${answered.length}</b></button>
        </div>
        ${shown.length ? shown.map((e) => {
          const p = customerById[e.customerId];
          return `<button type="button" class="msg-item" data-action="enq" data-id="${e.id}" aria-current="${e.id === state.enqSel}">
            <div class="msg-top"><strong>${enqHandled(e) ? '' : '<i class="unread"></i>'}${esc(loc(p.name))}</strong><time>${esc(when(e.received))}</time></div>
            <p>${esc(e.message)}</p><span class="tag">${esc(t('enqt.' + e.topic))}</span></button>`;
        }).join('') : `<p class="empty">✓</p>`}
      </section>
      <section class="card msg-view">
        ${sel ? `
          <button type="button" class="card-link msg-back" data-action="enq-back">← ${esc(t('enq.back'))}</button>
          <div class="msg-head"><div><h2>${esc(loc(c.name))}</h2><p>${esc(c.email)} · ${esc(place(c.city))}</p><p>${esc(longDate(sel.received))}, ${time(sel.received)}</p></div>
            <div><span class="tag">${esc(t('enqt.' + sel.topic))}</span> ${enqHandled(sel) ? `<span class="st st-delivered">${esc(t('enq.answered'))}</span>` : `<span class="st st-new">${esc(t('enq.waiting'))}</span>`}</div></div>
          <p class="msg-body">${esc(sel.message)}</p>
          <form data-form="reply" data-id="${sel.id}">
            <label class="field"><span>${esc(t('enq.reply'))}</span><textarea placeholder="${esc(t('enq.replyPh'))}">${esc(replyDraft(sel, c))}</textarea></label>
            <div class="btn-row">
              <button class="btn btn-dark btn-sm">${esc(t('enq.send'))}</button>
              <button type="button" class="btn btn-line btn-sm" data-action="enq-toggle" data-id="${sel.id}">${esc(t(enqHandled(sel) ? 'enq.markOpen' : 'enq.markDone'))}</button>
              <button type="button" class="btn btn-line btn-sm" data-action="proto" data-msg="enq.booked">${esc(t('enq.book'))}</button>
            </div>
          </form>` : `<p class="empty">✉</p>`}
      </section>
    </div>`;
}

/** Reply draft in the language the customer wrote in, whatever language the owner area is in. */
function replyDraft(e, c) {
  const l = /[а-яіїєґ]/i.test(e.message) ? 'uk' : 'en';
  const S = ADMIN_STRINGS[l];
  return `${S['tmpl.hello'].replace('{name}', vocative(c.name[l].split(' ')[0], l))}\n\n\n${S['tmpl.sign']}`;
}

/* ----- Calendar ----- */
const CAL_START = 9, CAL_END = 19, ROW = 56;
function viewFittings(view) {
  const start = WEEK_START + state.week * 7 * DAY;
  const days = Array.from({ length: 6 }, (_, i) => start + i * DAY);
  const appts = APPOINTMENTS.filter((a) => a.start >= start && a.start < start + 7 * DAY).sort((a, b) => a.start - b.start);
  const now = new Date(), nowMin = now.getHours() * 60 + now.getMinutes();
  view.innerHTML = `
    <div class="toolbar">
      <div class="seg" role="group">${[0, 1].map((w) => `<button type="button" data-action="week" data-w="${w}" aria-pressed="${state.week === w}">${esc(t(w ? 'fit.nextWeek' : 'fit.thisWeek'))}</button>`).join('')}</div>
      <button type="button" class="btn btn-dark btn-sm" data-action="proto" data-msg="fit.addProto">+ ${esc(t('fit.add'))}</button>
    </div>
    <section class="card">
      <div class="cal-wrap"><div class="cal">
        <div></div>
        ${days.map((d) => `<div class="cal-head${d === TODAY ? ' today' : ''}">${esc(weekday(d))}<strong>${new Date(d).getDate()}</strong></div>`).join('')}
        <div class="cal-times" style="height:${(CAL_END - CAL_START) * ROW}px">${Array.from({ length: CAL_END - CAL_START }, (_, i) => `<span style="top:${i * ROW}px">${String(CAL_START + i).padStart(2, '0')}:00</span>`).join('')}</div>
        ${days.map((d) => `<div class="cal-day${d === TODAY ? ' today' : ''}" style="height:${(CAL_END - CAL_START) * ROW}px">
          ${d === TODAY && nowMin > CAL_START * 60 && nowMin < CAL_END * 60 ? `<div class="now-line" style="top:${((nowMin - CAL_START * 60) / 60) * ROW}px"></div>` : ''}
          ${appts.filter((a) => dayStart(a.start) === d).map((a) => {
            const mins = new Date(a.start).getHours() * 60 + new Date(a.start).getMinutes();
            const c = customerById[a.customerId];
            return `<button type="button" class="appt${a.video ? ' video' : ''}${a.type === 'bridal' ? ' bridal' : ''}" data-action="open-appt" data-id="${a.id}"
              style="top:${((mins - CAL_START * 60) / 60) * ROW + 1}px;height:${(a.dur / 60) * ROW - 3}px">
              <strong>${time(a.start)} · ${esc(t('ap.' + a.type))}</strong><small>${esc(loc(c.name))}</small></button>`;
          }).join('')}</div>`).join('')}
      </div></div>
      <div class="agenda">${days.map((d) => {
        const dayAppts = appts.filter((a) => dayStart(a.start) === d);
        return `<div><h3 class="${d === TODAY ? 'today' : ''}">${esc(weekday(d, 'long'))}, ${esc(dayMonth(d))}${d === TODAY ? ' · ' + esc(t('fit.today')) : ''}</h3>
          ${dayAppts.length ? `<div class="agenda-mini">${dayAppts.map(apptRow).join('')}</div>` : `<p class="muted" style="margin:.4rem 0 0;font-size:.84rem">${esc(t('fit.none'))}</p>`}</div>`;
      }).join('')}</div>
    </section>`;
}

function drawerAppt(id) {
  const a = APPOINTMENTS.find((x) => x.id === id);
  if (!a) return '';
  const c = customerById[a.customerId];
  const related = ordersOf(c.id).find((o) => !['delivered', 'cancelled'].includes(o.status));
  return `<div class="d-head"><p class="kicker">${esc(t('nav.fittings'))}</p><h2>${esc(t('ap.' + a.type))}</h2>
      <p class="muted">${esc(weekday(a.start, 'long'))}, ${esc(longDate(a.start))} · ${time(a.start)}–${time(a.start + a.dur * 6e4)} · ${esc(tf('fit.min', { n: a.dur }))}</p>
      <p class="muted">${esc(a.video ? t('fit.video') : t('fit.atelier'))}</p></div>
    <div class="d-sec"><h3>${esc(t('od.customer'))}</h3><p><strong>${esc(loc(c.name))}</strong>${c.vip ? ' <span class="tag tag-vip">VIP</span>' : ''}<br>
      <a href="mailto:${esc(c.email)}">${esc(c.email)}</a><br>${esc(c.phone)}<br>${esc(place(c.city))}</p>
      <button type="button" class="card-link" data-action="open-customer" data-id="${c.id}">${esc(t('od.openCustomer'))} →</button></div>
    ${related ? `<div class="d-sec"><h3>${esc(t('fit.order'))}</h3><div class="mini-orders">${miniOrder(related)}</div></div>` : ''}`;
}

/* ----- Pieces ----- */
function viewProducts(view) {
  const os = allOrders().filter(paid);
  const countFor = (id) => os.reduce((n, o) => n + o.items.filter((it) => it.productId === id).length, 0);
  view.innerHTML = `
    <div class="toolbar"><p class="note" style="margin:0">${esc(t('prod.note'))}</p>
      <button type="button" class="btn btn-dark btn-sm" data-action="proto" data-msg="prod.addProto">+ ${esc(t('prod.add'))}</button></div>
    <section class="card">
      <table class="tbl"><thead><tr><th>${esc(t('col.piece'))}</th><th class="opt">${esc(t('col.category'))}</th><th class="num">${esc(t('col.price'))}</th>
        <th class="num opt">${esc(t('col.views'))}</th><th class="num">${esc(t('col.ordersN'))}</th><th class="opt">${esc(t('col.lead'))}</th><th>${esc(t('col.inShop'))}</th></tr></thead><tbody>
      ${PRODUCTS.map((p) => {
        const st = PRODUCT_STATS[p.id];
        const tags = [p.tags.includes('unique') ? `<span class="tag tag-vip">${esc(t('badge.unique'))}</span>` : '', p.tags.includes('new') ? `<span class="tag">${esc(t('badge.new'))}</span>` : ''].join(' ');
        return `<tr><td data-m="full"><div class="piece-cell"><img src="${thumb(p)}" alt="" loading="lazy"><div><strong>${esc(loc(p.name))}</strong><small class="muted">${esc(loc(p.colour))}</small> ${tags}</div></div></td>
          <td class="muted opt" data-m="hide">${esc(t('shop.cat.' + p.cat))}</td>
          <td class="num">${money(p.price)}</td>
          <td class="num muted opt" data-m="hide">${num(st.views)}</td>
          <td class="num" data-m="hide">${countFor(p.id)}</td>
          <td class="muted opt" data-m="hide">${esc(tf('prod.weeks', { n: st.leadWeeks }))}</td>
          <td data-m="right"><label class="switch" title="${esc(t('col.inShop'))}"><input type="checkbox" data-change="toggle-product" data-id="${p.id}" ${demo.hidden[p.id] ? '' : 'checked'} aria-label="${esc(t('col.inShop'))}: ${esc(loc(p.name))}"><span></span></label></td></tr>`;
      }).join('')}</tbody></table>
    </section>`;
}

/* ----- Customers ----- */
function customerSummary(c) {
  const os = ordersOf(c.id), p = os.filter(paid);
  return {
    orders: os, count: os.length, spent: p.reduce((s, o) => s + o.total, 0),
    last: os.length ? Math.max(...os.map((o) => o.placed)) : null, first: os.length ? Math.min(...os.map((o) => o.placed)) : null,
    measurements: os.find((o) => o.measurements)?.measurements,
  };
}
function viewCustomers(view) {
  const rows = CUSTOMERS.map((c) => ({ c, s: customerSummary(c) })).filter((r) => r.s.count).sort((a, b) => b.s.spent - a.s.spent);
  view.innerHTML = `<section class="card"><table class="tbl"><thead><tr><th>${esc(t('col.customer'))}</th><th>${esc(t('col.location'))}</th>
      <th class="num">${esc(t('col.ordersN'))}</th><th class="num">${esc(t('col.spent'))}</th><th>${esc(t('col.last'))}</th></tr></thead><tbody>
    ${rows.map(({ c, s }) => `<tr class="row" tabindex="0" data-action="open-customer" data-id="${c.id}">
      <td class="who-cell"><strong>${esc(loc(c.name))} ${c.vip ? '<span class="tag tag-vip">VIP</span>' : ''}</strong><small>${s.measurements ? esc(t('cust.measure')) : esc(c.email)}</small></td>
      <td class="muted" data-m="hide">${esc(place(c.city))}</td>
      <td class="num" data-m="hide">${s.count}</td>
      <td class="num" data-m="right">${money(s.spent)}</td>
      <td class="muted" data-m="full">${esc(dayMonth(s.last))} · ${esc(loc(c.city))}</td></tr>`).join('')}
    </tbody></table></section>`;
}
const miniOrder = (o) => `<button type="button" data-action="open-order" data-id="${o.id}"><span><span class="order-id">${o.id}</span> <small class="muted">· ${esc(dayMonth(o.placed))}</small></span><span>${money(o.total)} ${statusChip(o.status)}</span></button>`;
function drawerCustomer(id) {
  const c = customerById[id];
  if (!c) return '';
  const s = customerSummary(c), m = s.measurements;
  return `<div class="d-head"><p class="kicker">${esc(t('od.customer'))}</p><h2>${esc(loc(c.name))}</h2>
      ${c.vip ? `<span class="tag tag-vip">VIP</span>` : ''}
      ${s.first ? `<p class="muted">${esc(tf('cust.since', { date: longDate(s.first) }))}</p>` : ''}
      <div class="cust-stats"><div><small>${esc(t('col.ordersN'))}</small><b>${s.count}</b></div><div><small>${esc(t('col.spent'))}</small><b>${money(s.spent)}</b></div>
        <div><small>${esc(t('kpi.aov'))}</small><b>${money(s.count ? s.spent / Math.max(1, s.orders.filter(paid).length) : 0)}</b></div></div></div>
    <div class="d-sec"><h3>${esc(t('cust.contact'))}</h3><p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a><br>${esc(c.phone)}<br>${esc(place(c.city))}</p></div>
    ${m ? `<div class="d-sec"><h3>${esc(t('od.measurements'))}</h3><div class="measure">${['height', 'bust', 'waist', 'hips', 'sleeve'].map((k) => `<div><small>${esc(t('m.' + k))}</small><b>${m[k]}</b> <small style="display:inline">${esc(t('od.cm'))}</small></div>`).join('')}</div></div>` : ''}
    <div class="d-sec"><h3>${esc(t('cust.history'))}</h3><div class="mini-orders">${s.orders.map(miniOrder).join('')}</div></div>`;
}

/* ----- Settings ----- */
function viewSettings(view) {
  const n = demo.notify;
  const sw = (key) => `<label class="switch"><input type="checkbox" data-change="notify" data-key="${key}" ${n[key] ? 'checked' : ''} aria-label="${esc(t('set.n.' + key))}"><span></span></label>`;
  view.innerHTML = `<div class="grid settings">
    <section class="card set-card"><h2>${esc(t('set.pay'))}</h2><p class="set-status">${esc(t('set.notConnected'))}</p><p>${esc(t('set.payText'))}</p>
      <div class="logos"><span>LiqPay</span><span>WayForPay</span><span>Stripe</span><span>Apple Pay</span><span>Google Pay</span></div>
      <button type="button" class="btn btn-line btn-sm" data-action="proto">${esc(t('set.connect'))}</button></section>
    <section class="card set-card"><h2>${esc(t('set.delivery'))}</h2><p class="set-status">${esc(t('set.notConnected'))}</p><p>${esc(t('set.deliveryText'))}</p>
      <div class="logos"><span>${esc(t('carrier.novaposhta'))}</span><span>DHL Express</span></div>
      <button type="button" class="btn btn-line btn-sm" data-action="proto">${esc(t('set.connect'))}</button></section>
    <section class="card set-card"><h2>${esc(t('set.notify'))}</h2><p>${esc(t('set.notifyText'))}</p>
      <ul class="set-list">${['orders', 'enquiries', 'bookings', 'summary', 'telegram'].map((k) => `<li><span>${esc(t('set.n.' + k))}</span>${sw(k)}</li>`).join('')}</ul></section>
    <section class="card set-card"><h2>${esc(t('set.team'))}</h2><p>${esc(t('set.teamText'))}</p>
      <ul class="set-list">
        <li><span class="team-row"><span class="avatar avatar-sm">${esc(t('owner.initials'))}</span><span>${esc(t('owner.name'))}<small>${esc(t('set.role.owner'))}</small></span></span></li>
        <li><span class="team-row"><span class="avatar avatar-sm" style="background:var(--plum)">${getLang() === 'uk' ? 'М' : 'M'}</span><span>${esc(getLang() === 'uk' ? 'Менеджерка ательє' : 'Atelier manager')}<small>${esc(t('set.role.manager'))}</small></span></span><span class="tag tag-gold">${esc(t('set.invited'))}</span></li>
        <li><span class="team-row"><span class="avatar avatar-sm" style="background:var(--ink-soft)">${getLang() === 'uk' ? 'Ш' : 'S'}</span><span>${esc(getLang() === 'uk' ? 'Швачка' : 'Seamstress')}<small>${esc(t('set.role.seamstress'))}</small></span></span><span class="tag tag-gold">${esc(t('set.invited'))}</span></li>
      </ul>
      <button type="button" class="btn btn-line btn-sm" data-action="proto">+ ${esc(t('set.invite'))}</button></section>
    <section class="card set-card"><h2>${esc(t('set.security'))}</h2><p class="set-status">${esc(t('set.notConnected'))}</p><p>${esc(t('set.securityText'))}</p></section>
    <section class="card set-card"><h2>${esc(t('set.reset'))}</h2><p>${esc(t('set.resetText'))}</p>
      <button type="button" class="btn btn-danger btn-sm" data-action="reset-demo">${esc(t('set.resetBtn'))}</button></section>
  </div>`;
}

/* =============== Router =============== */
let current = 'overview';
function route() {
  const [, name, arg] = location.hash.match(/^#\/([a-z]+)(?:\/(.+))?/) || [];
  current = VIEWS[name] ? name : 'overview';
  if (current === 'enquiries' && arg) state.enqSel = decodeURIComponent(arg);
  rerender(true);
  if (arg && current === 'orders') openDrawer('order', decodeURIComponent(arg));
  if (arg && current === 'customers') openDrawer('customer', decodeURIComponent(arg));
}
function rerender(navigated = false) {
  clearTimers(); hideTip(); redraws = [];
  every(tickLive, 3500);
  const v = VIEWS[current];
  $('#page-title').textContent = v.title();
  $('#page-sub').textContent = v.sub();
  $('#today-date').textContent = new Intl.DateTimeFormat(L(), { weekday: 'long', day: 'numeric', month: 'long' }).format(Date.now());
  $$('#side-nav a').forEach((a) => (a.dataset.route === current ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const view = $('#view');
  if (navigated) { view.style.animation = 'none'; void view.offsetWidth; view.style.animation = ''; scrollTo(0, 0); closeDrawer(); }
  v.render(view);
  refreshDrawer();
  const nNew = allOrders().filter((o) => o.status === 'new').length, nEnq = ENQUIRIES.filter((e) => !enqHandled(e)).length;
  $('#count-orders').hidden = !nNew; $('#count-orders').textContent = nNew;
  $('#count-enq').hidden = !nEnq; $('#count-enq').textContent = nEnq;
  document.body.classList.remove('side-open');
}

/* =============== Actions =============== */
const ACTIONS = {
  'open-order': (el) => openDrawer('order', el.dataset.id),
  'open-customer': (el) => openDrawer('customer', el.dataset.id),
  'open-appt': (el) => openDrawer('appt', el.dataset.id),
  'close-drawer': closeDrawer,
  'close-modal': closeModal,
  status: (el) => (el.dataset.to === 'shipped' ? openShip(el.dataset.id) : setStatus(el.dataset.id, el.dataset.to)),
  'cancel-order': (el) => openCancel(el.dataset.id),
  'confirm-cancel': (el) => { closeModal(); setStatus(el.dataset.id, 'cancelled'); },
  'email-order': (el) => openEmail(el.dataset.id),
  'print-order': (el) => printSlip(el.dataset.id),
  'export-csv': exportCsv,
  'filter-status': (el) => { state.orderStatus = el.dataset.status; rerender(); },
  'go-orders': (el) => { state.orderStatus = el.dataset.status; state.orderQuery = ''; if (current === 'orders') rerender(); else location.hash = '#/orders'; },
  period: (el) => { state.period = +el.dataset.p; rerender(); },
  'map-mode': (el) => { state.mapMode = el.dataset.m; rerender(); },
  enq: (el) => { state.enqSel = el.dataset.id; rerender(); },
  'enq-tab': (el) => { state.enqTab = el.dataset.tab; rerender(); },
  'enq-back': () => { state.enqSel = null; rerender(); },
  'enq-toggle': (el) => { const e = ENQUIRIES.find((x) => x.id === el.dataset.id); demo.enq[e.id] = !enqHandled(e); saveDemo(); toast(t('toast.saved')); rerender(); },
  week: (el) => { state.week = +el.dataset.w; rerender(); },
  proto: (el) => protoModal(el.dataset.msg),
  'reset-demo': () => { localStorage.removeItem(STORE); loadDemo(); toast(t('set.resetDone')); rerender(); },
  'side-open': () => document.body.classList.add('side-open'),
  'side-close': () => document.body.classList.remove('side-open'),
  signout: () => {
    sessionStorage.removeItem(SESSION); localStorage.removeItem(SESSION);
    closeDrawer(); clearTimers();
    document.documentElement.classList.remove('signed-in');
    history.replaceState(null, '', location.pathname);
    scrollTo(0, 0);
    resetLoginButton();
  },
};
document.addEventListener('click', (e) => {
  if (e.target.closest('#side-nav a')) document.body.classList.remove('side-open');
  const el = e.target.closest('[data-action]');
  if (!el) return;
  if (el.tagName === 'A') e.preventDefault();
  ACTIONS[el.dataset.action]?.(el, e);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('#modal').hidden) closeModal();
    else if (drawerItem) closeDrawer();
    else document.body.classList.remove('side-open');
  }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr.row')) { e.preventDefault(); e.target.click(); }
});
$('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.change === 'toggle-product') {
    const p = productById[el.dataset.id];
    demo.hidden[p.id] = !el.checked; saveDemo();
    toast(tf(el.checked ? 'prod.shown' : 'prod.hidden', { name: loc(p.name) }));
  }
  if (el.dataset.change === 'notify') { demo.notify[el.dataset.key] = el.checked; saveDemo(); toast(t('toast.saved')); }
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-form]');
  if (!f) return;
  e.preventDefault();
  if (f.dataset.form === 'ship') {
    const tracking = f.tracking.value.trim();
    if (!tracking) { $('#ship-error').hidden = false; f.tracking.focus(); return; }
    closeModal();
    setStatus(f.dataset.id, 'shipped', { carrier: f.carrier.value, tracking });
  }
  if (f.dataset.form === 'email') { closeModal(); toast(t('email.sent')); }
  if (f.dataset.form === 'reply') { demo.enq[f.dataset.id] = true; saveDemo(); toast(t('email.sent')); rerender(); }
});

/* =============== Sign-in =============== */
const signedIn = () => !!(sessionStorage.getItem(SESSION) || localStorage.getItem(SESSION));
const resetLoginButton = () => { const b = $('#login-submit'); b.disabled = false; b.textContent = t('login.submit'); };
$('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const b = $('#login-submit');
  b.disabled = true; b.textContent = t('login.signingIn');
  setTimeout(() => {
    ($('#remember').checked ? localStorage : sessionStorage).setItem(SESSION, '1');
    document.documentElement.classList.add('signed-in');
    scrollTo(0, 0);
    if (!location.hash.startsWith('#/')) history.replaceState(null, '', '#/overview');
    route();
  }, 650);
});

/* =============== Boot =============== */
let booted = false;
onLangChange(() => { if (!booted) return; if (signedIn()) rerender(); else resetLoginButton(); });
addEventListener('hashchange', () => { if (signedIn()) route(); });
initSite();
booted = true;
if (signedIn()) route();
