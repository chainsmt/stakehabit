import type { Browser, Page } from '@playwright/test';

/** Opens a page in its own profile with a virtual Passkey authenticator. */
export async function newUserPage(browser: Browser): Promise<Page> {
  return (await newDevice(browser)).page;
}

/** Like newUserPage, with access to the Passkeys that it stores. */
export async function newDevice(browser: Browser) {
  const page = await (await browser.newContext()).newPage();
  page.on('console', async (message) => {
    if (message.type() !== 'error') return;
    const values = await Promise.all(
      message.args().map((arg) => arg.jsonValue().catch(() => String(arg))),
    );
    console.log('Browser error:', ...values);
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return { page, cdp, authenticatorId };
}
