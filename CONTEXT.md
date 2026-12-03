# Staj

A meal-logging app for any chef: browser-local by default, with an optional cloud-backed account for multi-device access and a public page.

Named for the stage — a *stagiaire* shadows a kitchen to learn it. The app
is the notebook you keep while you do.

The name changed from Meal Diary in September 2026. A few `localStorage`
keys still read `meal-diary-*` (`meal-diary-local-meals`,
`meal-diary-theme`, the bubble lists). They are deliberately left alone:
renaming them would orphan the meals of anyone who logged dishes before
the rename, and the keys are invisible to chefs.

## Language

**Chef**:
A registered account holder — a Supabase-backed identity with a display name and a public page at `/<slug>`. Owns a cloud-backed set of meals, isolated from every other Chef's.
_Avoid_: User, account (when the meaning is specifically "a signed-in Chef")

**Local meal**:
A meal entry stored only in one browser's `localStorage`, used before or without a Chef account. Never syncs and is never visible from another device.
_Avoid_: Guest meal, offline meal

**Local Import**:
The one-time, confirm-gated copy of a browser's Local meals into a newly created Chef's cloud account, offered immediately after sign-up while the account is still empty. Successfully imported meals are cleared from Local storage; any that fail are left in place.
_Avoid_: Migration, sync (Local Import is one-directional and one-shot, not an ongoing sync)

**Discover**:
The screen where anyone using the app, signed in or not, browses Listed Chefs and their dishes for inspiration. Dishes are the main content; Listed Chefs appear as a row above them.
_Avoid_: Community, feed (as the screen's name), explore

**Listed Chef**:
A Chef who has chosen to appear on Discover. Every Chef's public page can already be reached by its link, but only a Listed Chef can be found by a stranger who doesn't have that link.
_Avoid_: Public chef (every Chef's page is public), featured chef

**Dish**:
One thing a Chef cooked and logged: photos, name, notes. The same Dish appears in the Chef's own diary, on their page, and (if they choose) on Discover; it is never copied. A Chef's profile is not a Dish.
_Avoid_: Post, entry; "meal" in anything a person reads (the code and some storage keys still say meal)

**Following**:
A Chef's private list of other Chefs they want to keep up with. The followed Chef is never told and no counts are shown. Needs an account.
_Avoid_: Saved chef, friend, subscription

**Saved Dish**:
A Dish a Chef has bookmarked from Discover or another Chef's page, visible only to them. The Dish's Chef is never told. Needs an account.
_Avoid_: Like, favourite
