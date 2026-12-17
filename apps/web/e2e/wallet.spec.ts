import { expect, test } from '@playwright/test';

test('creates, funds, and signs back in to a Passkey wallet', async ({
  page,
}) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });

  await page.goto('/');
  await page.getByLabel('Your name').fill('Test user');
  await page.getByRole('button', { name: 'Create wallet' }).click();
  await expect(page).toHaveURL('/wallet', { timeout: 60_000 });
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
  await expect(page.getByTestId('address')).toHaveText(address!, {
    timeout: 30_000,
  });
});
