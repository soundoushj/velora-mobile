# Velora — mobile app

A genuine **React Native** application (Expo SDK 58, TypeScript, Expo Router) for the Velora perfume store.
It is *not* a WebView and *not* a responsive website: every screen is native UI, and it talks to your **existing Velora
Express backend** over its REST API.

> University WAMD project. Velora is a fictional concept brand; no payments are taken (cash on delivery only).

**Before you demo it, read [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md).** The logic, the API integration and the screens were
tested against a real backend, but **I could not run it on an Android emulator or phone** — please do that first (section 5).

---

## 1. What is in the app

| Area | Screens / features |
|---|---|
| Brand | Animated splash · Home (parallax hero, "Shop by collection" arched-window cards, featured, bestsellers, philosophy) · Our Story with customer-service info |
| Browsing | Explore (all 26 perfumes) · **For Her / For Him / Unisex** collections · family chips · filter & sort sheet |
| Search | Instant search over name, brand, notes, family · filters (family, collection, price range, bestsellers, in stock) · sort |
| Product | Large photography · price · stock status · "smells like" · top/heart/base notes · details · quantity · related perfumes |
| Favorites | Persisted on the phone (AsyncStorage) |
| Bag | Persisted · quantity stepper capped by stock and the backend limit (10) · free-delivery progress bar · totals |
| Checkout | **Guest checkout** (no account) · Algerian phone validation · cash on delivery · duplicate-order protection |
| Confirmation | Animated success · order number (copy) · server-calculated totals |
| Tracking | Order number + phone → status timeline (needs the small backend addition, see §3) |
| Navigation | Bottom tabs **Home · Explore · Favorites · Bag** (animated active state, live bag-count badge) + stack screens |
| States | Skeleton loading, empty, error + retry, offline banner with the saved catalogue, success |

Bottom tabs are *Home, Explore, Favorites, Bag*. Search, Track, Our Story, the product page and the checkout are stack screens.

## 2. How it fits the existing system

* **Reuses your backend unchanged** for catalogue and checkout: `GET /api/health`, `GET /api/products`, `GET /api/products/:id`, `POST /api/orders`.
* **Product ids** are the original catalogue ids (the API's `slug`, e.g. `dior-sauvage`) everywhere: routes, favorites, bag and orders.
* **Images.** The API stores relative paths (`/assets/perfumes/<slug>.jpg`) that belong to the *website*, not to Express. The app therefore **bundles the same 26 original photos** (and the brand images), so there are never broken images and no website is needed to run it. If an administrator later changes an image or adds a perfume, the app downloads it from `EXPO_PUBLIC_ASSET_BASE_URL + imageUrl`; if that is not available it shows the Velora monogram, never a random photo.
* **The server is the authority for money.** The app only sends `customer`, `items: [{ productId, quantity }]` and an `idempotencyKey`. The backend recomputes prices, fee, totals and stock; the confirmation screen displays *its* numbers. (Verified: a request with tampered prices is ignored.)
* **Business rules preserved:** DZD, 600 DZD delivery, free from 20 000 DZD, cash on delivery, max 10 per perfume, Algerian phone formats (`05/06/07…`, `+213…`, `00213…`).
  The API does not expose the delivery rules, so the bag shows an *estimate* from `EXPO_PUBLIC_DELIVERY_FEE` / `EXPO_PUBLIC_FREE_DELIVERY_THRESHOLD` (defaults 600 / 20 000 = your backend defaults). Keep them equal to your backend `.env`.
* **Duplicate protection:** one `idempotencyKey` per checkout, stored on the phone with a fingerprint of the bag. A retry after a timeout — or after the app was killed mid-request — re-sends the *same* key, so the backend returns the original order instead of creating a second one. The Confirm button also locks while a request is running.
* **Search/filters.** The whole catalogue (26 items) is fetched once (kept for offline use) and filtered on the phone, exactly like the website, so search is instant and does not use up the backend's 100-requests-per-15-minutes limit. `src/services/api.ts` supports every server-side filter (`search, gender, family, category, bestseller, featured, minPrice, maxPrice, sort, page, limit`) and they are covered by the integration tests.

## 3. Order tracking — the one backend change

Your backend had no public way to read an order (the GET order routes are admin-only). I added **one** endpoint,
`POST /api/orders/track`, which requires the **order number and the phone number used at checkout**, answers identically for
"unknown order" and "wrong phone", is rate-limited, and never returns phone or address. It ships as a **patch** in
[`backend-patch/`](backend-patch) — your original `backend/` was not modified. Full details, security reasoning and how to apply it:
[`docs/BACKEND-CHANGES.md`](docs/BACKEND-CHANGES.md).

Without the patch the whole app works **except** the tracking screen, which then says *"Order tracking is not available on this server yet"* together with the server address it tried. The backend that the app points to must be patched **and restarted** (or redeployed).

## 4. Install on Windows

You need: **Node.js 20 LTS or newer** (https://nodejs.org), **Git**, and for the emulator **Android Studio**.

### 4.1 Start the backend (the app needs it)

```bat
cd path\to\velora-main
git apply path\to\velora-mobile\backend-patch\velora-order-tracking.patch   :: optional but needed for tracking
cd backend
npm install
                              :: create backend\.env as described in SETUP-CHECKLIST.md (section B-C): MONGODB_URI, JWT_SECRET, ...
                              :: (the supplied zip contains no backend\.env.example, only frontend\.env.example)
npm run seed                  :: loads the 26 perfumes
npm start                     :: http://localhost:5000/api/health must answer {"success":true,...}
```

### 4.2 Install the app

```bat
cd path\to\velora-mobile
npm install
copy .env.example .env
```

Edit `.env` and set `EXPO_PUBLIC_API_URL` (section 5 explains which value). Then:

```bat
npx expo start
```

Useful: `npm run typecheck`, `npm run lint`, `npm test` (unit tests), `npm run start:clear` (clears the Metro cache after changing `.env`).

> After changing `.env` always restart with `npm run start:clear`.

## 5. Run it on Android

### 5.1 Android emulator

1. Install **Android Studio** → *More actions → Virtual Device Manager → Create device* (e.g. Pixel 8, a recent API level with Google Play) and start it.
2. In `.env`: `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api` (`10.0.2.2` is your PC as seen from the emulator).
3. With the backend running, in the app folder: `npm run android` (or `npx expo start`, then press **a**). Expo installs Expo Go in the emulator and opens Velora.

### 5.2 Physical Android phone (Expo Go)

1. Install **Expo Go** from Google Play. Phone and PC must be on the **same Wi-Fi**.
2. Find your PC's address: `ipconfig` → *IPv4 Address* (for example `192.168.1.25`).
3. In `.env`: `EXPO_PUBLIC_API_URL=http://192.168.1.25:5000/api`.
4. **Allow the backend through Windows Firewall** (first time Windows asks: *allow Node.js on Private networks*), or run once in an administrator terminal:
   `netsh advfirewall firewall add rule name="Velora API" dir=in action=allow protocol=TCP localport=5000`
5. Check from the phone's browser that `http://192.168.1.25:5000/api/health` answers. If not, it is the firewall or a different network (university Wi-Fi often isolates devices — use a phone hotspot).
6. `npx expo start`, scan the QR code with Expo Go.

If the phone cannot reach your PC at all, deploy the backend (any host with HTTPS) and use `https://your-backend/api`.

## 6. Build an APK with EAS Build

An APK installs directly on any Android phone (no Expo Go).

```bat
npm install -g eas-cli
eas login                      :: free Expo account
eas build:configure            :: first time only: creates/links the EAS project
```

1. Open `eas.json` and replace `https://REPLACE-WITH-YOUR-DEPLOYED-BACKEND/api` in the **preview** profile with your backend address. `.env` is *not* uploaded to EAS, so the API URL must be set here (or with `eas env:create`).
2. Build: `eas build --platform android --profile preview`
3. When it finishes EAS prints a download link and a QR code for the `.apk`. Copy it to the phone and install (allow "install unknown apps").

**HTTP vs HTTPS:** Android blocks plain `http://` in installed apps. `app.config.ts` enables cleartext traffic *only if* the API URL starts with `http://`, so an APK pointing at a LAN address (`http://192.168.x.x:5000/api`) works for a demo, but a deployed **https** backend is the right choice for anything you hand to other people.

## 7. Configuration (`.env`)

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | Backend base URL, ending in `/api` |
| `EXPO_PUBLIC_ASSET_BASE_URL` | Optional: website address for images that are not bundled |
| `EXPO_PUBLIC_DELIVERY_FEE`, `EXPO_PUBLIC_FREE_DELIVERY_THRESHOLD` | Display-only estimate in the bag (defaults 600 / 20000) |

Only public values belong here: Expo copies every `EXPO_PUBLIC_*` variable into the app, so anyone can read them from the APK.

## 8. Security notes

* No secrets in the app: no JWT secret, database string or administrator credentials anywhere. The API URL comes from environment variables.
* Customer and administrator worlds are separate: the app has no login, never holds a token and never calls an admin route (tests confirm `GET /orders`, `GET /orders/:id` and the admin API answer 401 to the app).
* Inputs are validated on the phone (same rules as the backend) *and* by the backend; a rejected field is shown under its input.
* Network failures, timeouts (15 s), 4xx/5xx and rate limits (429) all have readable messages. An order request whose outcome is unknown is never silently retried with a new key.
* The phone number and address are never stored on the device; only order *numbers* are remembered (for tracking shortcuts).
* No second database is used. AsyncStorage only holds favorites, the bag, a copy of the catalogue and the pending checkout key.

## 9. Project structure

```
velora-mobile/
├─ app.config.ts, eas.json, tsconfig.json, .env.example, eslint.config.js
├─ assets/            perfumes/ (26 original photos), brand/, icon + splash
├─ scripts/           generate-image-map.mjs   (run "npm run gen:images" after adding a photo)
├─ src/
│  ├─ app/            Expo Router screens: index (splash), (tabs)/{index,explore,favorites,bag},
│  │                  collection/[gender], search, product/[id], checkout, order-confirmation, track-order, our-story
│  ├─ components/     Button, Text, ProductCard, FilterSheet, CollectionBrowser, States, Toast, ...
│  ├─ context/        ShopContext  (catalogue, favorites, bag, persistence, toast)
│  ├─ services/       api.ts (REST client), storage.ts, checkoutKey.ts, recentOrders.ts
│  ├─ utils/          phone, validation, pricing, search, productImage, format (pure, unit-tested)
│  ├─ constants/      theme.ts (Velora design tokens), config.ts
│  └─ data/           perfumeImages.ts (generated)
├─ tests/             logic.test.ts, api.integration.test.ts
├─ backend-patch/     velora-order-tracking.patch, ...-update-from-v1.patch + the six changed files
└─ docs/              CHANGELOG.md, BACKEND-CHANGES.md, TEST-REPORT.md, qa/ (browser-test scripts)
```

Design tokens (colours, Cormorant Garamond / Inter / Pinyon Script, sparkle wordmark) come from the website's stylesheet, so the app and the site look like one brand.

## 10. Tests

```bat
npm run typecheck
npm run lint
npm test                                                     :: 28 unit tests, no server needed
set VELORA_TEST_API_URL=http://localhost:5000/api
npm run test:integration                                     :: 18 tests against YOUR running, seeded backend (creates a few orders)
set VELORA_LEGACY_API_URL=http://localhost:5001/api          :: optional: a backend WITHOUT the tracking update
npm run test:legacy
```

Run the integration tests only against a development database. Results and limits of testing: [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md).

## 11. Troubleshooting

| Symptom | Fix |
|---|---|
| "No connection" on the first screen | Backend not running, wrong `EXPO_PUBLIC_API_URL`, or Windows Firewall. Open `<API URL>/health` in the phone's browser. Restart Expo with `npm run start:clear` after editing `.env`. |
| Works on the emulator, not on the phone | Emulator needs `10.0.2.2`, a phone needs your PC's LAN IP. |
| "Too many requests" | Backend rate limits (orders: 10 / 15 min / IP; tracking: 10 / 15 min / IP). Wait, or raise `ORDER_RATE_LIMIT_MAX` / `TRACK_RATE_LIMIT_MAX` in the backend `.env` while developing. |
| Tracking says "Order tracking is not available on this server yet" | The backend the app talks to has no tracking endpoint: apply `backend-patch/` to **that** backend and restart/redeploy it. The message shows which server the app used. |
| Tracking says "could not find an order" for an order you can see in the dashboard | The message names the server it searched ("Searched on …"): if that is not the server (and database) that holds the order, fix `EXPO_PUBLIC_API_URL`. Otherwise check the order number and that the phone is the one entered at checkout. |
| Photos missing for a perfume you added | Add `assets/perfumes/<slug>.jpg`, run `npm run gen:images`, or set `EXPO_PUBLIC_ASSET_BASE_URL`. |
| `npm install` ERESOLVE error | The project pins `react-dom` to the version Expo SDK 58 needs; use the supplied `package.json` and a recent npm. |
| Expo Go says the project is incompatible | Update Expo Go from Google Play (the project uses SDK 58). |
