import { expect, test } from '@playwright/test';

// Uses no virtual authenticator: a visitor needs no Passkey here.
test('a visitor presses start and watches a whole duel', async ({ page }) => {
  await page.goto('/demo');
  await page.getByRole('button', { name: 'Start the demo' }).click();
  await expect(page.getByText('Refused: too early')).toBeVisible({ timeout: 200_000 });
  await expect(page.getByText('Refused: too late')).toBeVisible({ timeout: 200_000 });
  await expect(page.getByText('6 of 6 results match Stellar')).toBeVisible({
    timeout: 200_000,
  });
  await expect(page.getByText('Ada wins the 20 XLM')).toBeVisible();
  await expect(page.getByRole('link', { name: /^Transaction \d+:/ })).toHaveCount(16);
  await expect(page.getByText('16 of 16 transactions confirmed on Stellar')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Ada' })).toContainText('3 successful days');
  await expect(page.getByRole('region', { name: 'Deniz' })).toContainText('2 successful days');
  // The visitor is still signed out.
  expect(await page.context().cookies()).toEqual([]);
});
