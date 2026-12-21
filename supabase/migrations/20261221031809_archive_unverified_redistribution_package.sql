-- Stop public distribution of the cancelled package while its redistribution
-- permission remains unverified. Keep the catalogue row for audit/review.
update public.mods
set is_archived = true,
    archived_at = coalesce(archived_at, now()),
    updated_at = now()
where id = '519dd26a-1433-4fbd-ae5c-f7a685e1543a'
  and status = 'approved'
  and is_archived = false
  and redistribution_license ilike 'Unknown%';
