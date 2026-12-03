import { test, expect } from './support/network';

// What's on Discover, and whether search engines index a chef's page.
// A dish is on Discover only once its chef turns on Show on Discover when
// adding or editing it. Settings → Profile visibility has Private profile,
// which keeps a chef off Discover without touching their page, and Search
// privacy, which asks search engines not to index the page. All off to
// begin with.

const PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><circle cx="200" cy="200" r="180" fill="#b56"/></svg>');

const USER = {
  id: 'chef-1',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'ana@example.com',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
};
const CHEF = { id: USER.id, slug: 'ana', display_name: 'Ana', page_theme: 'light', private_profile: false, hide_from_search: false };
const MEAL = {
  id: 'm1',
  user_id: USER.id,
  name: 'Cacio e pepe',
  cuisine: 'Italian',
  category: 'Main',
  date: '2026-09-10',
  serves: 2,
  photos: [PHOTO],
  ingredients: ['pecorino'],
  method: ['Toss.'],
  description: 'Pecorino and pepper.',
  summary: 'Pecorino and pepper.',
  note: '',
  show_on_discover: false,
};

function session() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const exp = Math.round(Date.now() / 1000) + 3600;
  return {
    access_token: `${b64({ alg: 'HS256' })}.${b64({ sub: USER.id, exp })}.sig`,
    refresh_token: 'refresh-token',
    expires_in: 3600,
    expires_at: exp,
    token_type: 'bearer',
    user: USER,
  };
}

/** Boots the app or a public page. Every PATCH is kept in `writes`. */
async function boot(page, { signedIn = false, chef: initialChef = CHEF, meals = [], path = '/' } = {}) {
  const writes = [];
  let chef = { ...initialChef };
  await page.route('**stub.supabase.co/**', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const json = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.pathname === '/auth/v1/user') return json(USER);
    if (url.pathname.startsWith('/auth/v1/')) return json({});
    if (req.method() === 'PATCH') writes.push({ path: url.pathname, search: url.search, body: req.postDataJSON() });
    if (url.pathname === '/rest/v1/chefs') {
      if (req.method() === 'PATCH') {
        chef = { ...chef, ...req.postDataJSON() };
        return json(chef);
      }
      return json([chef]);
    }
    if (url.pathname === '/rest/v1/meals') {
      if (req.method() === 'PATCH') return json([{ ...meals[0], ...req.postDataJSON() }]);
      return json(meals);
    }
    return json([]);
  });
  await page.addInitScript((stored) => {
    if (stored) localStorage.setItem('sb-stub-auth-token', JSON.stringify(stored));
  }, signedIn ? session() : null);
  await page.goto(path);
  return writes;
}

async function openSettings(page) {
  await page.getByRole('button', { name: 'My profile' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

test.describe('Profile visibility in Settings', () => {
  test('a guest has no profile to hide, so no section', async ({ page }) => {
    await boot(page);
    await openSettings(page);
    await expect(page.getByRole('heading', { name: 'Profile visibility' })).toHaveCount(0);
  });

  test('a profile is public and open to search engines until the chef says otherwise', async ({ page }) => {
    const writes = await boot(page, { signedIn: true });
    await openSettings(page);
    await expect(page.getByRole('heading', { name: 'Profile visibility' })).toBeVisible();
    const priv = page.getByRole('button', { name: 'Private profile' });
    const search = page.getByRole('button', { name: 'Search privacy' });
    await expect(priv).toHaveText('Off');
    await expect(search).toHaveText('Off');

    await priv.click();
    await expect(priv).toHaveText('On');
    await expect(priv).toHaveAttribute('aria-pressed', 'true');
    expect(writes.at(-1).body).toEqual({ private_profile: true });
    expect(writes.at(-1).search).toContain('id=eq.chef-1');

    await search.click();
    await expect(search).toHaveText('On');
    expect(writes.at(-1).body).toEqual({ hide_from_search: true });

    await priv.click();
    await expect(priv).toHaveText('Off');
    expect(writes.at(-1).body).toEqual({ private_profile: false });
  });

  test('a failed save puts the switch back and says why', async ({ page }) => {
    await boot(page, { signedIn: true });
    await page.route('**stub.supabase.co/rest/v1/chefs**', (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({
            status: 400,
            contentType: 'application/json',
            body: JSON.stringify({ code: 'PGRST204', message: "Could not find the 'private_profile' column of 'chefs' in the schema cache" }),
          })
        : route.fallback()
    );
    await openSettings(page);
    const priv = page.getByRole('button', { name: 'Private profile' });
    await priv.click();
    await expect(priv).toHaveText('Off');
    await expect(page.getByText("This app isn't set up to save your profile visibility yet")).toBeVisible();
  });
});

test.describe('Show on Discover', () => {
  test('is off for a dish until the chef turns it on when editing', async ({ page }) => {
    const writes = await boot(page, { signedIn: true, meals: [MEAL] });
    await page.locator('.meal-card', { hasText: 'Cacio e pepe' }).click();
    await page.locator('.dish-bar').getByRole('button', { name: 'Edit', exact: true }).click();
    const toggle = page.getByRole('button', { name: 'Show on Discover' });
    await expect(toggle).toHaveText('Off');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveText('On');
    await expect(page.getByText('Anyone using Staj can find this dish on Discover')).toBeVisible();
    await page.getByRole('button', { name: /^Save/ }).click();
    await expect.poll(() => writes.filter((w) => w.path === '/rest/v1/meals').at(-1)?.body.show_on_discover).toBe(true);
  });

  test('a dish already on Discover opens with the switch on, and turning it off saves that', async ({ page }) => {
    const writes = await boot(page, { signedIn: true, meals: [{ ...MEAL, show_on_discover: true }] });
    await page.locator('.meal-card', { hasText: 'Cacio e pepe' }).click();
    await page.locator('.dish-bar').getByRole('button', { name: 'Edit', exact: true }).click();
    const toggle = page.getByRole('button', { name: 'Show on Discover' });
    await expect(toggle).toHaveText('On');
    await toggle.click();
    await page.getByRole('button', { name: /^Save/ }).click();
    await expect.poll(() => writes.filter((w) => w.path === '/rest/v1/meals').at(-1)?.body.show_on_discover).toBe(false);
  });
});

test.describe('the public page', () => {
  test('a private profile still opens for anyone with the link, dishes and all', async ({ page }) => {
    await boot(page, { chef: { ...CHEF, private_profile: true }, meals: [MEAL], path: '/ana' });
    await expect(page.locator('.meal-card')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });

  test('search privacy asks search engines not to index the page', async ({ page }) => {
    await boot(page, { chef: { ...CHEF, hide_from_search: true }, meals: [MEAL], path: '/ana' });
    await expect(page.locator('.meal-card')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  });

  test('without search privacy, nothing stops indexing', async ({ page }) => {
    await boot(page, { meals: [MEAL], path: '/ana' });
    await expect(page.locator('.meal-card')).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});
