# Changelog

## 1.0.1 — order tracking fix + new collection cards

### 1. Order tracking ("We could not find an order matching those details")

**What caused it.** Two separate defects, both reproduced before fixing:

1. **The app hid a missing endpoint behind the wrong message (root cause of the report).** Order tracking needs the `POST /api/orders/track`
   endpoint that ships in `backend-patch/`. A backend without it answers `404 {"message":"Route not found."}`. The app turned **every**
   404 into *"We could not find an order matching those details"*, so a perfectly correct order number and phone looked like a wrong
   one. Reproduced by running the original, unpatched backend: the same real order returns `404 Route not found.` there and `200` on the
   patched backend. The app now distinguishes the two cases (the real "no such order" answer carries `code: "ORDER_NOT_FOUND"`;
   a 404 without it means "tracking unavailable on this server") and shows an accurate message plus the server it used.
2. **The backend's phone comparison was too strict about how the phone had been *stored*.** Stored values such as `213739652583`,
   `739652583` or `+213 (0) 739 65 25 83` (possible when orders come from older versions or manual edits) never matched `0739652583`.
   Matching now reduces both sides to the subscriber number; the whole number must still be identical.

I could not see your server or database, so I cannot tell which of the two (or a mismatch between the server the app points to and the one
that holds the order) applied to *your* order. The new messages tell you: *"not available on this server yet"* → patch/restart that backend;
*"could not find… Searched on <host>"* → check that host is the one with the order.

**Files modified (app)**

| File | Change |
|---|---|
| `src/services/api.ts` | `ApiError.code`; `trackOrder` separates `ORDER_NOT_FOUND` from `TRACKING_UNAVAILABLE` |
| `src/app/track-order.tsx` | accurate messages per case, shows the server host |
| `tests/tracking.test.ts` (new), `tests/legacy-backend.test.ts` (new), `tests/api.integration.test.ts` | 6 + 1 new tests; integration asserts the `code` |
| `package.json` | test scripts (`test`, `test:legacy`), version |

**Files modified (backend — delivered as a patch, never applied by me to your project)**

| File | Change |
|---|---|
| `backend/controllers/orderController.js` | tolerant subscriber-number comparison; 404 carries `code: "ORDER_NOT_FOUND"` |
| `backend/tests/track.test.js` | 14 tests (was 11): stored-format matrix, different-number rejection, no-phone order |

The admin dashboard was **not** modified.

### 2. Collection cards on the Home screen

Redesigned from scratch: tall editorial cards, each with the collection's signature bottle (real catalogue photo) in an **arched window**
with a fine gold frame, an eyebrow line, a serif title with an italic accent, the fragrance count and a circular call-to-action.
Three palettes inside the Velora identity: blush rose (For Her), deep burgundy with gold (For Him), champagne (Unisex).
All playing-card elements are gone: the corner "A"s, the ♥ ♠ ♦ symbols, the "Choose your deck" heading, and the "ace of hearts/spades/diamonds"
captions on the collection screens.

| File | Change |
|---|---|
| `src/components/CollectionCard.tsx` | **new** card component |
| `src/app/(tabs)/index.tsx` | uses it; section heading; card list snapping; the floating top bar now gets a solid background once you scroll past the hero (content used to slide under bare icons) |
| `src/app/collection/[gender].tsx` | three eyebrow captions reworded (no playing-card wording) |

### Version

`app.config.ts`: `version 1.0.1`, Android `versionCode 2` (so the new APK installs over the old one). `package.json`/lock: `1.0.1`.
**You must rebuild the APK** (see README §6): the changes are in the app's JavaScript and UI, which are compiled into the APK.
