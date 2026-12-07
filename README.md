# FunkShelf

A mobile-first Friday Night Funkin' mod library built with React, Vite, Capacitor and Supabase. Android APK is the primary product target.

## Current release
- App version: 0.1.1
- Target game version for the initial catalog: Friday Night Funkin' Mobile 0.8.8
- Primary platform: Android APK (Capacit​​or app ID: `com.funkshelf.app`)
- Browser builds retain a PWA service worker, but the native Android app does not use the PWA service worker.
- Android updates must be delivered as signed APKs using the same package ID and signing key. Users install updates over the existing app; they should not uninstall. Account and database data remain in Supabase.
- GitHub Actions workflow `.github/workflows/android-apk.yml` builds a debug APK artifact. A successful run and Android device test are still required before calling the APK ready.

## Mod publishing rules
- Only approved mods appear in the public library.
- Mod submissions remain pending until an administrator reviews them.
- Each mod records its target game version, engine, supported platforms, source, redistribution license/permission, and private storage path.
- Do not upload or publish a mod package until redistribution rights for the package and included third-party assets have been verified.
- When the game version changes, archive old catalog entries instead of deleting them. This preserves download history and user references.

## Full product roadmap
See [`docs/product-roadmap.md`](docs/product-roadmap.md) for all agreed features and their implementation status.

## Android build
Run the GitHub Actions workflow **Build FunkShelf Android APK** from the Actions tab, or push a change to the configured paths. The workflow builds `android/app/build/outputs/apk/debug/app-debug.apk` and uploads it as an artifact. This is a debug build, not a signed public release.

## Development
```bash
npm install
npm run dev
npm run build
```

## Deployment
Build command: `npm run build`
Output directory: `dist`

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the hosting provider. Never put a Supabase service-role or secret key in frontend environment variables.

## Project status
The app shell, Supabase schema, PWA update flow, and initial moderation structure are in progress. A catalog item is not considered downloadable until its package is legally cleared, stored in the app's controlled storage, and tested on the target game version/device.
