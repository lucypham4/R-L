import { test, expect } from './support/network';

// A chef chooses whether strangers can find them on Discover (a Listed
// Chef, CONTEXT.md). It's off until they turn it on in Settings, and the
// switch writes straight through to their profile.

const USER = {
  id: 'chef-1',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'ana@example.com',
  app_metadata: {},
  user_metadata: {},
  created_at: '2026-01-01T00:00:00Z',
};
const CHEF = { id: USER.id, slug: 'ana', display_name: 'Ana', page_theme: 'light', listed: false };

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

/**
 * Boots the app, signed in or not. `auth` answers /auth/v1/ calls it
 * cares about and returns undefined for the rest. Every request is kept
 * in `calls`.
 */
async function boot(page, { signedIn = false, auth = () => undefined, chef: initialChef = CHEF, path = '/', meals = [] } = {}) {
  const calls = [];
  let chef = { ...initialChef };
  await page.route('**stub.supabase.co/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    calls.push({ method: req.method(), path: url.pathname, search: url.search, body: req.postDataJSON?.() ?? null });
    const json = (body, status = 200) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }).then(() => true);
    if (url.pathname.startsWith('/auth/v1/')) {
      if (await auth(route, url, json)) return;
      return json(url.pathname === '/auth/v1/user' ? USER : {});
    }
    if (url.pathname === '/rest/v1/chefs') {
      if (req.method() === 'PATCH') {
        chef = { ...chef, ...req.postDataJSON() };
        return json(chef);
      }
      return json([chef]);
    }
    if (url.pathname === '/rest/v1/meals') return json(meals);
    return json([]);
  });
  await page.addInitScript((stored) => {
    if (stored) localStorage.setItem('sb-stub-auth-token', JSON.stringify(stored));
  }, signedIn ? session() : null);
  await page.goto(path);
  return calls;
}

async function openSettings(page) {
  await page.getByRole('button', { name: 'My profile' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

test('a guest has no page to list, so no Discover setting', async ({ page }) => {
  await boot(page);
  await openSettings(page);
  await expect(page.getByRole('heading', { name: 'Discover' })).toHaveCount(0);
});

test('a chef is off Discover until they turn it on, and can turn it off again', async ({ page }) => {
  const calls = await boot(page, { signedIn: true });
  await openSettings(page);
  const toggle = page.getByRole('button', { name: 'Show me on Discover' });
  await expect(toggle).toHaveText('Off');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  await toggle.click();
  await expect(toggle).toHaveText('On');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const writes = () => calls.filter((c) => c.method === 'PATCH' && c.path === '/rest/v1/chefs');
  expect(writes().at(-1).body).toEqual({ listed: true });
  expect(writes().at(-1).search).toContain('id=eq.chef-1');

  await toggle.click();
  await expect(toggle).toHaveText('Off');
  expect(writes().at(-1).body).toEqual({ listed: false });
});

test('a failed save puts the switch back and says why', async ({ page }) => {
  await boot(page, { signedIn: true });
  await page.route('**stub.supabase.co/rest/v1/chefs**', (route) =>
    route.request().method() === 'PATCH'
      ? route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({ code: 'PGRST204', message: "Could not find the 'listed' column of 'chefs' in the schema cache" }),
        })
      : route.fallback()
  );
  await openSettings(page);
  const toggle = page.getByRole('button', { name: 'Show me on Discover' });
  await toggle.click();
  await expect(toggle).toHaveText('Off');
  await expect(page.getByText("This app isn't set up to save your Discover listing yet")).toBeVisible();
});
