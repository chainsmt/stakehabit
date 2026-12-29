import type { Challenge } from '@/lib/api';
import { formatDuration, getOpenDay } from '@/lib/describe';
import { getSides } from '@/lib/duel';
import { t } from '@/lib/language';
import { CheckIcon } from './icons';
import { Panel } from './ui';

/** Says what to do now, and what is left until the round is over. */
export function PracticeGuide({ challenge, now }: { challenge: Challenge; now: number }) {
  const step = getStep(challenge, now);
  if (step === null) return null;
  const steps = [
    t('The opponent joins', 'Rakip katılır'),
    t('Enter your number for day 1', '1. günün sayısını gir'),
    t('Enter your number for day 2', '2. günün sayısını gir'),
    t('The payout arrives', 'Ödeme gelir'),
    t('Answer one question', 'Tek soruyu yanıtla'),
  ];
  return (
    <Panel title={t('What to do now', 'Şimdi ne yapmalısın?')}>
      <p className="mt-1">{describeNow(challenge, now)}</p>
      {/* While a day is open, the form has to stay close on phones. */}
      <ol className={`mt-4 space-y-1.5 ${step === 1 || step === 2 ? 'max-lg:hidden' : ''}`}>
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

/** Index of the current step. Null when there is nothing left to explain. */
function getStep(challenge: Challenge, now: number): number | null {
  if (challenge.status === 'open') return 0;
  if (challenge.status !== 'active') return null;
  if (Date.parse(challenge.endAt ?? '') <= now) return 3;
  return 1 + (getOpenDay(challenge, now)?.index ?? 0);
}

function describeNow(challenge: Challenge, now: number): string {
  if (challenge.status === 'open') {
    return t(
      'Your stake is in. The opponent joins within a few seconds. Keep this page open.',
      'Paran yatırıldı. Rakip birkaç saniye içinde katılır. Bu sayfayı açık tut.',
    );
  }
  if (Date.parse(challenge.endAt ?? '') <= now) {
    return t(
      'Both days are over. The payout usually arrives within half a minute. Then we ask you one question.',
      'İki gün de bitti. Ödeme genellikle yarım dakika içinde gelir. Ardından sana tek bir soru soracağız.',
    );
  }
  const day = getOpenDay(challenge, now);
  if (!day) {
    const wait = formatDuration(Date.parse(challenge.startAt ?? '') - now);
    return t(`Day 1 starts in ${wait}. Keep this page open.`, `1. gün ${wait} sonra başlıyor. Bu sayfayı açık tut.`);
  }
  const left = formatDuration(day.closesAt - now);
  if ((getSides(challenge).you?.days[day.index]?.value ?? null) === null) {
    return t(
      `Type a number below, press "Check in", and confirm. ${challenge.dailyTarget} or more wins the day. It is practice, so you do not have to do the push-ups. This day ends in ${left}.`,
      `Aşağıya bir sayı yaz, "Sonucu gir"e bas ve onayla. ${challenge.dailyTarget} ve üstü günü kazandırır. Bu bir deneme, şınavları gerçekten çekmen gerekmez. Bu günün bitmesine ${left} var.`,
    );
  }
  return day.index + 1 < challenge.durationDays
    ? t(
        `Saved. Day ${day.index + 2} starts in ${left}, and you enter a number again.`,
        `Kaydedildi. ${day.index + 2}. gün ${left} sonra başlıyor, o zaman bir sayı daha gireceksin.`,
      )
    : t(
        `Saved, that was the last one. The day ends in ${left}, then the payout comes.`,
        `Kaydedildi, bu sonuncuydu. Gün ${left} sonra bitiyor, ardından ödeme gelecek.`,
      );
}
