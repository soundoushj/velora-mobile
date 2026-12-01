# Test report

Prepared while building the app. **Read the last section: it lists what was NOT tested.**

## Environment used

* Node 22, Expo SDK 58 (React Native 0.88, React 19.3, TypeScript 6)
* Velora backend (supplied source **+ the tracking patch**) on `localhost:5000`
* MongoDB 7.0, seeded with the original `catalogue.json` (26 perfumes)
* Firefox (headless) for the react-native-web renders

## Results

| # | Check | How | Result |
|---|---|---|---|
| 1 | Backend: original suite still passes with the patch applied | `npm test` in `backend/` | **64 / 64** (before the patch) |
| 2 | Backend: new tracking tests + full suite | `npm test` | **75 / 75** |
| 3 | Patch applies cleanly to a pristine copy of the supplied backend and reproduces the tested files byte for byte | `patch -p1` + `diff -r` | pass |
| 4 | App logic unit tests (phone rules, validation, DZD formatting, delivery fee, totals, quantity caps, search, filters, sorting, image resolution, query-string building, checkout fingerprint) | `npm test` | **22 / 22** |
| 5 | App API client against the live backend: health, all 26 products in original order, collections 10/10/6, every server-side filter (family, bestseller, featured, price range, search, sort, pagination), product by slug and by Mongo id, 404/400 handling | `npm run test:integration` | see 5–11: **18 / 18 in total** |
| 6 | Every product has a bundled photo and `imageUrl` follows `/assets/perfumes/<slug>.jpg` | integration test | pass (26 / 26) |
| 7 | Order creation: server computes totals (16 500 → fee 600 → 17 100; 20 500 → free), tampered client prices ignored | integration test | pass |
| 8 | Duplicate protection: same `idempotencyKey` sent 5× (4 in parallel) → one order, `duplicate: true`, stock decreased once | integration test | pass |
| 9 | Per-field validation errors (400), quantity > 10, bad key, empty bag, unknown product, stock exceeded (409) | integration test | pass |
| 10 | Tracking: correct phone in 3 formats, wrong phone = unknown order (same 404), malformed input (400) | integration test | pass |
| 11 | Admin endpoints are closed to the app (`GET /orders`, `GET /orders/:id`, `/admin/users` → 401) | integration test | pass |
| 12 | Type check | `npx tsc --noEmit` | 0 errors |
| 13 | Lint | `npx expo lint` | 0 problems |
| 14 | Android production bundle compiles (Metro → Hermes bytecode, 9 font files, 26 + brand images) | `npx expo export --platform android` | pass |
| 15 | `expo-doctor` | `npx expo-doctor` | 18 / 20 checks; the 2 that failed need internet access to `exp.host` / the React Native Directory, which the test machine did not have |

### Browser flows (react-native-web render of the same source, real backend)

Main flow – **15 / 15 steps passed**: splash → home with real catalogue · For Her collection (10) · search ("sauvage" → 1 result, nonsense → empty state, notes) ·
filter sheet · product details (price, stock, notes) · add 2 to bag · favorite · **favorites and bag survive a full page reload** ·
bag quantity change and free-delivery rule (≥ 20 000 DZD) · checkout validation (empty form, invalid phone, nothing sent) ·
**triple-click on "Confirm order" → exactly one order in MongoDB, stock down by one, phone stored normalised** · bag emptied ·
tracking (wrong phone → generic error; correct phone in another format → status) · local rejection of a malformed order number · Our Story.

Failure flow – **5 / 5 steps passed**: server down on first launch (friendly "No connection" + Try again) · server back → Try again works ·
server down but saved copy exists (offline banner, catalogue still browsable) · **checkout interrupted by the server going away (warning shown) → retry after it returns → exactly one order**.

These runs found and fixed three real defects: nested text inheriting the wrong font size, buttons not filling their row,
and a race that showed an error instead of the saved catalogue when the server was down at launch.

## What was NOT tested – please do this before presenting

* **No Android emulator or physical Android phone was available.** The app has *not* been run on Android. The Android bundle compiles, and the same code rendered correctly through react-native-web, but native behaviour (keyboard handling, hardware back button, Hermes runtime, fonts on device, haptics, safe-area insets, gesture navigation) is **unverified**.
* **Expo Go / `npx expo start` on a device was not run.** The QR-code flow in the README is the standard Expo procedure, not something I executed.
* **EAS Build / APK generation was not run** (needs your Expo account). `eas.json` and `app.config.ts` are prepared and the instructions are in the README, but no APK was produced.
* **Layout on small / large phones and in dark mode** was only checked at 390 × 844 in a browser. The app is light-theme only (`userInterfaceStyle: "light"`).
* **Accessibility** labels, roles and live regions are set throughout, but TalkBack was not used.
* **Real performance** (scrolling, animation smoothness on low-end devices) was not measured.
* Tests ran against a **local, freshly seeded** database, not against your deployed backend.

---

## Update 1.0.1 (order tracking fix + collection cards)

| Check | How | Result |
|---|---|---|
| Reproduced the report: same real order → `404 Route not found.` on the **unpatched** backend, `200` on the patched one | curl against both servers | confirmed |
| Backend suite incl. new stored-format tests | `npm test` in `backend/` | **78 / 78** (64 original + 14 tracking) |
| 9 orders inserted straight into MongoDB with the phone stored as `0739652583`, `+213739652583`, `213739652583`, `00213739652583`, `07 39 65 25 83`, `0739-65-25-83`, ` 0739652583 `, `739652583`, `+213 (0) 739 65 25 83` (one with order number `VEL-261130-53PCNG`) | probe script, before and after the fix | before: 3 failed · after: **9 / 9** |
| A different number (last digit changed, other operator prefix) never matches | backend tests | pass |
| App unit tests, including the 404 handling of `trackOrder` (stubbed `fetch`) | `npm test` | **28 / 28** |
| App against the live patched backend | `npm run test:integration` | **18 / 18** |
| App against the **unpatched** backend reports "tracking unavailable" | `npm run test:legacy` + browser | pass |
| Tracking through the UI with real orders: exact order+phone from the report, lowercase number, other phone formats, differently stored phones, wrong phone, unknown order | browser (react-native-web render) | 6 / 6 (+ the earlier checkout→track flow) |
| New cards: render with real catalogue data, tapping opens the right collection, no ♥ ♠ ♦ / "A" / "deck" / "ace of" left in the screen text | browser | pass |
| Regression: full browser suites (browse, search, filters, favorites, bag, checkout incl. triple-click, persistence, tracking, failure scenarios) | browser | **15 / 15** and **5 / 5** |
| `tsc --noEmit`, `expo lint` | | 0 errors, 0 problems |

The "NOT tested" list above still applies in full: no Android emulator or device was available, so the new cards and the tracking screen were
verified in a react-native-web render, not on Android.
