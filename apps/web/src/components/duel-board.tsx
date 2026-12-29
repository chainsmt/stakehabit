import { formatNumber } from '@/lib/describe';
import { t } from '@/lib/language';
export interface BoardDay {
  /** What the participant reported, if anything. */
  value: number | null;
  /** `null` marks a day that has no final result yet. */
  success: boolean | null;
}

interface Side {
  name: string;
  days: BoardDay[];
}

/** Two participants' days facing each other, with the pool between them. */
export function DuelBoard({
  left,
  right,
  pool,
}: {
  left: Side;
  right: Side;
  pool: string;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] gap-x-3 sm:gap-x-5">
      <Heading side={left} color="text-you" />
      <p className="self-end rounded-lg bg-you-soft px-3 py-1.5 font-semibold whitespace-nowrap">
        {pool}
      </p>
      <Heading side={right} color="text-ink" align="text-right" />
      <ol className="col-span-3 mt-4 space-y-1.5">
        {left.days.map((_, day) => (
          <li
            key={day}
            className="grid grid-cols-[1fr_2.5rem_1fr] items-center gap-2"
          >
            <Mark
              side={left}
              day={day}
              metStyle="bg-you text-on-you"
              align="text-right"
            />
            <span className="text-center text-sm font-medium text-muted tabular-nums">
              <span className="sr-only">{t('Day', 'Gün')} </span>
              {day + 1}
            </span>
            <Mark side={right} day={day} metStyle="bg-rival text-on-rival" />
          </li>
        ))}
      </ol>
    </div>
  );
}

function Heading({
  side,
  color,
  align = '',
}: {
  side: Side;
  color: string;
  align?: string;
}) {
  const score = side.days.filter((day) => day.success).length;
  return (
    <div className={align}>
      <p className="truncate text-lg font-semibold">{side.name}</p>
      <p
        className={`text-7xl leading-none font-bold tracking-[-0.04em] tabular-nums sm:text-8xl ${color}`}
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
    success === null ? t('not finished', 'bitmedi') : success ? t('target met', 'hedef tuttu') : t('missed', 'kaçtı');
  const style =
    success === null
      ? 'border border-dashed border-muted/50'
      : success
        ? metStyle
        : 'bg-line';
  return (
    <span
      className={`flex h-8 items-center rounded-lg px-2.5 ${align && 'justify-end'} ${style}`}
    >
      <span className="sr-only">
        {side.name}: {label}
      </span>
      {value !== null && (
        <span className="truncate font-medium tabular-nums">
          {formatNumber(value)}
        </span>
      )}
    </span>
  );
}
