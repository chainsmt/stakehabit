/**
 * Whether a page runs in the browser inside another app, such as X. Those often
 * handle Passkeys differently from the browser of the device.
 */
export function isInAppBrowser(userAgent: string): boolean {
  return /; wv\)|\bTwitter|FBAN|FBAV|Instagram|LinkedInApp|\bLine\/|Telegram|Snapchat|TikTok|musical_ly/.test(userAgent);
}
