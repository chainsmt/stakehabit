import { expect, test } from '@playwright/test';

// Uses no virtual authenticator: a visitor needs no Passkey here.
test('a visitor presses start and watches a whole duel', async ({ page }) => {
  await page.goto('/demo');
  await page.getByRole('button', { name: 'Start the demo' }).click();
  await expect(page.getByText('Ada kept more days and got both stakes')).toBeVisible({
    timeout: 300_000,
  });
  const steps = page.getByRole('main').getByRole('list').last().locator('xpath=ancestor::ol');
  await expect(steps).toContainText('6 of 6 results on this page match Stellar');
  await expect(steps).toContainText('it refuses');
  // Two wallets, two top-ups, two stakes, six results, and the payout.
  await expect(page.getByRole('link', { name: /^Transaction/ })).toHaveCount(13);
  // The visitor is still signed out.
  expect(await page.context().cookies()).toEqual([]);
});
