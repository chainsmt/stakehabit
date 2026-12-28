'use client';

import { useEffect, useRef, useState } from 'react';
import type { LandingCopy } from '@/lib/landing';

/** Where each step starts in public/practice-round.mp4, in seconds. */
const STARTS = [0, 6, 14, 22];

/** A recording of the app, with steps that jump to their moment. */
export function Film({ copy }: { copy: LandingCopy['film'] }) {
  const video = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Plays only while it is on screen, and never by itself for people who
  // asked for less motion.
  useEffect(() => {
    const element = video.current;
    if (!element || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(
      ([entry]) =>
        entry?.isIntersecting
          ? void element.play().catch(() => undefined)
          : element.pause(),
      { threshold: 0.4 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function play(from?: number) {
    const element = video.current;
    if (!element) return;
    if (from !== undefined) element.currentTime = from;
    void element.play().catch(() => undefined);
  }

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto] lg:gap-20">
      <div>
        <h2 className="max-w-xl font-score text-5xl leading-[0.95] font-extrabold text-balance sm:text-7xl">
          {copy.title}
        </h2>
        <p className="mt-4 max-w-lg text-lg text-muted">{copy.intro}</p>
        <ol className="mt-8 max-w-xl">
          {copy.steps.map(([title, text], index) => (
            <li key={title}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                onClick={() => play(STARTS[index])}
                className={`grid w-full grid-cols-[2.5rem_1fr] border-l-8 py-3 pl-4 text-left ${index === step ? 'border-you' : 'border-line hover:border-muted'}`}
              >
                <span className="font-score text-4xl leading-none font-extrabold tabular-nums">
                  {index + 1}
                </span>
                <span>
                  <span className="block text-xl font-bold">{title}</span>
                  <span className="block text-lg text-muted">{text}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figure className="mx-auto w-full max-w-80">
        <div className="relative overflow-hidden rounded-[2.5rem] border-8 border-night bg-night">
          <video
            ref={video}
            src="/practice-round.mp4"
            poster="/practice-round.jpg"
            muted
            loop
            playsInline
            preload="none"
            aria-label={copy.label}
            className="block aspect-[412/800] w-full rounded-[2rem] object-cover object-top"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onTimeUpdate={(event) => {
              const time = event.currentTarget.currentTime;
              setStep(STARTS.findLastIndex((start) => time >= start));
            }}
          />
          <button
            type="button"
            aria-label={playing ? copy.pause : copy.play}
            onClick={() => (playing ? video.current?.pause() : play())}
            className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-pool text-night"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
              <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} />
            </svg>
          </button>
        </div>
        <figcaption className="mt-3 text-center text-muted">{copy.caption}</figcaption>
      </figure>
    </div>
  );
}
