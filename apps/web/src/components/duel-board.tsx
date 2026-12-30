'use client';

import { useState } from 'react';
import { formatNumber } from '@/lib/describe';
import { t } from '@/lib/language';
import { Avatar } from './ui';

export interface BoardDay {
  /** What the participant reported, if anything. */
  value: number | null;
  /** `null` marks a day that has no final result yet. */
  success: boolean | null;
}

interface Side {
  name: string;
  /** For the initial, when `name` says "You". */
  fullName?: string | undefined;
  days: BoardDay[];
}

/** More days than this are folded around the current one. */
const FOLD = 7;

/** Two participants' days facing each other, with the pool between them. */
export function DuelBoard({
  left,
  right,
  pool,
  today,
}: {
  left: Side;
  right: Side;
  pool: string;
  /** Zero-based, while the challenge runs. */
  today: number | null;
}) {
  const [unfolded, setUnfolded] = useState(false);
  const total = left.days.length;
  const reached = left.days.findLastIndex((day) => day.success !== null);
  const last = Math.max(FOLD - 1, today ?? reached);
  const folded = !unfolded && total > FOLD;
  const first = folded ? last - FOLD + 1 : 0;
  const days = left.days.map((_, day) => day);
  const uncounted = [...left.days, ...right.days].some(
    ({ value, success }) => value !== null && success === null,
  );

  return (
    <div className="grid grid-cols-[1fr_auto_1fr] gap-x-3 sm:gap-x-5">
      <Heading side={left} you />
      <div className="self-center text-center">
        <p className="text-sm text-muted">{t('Pool', 'Havuz')}</p>
        <p className="font-bold whitespace-nowrap">{pool}</p>
      </div>
      <Heading side={right} />
      <ol className="col-span-3 mt-5 space-y-1.5">
        {days.slice(first, folded ? last + 1 : total).map((day) => (
          <li
            key={day}
            aria-current={day === today ? 'date' : undefined}
            className="grid grid-cols-[1fr_3.5rem_1fr] items-center gap-2"
          >
            <Mark side={left} day={day} metStyle="bg-you text-on-you" align="justify-end" />
            <span
              className={`text-center text-sm tabular-nums ${day === today ? 'font-bold' : 'font-medium text-muted'}`}
            >
              {day === today ? (
                t('Today', 'Bugün')
              ) : (
                <>
                  <span className="sr-only">{t('Day', 'Gün')} </span>
                  {day + 1}
                </>
              )}
            </span>
            <Mark side={right} day={day} metStyle="bg-rival text-on-rival" />
          </li>
        ))}
      </ol>
      {uncounted && (
        <p className="col-span-3 mt-3 text-sm text-muted">
          {t(
            'A number in a dashed box is saved. It counts in the score after the day ends.',
            'Kesik çizgili kutudaki sayı kaydedildi. Gün bitince skora eklenir.',
          )}
        </p>
      )}
      {total > FOLD && (
        <button
          type="button"
          className="col-span-3 mt-2 min-h-11 font-semibold underline underline-offset-4"
          onClick={() => setUnfolded(!unfolded)}
        >
          {unfolded
            ? t('Show fewer days', 'Daha az gün göster')
            : t(`Show all ${total} days`, `${total} günün tamamını göster`)}
        </button>
      )}
    </div>
  );
}

function Heading({ side, you = false }: { side: Side; you?: boolean }) {
  const score = side.days.filter((day) => day.success).length;
  return (
    <div className={`min-w-0 ${you ? '' : 'text-right'}`}>
      <div className={`flex items-center gap-2.5 ${you ? '' : 'flex-row-reverse'}`}>
        <Avatar name={side.fullName ?? side.name} you={you} />
        <p className="truncate font-semibold">{side.name}</p>
      </div>
      <p
        className={`mt-2 text-6xl leading-none font-bold tracking-[-0.04em] tabular-nums sm:text-7xl ${you ? 'text-you' : 'text-ink'}`}
      >
        {score}
        <span className="sr-only"> {t('successful days', 'başarılı gün')}</span>
      </p>
    </div>
  );
}

function Mark({
  side,
  day,
  metStyle,
  align = '',
}: {
  side: Side;
  day: number;
  metStyle: string;
  align?: string;
}) {
  const { value, success } = side.days[day] ?? { value: null, success: null };
  const label =
    success === null
      ? t('not finished', 'bitmedi')
      : success
        ? t('target met', 'hedef tuttu')
        : t('missed', 'kaçtı');
  const style =
    success === null
      ? 'border border-dashed border-muted/50'
      : success
        ? metStyle
        : 'bg-line';
  return (
    <span className={`flex h-9 min-w-0 items-center rounded-lg px-3 ${align} ${style}`}>
      <span className="sr-only">
        {side.name}: {label}
      </span>
      {value !== null && (
        <span className="truncate font-medium tabular-nums">{formatNumber(value)}</span>
      )}
    </span>
  );
}
