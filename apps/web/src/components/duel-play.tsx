'use client';

import { useState } from 'react';
import type { LandingCopy } from '@/lib/landing';

const TARGET = 20;
const LONGEST = 36;
// What each side reads on a good and on a bad day, in pages.
const yours = [[24, 12], [21, 6], [32, 15], [22, 0], [28, 11], [26, 9], [35, 14]] as const;
const theirs = [27, 23, 9, 20, 14, 31, 6];
const theirScore = theirs.filter((pages) => pages >= TARGET).length;

/** A week that visitors can change, to see what each score pays. */
export function DuelPlay({ copy }: { copy: LandingCopy['duel'] }) {
  const [met, setMet] = useState([true, false, true, false, false, true, false]);
  const score = met.filter(Boolean).length;
  const lead = Math.sign(score - theirScore);

  return (
    <section aria-label={copy.label} className="overflow-hidden">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-end gap-3 px-5 sm:px-8">
        <Score name={copy.you} score={score} color="text-you" />
        <p
          className="mb-1 rounded-full bg-pool px-5 py-2 text-xl font-bold whitespace-nowrap text-night transition-transform duration-500 ease-out motion-reduce:transition-none sm:text-2xl"
          style={{ transform: `translateX(${lead * -45}%)` }}
        >
          20 XLM
        </p>
        <div className="text-right">
          <Score name="Deniz" score={theirScore} color="text-rival-text" />
        </div>
      </div>

      <p
        aria-live="polite"
        className="mx-auto mt-4 min-h-14 sm:min-h-8 max-w-7xl px-5 text-center text-xl font-semibold sm:px-8 sm:text-2xl"
      >
        {lead > 0 ? copy.win : lead < 0 ? copy.lose : copy.tie}
      </p>

      <ol className="mt-3 space-y-1.5">
        {yours.map(([good, bad], day) => {
          const done = met[day]!;
          const pages = done ? good : bad;
          return (
            <li key={day} className="grid grid-cols-[1fr_2.5rem_1fr] items-center gap-1 sm:grid-cols-[1fr_4rem_1fr]">
              <button
                type="button"
                aria-pressed={done}
                aria-label={copy.day
                  .replace('{day}', String(day + 1))
                  .replace('{pages}', String(pages))}
                className="group flex h-11 w-full -outline-offset-4"
                onClick={() => setMet(met.map((value, i) => (i === day ? !value : value)))}
              >
                <Bar
                  pages={pages}
                  className={`justify-end rounded-r-md ${done ? 'bg-you text-on-you' : 'bg-line group-hover:bg-you/40'}`}
                />
              </button>
              <span className="text-center font-score text-2xl font-semibold text-muted tabular-nums" aria-hidden>
                {day + 1}
              </span>
              <span className="flex h-11 justify-end">
                <Bar
                  pages={theirs[day]!}
                  className={`rounded-l-md ${theirs[day]! >= TARGET ? 'bg-rival text-night' : 'bg-line'}`}
                />
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Score({ name, score, color }: { name: string; score: number; color: string }) {
  return (
    <div>
      <p className="text-lg font-semibold">{name}</p>
      <p className={`font-score text-8xl leading-[0.85] font-extrabold tabular-nums ${color}`}>
        {score}
      </p>
    </div>
  );
}

function Bar({ pages, className }: { pages: number; className: string }) {
  return (
    <span
      className={`flex h-full min-w-14 items-center px-3 font-score text-2xl font-semibold tabular-nums transition-[width,background-color] duration-300 motion-reduce:transition-none ${className}`}
      style={{ width: `${(pages / LONGEST) * 100}%` }}
    >
      {pages}
    </span>
  );
}
