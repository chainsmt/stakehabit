/** `null` marks a day that has no final result yet. */
export type DayResult = boolean | null;

interface Side {
  name: string;
  days: DayResult[];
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
      <p className="self-end rounded-full bg-pool px-4 py-1.5 text-lg font-bold whitespace-nowrap">
        {pool}
      </p>
      <Heading side={right} color="text-rival" align="text-right" />
      <ol className="col-span-3 mt-4 space-y-1.5">
        {left.days.map((result, day) => (
          <li
            key={day}
            className="grid grid-cols-[1fr_2.5rem_1fr] items-center gap-2"
          >
            <Mark result={result} name={left.name} color="bg-you" />
            <span className="text-center font-score text-xl font-semibold text-muted tabular-nums">
              <span className="sr-only">Day </span>
              {day + 1}
            </span>
            <Mark
              result={right.days[day] ?? null}
              name={right.name}
              color="bg-rival"
            />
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
  const score = side.days.filter(Boolean).length;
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
  result,
  name,
  color,
}: {
  result: DayResult;
  name: string;
  color: string;
}) {
  const label =
    result === null ? 'not finished' : result ? 'target met' : 'missed';
  const style =
    result === null
      ? 'border-2 border-dashed border-line'
      : result
        ? color
        : 'bg-line';
  return (
    <span className={`h-5 rounded-sm ${style}`}>
      <span className="sr-only">
        {name}: {label}
      </span>
    </span>
  );
}
