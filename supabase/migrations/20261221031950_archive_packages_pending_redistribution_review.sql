-- These two approved catalogue entries point to Box files still stored in the
-- "02 - To Review" folder. Their licence/permission records are incomplete or
-- prohibit derivatives. Keep metadata for administrators, but stop distribution
-- until the rights and review status are verified.
update public.mods
set is_archived = true,
    archived_at = coalesce(archived_at, now()),
    updated_at = now()
where id in (
  'd817128a-0eb7-458f-ad99-1b860d1faa76', -- 17 Bucks MMV: permission text incomplete
  'c235e98e-9ae0-4506-afb6-9ba51822d676'  -- V-Slice port: CC BY-NC-ND, no derivatives
)
and status = 'approved'
and is_archived = false;
