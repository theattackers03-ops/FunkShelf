-- CommunityFeed subscribes to profile_stories changes so new and deleted
-- stories appear in other clients without requiring a manual refresh.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'
  ) AND NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'profile_stories'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.profile_stories;
  END IF;
END
$$;
