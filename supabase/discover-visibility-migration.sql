-- What shows on Discover, and whether search engines index a chef's page.
--
-- Nothing is on Discover until a chef puts it there:
--   - A dish is on Discover only when the chef turns on its "Show on
--     Discover" switch (adding or editing the dish). Off for every dish,
--     new and existing.
--   - A chef is a Listed Chef (CONTEXT.md) once they show at least one
--     dish, unless they turned on Private profile in Settings → Profile
--     visibility, which keeps them and all their dishes off Discover.
--     Private profile doesn't touch their page: /<slug> still works for
--     anyone with the link.
--   - Search privacy (also in Profile visibility) asks search engines not
--     to index their page. Off by default.
--
-- Run this once, after multi-chef-migration.sql and summary-migration.sql.

alter table public.chefs
  add column if not exists private_profile boolean not null default false,
  add column if not exists hide_from_search boolean not null default false;

alter table public.meals
  add column if not exists show_on_discover boolean not null default false;

create index if not exists meals_on_discover_idx
  on public.meals (user_id, created_at desc)
  where show_on_discover;

-- Only a chef changes their own profile, these settings included.
-- "Own profile update" already said so through its using clause, which
-- Postgres also applies as the check; stated outright here so it doesn't
-- rest on that default. A chef's own dishes, the switch included, are
-- already theirs alone to update ("Own meals update", summary-migration.sql).
drop policy if exists "Own profile update" on public.chefs;
create policy "Own profile update"
  on public.chefs for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- What Discover reads. Both are views so the rules above live in one
-- place, not in every query the app makes. security_invoker: they read
-- with the caller's rights, so the tables' own policies still apply.

-- The dishes on Discover: switched on, by a chef who isn't private.
create or replace view public.discover_dishes
with (security_invoker = true) as
  select m.*
  from public.meals m
  join public.chefs c on c.id = m.user_id
  where m.show_on_discover
    and not c.private_profile;

-- The Listed Chefs: not private, with at least one dish on Discover.
-- last_shown_at is their newest dish there, for ordering the row.
create or replace view public.listed_chefs
with (security_invoker = true) as
  select c.*, d.last_shown_at
  from public.chefs c
  join (
    select user_id, max(created_at) as last_shown_at
    from public.meals
    where show_on_discover
    group by user_id
  ) d on d.user_id = c.id
  where not c.private_profile;

grant select on public.discover_dishes, public.listed_chefs to anon, authenticated;

-- Tell the API about the new columns and views now, rather than whenever
-- it next reloads.
notify pgrst, 'reload schema';
