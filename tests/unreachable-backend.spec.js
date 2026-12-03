import { test, expect } from './support/network';

// A browser that was signed in once keeps the sign-in in local storage,
// long after it has expired. On the next visit supabase-js tries to
// refresh it before it will say whether anyone is signed in, and the app
// used to draw nothing until it answered. With the Supabase project
// unreachable (paused, or no network) that refresh is retried, or simply
// never answered, so the app sat on a white screen for a minute or more
// before showing the guest's home screen.

const STORED_SIGN_IN = JSON.stringify({
  access_token: 'expired.access.token',
  token_type: 'bearer',
  expires_in: 3600,
  // Long past: supabase-js refreshes it before it hands it out.
  expires_at: 1_700_000_000,
  refresh_token: 'stale-refresh-token',
  user: { id: 'chef-1', aud: 'authenticated', email: 'chef@example.com' },
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript((session) => {
    localStorage.setItem('sb-stub-auth-token', session);
  }, STORED_SIGN_IN);
});

test('a project that never answers still lets a guest into the app', async ({ page }) => {
  // Hold every request to Supabase open, as an unreachable host does.
  await page.route('**stub.supabase.co/**', () => {});
  await page.goto('/');
  await expect(page.locator('.gallery-title')).toBeVisible({ timeout: 6000 });
});

test('a project that refuses the connection still lets a guest into the app', async ({ page }) => {
  await page.route('**stub.supabase.co/**', (route) => route.abort('connectionrefused'));
  await page.goto('/');
  await expect(page.locator('.gallery-title')).toBeVisible({ timeout: 6000 });
});
