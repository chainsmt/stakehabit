import { expect, test, type Page } from '@playwright/test';
import { newUserPage } from './passkey';

async function checkIn(page: Page, day: number, value: string) {
  const form = page.getByRole('form', { name: 'Check-in' });
  await expect(form).toContainText(`Day ${day}`, { timeout: 90_000 });
  await form.getByLabel('Your push-ups today').fill(value);
  await form.getByRole('button', { name: 'Check in' }).click();
  await expect(
    form.getByRole('button', { name: 'Update check-in' }),
  ).toBeVisible();
}

// Needs a `practice` deployment in apps/api/.env.
test('plays a practice round alone', async ({ browser }) => {
  const page = await newUserPage(browser);
  await page.goto('/start');
  await page.getByLabel('Your name').fill('Ada');
  await page.getByRole('button', { name: 'Create wallet' }).click();

  // Adds test XLM by itself, because the new wallet is empty.
  await page
    .getByRole('button', { name: 'Play a practice round' })
    .click({ timeout: 60_000 });
  await expect(page.getByTestId('status')).toContainText(/Starts|Ends/, {
    timeout: 90_000,
  });
  await expect(page.getByRole('region', { name: 'Score' })).not.toContainText('12');

  await checkIn(page, 1, '15');
  await checkIn(page, 2, '10');
  await expect(page.getByText('You won 10 XLM.')).toBeVisible({
    timeout: 150_000,
  });

  const record = page.getByRole('region', { name: 'Record on Stellar' });
  await expect(record.getByRole('listitem')).toContainText(
    ['Ada staked', 'Practice opponent staked', 'Ada, day 1', 'opponent, day 1', 'Ada, day 2', 'opponent, day 2', 'Pool paid to Ada'],
    { timeout: 45_000 },
  );
  await record.getByRole('button', { name: 'Check the score myself' }).click();
  await expect(record.getByRole('status')).toHaveText(
    '4 results match Stellar, and none differ.',
    { timeout: 30_000 },
  );
  const question = page.getByRole('region', { name: 'One question' });
  await question.getByRole('button', { name: /^A duel with a friend/ }).click();
  await expect(question.getByRole('status')).toContainText('would start a duel');
  await page.reload();
  await expect(question.getByRole('button', { pressed: true })).toContainText('A duel');

  // It does not count in the statistics.
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(
    page.getByRole('region', { name: 'Statistics' }),
  ).toContainText('Challenges won0');
});
