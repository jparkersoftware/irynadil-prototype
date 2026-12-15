# IRYNA DIL: website

A one-page portfolio site for the Ukrainian designer fashion house IRYNA DIL, on
Firebase Hosting, with a contact form that saves enquiries to Cloud Firestore.

- **Sections:** hero · manifesto · signature techniques · 14 runway collections ·
  6 lookbooks · about/milestones/awards · bespoke · contact · footer
- **Collections** open as a full-screen gallery with a lightbox (keyboard and swipe).
  Each one has a shareable link, e.g. `/#c/aw-2022-23`.
- **English / Ukrainian** switch. All copy is in `public/js/i18n.js`.
- **No build step:** plain HTML, CSS and ES modules.

```
public/
  index.html            page structure
  css/style.css         all styling
  js/data.js            collections, lookbooks, social links, hero image  ← edit to add a season
  js/i18n.js            all text, EN + UA                                 ← edit copy here
  js/main.js            rendering, gallery, lightbox, menu, form
  js/contact.js         saves the form to Firestore
  js/firebase-config.js Firebase web config                               ← paste yours here
firestore.rules         the public can only create enquiries, never read them
```

## Shop (prototype mock-up)

`shop.html` is a design mock-up of an online shop. It has category filters,
sorting, € / $ / ₴ prices, a product view with close-ups and sizes, and a bag
kept in the browser. A tilted **PROTOTYPE / ПРОТОТИП** ribbon runs across the
page, and checkout only shows a "not live yet" notice.

- `js/products.js`: the 20 products. The photos are real IRYNA DIL runway looks,
  but **names, prices and descriptions are placeholders** for Iryna to replace.
- `js/shop.js`: shop behaviour. The currency rates in `RATES` are illustrative.
- `css/shop.css`: shop styling. The ribbon is the `PROTOTYPE tape` block.
- `scripts/contact-sheet.mjs` makes a numbered sheet of a collection's photos,
  which helps when choosing new product images.

A real shop would need a payment provider (e.g. Stripe or a Ukrainian provider
such as LiqPay or WayForPay), stock and order management, and delivery and
returns terms.

## Owner area (prototype mock-up)

`admin.html` (linked as "Owner login" in the footer) is a mock-up of the shop
owner's dashboard. Its sign-in is a demo: the fields are pre-filled and
read-only, and nothing is checked or sent. Everything inside runs on
**fictional demo data** (`js/admin-data.js`, generated from a fixed seed with
dates relative to today), in English and Ukrainian (`js/admin-i18n.js`).

| Page | What it shows |
|---|---|
| Overview | Sales, orders, visitors, conversion, weekly sales chart, what needs attention, a live visitor map, today's appointments |
| Orders | Filter and search, then process each order: confirm → production → ready → shipped (tracking number) → delivered, cancel and refund, email the customer, print a packing slip, export CSV |
| Visitors | World / Europe map of visitors by city with live pulses, visitors per day, countries, cities, traffic sources, devices, top pages, shop funnel |
| Enquiries | Contact-form inbox with replies drafted in the customer's language |
| Calendar | Week view of fittings, measurements and consultations |
| Pieces | Views, orders and making time per piece, with a show/hide switch |
| Customers | Spend, history and measurements on file |
| Settings | What a live build would connect: payments, delivery, Telegram/email alerts, team access, security |

Changes made in the demo are kept in the browser's localStorage only;
Settings → "Reset demo data" clears them. The map uses `d3-geo`,
`topojson-client` and `world-atlas`, loaded from jsDelivr when needed.

A live version would need: real sign-in (e.g. Firebase Authentication with
two-step verification) and Firestore rules that only let the owner read
orders and enquiries; orders written by the payment provider's webhook;
privacy-friendly analytics (e.g. Plausible or Google Analytics 4) for the
visitor figures; and Nova Poshta / DHL integrations for tracking.

## Prototype on GitHub Pages

Every push to `main` publishes `public/` to
https://jparkersoftware.github.io/irynadil-prototype/ via `.github/workflows/pages.yml`.

The prototype differs from the real site in three marked places. Remove them when
going live:
- The yellow banner, **«Прототип вебсайту, розроблений компанією Parker Tech Ltd»**
  ("Prototype website developed by Parker Tech Ltd"): the
  `proto-banner` element and the `has-proto-banner` class in `index.html`, and the
  `PROTOTYPE banner` block at the end of `css/style.css`.
- `<meta name="robots" content="noindex, nofollow">` in `index.html`.
- `og:image` / `og:url`, which point at the GitHub Pages address.

Until a real Firebase config is pasted in, the contact form explains that it's a
prototype and sends nothing. On localhost it uses the emulator.

## Run locally

Needs Node and Java (for the Firestore emulator).

```powershell
firebase emulators:start --only hosting,firestore --project demo-irynadil
```

Open http://localhost:5000. Form submissions go to the local emulator. You can see
them at http://localhost:4000/firestore.

## Go live

1. In the [Firebase console](https://console.firebase.google.com), create a project,
   e.g. `iryna-dil`.
2. **Build → Firestore Database → Create database.** Production mode, region
   `europe-west` (or `eur3`).
3. **Project settings → General → Your apps → Web app (</>)**. Register it, then copy
   the `firebaseConfig` values into `public/js/firebase-config.js`.
4. Put the project id in `.firebaserc` in place of `demo-irynadil`.
5. Deploy:

   ```powershell
   firebase login
   ```
   ```powershell
   firebase deploy --only hosting,firestore
   ```

6. Optional: **Hosting → Add custom domain** to point `irynadil.com` at the new site.

## Reading enquiries

Firebase console → Firestore → `enquiries`. Each one has name, email, phone, topic,
message, the language it was sent in, and a timestamp.

To have each enquiry **emailed** to the atelier, install the
[Trigger Email](https://extensions.dev/extensions/firebase/firestore-send-email)
extension. It needs an SMTP account, and it requires the Blaze (pay-as-you-go) plan.
A small Cloud Function would then copy each new `enquiries` document into the
extension's `mail` collection.

## Photos

All 571 photos were copied from the old WordPress site, so the new site does not
depend on it.

- `originals/`: the full-size originals, about 300 MB, one folder per collection.
  This folder is **not** deployed. Keep it as the archive.
- `public/img/<collection>/NN.webp`: up to 1800px, used in the full-screen viewer.
- `public/img/<collection>/NN-s.webp`: 640px, used in the grids.
- `public/img/hero.webp`, `hero-m.webp`, and `og.jpg` (the social-share preview).
- `scripts/image-manifest.json` records the original URL of every photo.

To regenerate (for example at a different quality), delete `public/img` and run:

```powershell
cd scripts; npm install; npm run images
```

Originals already on disk aren't downloaded again.

**Adding a new season:** save the photos as `public/img/<id>/01.webp`, `01-s.webp`,
`02.webp`, … (any image editor or sharp can export WebP). Then add one line at the top
of `COLLECTIONS` in `public/js/data.js`, plus an optional description in
`public/js/i18n.js` (`desc.<id>`, in EN and UA).

`og:image` in `index.html` points at `https://irynadil.com/img/og.jpg`, so
link previews work once the domain points at Firebase. On a different domain,
update that URL.
