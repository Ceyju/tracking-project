# MK/GEO Field Mobile

React Native companion app for approved field managers. The app shares the web console's visual language and connects to Laravel through `/api/v2/mobile`.

## What is included

- Registration with administrator approval as the only activation gate
- Secure access/refresh tokens stored in the device keychain or Android Keystore
- Clock-in/out and visible background location tracking while on shift
- Strictly ordered delivery and interview queue
- Timed client visits and configurable interview forms
- Recipient name and touch signature
- Camera-only final evidence with no gallery, preview, review, or retake screen
- SHA-256 evidence integrity check and retry of the same sealed capture
- Cached queue and SQLite-backed pending location batches

## Configure the API

Copy `.env.example` to `.env.local` and replace the sample address with the development computer's LAN IP:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.100:8000/api/v2/mobile
```

`localhost` only works for an iOS simulator. Android Emulator can use `http://10.0.2.2:8000`; a physical phone needs the computer's LAN address. Start Laravel so other devices can reach it:

```powershell
php artisan serve --host=0.0.0.0 --port=8000
```

## Install and verify

```powershell
cd mobile
npm install
npm run lint
npm run typecheck
```

This project uses an Expo development build because background location and production permission behavior need native configuration. Plain Expo Go is not the release target.

## Windows web preview

The browser build is a local UI and workflow preview. It stores only its preview installation ID and session in browser `localStorage`; iOS and Android continue to use SecureStore.

Start Laravel from the repository root:

```powershell
php artisan serve --host=127.0.0.1 --port=8000
```

Then start Expo web in another terminal:

```powershell
cd mobile
npm run web
```

The default browser API address is `http://127.0.0.1:8000/api/v2/mobile`. If Laravel uses another address, create `mobile/.env.local`:

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000/api/v2/mobile
```

Restart Expo after changing environment variables. For seeded local data, use `rider@example.com` with password `password`. Browser devices are accepted only while Laravel is in the `local` or `testing` environment.

## Launch Android

Install Android Studio and an Android SDK, start an emulator or connect a USB-debugging device, then run:

```powershell
npm run android:device
```

After the first native build, `npm run start` starts Metro for normal JavaScript development.

## Launch iOS

Local iOS simulator/device builds require macOS and Xcode:

```bash
npm run ios:device
```

From Windows, use an Expo EAS cloud build instead:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile development
```

Install the resulting development build on a registered iPhone, then run `npm run start` on the development computer.

## Store builds

After setting signing credentials and store accounts in EAS:

```powershell
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform android
npx eas-cli@latest submit --platform ios
```

The configured native identifiers are `com.mkgeo.field` for Android and iOS. App version is `2.0.0`; increment the store build numbers for every subsequent upload.
