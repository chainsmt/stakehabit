import { openDay } from '../checkins/days.js';

const HOUR_MS = 3_600_000;
/** Old news is not worth a notification. */
const NEWS_MS = 48 * HOUR_MS;
/** Reminders go out in the last part of the day, 3 hours for a real day. */
const REMINDER_SHARE = 1 / 8;

export interface NoticeInput {
  title: string;
  status: string;
  dailyTarget: number;
  targetUnit: string;
  durationDays: number;
  joinDeadline: Date | null;
  startAt: Date | null;
  endAt: Date | null;
  participants: {
    userId: string;
    role: string;
    successfulDays: number;
    user: { name: string };
  }[];
  checkins: { userId: string; dayIndex: number; measuredValue: number | null }[];
}

export type Language = 'en' | 'tr';

export interface Notice {
  userId: string;
  kind: string;
  title: string;
  body: Record<Language, string>;
}

/** Everything the participants should hear about a challenge right now. */
export function getNotices(challenge: NoticeInput, now: Date): Notice[] {
  const { status, title, participants, endAt, joinDeadline } = challenge;
  const isNews = (at: Date | null) =>
    at !== null && at <= now && now.getTime() - at.getTime() < NEWS_MS;

  if (status === 'active') {
    return [...joined(challenge), ...reminders(challenge, now)];
  }
  if (status === 'settled' && isNews(endAt)) {
    return participants.map((you) => {
      const friend = participants.find(({ userId }) => userId !== you.userId);
      const difference = you.successfulDays - (friend?.successfulDays ?? 0);
      const body =
        difference > 0
          ? {
              en: 'You won. The pool is in your wallet.',
              tr: 'Kazandın. Havuz cüzdanında.',
            }
          : difference < 0
            ? {
                en: `${friend?.user.name} won this one. Play again?`,
                tr: `Bu sefer ${friend?.user.name} kazandı. Tekrar oynar mısın?`,
              }
            : {
                en: 'It is a tie. Your stake is back in your wallet.',
                tr: 'Berabere. Yatırdığın miktar cüzdanına döndü.',
              };
      return { userId: you.userId, kind: 'settled', title, body };
    });
  }
  if (status === 'cancelled' && isNews(joinDeadline)) {
    return participants.map(({ userId }) => ({
      userId,
      kind: 'expired',
      title,
      body: {
        en: 'Nobody joined in time. Your stake is back in your wallet.',
        tr: 'Süresi içinde kimse katılmadı. Yatırdığın miktar cüzdanına döndü.',
      },
    }));
  }
  return [];
}

function joined({ title, participants }: NoticeInput): Notice[] {
  const creator = participants.find(({ role }) => role === 'creator');
  const friend = participants.find(({ role }) => role === 'opponent');
  if (!creator || !friend) return [];
  const { name } = friend.user;
  const body = {
    en: `${name} joined your challenge.`,
    tr: `${name} düellona katıldı.`,
  };
  return [{ userId: creator.userId, kind: 'joined', title, body }];
}

function reminders(challenge: NoticeInput, now: Date): Notice[] {
  const { startAt, endAt, durationDays, dailyTarget, targetUnit } = challenge;
  const day = openDay(challenge, now);
  if (day === null || !startAt || !endAt) return [];
  const length = (endAt.getTime() - startAt.getTime()) / durationDays;
  const left = startAt.getTime() + (day + 1) * length - now.getTime();
  if (left > length * REMINDER_SHARE) return [];

  return challenge.participants.flatMap(({ userId }) => {
    const done =
      challenge.checkins.find(
        (c) => c.userId === userId && c.dayIndex === day,
      )?.measuredValue ?? 0;
    if (done >= dailyTarget) return [];
    const missing = (locale: string) =>
      `${(dailyTarget - done).toLocaleString(locale)} ${targetUnit}`;
    return {
      userId,
      kind: `reminder-${day}`,
      title: challenge.title,
      body: {
        en: `${missing('en-US')} to go today. Check in before the day ends.`,
        tr: `Bugün ${missing('tr-TR')} kaldı. Gün bitmeden sonucunu gir.`,
      },
    };
  });
}
