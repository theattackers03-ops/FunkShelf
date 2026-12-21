-- Keep public reads controlled by existing SELECT RLS policies, but remove
-- unnecessary write/DDL privileges from the public client roles.
-- Postgres RLS does not protect TRUNCATE, so client roles must never hold it.

REVOKE TRUNCATE, REFERENCES, TRIGGER
ON ALL TABLES IN SCHEMA public
FROM anon, authenticated;

-- Anonymous clients only need the public SELECT policies already declared
-- for catalog, feed, comments, profiles, ratings, and public media metadata.
REVOKE INSERT, UPDATE, DELETE
ON ALL TABLES IN SCHEMA public
FROM anon;

-- These account-specific records should only be accessible to signed-in users.
REVOKE ALL PRIVILEGES
ON TABLE public.direct_messages,
         public.tiktok_follow_verifications,
         public.token_topup_requests,
         public.user_message_reaction_preferences
FROM anon;

-- Keep the minimum client operations used by the app. Deletes and privileged
-- reviews go through guarded policies or SECURITY DEFINER RPCs, not table grants.
REVOKE ALL PRIVILEGES
ON TABLE public.direct_messages,
         public.tiktok_follow_verifications,
         public.token_topup_requests,
         public.user_message_reaction_preferences
FROM authenticated;

GRANT SELECT, INSERT, UPDATE
ON TABLE public.direct_messages,
         public.tiktok_follow_verifications,
         public.user_message_reaction_preferences
TO authenticated;

GRANT SELECT, INSERT
ON TABLE public.token_topup_requests
TO authenticated;

-- Ensure own-row reaction shortcut policies are tracked in the migration history.
DROP POLICY IF EXISTS "Users read own reaction preferences"
ON public.user_message_reaction_preferences;
DROP POLICY IF EXISTS "Users insert own reaction preferences"
ON public.user_message_reaction_preferences;
DROP POLICY IF EXISTS "Users update own reaction preferences"
ON public.user_message_reaction_preferences;

CREATE POLICY "Users read own reaction preferences"
ON public.user_message_reaction_preferences
FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users insert own reaction preferences"
ON public.user_message_reaction_preferences
FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users update own reaction preferences"
ON public.user_message_reaction_preferences
FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);
