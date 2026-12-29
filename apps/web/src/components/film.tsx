'use client';

import { useEffect, useRef, useState } from 'react';
import type { LandingCopy } from '@/lib/landing';
import { Phone } from './phone';

/** Where each step starts in public/practice-round.mp4, in seconds. */
const STARTS = [0, 3.7, 12.4, 28.4];

/** A recording of the app, with steps that jump to their moment. */
export function Film({ copy }: { copy: LandingCopy['film'] }) {
  const video = useRef<HTMLVideoElement>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(false);

  // The poster is large, so it waits until the visitor comes close.
  useEffect(() => {
    if (!video.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setNear(true),
      { rootMargin: '800px' },
    );
    observer.observe(video.current);
    return () => observer.disconnect();
  }, []);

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
    <div className="grid items-center gap-12 lg:grid-cols-[1fr_auto] lg:gap-24">
      <div>
        <h2 className="font-display text-4xl leading-none font-extrabold tracking-[-0.02em] sm:text-6xl">
          {copy.title}
        </h2>
        <p className="mt-4 max-w-lg text-lg text-muted">{copy.intro}</p>
        <ol className="mt-8 max-w-xl space-y-1">
          {copy.steps.map(([title, text], index) => (
            <li key={title}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                onClick={() => play(STARTS[index])}
                className={`grid w-full grid-cols-[2.5rem_1fr] rounded-2xl p-4 text-left transition-colors ${index === step ? 'bg-paper' : 'hover:bg-paper/60'}`}
              >
                <span
                  className={`grid size-7 place-items-center rounded-full text-sm font-semibold ${index === step ? 'bg-you text-on-you' : 'bg-line'}`}
                >
                  {index + 1}
                </span>
                <span>
                  <span className="block text-lg font-semibold">{title}</span>
                  <span className="block text-muted">{text}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figure className="w-full lg:w-[21.5rem]">
        <Phone>
          <video
            ref={video}
            src="/practice-round.mp4"
            poster={near ? '/practice-round.jpg' : undefined}
            muted
            loop
            playsInline
            preload="none"
            aria-label={copy.label}
            className="block aspect-[103/200] w-full object-cover object-top"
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
            className="absolute right-4 bottom-4 grid size-12 place-items-center rounded-full bg-you text-on-you hover:bg-ink hover:text-paper"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
              <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z'} />
            </svg>
          </button>
        </Phone>
        <figcaption className="mt-4 text-center text-muted">{copy.caption}</figcaption>
      </figure>
    </div>
  );
}
