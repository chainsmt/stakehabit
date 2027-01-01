'use client';

import { useEffect, useRef, useState } from 'react';
import type { LandingCopy } from '@/lib/landing';
import { Phone } from './phone';

/** How long the finished conversation stays before it starts again. */
const PAUSE = 6000;
/** The lines that are there when it starts: the day, the dare and the answer. */
const FIRST = 3;

/** A week between two friends, told in their messages. It plays in a loop. */
export function ChatStory({ copy }: { copy: LandingCopy['story'] }) {
  const box = useRef<HTMLDivElement>(null);
  const total = copy.lines.length;
  // Everything is visible until it plays, also without scripts and for people
  // who asked for less motion.
  const [shown, setShown] = useState(total);
  const [onScreen, setOnScreen] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!box.current) return;
    const moves = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry?.isIntersecting);
        setOnScreen(visible);
        if (!visible || started || !moves) return;
        started = true;
        setShown(FIRST);
        setPlaying(true);
      },
      { threshold: 0.1 },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !onScreen) return;
    const done = shown >= total;
    const wait = done ? PAUSE : 700 + copy.lines[shown]![1].length * 28;
    const timer = setTimeout(() => setShown(done ? FIRST : shown + 1), wait);
    return () => clearTimeout(timer);
  }, [playing, onScreen, shown, total, copy.lines]);

  return (
    <div ref={box}>
      <Phone>
        <div className="flex items-center gap-3 border-b border-line px-5 pt-5 pb-3">
          <span className="grid size-9 place-items-center rounded-full bg-rival font-semibold text-on-rival" aria-hidden>
            D
          </span>
          <p className="font-semibold">Deniz</p>
        </div>
        <ol className="flex flex-col gap-2 px-4 pt-4 pb-20">
          {copy.lines.map(([from, text], index) => (
            <li
              key={text}
              className={`transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none ${index < shown ? '' : 'translate-y-2 opacity-0'} ${looks[from]}`}
            >
              {from === 'you' && <span className="sr-only">{copy.you}: </span>}
              {from === 'friend' && <span className="sr-only">Deniz: </span>}
              {text}
            </li>
          ))}
        </ol>
        <button
          type="button"
          aria-label={playing ? copy.pause : copy.play}
          onClick={() => setPlaying(!playing)}
          className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-you text-on-you hover:bg-ink hover:text-paper"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} />
          </svg>
        </button>
      </Phone>
    </div>
  );
}

const looks = {
  day: 'mt-1 text-center text-sm font-medium text-muted',
  you: 'max-w-[82%] self-end rounded-2xl rounded-br-md bg-you px-4 py-2 text-on-you',
  friend: 'max-w-[82%] self-start rounded-2xl rounded-bl-md bg-surface px-4 py-2',
  app: 'my-1 rounded-2xl bg-you-soft px-4 py-2.5 text-center font-semibold',
};
