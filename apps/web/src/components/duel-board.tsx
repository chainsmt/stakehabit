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
      <p className="self-end rounded-full bg-pool text-night px-4 py-1.5 text-lg font-bold whitespace-nowrap">
        {pool}
      </p>
      <Heading side={right} color="text-rival-text" align="text-right" />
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
            <span className="text-center font-score text-xl font-semibold text-muted tabular-nums">
              <span className="sr-only">Day </span>
              {day + 1}
            </span>
            <Mark side={right} day={day} metStyle="bg-rival text-night" />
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
        className={`font-score text-8xl leading-[0.85] font-extrabold tabular-nums sm:text-9xl ${color}`}
      >
        {score}
        <span className="sr-only"> successful days</span>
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
    success === null ? 'not finished' : success ? 'target met' : 'missed';
  const style =
    success === null
      ? 'border-2 border-dashed border-line'
      : success
        ? metStyle
        : 'bg-line';
  return (
    <span
      className={`flex h-7 items-center rounded-sm px-2 ${align && 'justify-end'} ${style}`}
    >
      <span className="sr-only">
        {side.name}: {label}
      </span>
      {value !== null && (
        <span className="truncate font-score text-xl font-semibold tabular-nums">
          {value.toLocaleString('en-US')}
        </span>
      )}
    </span>
  );
}
