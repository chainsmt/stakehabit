import { expect, test } from '@playwright/test';
import { newUserPage } from './passkey';

// Needs a `practice` deployment in apps/api/.env.
test('plays a practice round alone', async ({ browser }) => {
  const page = await newUserPage(browser);
  await page.goto('/play');
  await page.getByLabel('Your name').fill('Ada');
  await page.getByRole('button', { name: 'Create wallet' }).click();

  // Adds test XLM by itself, because the new wallet is empty.
  await page
    .getByRole('button', { name: 'Play a practice round' })
    .click({ timeout: 60_000 });
  await expect(page.getByRole('region', { name: 'What to do now' })).toBeVisible({
    timeout: 90_000,
  });
  await expect(page.getByTestId('status')).toContainText(/Starts|Ends/, {
    timeout: 90_000,
  });
  // The opponent's number stays hidden until the day is over.
  const score = page.getByRole('region', { name: 'Score' });
  await expect(score).toBeVisible();

  const form = page.getByRole('form', { name: 'Check-in' });
  await expect(form.getByLabel('Your push-ups today')).toHaveValue('10', { timeout: 90_000 });
  await form.getByRole('button', { name: 'Check in' }).click();

  // The question comes at once, and does not wait for the payout.
  const question = page.getByRole('region', { name: 'One question' });
  await question
    .getByRole('button', { name: /^A duel with a friend/ })
    .click({ timeout: 45_000 });
  await expect(question.getByRole('status')).toContainText('would start a duel');
  await expect(question.getByRole('link', { name: 'Send on WhatsApp' })).toHaveAttribute(
    'href',
    /wa\.me.*try$/,
  );
  const feedback = question.getByRole('form', { name: 'Feedback' });
  await feedback.getByLabel('What was unclear').fill('The timer confused me.');
  await feedback.getByLabel('You may publish this').check();
  await expect(feedback.getByRole('textbox', { name: 'First name' })).toHaveValue('Ada');

  // What somebody is typing survives the payout.
  await expect(page.getByText('You won 10 XLM.')).toBeVisible({ timeout: 150_000 });
  await expect(feedback.getByLabel('What was unclear')).toHaveValue('The timer confused me.');
  await feedback.getByRole('button', { name: 'Send feedback' }).click();
  await expect(question.getByText('Thank you, we got it')).toBeVisible();

  const record = page.getByRole('region', { name: 'Record on Stellar' });
  const steps = record.getByRole('listitem');
  await expect(steps).toHaveCount(7, { timeout: 45_000 });
  await expect(steps.first()).toContainText('Ada staked');
  for (const day of [1]) {
    for (const name of ['Ada', 'Practice opponent']) {
      await expect(steps.filter({ hasText: `${name} signed day ${day}` })).toHaveCount(1);
      await expect(steps.filter({ hasText: `${name}, day ${day}: target` })).toHaveCount(1);
    }
  }
  await expect(steps.last()).toContainText('Pool paid to Ada');
  await record.getByRole('button', { name: 'Check the score myself' }).click();
  await expect(record.getByRole('status')).toHaveText(
    '2 results match Stellar, and none differ.',
    { timeout: 30_000 },
  );
  await page.reload();
  await expect(question.getByRole('button', { pressed: true })).toContainText('A duel');

  // It does not count in the statistics.
  await page.getByRole('link', { name: 'Profile' }).click();
  await expect(
    page.getByText('Your practice round is not in these numbers.'),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Statistics' }),
  ).toContainText('Challenges won0');
});
