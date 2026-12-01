# Velora Mobile

A native Android mobile application for **Velora**, a perfume e-commerce project developed with React Native, Expo SDK 58, TypeScript, and Expo Router.

The application connects to the existing Velora Express REST API. It is a native React Native app, not a WebView.

## Installation

**Android APK:** [Download and install Velora] https://expo.dev/accounts/hadjsoundous/projects/velora-mobile/builds/76fb93da-392d-4f98-9d61-e31b2c81f20e

1. Open the link on an Android phone.
2. Download the APK.
3. If Android requests permission, allow installation from that source.
4. Install and launch **Velora**.

> The APK is distributed through Expo EAS internal distribution. Replace the placeholder above with the installation/download URL from the completed EAS build page.

## Project information

- **Application:** Velora
- **Android package:** `com.velora.mobile`
- **App version:** `1.0.1` (version code `2`)
- **Framework:** React Native with Expo SDK 58
- **Language:** TypeScript
- **Navigation:** Expo Router
- **Backend:** Velora Express API
- **Database:** Existing backend database (the mobile app does not create a separate database)
- **Currency:** Algerian dinar (DZD)
- **Checkout:** Guest checkout with cash on delivery

## Main features

- Home screen and perfume catalogue
- Explore, For Her, For Him, and Unisex collections
- Product details, descriptions, prices, stock status, and fragrance notes
- Search, filtering, and sorting
- Favorites saved on the device
- Shopping bag with quantity controls and delivery estimate
- Guest checkout with Algerian phone-number validation
- Order confirmation
- Order tracking using the order number and checkout phone number
- Loading, empty, error, retry, and offline states

The app includes the current perfume and brand images in its assets. It can use the deployed website as a fallback source for additional product images.

## Live services

- **Website:** https://velora-perfume-woad.vercel.app
- **Backend API:** https://velora-backend-kuhk.onrender.com/api
- **Backend health check:** https://velora-backend-kuhk.onrender.com/api/health

The mobile app uses the deployed backend. Public configuration values are supplied through the EAS `preview` build profile.

## Run locally

### Requirements

- Node.js 20 LTS or newer
- npm
- Git
- Expo tooling
- Android device with Expo Go, or Android Studio emulator

### Setup

```bash
git clone <YOUR-CLASSROOM-REPOSITORY-URL>
cd velora-mobile
npm install
```

Create a local environment file from the example:

**Windows PowerShell**
```powershell
Copy-Item .env.example .env
```

Set the API URL in `.env`:

```env
EXPO_PUBLIC_API_URL=https://velora-backend-kuhk.onrender.com/api
EXPO_PUBLIC_ASSET_BASE_URL=https://velora-perfume-woad.vercel.app
EXPO_PUBLIC_DELIVERY_FEE=600
EXPO_PUBLIC_FREE_DELIVERY_THRESHOLD=20000
```

Start the Expo development server:

```bash
npx expo start
```

Scan the QR code with Expo Go on an Android phone, or launch an Android emulator and press `a` in the Expo terminal.

## Build an Android APK

The project uses Expo Application Services (EAS) for cloud builds.

```bash
npm install
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

The `preview` profile creates an installable APK. EAS provides an installation QR code and a download link when the build completes.

## Useful scripts

```bash
npm run typecheck
npm run lint
npm test
npm run doctor
```

## Backend note

The catalogue and checkout use the existing Velora backend. The order-tracking screen additionally requires the tracking endpoint described in `docs/BACKEND-CHANGES.md`; the corresponding backend patch is provided in `backend-patch/`.

A successful backend health check confirms that the API is reachable, but does not by itself confirm that the order-tracking endpoint has been deployed.

## Security

- Do not commit `.env` or backend secrets.
- Only public `EXPO_PUBLIC_*` configuration belongs in the mobile app; values embedded in an APK can be inspected.
- Database credentials, JWT secrets, and administrator passwords must remain on the backend.
- The mobile app uses guest checkout and does not store customer phone numbers or addresses on the device.

## Repository structure

```text
velora-mobile/
├── assets/          # App icon, brand images, and perfume images
├── src/
│   ├── app/         # Expo Router screens
│   ├── components/  # Reusable UI components
│   ├── context/     # Shopping state and persistence
│   ├── services/    # Backend API and local storage
│   ├── constants/   # Theme and configuration
│   └── utils/       # Validation, pricing, search, and helpers
├── tests/           # Unit and integration tests
├── docs/            # Test report and backend change notes
├── backend-patch/   # Optional backend order-tracking patch
├── app.config.ts
├── eas.json
└── package.json
```

## Academic project

Developed as a university WAMD project. Velora is a perfume-store concept; payments are not processed in the app. Orders use cash on delivery.
