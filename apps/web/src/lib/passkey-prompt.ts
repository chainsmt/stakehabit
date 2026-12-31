import {
  startAuthentication as authenticate,
  startRegistration as register,
  WebAuthnAbortService,
} from '@simplewebauthn/browser';

/** Browsers end a request after a minute. This is for those that never do. */
const PATIENCE_MS = 90_000;

let stop: (() => void) | undefined;
const listeners = new Set<() => void>();

function setStop(next: typeof stop) {
  stop = next;
  listeners.forEach((listener) => listener());
}

/**
 * Some browsers show no Passkey prompt and never answer, not even when they
 * are asked to stop. So the wait ends here, whatever the browser does.
 */
async function ask<T>(ceremony: () => Promise<T>): Promise<T> {
  stop?.();
  let mine: typeof stop;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<T>((resolve, reject) => {
      mine = () => {
        reject(new DOMException('The Passkey request was stopped', 'NotAllowedError'));
        WebAuthnAbortService.cancelCeremony();
      };
      ceremony().then(resolve, reject);
      timer = setTimeout(mine, PATIENCE_MS);
      setStop(mine);
    });
  } finally {
    clearTimeout(timer);
    if (stop === mine) setStop(undefined);
  }
}

export const startAuthentication: typeof authenticate = (options) =>
  ask(() => authenticate(options));

export const startRegistration: typeof register = (options) =>
  ask(() => register(options));

export function cancelPrompt() {
  stop?.();
}

export function isPromptOpen() {
  return stop !== undefined;
}

export function onPromptChange(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
