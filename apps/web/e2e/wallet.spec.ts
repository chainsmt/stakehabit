import { expect, test } from '@playwright/test';
import { newUserPage } from './passkey';

test('creates, funds, and signs back in to a Passkey wallet', async ({
  browser,
}) => {
  const page = await newUserPage(browser);
  await page.goto('/');
  await page.getByLabel('Your name').fill('Test user');
  await page.getByRole('button', { name: 'Create wallet' }).click();
  await expect(page).toHaveURL('/challenges', { timeout: 60_000 });

  await page.getByRole('link', { name: 'Wallet' }).click();
  const address = await page.getByTestId('address').textContent();
  expect(address).toMatch(/^C[A-Z2-7]{55}$/);
  await expect(page.getByTestId('balance-XLM')).toHaveText('0');

  await page.getByRole('button', { name: 'Add test XLM' }).click();
  await expect(page.getByTestId('balance-XLM')).toHaveText(/^\d,\d{3}/, {
    timeout: 45_000,
  });

  await page.reload();
  await expect(page.getByTestId('address')).toHaveText(address!);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/challenges', { timeout: 30_000 });
  await page.getByRole('link', { name: 'Wallet' }).click();
  await expect(page.getByTestId('address')).toHaveText(address!);
});
