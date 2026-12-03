-- Listed Chefs: the opt-in for appearing on Discover.
--
-- Every Chef's public page can already be reached by its link. A Listed
-- Chef is one who has also chosen to be found by strangers who don't have
-- that link, on the Discover screen (see CONTEXT.md). Off until the chef
-- turns it on in Settings: nobody signed up expecting to be shown to
-- everyone, so nobody is listed without saying so.
--
-- Run this once, after multi-chef-migration.sql.

alter table public.chefs
  add column if not exists listed boolean not null default false;

-- Discover only ever asks for the listed few, so index just those.
create index if not exists chefs_listed_idx
  on public.chefs (created_at desc)
  where listed;

-- Policies: "Own profile update" (using auth.uid() = id, which Postgres
-- also applies as the check on the new row) already means only a chef
-- can list or unlist themselves. Restated here with an explicit check so
-- it doesn't rest on that default, and so the rule sits next to the
-- column it now guards.
drop policy if exists "Own profile update" on public.chefs;
create policy "Own profile update"
  on public.chefs for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Reads are unchanged: "Public read access" still lets anyone read any
-- chef row, which /<slug> needs. So listing decides who Discover shows,
-- not who can be read at all; a caller with the anon key can still page
-- through every chef. Closing that needs the slug lookup moved behind a
-- function, a separate change.

-- Tell the API about the new column now, rather than whenever it next
-- reloads: until it does, saving it fails with "Could not find the
-- 'listed' column of 'chefs' in the schema cache".
notify pgrst, 'reload schema';
