# FunkShelf

A mobile-first, installable Friday Night Funkin' mod library built with React, Vite and Supabase.

## Current release
- App version: 0.1.1
- Target game version for the initial catalog: Friday Night Funkin' Mobile 0.8.8
- Primary platform: Android
- App updates: installable PWA with a service worker. Users update over the existing installation; they do not need to uninstall the app. Account and database data remain in Supabase.

## Mod publishing rules
- Only approved mods appear in the public library.
- Mod submissions remain pending until an administrator reviews them.
- Each mod records its target game version, engine, supported platforms, source, redistribution license/permission, and private storage path.
- Do not upload or publish a mod package until redistribution rights for the package and included third-party assets have been verified.
- When the game version changes, archive old catalog entries instead of deleting them. This preserves download history and user references.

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
