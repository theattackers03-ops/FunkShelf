-- Add a B-tree index for every public foreign key that is not already
-- covered by the leading columns of a valid, non-partial index.
-- This does not alter rows, policies, or access permissions.
do $$
declare
  fk record;
  index_name text;
  column_names text;
begin
  for fk in
    select
      c.oid,
      c.conname,
      c.conrelid,
      n.nspname as schema_name,
      t.relname as table_name,
      c.conkey
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where c.contype = 'f'
      and n.nspname = 'public'
      and not exists (
        select 1
        from pg_index i
        where i.indrelid = c.conrelid
          and i.indisvalid
          and i.indpred is null
          and i.indexprs is null
          and i.indnkeyatts >= array_length(c.conkey, 1)
          and (
            select array_agg(i.indkey[g.k] order by g.k)
            from generate_series(0, array_length(c.conkey, 1) - 1) g(k)
          ) = c.conkey
      )
  loop
    select string_agg(format('%I', a.attname), ', ' order by k.ord),
           string_agg(a.attname, '_' order by k.ord)
      into column_names, index_name
    from unnest(fk.conkey) with ordinality k(attnum, ord)
    join pg_attribute a on a.attrelid = fk.conrelid and a.attnum = k.attnum;

    index_name := left(fk.table_name || '_' || index_name || '_fk_idx', 63);
    execute format(
      'create index if not exists %I on %I.%I (%s)',
      index_name, fk.schema_name, fk.table_name, column_names
    );
  end loop;
end $$;
