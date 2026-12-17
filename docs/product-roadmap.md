# FunkShelf product roadmap and implementation status

This document tracks the complete scope agreed with the project team. A feature is marked complete only after implementation and a successful test on the target Android device or a reproducible automated test.

## Product direction
- Primary deliverable: installable Android APK, not a PWA-only product.
- Existing React + TypeScript + Vite + Supabase project remains the shared application UI/backend foundation.
- Android package ID is fixed as `com.funkshelf.app`; do not change it after the first public release.
- Existing user data must survive upgrades. Release APKs must use the same signing key and package ID; Android updates are installed over the previous version.

## Agreed features and status

| Feature | Status | Next work / acceptance criteria |
|---|---|---|
| Android APK | In progress | Capacitor configuration and GitHub Actions debug-APK workflow added. Run workflow, fix build issues, test APK on Android. |
| Native Android app identity | In progress | Package ID set to `com.funkshelf.app`. Create final launcher icon assets and configure adaptive/legacy icons. |
| Mod catalog | Partial | Approved, non-archived Supabase records only. Add real catalog management and tested metadata. |
| Search and filters | Partial | Local search and categories exist. The visible download catalog is now restricted to approved, non-archived Android ZIP packages for FNF 0.8.8; add more robust user-facing filters after real catalog packages are available. |
| In-app mod downloads | Implemented in code; device test pending | Android downloads use short-lived signed URLs, show transfer progress, save ZIPs persistently in app-private storage, record successful downloads through an authenticated database function, and schedule a completion notification when notification permission is granted. The catalog only displays approved, non-archived Android packages for FNF 0.8.8 that have an uploaded ZIP. Needs an authorized package and Android device test. |
| Import/install into FNF | Not implemented | Downloaded ZIPs are retained in FunkShelf app-private storage. Next: implement Android SAF folder selection and verify whether the installed FNF 0.8.8 build exposes a writable mod/import directory; do not claim automatic installation until tested on device. |
| User accounts | Partial | Supabase sign-in/sign-up UI exists. Add password reset, email verification UX, profile and session tests. |
| Download history | Partial | Account UI reads the latest 30 records; download action writes a row after the file download/share flow. Verify end-to-end on Android. |
| Favorites | Partial | `user_favorites` table, ownership RLS, card heart action, Favorites filter and account list are implemented; test with multiple accounts. |
| Mod submissions | Partial | Submission form captures game version, engine, platform and redistribution details; account view shows status/notes; admin can request changes or reject. Test moderation flow. |
| Admin dashboard | Partial | Admin-only queue for submissions, feedback and TikTok verification; authorized ZIP publishing and manual archiving are coded. Assign trusted admin app_metadata roles and test every action. |
| Ratings and reviews | Partial | Feedback form exists. Add rating summary and safe review display/moderation. |
| Bug reports | Partial | Feedback form/schema exists. Add report status and admin triage. |
| Theme | Partial | System/Light/Dark cycling and local persistence are implemented; verify OS theme-change behavior on Android. |
| Arabic and English | Not implemented | Add translation dictionaries, language selector and complete RTL layout for Arabic. |
| Push notifications | Implemented in code; end-to-end device test pending | Android FCM registration uses a dedicated `fs_alerts_v1` channel with an original generated 0.72-second FunkShelf chime. App-generated and foreground notifications show the user's selected launcher artwork as the large icon; Android's status-bar small icon remains a monochrome FS glyph by platform design. Verify channel sound and delivery on physical Android devices; users may need to select the new FunkShelf channel in Android settings. |
| App updates | Partial | PWA service worker remains for browser builds. Native APK update flow must use signed, same-package releases or a trusted app distribution channel; test data preservation. |
| User-selectable app icons | Partial | 16 square shop tiles and ownership/selection records are present. They are still gradient + glyph UI tiles, not final image assets; native launcher alias switching is not implemented. |
| Icon submissions | Not implemented | User upload, pending review, admin approval/rejection, then availability in icon store. |
| FS token wallet | Database/UI partial | Wallet, ledger, 16 catalog entries, daily reward, icon purchase and TikTok reward RPCs exist. Test wallet and purchase flows on real accounts. |
| Daily login reward | Implemented in database, needs app test | +2 tokens once per UTC calendar day, protected by unique idempotency key. Consider local timezone definition before launch. |
| TikTok follow reward | Partial | Private proof-image upload, admin review and +20-after-approval claim exist. Add the official TikTok account link and test screenshot review; no automatic platform verification is claimed. |
| Icon price | Implemented in catalog/RPC | Every icon is exactly 5 tokens; purchase is atomic and ownership is recorded. |
| Archive old game-version catalog | Partial | Admin can archive approved mods; records remain in the database and disappear only from the active catalog. Test history preservation. |

## Release and security rules
- Never expose Supabase service-role keys in the app.
- Keep RLS enabled for user-owned data.
- Token balance changes only through trusted database functions; never accept a client-supplied balance.
- Never grant TikTok rewards solely because a user clicked a button or submitted an unverified claim.
- Only publish mod files when the mod and included third-party assets have verified redistribution permission.
- Test each APK on Android before describing the feature as production-ready.
- Keep a secure, backed-up Android signing key. A differently signed APK cannot update an existing installation in place.

## Immediate build sequence
1. Build and install the Capacitor debug APK from GitHub Actions.
2. Fix native Android startup, Supabase authentication and navigation.
3. Add private mod storage, real downloads, download history and favorites.
4. Complete submissions and admin moderation.
5. Add Arabic/English, System theme, push notifications and native icon switching.
6. Finish release signing, update path and device testing.
