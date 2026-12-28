import { expect, test, type Browser, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { newUserPage } from './passkey';

async function signUp(page: Page, name: string) {
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Create wallet' }).click();
}

async function fund(page: Page) {
  await page.getByRole('button', { name: 'Add test XLM' }).click();
  await expect(page.getByTestId('balance-XLM')).toHaveText(/^\d,\d{3}/, {
    timeout: 45_000,
  });
}

async function create(
  page: Page,
  title: string,
  token = 'XLM',
): Promise<string> {
  await page.goto('/challenges/new');
  await page.getByLabel('Name').fill(title);
  await page.getByLabel('Daily target').fill('20');
  await page.getByLabel('Unit').fill('pages');
  await page.getByLabel('Number of days').fill('1');
  await page.getByLabel('Currency').selectOption(token);
  await page.getByRole('button', { name: 'Create and stake' }).click();
  await expect(page.getByTestId('status')).toContainText('Waiting', {
    timeout: 45_000,
  });
  return (await page.getByTestId('invite-link').textContent())!;
}

async function newCreator(browser: Browser): Promise<Page> {
  const page = await newUserPage(browser);
  await page.goto('/start');
  await signUp(page, 'Ada');
  await expect(page).toHaveURL('/challenges', { timeout: 60_000 });
  await page.getByRole('link', { name: 'Wallet' }).click();
  await fund(page);
  return page;
}

test('cancels an open challenge', async ({ browser }) => {
  const creator = await newCreator(browser);
  await create(creator, 'Cancelled challenge');
  await creator.getByRole('button', { name: 'Cancel and refund' }).click();
  await expect(creator.getByTestId('status')).toContainText('Cancelled', {
    timeout: 45_000,
  });
  await creator.getByRole('link', { name: 'Create it again' }).click();
  await expect(creator.getByLabel('Name')).toHaveValue('Cancelled challenge');
  await expect(creator.getByLabel('Unit')).toHaveValue('pages');
  await expectHistory(creator, ['+10 XLM', '−10 XLM']);
});

/** Opens the wallet until the indexed movements appear, newest first. */
async function expectHistory(page: Page, amounts: string[]) {
  const items = page
    .getByRole('region', { name: 'Stakes and payouts' })
    .getByRole('listitem');
  await expect(async () => {
    await page.goto('/wallet');
    await expect(items).toContainText(amounts, { timeout: 5_000 });
  }).toPass({ timeout: 45_000 });
}

async function checkIn(page: Page, value: string, note: string) {
  // Joining can be up to one whole day before the start.
  const form = page.getByRole('form', { name: 'Check-in' });
  await expect(form).toBeVisible({ timeout: 60_000 });
  await form.getByLabel('Your pages today').fill(value);
  await form.getByLabel('Note').fill(note);
  await form.getByRole('button', { name: 'Check in' }).click();
  await expect(form.getByRole('button')).toHaveText('Update check-in');
}

test('plays a challenge from invitation to payout', async ({ browser }) => {
  const [creator, friend] = await Promise.all([
    newCreator(browser),
    newUserPage(browser),
  ]);
  const link = await create(creator, 'Read together');

  await friend.goto(link);
  await expect(friend.getByRole('heading')).toHaveText('Ada challenged you');
  await signUp(friend, 'Deniz');
  const join = friend.getByRole('button', { name: 'Join and stake' });
  await join.click({ timeout: 60_000 });
  await expect(friend.getByText('does not have enough XLM')).toBeVisible();
  await friend.getByRole('link', { name: 'Open wallet' }).click();
  await fund(friend);
  await friend.goto(link);
  await join.click();
  await expect(friend.getByTestId('status')).toContainText(/Starts|Ends/, {
    timeout: 45_000,
  });

  await Promise.all([
    checkIn(creator, '25', 'Finished chapter 3'),
    checkIn(friend, '12', ''),
  ]);
  await expect(creator.getByTestId('progress')).toContainText('Target met');
  await expect(friend.getByTestId('progress')).toContainText('8 to go');

  // The API records both results and settles without anyone's help.
  await expect(creator.getByText('You won 20 XLM.')).toBeVisible({
    timeout: 120_000,
  });
  await expect(friend.getByText('Ada won 20 XLM.')).toBeVisible({
    timeout: 20_000,
  });
  await expect(friend.getByText('Finished chapter 3')).toBeVisible();

  await expectHistory(creator, ['+20 XLM', '−10 XLM']);
  await expect(creator.getByTestId('balance-XLM')).toHaveText(/^10,00\d/);
  await expectHistory(friend, ['−10 XLM']);
  await creator.getByRole('link', { name: 'StakeHabit' }).click();
  await expect(creator.getByText('Won so far')).toBeVisible();
  await expect(creator.getByRole('definition').last()).toHaveText('20 XLM');
});

test('returns both USDC stakes after a tie', async ({ browser }) => {
  const [creator, friend] = await Promise.all([
    newUserPage(browser),
    newUserPage(browser),
  ]);
  for (const [page, name] of [
    [creator, 'Ada'],
    [friend, 'Deniz'],
  ] as const) {
    await page.goto('/start');
    await signUp(page, name);
    await expect(page).toHaveURL('/challenges', { timeout: 60_000 });
    await page.getByRole('link', { name: 'Wallet' }).click();
    const address = await page.getByTestId('address').textContent();
    execFileSync('../../infrastructure/send-test-usdc.sh', [address!, '12'], {
      stdio: ['ignore', 'ignore', 'pipe'],
    });
  }

  const link = await create(creator, 'Tied challenge', 'USDC');
  await friend.goto(link);
  await friend.getByRole('button', { name: 'Join and stake 10 USDC' }).click();
  await expect(friend.getByTestId('status')).toContainText(/Starts|Ends/, {
    timeout: 45_000,
  });
  await Promise.all([checkIn(creator, '20', ''), checkIn(friend, '30', '')]);

  for (const page of [creator, friend]) {
    await expect(
      page.getByText('It is a tie. You got your 10 USDC back.'),
    ).toBeVisible({ timeout: 150_000 });
    await expectHistory(page, ['+10 USDC', '−10 USDC']);
    await expect(page.getByTestId('balance-USDC')).toHaveText('12');
  }

  await creator.getByRole('link', { name: 'Profile' }).click();
  const statistics = creator.getByRole('region', { name: 'Statistics' });
  await expect(statistics).toContainText('Challenges tied1');
  await expect(statistics).toContainText('Successful days1 of 1');
});

test('refunds an expired invitation', async ({ browser }) => {
  const creator = await newCreator(browser);
  const link = await create(creator, 'Nobody joins');
  // The `smoke` deployment keeps invitations open for 3 minutes.
  await expect(creator.getByTestId('status')).toContainText('Cancelled', {
    timeout: 240_000,
  });
  await expectHistory(creator, ['+10 XLM', '−10 XLM']);
  const visitor = await newUserPage(browser);
  await visitor.goto(link);
  await expect(
    visitor.getByText('This invitation is no longer open.'),
  ).toBeVisible();
});
