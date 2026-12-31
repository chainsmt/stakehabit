import { t } from './language';

/** Contract errors a person can run into, by code. */
const getContractErrors = (): Record<string, string> => ({
  3: t('New challenges are paused right now. Existing stakes are safe.', 'Yeni düellolar şu an durduruldu. Yatırılmış olanlar güvende.'),
  11: t('This invitation has expired.', 'Bu davetin süresi doldu.'),
  12: t('This invitation link is not valid. Ask your friend for the full link.', 'Bu davet linki geçerli değil. Arkadaşından tam linki iste.'),
  13: t('You cannot join your own challenge. Send the link to a friend.', 'Kendi düellona katılamazsın. Linki bir arkadaşına gönder.'),
  16: t('This day is not over yet. Try again in a moment.', 'Bu gün henüz bitmedi. Birazdan tekrar dene.'),
  19: t('Daily results are still being recorded. Try again in a few minutes.', 'Günlük sonuçlar hâlâ kaydediliyor. Birkaç dakika sonra tekrar dene.'),
  20: t('There is nothing to claim.', 'Alınacak bir şey yok.'),
  // Of the referee.
  101: t('This day is already over, so it can no longer be signed.', 'Bu gün bitti, artık imzalanamaz.'),
});

/** Texts of Stellar and the wallet kit that help a developer, not a person. */
const TECHNICAL = /HostError|simulat|\bXDR\b|\btx[A-Z_]|Error\(\w+,|\bAAAA[\w+/]{16}|^\s*[[{]/i;

/** The full error is in the console. */
function tryAgain(en?: string, tr?: string): string {
  const text = t('Stellar did not accept this. Wait a few seconds and try again.', 'Stellar bunu kabul etmedi. Birkaç saniye bekleyip tekrar dene.');
  return en && tr ? `${text} (${t(en, tr)})` : text;
}

export function describeError(error: unknown): string {
  for (let e = error; e instanceof Error; e = e.cause) {
    if (e.name === 'NotAllowedError') {
      return t('The Passkey request was cancelled or timed out. Try again.', 'Passkey isteği iptal edildi ya da süresi doldu. Tekrar dene.');
    }
    const code = /Error\(Contract, #(\d+)\)/.exec(e.message)?.[1];
    if (code) {
      return (
        getContractErrors()[code] ??
        tryAgain(`code ${code}`, `kod ${code}`)
      );
    }
  }
  // Stellar RPC errors are plain objects with a message.
  const { message } = (error ?? {}) as { message?: unknown };
  if (typeof message === 'string' && TECHNICAL.test(message)) return tryAgain();
  return typeof message === 'string' && message
    ? message
    : t('Something went wrong. Try again.', 'Bir sorun oluştu. Tekrar dene.');
}
