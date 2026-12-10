# Facebook OAuth and account linking setup

The client already includes Facebook sign-in and a Facebook identity-link button. These buttons require provider credentials in the Supabase Auth project; the app must never contain the Facebook App Secret.

## 1. Create the Meta app

1. Open [Meta for Developers](https://developers.facebook.com/) and create/select the app.
2. Add the **Facebook Login** product/use case.
3. Under Facebook Login settings, add this exact Valid OAuth Redirect URI:

   `https://ydwrsqhmervtmyiykesf.supabase.co/auth/v1/callback`

4. Ensure the `public_profile` and `email` permissions are enabled for testing/review.
5. Copy the Meta App ID and App Secret.

## 2. Configure Supabase

In the FunkShelf Supabase project, open **Authentication → Sign In / Providers → Facebook**:

- Enable Facebook.
- Paste the Meta App ID into Client ID.
- Paste the Meta App Secret into Client Secret.
- Save.

Then open **Authentication → URL Configuration → Redirect URLs** and allow:

- `com.funkshelf.app://auth/callback`
- The exact deployed FunkShelf website origin used for browser OAuth.

For linking Facebook identities to an already signed-in account when the Facebook email differs, enable **Manual Identity Linking** in the Supabase Auth security settings. Keep the setting disabled if the product should only permit automatic same-email linking.

## 3. Verify safely

Test on a separate test account first:

1. Sign in to FunkShelf with an existing method.
2. Open Settings → Link sign-in platforms → Link Facebook.
3. Complete Facebook consent and return to the app.
4. Confirm Facebook appears in the linked identities list and that the FunkShelf user ID did not change.
5. Sign out and test Facebook sign-in.
6. Test unlinking only if the account retains at least one other usable sign-in method.

Never commit the App Secret, Supabase service-role key, or personal access tokens to Git.
