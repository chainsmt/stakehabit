/** Opens the share menu of the device. */
export async function share(text: string, url: string): Promise<void> {
  try {
    await navigator.share({ text, url });
  } catch (error) {
    // Closing the share menu is not a failure.
    if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
  }
}

export function getWhatsAppLink(text: string, url: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
}
