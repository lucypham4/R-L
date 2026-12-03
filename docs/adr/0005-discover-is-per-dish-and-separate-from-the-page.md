# Discover is chosen dish by dish, and never changes a Chef's page

A Chef's page at `/<slug>` is public and shows every Dish they log; it is
the link they hand to clients (ADR 0003). Discover adds a second kind of
exposure: being found by strangers who never had the link. We keep the two
fully separate.

A Dish reaches Discover only when its Chef switches on **Show on Discover**,
which is off by default, including for every Dish logged before Discover
existed. A Chef is listed on Discover only because they have at least one
such Dish. **Private profile** removes a Chef and all their Dishes from
Discover and does nothing else: the page still opens for anyone with the
link, and there are no follow requests or approvals.

## Why

We considered a per-dish public/private switch that also hid Dishes from the
page, and a Private profile that only approved people could view. Both would
let a Chef take things off the page they share with clients without
noticing, and approval would bring in requests, notifications, and the
Chef learning who follows them, which contradicts private Following.
Keeping Discover a separate, opt-in layer means switching anything on or
off for Discover can never surprise a client.

## Consequences

A Chef who wants a Dish seen by no one but themselves has no way to do it;
every logged Dish is on their page. An approval-based private profile, if
wanted, is a separate project after Discover ships.
