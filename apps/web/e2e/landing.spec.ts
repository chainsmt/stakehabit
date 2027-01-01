import { expect, test } from '@playwright/test';

test('shows what each score pays', async ({ page }) => {
  await page.goto('/');
  const week = page.getByRole('region', { name: 'Example week' });
  await expect(week).toContainText('Deniz is taking your 10 XLM.');
  await week.getByRole('button', { name: 'Your day 2' }).click();
  await expect(week).toContainText('A tie.');
  await week.getByRole('button', { name: 'Your day 4' }).click();
  await expect(week).toContainText('You win.');
});

test('keeps the chosen theme, and leads to the start page', async ({ page }) => {
  await page.goto('/tr');
  await page.getByRole('button', { name: 'Açık ve koyu' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('link', { name: 'Üç dakikada' }).first().click();
  await expect(page).toHaveURL('/play');
  await expect(page.getByLabel('Adın')).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByLabel('Your name')).toBeVisible();
});

test('explains the round in Turkish, and takes feedback without a wallet', async ({ page }) => {
  await page.goto('/dene');
  await expect(page.getByRole('heading', { name: 'Üç dakikada dene' })).toBeVisible();
  await page.getByRole('main').getByRole('link', { name: 'Fikrini yaz' }).click();
  await page.getByLabel('Ne anlaşılmadı').fill('Passkey penceresi açılmadı.');
  await page.getByRole('button', { name: 'Fikrimi gönder' }).click();
  await expect(page.getByText('Teşekkürler, bize ulaştı.')).toBeVisible();
});

test('keeps the way into the app in view on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
  const start = page.getByRole('banner').getByRole('link', { name: 'Start' });
  await expect(start).toBeInViewport();
  await start.click();
  await expect(page).toHaveURL('/start');
});

test('tells a week in messages, and can be paused', async ({ page }) => {
  await page.goto('/');
  const last = page.getByRole('listitem').filter({ hasText: 'rematch. tomorrow.' });
  const pause = page.getByRole('button', { name: 'Pause the conversation' });
  await page.getByRole('heading', { name: 'It starts with a dare' }).scrollIntoViewIfNeeded();
  await page.getByText('20 XLM locked in the contract').scrollIntoViewIfNeeded();
  await expect(last).toHaveCSS('opacity', '0');
  await pause.click();
  await expect(page.getByRole('button', { name: 'Play the conversation' })).toBeVisible();
});
