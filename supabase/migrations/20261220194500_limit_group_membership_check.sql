-- RLS policies pass auth.uid() to this helper. Refuse calls that try to
-- inspect another user's membership in a private group.
CREATE OR REPLACE FUNCTION public.is_chat_group_member(p_group_id uuid, p_user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT (SELECT auth.uid()) IS NOT NULL
     AND p_user_id = (SELECT auth.uid())
     AND EXISTS (
       SELECT 1
       FROM public.chat_group_members AS m
       WHERE m.group_id = p_group_id
         AND m.user_id = (SELECT auth.uid())
     );
$function$;
