import { expect, test, type Browser, type Page } from '@playwright/test';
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

async function create(page: Page, title: string): Promise<string> {
  await page.goto('/challenges/new');
  await page.getByLabel('Name').fill(title);
  await page.getByLabel('Daily target').fill('20');
  await page.getByLabel('Unit').fill('pages');
  await page.getByLabel('Number of days').fill('1');
  await page.getByRole('button', { name: 'Create and stake' }).click();
  await expect(page.getByTestId('status')).toContainText('Waiting', {
    timeout: 45_000,
  });
  return (await page.getByTestId('invite-link').textContent())!;
}

async function newCreator(browser: Browser): Promise<Page> {
  const page = await newUserPage(browser);
  await page.goto('/');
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
});

test('shares and joins a challenge', async ({ browser }) => {
  const creator = await newCreator(browser);
  const link = await create(creator, 'Read together');

  const friend = await newUserPage(browser);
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
  await expect(creator.getByTestId('status')).toContainText(/Starts|Ends/, {
    timeout: 20_000,
  });
  await expect(creator.getByText('Deniz', { exact: true })).toBeVisible();
  await expect(creator.getByText('20 XLM', { exact: true })).toBeVisible();
});
