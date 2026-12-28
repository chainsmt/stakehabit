export interface Schedule {
  startAt: Date | null;
  endAt: Date | null;
  durationDays: number;
}

/** Day length comes from the contract, where demo deployments shorten it. */
function dayMs({ startAt, endAt, durationDays }: Schedule): number {
  if (!startAt || !endAt) throw new Error('The challenge has not started');
  return (endAt.getTime() - startAt.getTime()) / durationDays;
}

/** Zero-based day that is open at `now`, or null outside the challenge. */
export function openDay(schedule: Schedule, now: Date): number | null {
  const { startAt, durationDays } = schedule;
  if (!startAt) return null;
  const day = Math.floor((now.getTime() - startAt.getTime()) / dayMs(schedule));
  return day >= 0 && day < durationDays ? day : null;
}

/** Number of days that have started at `now`. */
export function startedDays(schedule: Schedule, now: Date): number {
  if (!schedule.startAt || now < schedule.startAt) return 0;
  return Math.min(schedule.durationDays, closedDays(schedule, now) + 1);
}

/** Number of days that have closed at `now`. */
export function closedDays(schedule: Schedule, now: Date): number {
  const { startAt, durationDays } = schedule;
  if (!startAt) return 0;
  const elapsed = now.getTime() - startAt.getTime();
  return Math.min(
    durationDays,
    Math.max(0, Math.floor(elapsed / dayMs(schedule))),
  );
}
