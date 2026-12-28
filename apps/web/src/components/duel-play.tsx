'use client';

import { useState } from 'react';
import type { LandingCopy } from '@/lib/landing';
import { Phone } from './phone';

const TARGET = 20;
// What each side reads on a good and on a bad day, in pages.
const yours = [[24, 12], [21, 6], [32, 15], [22, 0], [28, 11], [26, 9], [35, 14]] as const;
const theirs = [27, 23, 9, 20, 14, 31, 6];
const theirScore = theirs.filter((pages) => pages >= TARGET).length;

/** The score screen of the app, with days that visitors can change. */
export function DuelPlay({ copy }: { copy: LandingCopy['duel'] }) {
  const [met, setMet] = useState([true, false, true, false, false, true, false]);
  const score = met.filter(Boolean).length;
  const lead = Math.sign(score - theirScore);

  return (
    <Phone>
      <section aria-label={copy.label} className="px-5 pt-8 pb-5">
        <h2 className="text-xl font-bold tracking-tight">{copy.goal}</h2>
        <p className="text-muted">{copy.hint}</p>
        <div className="mt-5 flex justify-between">
          <Score name={copy.you} score={score} color="text-you" />
          <div className="text-right">
            <Score name="Deniz" score={theirScore} color="text-ink" />
          </div>
        </div>
        <ol className="mt-3">
          {yours.map(([good, bad], day) => {
            const done = met[day]!;
            const pages = done ? good : bad;
            return (
              <li key={day} className="grid grid-cols-[1fr_1.75rem_1fr] items-center">
                <button
                  type="button"
                  aria-pressed={done}
                  aria-label={copy.day
                    .replace('{day}', String(day + 1))
                    .replace('{pages}', String(pages))}
                  className="group flex h-11 items-center"
                  onClick={() => setMet(met.map((value, i) => (i === day ? !value : value)))}
                >
                  <Mark
                    pages={pages}
                    className={`justify-end ${done ? 'bg-you text-on-you' : 'bg-line group-hover:bg-you-soft'}`}
                  />
                </button>
                <span className="text-center text-sm font-medium text-muted tabular-nums" aria-hidden>
                  {day + 1}
                </span>
                <Mark
                  pages={theirs[day]!}
                  className={theirs[day]! >= TARGET ? 'bg-rival text-on-rival' : 'bg-line'}
                />
              </li>
            );
          })}
        </ol>
        <div
          className={`mt-3 rounded-2xl p-4 transition-colors duration-300 ${lead > 0 ? 'bg-you-soft' : 'bg-surface'}`}
        >
          <p className="flex items-baseline justify-between font-medium">
            {copy.pool}
            <strong className="text-xl tabular-nums">20 XLM</strong>
          </p>
          <p aria-live="polite" className="mt-1 min-h-12 leading-6">
            {lead > 0 ? copy.win : lead < 0 ? copy.lose : copy.tie}
          </p>
        </div>
      </section>
    </Phone>
  );
}

function Score({ name, score, color }: { name: string; score: number; color: string }) {
  return (
    <div>
      <p className="font-medium">{name}</p>
      <p className={`text-7xl leading-none font-bold tracking-[-0.04em] tabular-nums ${color}`}>
        {score}
      </p>
    </div>
  );
}

function Mark({ pages, className }: { pages: number; className: string }) {
  return (
    <span
      className={`flex h-9 w-full items-center rounded-lg px-3 font-medium tabular-nums transition-colors duration-200 ${className}`}
    >
      {pages}
    </span>
  );
}
