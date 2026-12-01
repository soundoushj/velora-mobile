# Backend changes (documented separately, as required)

The supplied Velora backend has **no public way for a customer to look at an order**: `GET /api/orders` and
`GET /api/orders/:id` are administrator-only (JWT), and `POST /api/orders` only *creates* orders. The mobile app needs
order tracking, so **one endpoint was added**. Nothing else in the backend was changed, and **your original
`backend/` folder was not touched**: the change ships as a patch you choose to apply.

| | |
|---|---|
| Added | `POST /api/orders/track` |
| New setting | `TRACK_RATE_LIMIT_MAX` (optional, default `10`) |
| Changed business rules | **None** (prices, delivery fee, free-delivery threshold, COD, stock, idempotency are untouched) |
| Changed existing endpoints | **None** |
| New dependencies | **None** |

## How to apply it

**The backend must be updated AND RESTARTED, and it must be the backend the app points to** (`EXPO_PUBLIC_API_URL`). If the
app talks to a deployed server (Render, Railway, ...), that deployment must be redeployed with this change. The app now tells
the customer when the server it talks to has no tracking endpoint ("Order tracking is not available on this server yet").

From the root of your Velora repository (the folder that contains `backend/` and `frontend/`):

| Your backend is… | Apply |
|---|---|
| the original one (never patched) | `backend-patch/velora-order-tracking.patch` |
| already patched with the first version (app 1.0.0) | `backend-patch/velora-order-tracking-update-from-v1.patch` (2 files) |

```bash
git apply path/to/velora-mobile/backend-patch/velora-order-tracking.patch
# or, without git:
patch -p1 < path/to/velora-mobile/backend-patch/velora-order-tracking.patch
```

If you cannot use a patch tool, copy the six files from `backend-patch/files/backend/` over the ones in your `backend/`
(five modified files and one new test file; they are always the **current** version). Then restart the backend and check:

```bash
curl -i -X POST http://localhost:5000/api/orders/track -H "Content-Type: application/json" -d "{\"orderNumber\":\"VEL-000000-AAAAAA\",\"phone\":\"0550123456\"}"
# patched    -> HTTP 404  {"success":false,"code":"ORDER_NOT_FOUND","message":"We could not find an order matching those details."}
# NOT patched-> HTTP 404  {"success":false,"message":"Route not found."}      <- note: no "code"
```

### What changed in version 2 (app 1.0.1)

1. **Phone matching is tolerant of how the phone was *stored*.** Orders reach the database in several ways (website, mobile app, older
   versions, manual edits), so a stored phone is not always `0XXXXXXXXX`. Both numbers are now reduced to the subscriber number
   (`0739652583`, `+213 739 65 25 83`, `00213739652583`, `213739652583`, `+213 (0) 739…` and `739652583` all become `739652583`).
   The *whole* number must still be identical, so a different line never matches.
2. **The "not found" answer carries `"code": "ORDER_NOT_FOUND"`.** That lets the app tell "no such order" apart from "this server has no
   tracking route" (a plain `404 Route not found.`).

## The endpoint

`POST /api/orders/track`  (public, rate limited)

```json
{ "orderNumber": "VEL-261105-K7P2QX", "phone": "0550 12 34 56" }
```

* **200** → `{ "success": true, "data": { orderNumber, status, paymentMethod, paymentStatus, customer: { fullName, city }, items, subtotal, deliveryFee, total, createdAt, updatedAt } }`
* **400** → malformed order number or phone number (validation, same format as checkout)
* **404** → `We could not find an order matching those details.` (see below)
* **429** → too many attempts

### Why it is safe

1. **Two secrets are required.** The caller must know the order number *and* the phone number that was entered at checkout. The order number alone (which is on the confirmation screen and could be shared) shows nothing.
2. **No enumeration.** An unknown order number and a wrong phone number return the *same* 404 with the *same* message, and the phone comparison is always performed (even when no order exists), so neither the answer nor its timing reveals which order numbers exist.
3. **Constant-time comparison.** Phones are reduced to the subscriber number (see "version 2" above) and compared with `crypto.timingSafeEqual` on SHA-256 digests. An order with no stored phone can never be matched.
4. **Brute force is throttled.** A dedicated limiter allows 10 attempts per 15 minutes per IP (`TRACK_RATE_LIMIT_MAX`), on top of the global API limiter. Order numbers also contain a random 6-character part (32⁶ ≈ 10⁹ possibilities).
5. **Minimal output.** It returns the same "public view" `POST /api/orders` already returns, plus `updatedAt`. It **never** returns the phone number, the street address, internal ids or the idempotency key. The response is sent with `Cache-Control: no-store`.
6. **POST, not GET**, so the phone number never ends up in URLs, proxies or access logs.
7. **Input hardening.** `orderNumber` and `phone` must be strings (objects such as `{"$ne": null}` are rejected with 400); the global `mongoSanitize` middleware still applies.
8. **No listing, no admin access.** There is still no public endpoint that lists orders, and `GET /api/orders`, `GET /api/orders/:id` and `PATCH /api/orders/:id/status` remain administrator-only (tests confirm they still answer 401 without a token).

### Files changed

| File | Change |
|---|---|
| `backend/routes/orderRoutes.js` | registers `POST /track` |
| `backend/controllers/orderController.js` | `track` controller |
| `backend/middleware/orderValidators.js` | `trackOrderRules` |
| `backend/middleware/rateLimiters.js` | `trackLimiter` |
| `backend/config/index.js` | `rateLimit.trackMax` (`TRACK_RATE_LIMIT_MAX`) |
| `backend/tests/track.test.js` | 14 new tests (new file) |

### Tests

With the patch applied and a MongoDB test database:

```bash
cd backend
# Windows (cmd):   set TEST_MONGODB_URI=mongodb://127.0.0.1:27017/velora_test
# macOS / Linux:   export TEST_MONGODB_URI=mongodb://127.0.0.1:27017/velora_test
npm test
```

Result when this was prepared: **78 tests, 78 passing** (the original 64 plus the 14 new ones). The database name must contain
"test" because the suite empties it. The patch was also verified to apply cleanly to a pristine copy of the supplied backend.

### Optional: other things I deliberately did NOT change

* **CORS** – native apps do not send an `Origin` header, so no change is needed. (Only the web build of this project, which is not part of the deliverable, would need its origin in `CORS_ORIGINS`.)
* **Product images** – the API returns relative paths (`/assets/perfumes/<slug>.jpg`) that belong to the website. The app bundles the same photos instead of changing the API.
* **Delivery rules** – the API does not expose them. The app mirrors them (display only) via `.env` and always shows the backend's numbers on the confirmation screen.
