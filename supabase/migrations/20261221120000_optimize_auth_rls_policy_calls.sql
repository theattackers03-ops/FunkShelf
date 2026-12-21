-- Evaluate auth identity claims once per statement, not once per scanned row.
-- This preserves the exact policy predicates and permissions.
do $$
declare
  p record;
  next_using text;
  next_check text;
  statement text;
begin
  for p in
    select *
    from pg_policies
    where schemaname = 'public'
      and (
        coalesce(qual, '') like '%auth.uid()%'
        or coalesce(qual, '') like '%auth.jwt()%'
        or coalesce(with_check, '') like '%auth.uid()%'
        or coalesce(with_check, '') like '%auth.jwt()%'
      )
  loop
    next_using := p.qual;
    next_check := p.with_check;

    if next_using is not null then
      next_using := replace(next_using, 'auth.uid()', '(select auth.uid())');
      next_using := replace(next_using, 'auth.jwt()', '(select auth.jwt())');
    end if;
    if next_check is not null then
      next_check := replace(next_check, 'auth.uid()', '(select auth.uid())');
      next_check := replace(next_check, 'auth.jwt()', '(select auth.jwt())');
    end if;

    if next_using is distinct from p.qual or next_check is distinct from p.with_check then
      statement := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
      if next_using is not null then
        statement := statement || format(' using (%s)', next_using);
      end if;
      if next_check is not null then
        statement := statement || format(' with check (%s)', next_check);
      end if;
      execute statement;
    end if;
  end loop;
end $$;
