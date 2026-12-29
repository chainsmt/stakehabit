export type Language = 'en' | 'tr';

const KEY = 'language';
let language: Language = 'en';
const listeners = new Set<() => void>();

export const getLanguage = () => language;

/** For numbers and dates. */
export const getLocale = () => (language === 'tr' ? 'tr-TR' : 'en-GB');

export function subscribeLanguage(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function apply(next: Language) {
  language = next;
  document.documentElement.lang = next;
  for (const listener of listeners) listener();
}

export function setLanguage(next: Language) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Private windows can refuse storage. The choice then lasts for this page.
  }
  apply(next);
}

/** Pages that exist only in Turkish. Opening one is a choice too. */
const TURKISH_PAGES = ['/tr', '/dene'];

/** The person's own choice, or else the language of the browser. */
export function restoreLanguage() {
  if (TURKISH_PAGES.includes(window.location.pathname)) return setLanguage('tr');
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // The browser's language decides.
  }
  const chosen = saved ?? navigator.language;
  apply(chosen.startsWith('tr') ? 'tr' : 'en');
}

/**
 * Picks the text for the current language. Call it while rendering, not in a
 * constant of a module. The language provider renders everything again after
 * a change.
 */
export function t(en: string, tr: string): string {
  return language === 'tr' ? tr : en;
}
