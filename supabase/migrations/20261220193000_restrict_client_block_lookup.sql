-- The block relationship helper is not used by the client and must not expose
-- arbitrary users' block relationships through the PostgREST RPC endpoint.
ALTER FUNCTION public.is_blocked_between(uuid, uuid) SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.is_blocked_between(uuid, uuid) FROM anon, authenticated;
