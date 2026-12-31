import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const browser = vi.hoisted(() => ({
  startAuthentication: vi.fn(),
  startRegistration: vi.fn(),
  WebAuthnAbortService: { cancelCeremony: vi.fn() },
}));
vi.mock('@simplewebauthn/browser', () => browser);

import { cancelPrompt, isPromptOpen, onPromptChange, startAuthentication } from './passkey-prompt';

const options = { optionsJSON: { challenge: 'x' } };

describe('a Passkey prompt', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('passes the answer on and closes', async () => {
    browser.startAuthentication.mockResolvedValueOnce('answer');
    const changes: boolean[] = [];
    const leave = onPromptChange(() => changes.push(isPromptOpen()));
    await expect(startAuthentication(options)).resolves.toBe('answer');
    leave();
    expect(changes).toEqual([true, false]);
  });

  it('can be cancelled when the browser never answers', async () => {
    browser.startAuthentication.mockReturnValueOnce(new Promise(() => undefined));
    const answer = startAuthentication(options);
    cancelPrompt();
    await expect(answer).rejects.toMatchObject({ name: 'NotAllowedError' });
    expect(browser.WebAuthnAbortService.cancelCeremony).toHaveBeenCalled();
    expect(isPromptOpen()).toBe(false);
  });

  it('gives up by itself', async () => {
    browser.startAuthentication.mockReturnValueOnce(new Promise(() => undefined));
    const answer = expect(startAuthentication(options)).rejects.toMatchObject({ name: 'NotAllowedError' });
    await vi.advanceTimersByTimeAsync(90_000);
    await answer;
  });

  it('keeps a new prompt open when an old one ends', async () => {
    browser.startAuthentication.mockReturnValue(new Promise(() => undefined));
    const first = startAuthentication(options).catch(() => 'stopped');
    const second = startAuthentication(options).catch(() => 'stopped');
    await expect(first).resolves.toBe('stopped');
    expect(isPromptOpen()).toBe(true);
    cancelPrompt();
    await second;
  });
});
