import type { Challenge } from '@/lib/api';
import { formatDuration, getOpenDay } from '@/lib/describe';
import { getSides } from '@/lib/duel';
import { t } from '@/lib/language';
import { CheckIcon } from './icons';
import { Panel } from './ui';

/** Says what to do now, and what is left until the round is over. */
export function PracticeGuide({
  challenge,
  now,
  answered,
}: {
  challenge: Challenge;
  now: number;
  /** Whether the person has answered the question about the game. */
  answered: boolean;
}) {
  const days = challenge.durationDays;
  const step = getStep(challenge, now, answered);
  if (step === null) return null;
  const steps = [
    t('The opponent joins', 'Rakip katılır'),
    ...Array.from({ length: days }, (_, day) =>
      days === 1
        ? t('Enter your number', 'Sayını gir')
        : t(`Enter your number for day ${day + 1}`, `${day + 1}. günün sayısını gir`),
    ),
    t('Answer one question', 'Tek soruyu yanıtla'),
    t('The payout arrives', 'Ödeme gelir'),
  ];
  return (
    <Panel title={t('What to do now', 'Şimdi ne yapmalısın?')}>
      <p className="mt-1">{describeNow(challenge, now, answered)}</p>
      {/* The form and the question have to stay close on phones. */}
      <ol className={`mt-4 space-y-1.5 ${step > 0 && step <= days + 1 ? 'max-lg:hidden' : ''}`}>
        {steps.map((text, index) => (
          <li
            key={text}
            aria-current={index === step ? 'step' : undefined}
            className="flex items-center gap-3 text-muted aria-[current=step]:font-semibold aria-[current=step]:text-ink"
          >
            <span className="grid size-6 shrink-0 place-items-center tabular-nums">
              {index < step ? <CheckIcon className="size-5 text-you" /> : index + 1}
            </span>
            {text}
            {index < step && <span className="sr-only">{t('Over', 'Bitti')}</span>}
          </li>
        ))}
      </ol>
    </Panel>
  );
}

/** Whether the person entered the last number, so only waiting is left. */
export function hasPlayed(challenge: Challenge): boolean {
  const last = getSides(challenge).you?.days[challenge.durationDays - 1];
  return (last?.value ?? null) !== null;
}

/** Index of the current step. Null when there is nothing left to explain. */
function getStep(challenge: Challenge, now: number, answered: boolean): number | null {
  if (challenge.status === 'open') return 0;
  if (challenge.status !== 'active') return null;
  const days = challenge.durationDays;
  if (hasPlayed(challenge)) return days + (answered ? 2 : 1);
  if (Date.parse(challenge.endAt ?? '') <= now) return days + 2;
  return 1 + (getOpenDay(challenge, now)?.index ?? 0);
}

function describeNow(challenge: Challenge, now: number, answered: boolean): string {
  if (challenge.status === 'open') {
    return t(
      'Your stake is in. The opponent joins within a few seconds. Keep this page open.',
      'Paran yatırıldı. Rakip birkaç saniye içinde katılır. Bu sayfayı açık tut.',
    );
  }
  const over = Date.parse(challenge.endAt ?? '') <= now;
  if (hasPlayed(challenge)) {
    const payout = over
      ? t('The payout usually arrives within half a minute.', 'Ödeme genellikle yarım dakika içinde gelir.')
      : t(
          `The day ends in ${formatDuration(Date.parse(challenge.endAt ?? '') - now)}, then the payout comes.`,
          `Gün ${formatDuration(Date.parse(challenge.endAt ?? '') - now)} sonra bitiyor, ardından ödeme gelecek.`,
        );
    return answered
      ? payout
      : `${t('Saved. Answer one question while you wait.', 'Kaydedildi. Beklerken tek bir soruyu yanıtla.')} ${payout}`;
  }
  if (over) {
    return t(
      'Time is up. The result usually arrives within half a minute. Then we ask you one question.',
      'Süre bitti. Sonuç genellikle yarım dakika içinde gelir. Ardından sana tek bir soru soracağız.',
    );
  }
  const day = getOpenDay(challenge, now);
  if (!day) {
    const wait = formatDuration(Date.parse(challenge.startAt ?? '') - now);
    return t(
      `The day starts in ${wait}. Then you enter one number. Keep this page open.`,
      `Gün ${wait} sonra başlıyor. O zaman tek bir sayı gireceksin. Bu sayfayı açık tut.`,
    );
  }
  const left = formatDuration(day.closesAt - now);
  if ((getSides(challenge).you?.days[day.index]?.value ?? null) === null) {
    return t(
      `Press "Check in" below and confirm. ${challenge.dailyTarget} or more wins the day. It is practice, so you do not have to do the push-ups. You have ${left}.`,
      `Aşağıda "Sonucu gir"e bas ve onayla. ${challenge.dailyTarget} ve üstü günü kazandırır. Bu bir deneme, şınavları gerçekten çekmen gerekmez. Kalan süre: ${left}.`,
    );
  }
  return t(
    `Saved. Day ${day.index + 2} starts in ${left}, and you enter a number again.`,
    `Kaydedildi. ${day.index + 2}. gün ${left} sonra başlıyor, o zaman bir sayı daha gireceksin.`,
  );
}
