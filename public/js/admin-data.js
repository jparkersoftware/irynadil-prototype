// PROTOTYPE owner area: DEMO DATA ONLY.
// Every customer, order, enquiry, appointment and visit below is fictional and
// generated from a fixed seed, so the dashboard looks the same on every load.
// Dates are relative to today so the demo always looks current.
// In a live build this file is replaced by reads from the database
// (e.g. Firestore collections: orders, enquiries, appointments) and an
// analytics source (e.g. Google Analytics 4 / Plausible) for visitors.
import { PRODUCTS } from './products.js';

/* ---------- Seeded random numbers (mulberry32) ---------- */
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(20261215);
const pick = (arr) => arr[Math.floor(R() * arr.length)];
const between = (a, b) => a + Math.floor(R() * (b - a + 1));
const weighted = (items, w = (x) => x.w) => {
  const total = items.reduce((s, x) => s + w(x), 0);
  let r = R() * total;
  for (const x of items) { r -= w(x); if (r <= 0) return x; }
  return items[items.length - 1];
};

const DAY = 864e5;
const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
export const TODAY = startOfToday.getTime();
const at = (daysAgo, h, m) => TODAY - daysAgo * DAY + (h * 60 + m) * 6e4;

/* ---------- Places (ISO numeric ids match the world map) ---------- */
export const COUNTRIES = {
  UA: { id: '804', en: 'Ukraine', uk: 'Україна' },
  PL: { id: '616', en: 'Poland', uk: 'Польща' },
  DE: { id: '276', en: 'Germany', uk: 'Німеччина' },
  GB: { id: '826', en: 'United Kingdom', uk: 'Велика Британія' },
  FR: { id: '250', en: 'France', uk: 'Франція' },
  IT: { id: '380', en: 'Italy', uk: 'Італія' },
  AT: { id: '040', en: 'Austria', uk: 'Австрія' },
  CZ: { id: '203', en: 'Czechia', uk: 'Чехія' },
  LT: { id: '440', en: 'Lithuania', uk: 'Литва' },
  LV: { id: '428', en: 'Latvia', uk: 'Латвія' },
  NL: { id: '528', en: 'Netherlands', uk: 'Нідерланди' },
  ES: { id: '724', en: 'Spain', uk: 'Іспанія' },
  CH: { id: '756', en: 'Switzerland', uk: 'Швейцарія' },
  MD: { id: '498', en: 'Moldova', uk: 'Молдова' },
  EE: { id: '233', en: 'Estonia', uk: 'Естонія' },
  SE: { id: '752', en: 'Sweden', uk: 'Швеція' },
  US: { id: '840', en: 'United States', uk: 'США' },
  CA: { id: '124', en: 'Canada', uk: 'Канада' },
  AE: { id: '784', en: 'United Arab Emirates', uk: 'ОАЕ' },
  IL: { id: '376', en: 'Israel', uk: 'Ізраїль' },
};

// w = share of visits (relative weight)
export const CITIES = [
  { en: 'Kyiv', uk: 'Київ', c: 'UA', lat: 50.45, lon: 30.52, w: 40 },
  { en: 'Lviv', uk: 'Львів', c: 'UA', lat: 49.84, lon: 24.03, w: 14 },
  { en: 'Odesa', uk: 'Одеса', c: 'UA', lat: 46.48, lon: 30.72, w: 9 },
  { en: 'Kharkiv', uk: 'Харків', c: 'UA', lat: 49.99, lon: 36.23, w: 6 },
  { en: 'Dnipro', uk: 'Дніпро', c: 'UA', lat: 48.46, lon: 35.05, w: 6 },
  { en: 'Ivano-Frankivsk', uk: 'Івано-Франківськ', c: 'UA', lat: 48.92, lon: 24.71, w: 3 },
  { en: 'Uzhhorod', uk: 'Ужгород', c: 'UA', lat: 48.62, lon: 22.29, w: 2 },
  { en: 'Warsaw', uk: 'Варшава', c: 'PL', lat: 52.23, lon: 21.01, w: 10 },
  { en: 'Kraków', uk: 'Краків', c: 'PL', lat: 50.06, lon: 19.94, w: 4 },
  { en: 'Berlin', uk: 'Берлін', c: 'DE', lat: 52.52, lon: 13.4, w: 7 },
  { en: 'Munich', uk: 'Мюнхен', c: 'DE', lat: 48.14, lon: 11.58, w: 3 },
  { en: 'London', uk: 'Лондон', c: 'GB', lat: 51.51, lon: -0.13, w: 8 },
  { en: 'Paris', uk: 'Париж', c: 'FR', lat: 48.86, lon: 2.35, w: 6 },
  { en: 'Milan', uk: 'Мілан', c: 'IT', lat: 45.46, lon: 9.19, w: 5 },
  { en: 'Vienna', uk: 'Відень', c: 'AT', lat: 48.21, lon: 16.37, w: 4 },
  { en: 'Prague', uk: 'Прага', c: 'CZ', lat: 50.08, lon: 14.44, w: 3 },
  { en: 'Amsterdam', uk: 'Амстердам', c: 'NL', lat: 52.37, lon: 4.9, w: 3 },
  { en: 'Vilnius', uk: 'Вільнюс', c: 'LT', lat: 54.69, lon: 25.28, w: 2 },
  { en: 'Riga', uk: 'Рига', c: 'LV', lat: 56.95, lon: 24.11, w: 2 },
  { en: 'Barcelona', uk: 'Барселона', c: 'ES', lat: 41.39, lon: 2.17, w: 2 },
  { en: 'Zurich', uk: 'Цюрих', c: 'CH', lat: 47.38, lon: 8.54, w: 2 },
  { en: 'Chișinău', uk: 'Кишинів', c: 'MD', lat: 47.01, lon: 28.86, w: 2 },
  { en: 'Tallinn', uk: 'Таллінн', c: 'EE', lat: 59.44, lon: 24.75, w: 1 },
  { en: 'Stockholm', uk: 'Стокгольм', c: 'SE', lat: 59.33, lon: 18.07, w: 1 },
  { en: 'New York', uk: 'Нью-Йорк', c: 'US', lat: 40.71, lon: -74.01, w: 6 },
  { en: 'Los Angeles', uk: 'Лос-Анджелес', c: 'US', lat: 34.05, lon: -118.24, w: 2 },
  { en: 'Chicago', uk: 'Чикаго', c: 'US', lat: 41.88, lon: -87.63, w: 2 },
  { en: 'Toronto', uk: 'Торонто', c: 'CA', lat: 43.65, lon: -79.38, w: 3 },
  { en: 'Dubai', uk: 'Дубай', c: 'AE', lat: 25.2, lon: 55.27, w: 3 },
  { en: 'Tel Aviv', uk: 'Тель-Авів', c: 'IL', lat: 32.09, lon: 34.78, w: 1 },
];
const city = (en) => CITIES.find((c) => c.en === en);

/* ---------- Customers (fictional) ---------- */
const P = (en, uk, cityEn, extra = {}) => {
  const [first, last] = en.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ');
  return {
    id: `${first}-${last}`, name: { en, uk: uk || en }, city: city(cityEn),
    email: `${first}.${last}@example.com`, phone: extra.phone || '', vip: !!extra.vip,
  };
};
export const CUSTOMERS = [
  P('Olena Kovalenko', 'Олена Коваленко', 'Kyiv', { vip: true, phone: '+380 67 214 55 08' }),
  P('Kateryna Melnyk', 'Катерина Мельник', 'Lviv', { phone: '+380 50 381 22 64' }),
  P('Anastasiia Bondar', 'Анастасія Бондар', 'Kyiv', { vip: true, phone: '+380 63 905 17 42' }),
  P('Sofiia Tkachenko', 'Софія Ткаченко', 'Odesa', { phone: '+380 97 448 30 19' }),
  P('Marta Hnatyshyn', 'Марта Гнатишин', 'Lviv', { phone: '+380 67 702 81 36' }),
  P('Yuliia Moroz', 'Юлія Мороз', 'Dnipro', { phone: '+380 66 119 74 50' }),
  P('Daria Lysenko', 'Дарія Лисенко', 'Kharkiv', { phone: '+380 93 560 28 87' }),
  P('Tetiana Polishchuk', 'Тетяна Поліщук', 'Kyiv', { phone: '+380 68 337 46 21' }),
  P('Zlata Honchar', 'Злата Гончар', 'Kyiv', { phone: '+380 73 884 09 13' }),
  P('Oksana Kravets', 'Оксана Кравець', 'Warsaw', { vip: true, phone: '+48 512 408 337' }),
  P('Viktoriia Savchenko', 'Вікторія Савченко', 'Berlin', { phone: '+49 151 2240 8813' }),
  P('Alina Rudenko', 'Аліна Руденко', 'London', { phone: '+44 7700 900412' }),
  P('Natalia Boyko', 'Наталія Бойко', 'Toronto', { phone: '+1 416 555 0148' }),
  P('Maria Petrenko', 'Марія Петренко', 'New York', { vip: true, phone: '+1 212 555 0176' }),
  P('Charlotte Hughes', '', 'London', { phone: '+44 7700 900835' }),
  P('Camille Laurent', '', 'Paris', { phone: '+33 6 12 34 56 78' }),
  P('Giulia Romano', '', 'Milan', { phone: '+39 347 555 0192' }),
  P('Anna Schneider', '', 'Vienna', { phone: '+43 664 555 0127' }),
  P('Emily Carter', '', 'New York', { phone: '+1 646 555 0133' }),
  P('Hana Novak', '', 'Prague', { phone: '+420 601 555 018' }),
  P('Laila Haddad', '', 'Dubai', { vip: true, phone: '+971 50 555 0164' }),
  P('Ruta Kazlauskaite', '', 'Vilnius', { phone: '+370 612 55 018' }),
];

/* ---------- Orders ---------- */
export const STATUSES = ['new', 'confirmed', 'production', 'ready', 'shipped', 'delivered', 'cancelled'];
export const SIZES = ['XS', 'S', 'M', 'L', 'XL'];

const measurements = () => ({
  height: between(160, 180), bust: between(80, 98), waist: between(60, 78),
  hips: between(86, 104), sleeve: between(56, 63),
});
const NOTES = [
  { en: 'For a wedding on 14 February, please confirm delivery in time.', uk: 'Для весілля 14 лютого, підтвердіть, будь ласка, що встигнете.' },
  { en: 'Could the hem be 3 cm longer?', uk: 'Чи можна зробити поділ на 3 см довшим?' },
  { en: 'Gift: please include a card, no prices inside.', uk: 'Це подарунок: додайте листівку, без цін.' },
  { en: 'I can come to the atelier for a fitting.', uk: 'Можу приїхати на примірку в ательє.' },
  null, null, null, null,
];

function makeOrders() {
  const out = [];
  // Ages in days, newest first, denser in recent weeks.
  const ages = [0, 0, 1, 1, 2, 3, 4, 5, 6, 8, 9, 11, 13, 14, 16, 18, 19, 21, 23, 25, 26, 28,
    31, 33, 36, 38, 41, 44, 47, 50, 53, 57, 60, 64, 68, 71, 75, 79, 83, 87];
  const prodWeight = (p) => (p.tags.includes('unique') ? 1 : p.price > 1800 ? 2 : 4);
  ages.forEach((age, i) => {
    const customer = i < 3 ? CUSTOMERS[[2, 15, 9][i]] : pick(CUSTOMERS);
    const n = R() < 0.82 ? 1 : 2;
    const items = Array.from({ length: n }, () => {
      const p = weighted(PRODUCTS, prodWeight);
      const mtm = R() < 0.32;
      return { productId: p.id, size: mtm ? 'mtm' : pick(SIZES), qty: 1, price: p.price };
    });
    const local = customer.city.c === 'UA';
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
    const shipping = local ? 0 : customer.city.c === 'US' || customer.city.c === 'CA' || customer.city.c === 'AE' ? 60 : 35;
    let status;
    if (age <= 1) status = 'new';
    else if (age <= 4) status = 'confirmed';
    else if (age <= 18) status = 'production';
    else if (age <= 23) status = 'ready';
    else if (age <= 28) status = 'shipped';
    else status = 'delivered';
    if (i === 17 || i === 33) status = 'cancelled';
    const placed = at(age, between(8, 22), between(0, 59));
    const carrier = local ? 'novaposhta' : 'dhl';
    const tracking = ['shipped', 'delivered'].includes(status)
      ? (local ? '2045' + String(between(1e9, 9e9)) : String(between(1e9, 9e9))) : '';
    const hasMtm = items.some((it) => it.size === 'mtm');
    out.push({
      id: '', placed, customerId: customer.id, items, subtotal, shipping, total: subtotal + shipping,
      status, carrier, tracking, payment: status === 'cancelled' ? 'refunded' : 'paid',
      method: pick(['card', 'card', 'card', 'applepay', 'googlepay']),
      measurements: hasMtm ? measurements() : null, note: pick(NOTES),
    });
  });
  out.sort((a, b) => a.placed - b.placed).forEach((o, i) => { o.id = 'IRD-' + (1041 + i); });
  return out.reverse();
}
export const ORDERS = makeOrders();

/* ---------- Visitors ---------- */
export const SOURCES = [
  { key: 'instagram', share: 0.46 }, { key: 'google', share: 0.22 }, { key: 'direct', share: 0.14 },
  { key: 'facebook', share: 0.08 }, { key: 'pinterest', share: 0.05 }, { key: 'youtube', share: 0.03 },
  { key: 'other', share: 0.02 },
];
export const DEVICES = [{ key: 'mobile', share: 0.71 }, { key: 'desktop', share: 0.25 }, { key: 'tablet', share: 0.04 }];
export const PAGES = [
  { path: '/', key: 'home', share: 0.34 }, { path: '/shop', key: 'shop', share: 0.21 },
  { path: '/#c/aw-2022-23', key: 'aw2223', share: 0.12 }, { path: '/shop#p/moonlight-gown', key: 'moonlight', share: 0.07 },
  { path: '/#bespoke', key: 'bespoke', share: 0.06 }, { path: '/#contact', key: 'contact', share: 0.05 },
];

/** Visitors per day for the last 90 days, oldest first. Instagram post days spike. */
export const VISITS_DAILY = (() => {
  const days = [];
  for (let d = 89; d >= 0; d--) {
    const date = TODAY - d * DAY;
    const dow = new Date(date).getDay();
    const trend = 150 + (89 - d) * 1.1;
    const weekly = dow === 0 || dow === 6 ? 1.18 : dow === 1 ? 0.9 : 1;
    const spike = [6, 19, 33, 47, 62, 80].includes(d) ? 2.1 : [5, 18, 32, 46, 61, 79].includes(d) ? 1.45 : 1;
    days.push({ date, visits: Math.round(trend * weekly * spike * (0.88 + R() * 0.24)) });
  }
  return days;
})();

// Each city's share of visits, with a little fixed noise so it isn't too tidy.
const CITY_W = CITIES.map((c) => c.w * (0.85 + R() * 0.3));
const CITY_W_SUM = CITY_W.reduce((a, b) => a + b, 0);

/** Split a visit total across cities by their share (same split every call). */
export function visitsByCity(total) {
  return CITIES.map((c, i) => ({ city: c, visits: Math.max(1, Math.round((total * CITY_W[i]) / CITY_W_SUM)) }))
    .sort((a, b) => b.visits - a.visits);
}

/* ---------- Enquiries (from the contact form) ---------- */
const E = (daysAgo, h, customerId, topic, message, handled = false) =>
  ({ id: 'enq-' + daysAgo + '-' + h, received: at(daysAgo, h, between(0, 59)), customerId, topic, message, handled });
export const ENQUIRIES = [
  E(0, 9, 'olena-kovalenko', 'bespoke', 'Добрий день! Хочу замовити вечірню сукню на благодійний бал у березні, щось у дусі колекції осінь–зима 2022–23. Коли можна прийти на консультацію?'),
  E(0, 8, 'charlotte-hughes', 'wedding', 'Hello, I am getting married in June in Lviv and I would love a dress with your hand embroidery. Do you work with international brides, and how many fittings would I need?'),
  E(1, 18, 'daria-lysenko', 'sizing', 'Підкажіть, будь ласка, який розмір блузи «Золотий сад» обрати, якщо в мене плечі ширші за стегна? Мій зріст 168.'),
  E(1, 11, 'laila-haddad', 'order', 'Could the Moonlight gown be made with long sleeves? I would also need it shipped to Dubai before 20 January.'),
  E(2, 15, 'hana-novak', 'press', 'I am a fashion editor in Prague preparing a feature on Ukrainian designers. Could we borrow two looks for a shoot in February?', true),
  E(4, 10, 'giulia-romano', 'wholesale', 'We run a concept store in Milan and would like to discuss stocking a capsule of your blouses for SS. Do you have a line sheet?'),
  E(5, 13, 'marta-hnatyshyn', 'bespoke', 'Чи шиєте ви сукні для мами нареченої? Хотілося б щось стримане, з вишивкою на рукавах.', true),
  E(8, 16, 'emily-carter', 'order', 'My order arrived and it is perfect. Do you offer alterations if I need the waist taken in a little later?', true),
  E(11, 12, 'ruta-kazlauskaite', 'collab', 'I am a photographer in Vilnius. Would you be interested in a joint editorial shoot for your next lookbook?', true),
];

/* ---------- Appointments at the atelier (this week and next) ---------- */
const monday = (() => { const d = new Date(TODAY); const dow = (d.getDay() + 6) % 7; return TODAY - dow * DAY; })();
export const WEEK_START = monday;
const A = (dayIndex, h, m, dur, type, customerId, video = false) =>
  ({ id: `ap-${dayIndex}-${h}${m}`, start: monday + dayIndex * DAY + (h * 60 + m) * 6e4, dur, type, customerId, video });
export const APPOINTMENTS = [
  A(0, 10, 0, 60, 'consultation', 'tetiana-polishchuk'),
  A(0, 14, 30, 45, 'fitting1', 'kateryna-melnyk'),
  A(1, 11, 0, 30, 'video', 'natalia-boyko', true),
  A(1, 15, 0, 60, 'measurements', 'zlata-honchar'),
  A(2, 10, 30, 45, 'fitting2', 'olena-kovalenko'),
  A(2, 13, 0, 90, 'bridal', 'charlotte-hughes', true),
  A(2, 16, 30, 30, 'collection', 'yuliia-moroz'),
  A(3, 12, 0, 60, 'consultation', 'anastasiia-bondar'),
  A(3, 15, 30, 45, 'fitting1', 'sofiia-tkachenko'),
  A(4, 10, 0, 45, 'fitting2', 'marta-hnatyshyn'),
  A(4, 13, 30, 30, 'video', 'laila-haddad', true),
  A(4, 16, 0, 30, 'collection', 'tetiana-polishchuk'),
  A(5, 11, 0, 90, 'bridal', 'olena-kovalenko'),
  A(7, 10, 0, 60, 'measurements', 'daria-lysenko'),
  A(8, 14, 0, 45, 'fitting1', 'zlata-honchar'),
  A(9, 11, 30, 30, 'video', 'giulia-romano', true),
];

/* ---------- Per-product demo stats ---------- */
export const PRODUCT_STATS = Object.fromEntries(PRODUCTS.map((p) => [p.id, {
  views: between(180, 2400) + (p.tags.includes('redcarpet') ? 900 : 0),
  leadWeeks: p.cat === 'tops' ? between(2, 3) : p.cat === 'coats' ? between(5, 7) : between(4, 6),
}]));
