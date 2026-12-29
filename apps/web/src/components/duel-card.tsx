import Link from 'next/link';
import type { Challenge } from '@/lib/api';
import {
  describeGoal,
  describeStatus,
  formatDuration,
  formatStake,
  getOpenDay,
} from '@/lib/describe';
import { describeLead, getOutcome, getSides } from '@/lib/duel';
import { getPicture } from '@/lib/habits';
import { t } from '@/lib/language';
import { CheckinForm } from './checkin-form';
import { ChevronIcon, ClockIcon } from './icons';
import { Thumb } from './ui';

/** A running challenge, with today's number in reach. */
export function TodayCard({
  challenge,
  now,
  onSaved,
}: {
  challenge: Challenge;
  now: number;
  onSaved: () => Promise<void>;
}) {
  const { you, friend } = getSides(challenge);
  const day = getOpenDay(challenge, now);
  if (!day || !you || !friend) return null;
  return (
    <li className="rounded-2xl bg-surface p-5 sm:p-6">
      <Link href={`/challenges/${challenge.id}`} className="group flex items-center gap-4">
        <Thumb picture={getPicture(challenge.category)} className="size-16 sm:size-20" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xl font-bold group-hover:underline group-hover:underline-offset-4">
            {challenge.title}
          </span>
          <span className="block text-muted">{describeLead(challenge)}</span>
        </span>
        <span className="text-3xl font-bold whitespace-nowrap tabular-nums sm:text-4xl">
          <span className="sr-only">{t('Score', 'Skor')}: </span>
          <span className="text-you">{you.successfulDays}</span>
          <span className="px-1.5 text-muted">:</span>
          {friend.successfulDays}
        </span>
      </Link>
      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-1 flex items-center gap-1.5 text-muted">
          <ClockIcon className="size-4" />
          {t(
            `${formatDuration(day.closesAt - now)} left today`,
            `Bugün için ${formatDuration(day.closesAt - now)} kaldı`,
          )}
        </p>
        <CheckinForm
          key={day.index}
          challenge={challenge}
          address={you.address ?? ''}
          day={day}
          saved={you.days[day.index]}
          onSaved={onSaved}
          compact
        />
      </div>
    </li>
  );
}

/** One line of a list of challenges. */
export function DuelRow({ challenge, now }: { challenge: Challenge; now: number }) {
  const { friend } = getSides(challenge);
  return (
    <li>
      <Link
        href={`/challenges/${challenge.id}`}
        className="-mx-3 flex items-center gap-4 rounded-2xl p-3 transition-colors hover:bg-surface"
      >
        <Thumb picture={getPicture(challenge.category)} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{challenge.title}</span>
          <span className="block truncate text-muted">
            {friend
              ? t(`Against ${friend.name}`, `Rakip: ${friend.name}`)
              : describeGoal(challenge)}
          </span>
        </span>
        <span className="max-w-[45%] text-right">
          <Result challenge={challenge} now={now} />
        </span>
        <ChevronIcon className="size-5 text-muted max-sm:hidden" />
      </Link>
    </li>
  );
}

function Result({ challenge, now }: { challenge: Challenge; now: number }) {
  const { you, friend } = getSides(challenge);
  const score = `${you?.successfulDays ?? 0} : ${friend?.successfulDays ?? 0}`;
  switch (getOutcome(challenge)) {
    case 'win':
      return (
        <>
          <span className="block font-bold whitespace-nowrap text-you">
            {t(`Won ${formatStake(challenge, 2n)}`, `${formatStake(challenge, 2n)} kazandın`)}
          </span>
          <span className="block text-muted tabular-nums">{score}</span>
        </>
      );
    case 'lose':
      return (
        <>
          <span className="block font-bold whitespace-nowrap">
            {t(`Lost ${formatStake(challenge)}`, `${formatStake(challenge)} kaybettin`)}
          </span>
          <span className="block text-muted tabular-nums">{score}</span>
        </>
      );
    case 'tie':
      return (
        <>
          <span className="block font-bold">{t('Tie', 'Berabere')}</span>
          <span className="block text-muted tabular-nums">{score}</span>
        </>
      );
    case 'cancelled':
      return <span className="text-muted">{t('Cancelled', 'İptal edildi')}</span>;
    default:
      return (
        <>
          <span className="block font-bold whitespace-nowrap">
            {formatStake(challenge, friend ? 2n : 1n)}
          </span>
          <span className="block text-sm text-muted">
            {challenge.status === 'open' && !challenge.practice
              ? t('Waiting for your friend', 'Arkadaşın bekleniyor')
              : describeStatus(challenge, now)}
          </span>
        </>
      );
  }
}
