# Staj

A dish-logging app for any chef: browser-local by default, with an optional cloud-backed account for multi-device access and a public page.

Named for the stage — a *stagiaire* shadows a kitchen to learn it. The app
is the notebook you keep while you do.

The name changed from Meal Diary in September 2026. A few `localStorage`
keys still read `meal-diary-*` (`meal-diary-local-meals`,
`meal-diary-theme`, the bubble lists). They are deliberately left alone:
renaming them would orphan the meals of anyone who logged dishes before
the rename, and the keys are invisible to chefs.

## Language

**Chef**:
A registered account holder — a Supabase-backed identity with a display name and a public page at `/<slug>`. Owns a cloud-backed set of Dishes, isolated from every other Chef's.
_Avoid_: User, account (when the meaning is specifically "a signed-in Chef")

**Local dish**:
A Dish stored only in one browser's `localStorage`, used before or without a Chef account. Never syncs and is never visible from another device.
_Avoid_: Local meal, guest meal, offline meal

**Local Import**:
The one-time, confirm-gated copy of a browser's Local dishes into a newly created Chef's cloud account, offered immediately after sign-up while the account is still empty. Successfully imported dishes are cleared from Local storage; any that fail are left in place.
_Avoid_: Migration, sync (Local Import is one-directional and one-shot, not an ongoing sync)

**Discover**:
The screen where anyone using the app, signed in or not, browses Listed Chefs and their dishes for inspiration. Dishes are the main content; Listed Chefs appear as a row above them.
_Avoid_: Community, feed (as the screen's name), explore

**Listed Chef**:
A Chef who appears on Discover because at least one of their Dishes is shown there and their profile is not Private. Nobody opts in to being listed directly: it follows from the Dishes they choose to show. Every Chef's page can already be reached by its link; only a Listed Chef can be found by someone who doesn't have it.
_Avoid_: Public chef (every Chef's page is public), featured chef

**Dish**:
One thing a Chef cooked and logged: photos, name, notes. The same Dish appears in the Chef's own diary, on their page, and (if they choose) on Discover; it is never copied. A Chef's profile is not a Dish.
_Avoid_: Post, entry; "meal" in anything a person reads (the code and some storage keys still say meal)

**Following**:
A Chef's private list of other Chefs they want to keep up with. The followed Chef is never told and no counts are shown. Needs an account.
_Avoid_: Saved chef, friend, subscription

**Saved Dish**:
A Dish a Chef has bookmarked from Discover, visible only to them. The Dish's Chef is never told. Needs an account. A Saved Dish can only be seen while it is Shown on Discover; once it comes off, the saver sees only a greyed-out placeholder until they unsave it.
_Avoid_: Like, favourite

**Inspiring Chefs**:
The row of Listed Chefs on Discover that the viewer doesn't follow yet, shown once after the fifth Dish. It exists to introduce new Chefs, so Chefs already in the viewer's Following never appear in it.
_Avoid_: Suggested chefs, featured chefs, recommended chefs

**Shown on Discover**:
A Dish its Chef has switched on to appear on Discover. Off by default for every Dish. Switching it off only takes the Dish off Discover; it stays on the Chef's page.
_Avoid_: Public dish, private dish (a Dish that isn't Shown on Discover is still public on the Chef's page)

**Private profile**:
A Chef setting that keeps them and all their Dishes off Discover, whatever each Dish's switch says. Their page still opens for anyone with the link.
_Avoid_: Hidden profile, locked account (no one has to be approved)

**Search privacy**:
A Chef setting that asks search engines not to index their page. It does not affect Discover.
_Avoid_: Private profile
