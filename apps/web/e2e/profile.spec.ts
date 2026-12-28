import { expect, test } from '@playwright/test';
import { SMOKE_CONTRACT } from '../playwright.config';
import { newUserPage } from './passkey';

test('renames and closes an account', async ({ browser }) => {
  const page = await newUserPage(browser);
  await page.goto('/start');
  await expect(page.getByRole('link', { name: 'Privacy Policy' })).toBeVisible();
  await page.getByLabel('Your name').fill('Ada');
  await page.getByRole('button', { name: 'Create wallet' }).click();
  await expect(page).toHaveURL('/challenges', { timeout: 60_000 });

  await page.getByRole('link', { name: 'Profile' }).click();
  await page.getByLabel('Your name').fill('Ada L.');
  await page.getByRole('button', { name: 'Save name' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ada L.');

  await page.getByRole('button', { name: 'Close account' }).click();
  await page.getByRole('button', { name: 'Erase my data' }).click();
  await expect(page).toHaveURL('/start');

  // The wallet still works, but the API no longer knows the person.
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('A name is required')).toBeVisible({
    timeout: 30_000,
  });
});

test('claims a payout that could not be delivered', async ({ browser }) => {
  // Testnet USDC cannot be frozen, so the API answer is replaced and the
  // contract refuses the claim. The contract tests cover a real claim.
  const page = await newUserPage(browser);
  await page.goto('/start');
  await page.getByLabel('Your name').fill('Ada');
  await page.getByRole('button', { name: 'Create wallet' }).click();
  await expect(page).toHaveURL('/challenges', { timeout: 60_000 });
  await page.route('**/api/wallet/me/claimable', async (route) => {
    const response = await route.fetch();
    expect(await response.json()).toEqual([]);
    await route.fulfill({
      json: [{ contractAddress: SMOKE_CONTRACT, token: 'USDC', amount: '200000000' }],
    });
  });
  await page.getByRole('link', { name: 'Wallet' }).click();
  await page.getByRole('button', { name: 'Claim 20 USDC' }).click();
  await expect(page.getByText('There is nothing to claim.')).toBeVisible({
    timeout: 30_000,
  });
});
