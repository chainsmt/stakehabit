import { expect, test, type Browser } from '@playwright/test';
import { newDevice, newUserPage } from './passkey';

test('creates, funds, and signs back in to a Passkey wallet', async ({
  browser,
}) => {
  const page = await newUserPage(browser);
  await page.goto('/start');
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
  await expect(page).toHaveURL('/start');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/challenges', { timeout: 30_000 });
  await page.getByRole('link', { name: 'Wallet' }).click();
  await expect(page.getByTestId('address')).toHaveText(address!);
});

test('gets out of a Passkey prompt that never shows', async ({ page }) => {
  // Like some browsers inside other apps: no answer, and deaf to an abort.
  await page.addInitScript(() => {
    const silent = () => new Promise<never>(() => undefined);
    navigator.credentials.create = silent;
    navigator.credentials.get = silent;
  });
  await page.goto('/play');
  await page.getByLabel('Your name').fill('Stuck person');
  for (const name of ['Create wallet', 'Sign in']) {
    await page.getByRole('button', { name }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('The Passkey request was cancelled')).toBeVisible();
    await expect(page.getByRole('button', { name })).toBeEnabled();
  }
  await expect(page.getByLabel('Your name')).toHaveValue('Stuck person');
});

test('sends XLM to another wallet', async ({ browser }) => {
  const [sender, recipient] = await Promise.all([
    openWallet(browser, 'Sender'),
    openWallet(browser, 'Recipient'),
  ]);
  const address = (await recipient.page.getByTestId('address').textContent())!;
  const { page } = sender;
  await page.getByRole('button', { name: 'Add test XLM' }).click();
  await expect(page.getByTestId('balance-XLM')).toHaveText(/^\d,\d{3}/, {
    timeout: 45_000,
  });

  await page.getByRole('link', { name: 'Send' }).click();
  await page.getByLabel('Stellar address').fill('GABC');
  await page.getByLabel('Amount').fill('12.5');
  await page.getByRole('button', { name: 'Review' }).click();
  await expect(page.getByText('This is not a Stellar address')).toBeVisible();

  await page.getByLabel('Stellar address').fill(address);
  await page.getByRole('button', { name: 'Review' }).click();
  await page.getByRole('button', { name: 'Send 12.5 XLM' }).click();
  await expect(page.getByRole('heading', { name: 'Sent' })).toBeVisible({
    timeout: 60_000,
  });
  await recipient.page.reload();
  await expect(recipient.page.getByTestId('balance-XLM')).toHaveText('12.5');
});

test('recovers a wallet with a backup Passkey', async ({ browser }) => {
  const old = await openWallet(browser, 'Careful person');
  const address = (await old.page.getByTestId('address').textContent())!;
  await old.page.getByRole('link', { name: 'Manage Passkeys' }).click();
  await old.page.getByLabel('Name of the backup').fill('Old phone');
  await old.page.getByRole('button', { name: 'Add backup Passkey' }).click();
  await expect(old.page.getByRole('listitem')).toHaveCount(2, {
    timeout: 60_000,
  });

  // The first Passkey still works alone.
  await old.page.getByLabel('Name of the backup').fill('Security key');
  await old.page.getByRole('button', { name: 'Add backup Passkey' }).click();
  await expect(old.page.getByRole('listitem')).toHaveCount(3, {
    timeout: 60_000,
  });

  // Only the backup exists on the new device.
  const { credentials } = await old.cdp.send('WebAuthn.getCredentials', {
    authenticatorId: old.authenticatorId,
  });
  const backup = credentials.find(({ userName }) =>
    userName?.includes('Old phone'),
  );
  const fresh = await newDevice(browser);
  await fresh.cdp.send('WebAuthn.addCredential', {
    authenticatorId: fresh.authenticatorId,
    credential: backup!,
  });
  await fresh.page.goto('/start');
  await fresh.page.getByRole('button', { name: 'Sign in' }).click();
  await expect(fresh.page).toHaveURL('/challenges', { timeout: 30_000 });
  await fresh.page.getByRole('link', { name: 'Wallet' }).click();
  await expect(fresh.page.getByTestId('address')).toHaveText(address);

  await fresh.page.getByRole('link', { name: 'Manage Passkeys' }).click();
  await fresh.page
    .getByRole('listitem')
    .filter({ hasText: 'First Passkey' })
    .getByRole('button', { name: 'Remove' })
    .click();
  await fresh.page.getByRole('button', { name: 'Remove First Passkey' }).click();
  await expect(fresh.page.getByRole('listitem')).toHaveCount(2, {
    timeout: 60_000,
  });

  await old.page.reload();
  await expect(old.page).toHaveURL('/start');
  await old.page.getByRole('button', { name: 'Create wallet' }).waitFor();
});

async function openWallet(browser: Browser, name: string) {
  const device = await newDevice(browser);
  const { page } = device;
  await page.goto('/start');
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Create wallet' }).click();
  await expect(page).toHaveURL('/challenges', { timeout: 60_000 });
  await page.getByRole('link', { name: 'Wallet' }).click();
  await page.getByTestId('address').waitFor();
  return device;
}
