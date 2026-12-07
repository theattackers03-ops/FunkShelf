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
| Search and filters | Partial | Search is local-catalog-only. Add robust category/version/platform filters. |
| In-app mod downloads | Not implemented | Store authorized ZIP packages in private Supabase Storage; issue signed/time-limited download URLs and record actual app-initiated downloads. |
| Import/install into FNF | Not implemented | Research current Android FNF import paths and implement SAF/native file handling; test with FNF 0.8.8 before promising automatic installation. |
| User accounts | Partial | Supabase sign-in/sign-up UI exists. Add password reset, email verification UX, profile and session tests. |
| Download history | Schema only | Add authenticated history UI and write rows only when app starts a controlled download. |
| Favorites | Not implemented | Add favorites table, RLS and UI. |
| Mod submissions | Partial | Pending submission form/schema exist. Add submission status page, moderator notes and admin review UI. |
| Admin dashboard | Not implemented | Admin-only screens for mod review/publishing/archive, feedback and TikTok proof review. |
| Ratings and reviews | Partial | Feedback form exists. Add rating summary and safe review display/moderation. |
| Bug reports | Partial | Feedback form/schema exists. Add report status and admin triage. |
| Theme | Partial | Dark/light toggle exists. Add System option and persist per user/device. |
| Arabic and English | Not implemented | Add translation dictionaries, language selector and complete RTL layout for Arabic. |
| Push notifications | Not implemented | Add permission explanation, subscription management and notifications for new mods, updates and announcements. |
| App updates | Partial | PWA service worker remains for browser builds. Native APK update flow must use signed, same-package releases or a trusted app distribution channel; test data preservation. |
| User-selectable app icons | Partial | 16 square icon concepts seeded into catalog. Create separate square assets; implement native Android launcher aliases and verify on supported launchers. |
| Icon submissions | Not implemented | User upload, pending review, admin approval/rejection, then availability in icon store. |
| FS token wallet | Database/UI partial | Wallet, transaction ledger, 16 icon catalog entries, daily reward and purchase RPCs created. Verify daily reward with two users and concurrency tests. |
| Daily login reward | Implemented in database, needs app test | +2 tokens once per UTC calendar day, protected by unique idempotency key. Consider local timezone definition before launch. |
| TikTok follow reward | Partial | Submission and admin review state exist. +20 reward can only be claimed after admin approval; screenshot is not cryptographic proof. Do not claim automatic AI verification until a trusted verification source exists. |
| Icon price | Implemented in catalog/RPC | Every icon is exactly 5 tokens; purchase is atomic and ownership is recorded. |
| Archive old game-version catalog | Schema only | Admin archive workflow; never hard-delete records referenced by download history. |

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
