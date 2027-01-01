import Image, { getImageProps, type StaticImageData } from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import hero from '@/images/hero.webp';
import heroTall from '@/images/hero-tall.webp';
import minutes from '@/images/minutes.webp';
import pages from '@/images/pages.webp';
import alone from '@/images/payout-alone.webp';
import lose from '@/images/payout-lose.webp';
import tie from '@/images/payout-tie.webp';
import win from '@/images/payout-win.webp';
import pushUps from '@/images/push-ups.webp';
import rivals from '@/images/rivals.webp';
import rivalsTall from '@/images/rivals-tall.webp';
import vault from '@/images/vault.webp';
import water from '@/images/water.webp';
import type { LandingCopy } from '@/lib/landing';
import { buttonClass } from './button';
import { ChatStory } from './chat-story';
import { DuelPlay } from './duel-play';
import { Film } from './film';
import type { Language } from '@/lib/language';
import { SiteFooter, SiteHeader, StartLink } from './site';

/** In the order of the endings in the copy. */
const payouts = [win, lose, tie, alone];

const heading =
  'font-display text-4xl leading-none font-extrabold tracking-[-0.02em] sm:text-6xl';

export function Landing({ copy, language }: { copy: LandingCopy; language: Language }) {
  const { story, habits, endings, compare, proof, trust } = copy;
  return (
    <div lang={language}>
      <SiteHeader language={language} otherHref={language === 'tr' ? '/' : '/tr'} />
      <main>
        <div className="daylight relative isolate flex min-h-[calc(36rem+50vw)] flex-col bg-sun text-ink xl:min-h-[44rem]">
          <Backdrop wide={hero} tall={heroTall} alt={copy.picture} first />
          <Section className="w-full flex-1 pt-8 sm:pt-12 xl:grid xl:items-center xl:py-12">
            <div className="max-w-xl xl:max-w-[42%]">
              <h1
                className={`font-display leading-[0.95] font-extrabold tracking-[-0.025em] ${language === 'tr' ? 'text-[clamp(2.75rem,5vw,5rem)]' : 'text-[clamp(3rem,6.2vw,6rem)]'}`}
              >
                {copy.title}
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed sm:text-xl">{copy.intro}</p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <StartLink start={copy.start} open={copy.open} />
                <Link href="/demo" className={`${buttonClass('secondary')} min-h-14 text-lg`}>
                  {copy.watch}
                </Link>
              </div>
              <p className="mt-3 max-w-md">{copy.startNote}</p>
            </div>
          </Section>
        </div>

        <Section className="grid items-center gap-12 pt-20 sm:pt-28 lg:grid-cols-2 lg:gap-24">
          <div className="max-w-xl">
            <h2 className={heading}>{story.title}</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{story.intro}</p>
          </div>
          <ChatStory copy={story} />
        </Section>

        <Section className="py-20 sm:py-28">
          <h2 className={heading}>{habits.title}</h2>
          <p className="mt-4 text-lg text-muted sm:text-xl">{habits.intro}</p>
          <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-5 lg:auto-rows-[19rem] lg:grid-cols-4">
            <Habit name={habits.pages} image={pages} className="col-span-2 aspect-square lg:row-span-2 lg:aspect-auto" />
            <Habit name={habits.pushUps} image={pushUps} className="col-span-2 [&>img]:object-[50%_38%] aspect-[4/3] lg:aspect-auto" />
            <Habit name={habits.water} image={water} className="aspect-[4/5] lg:aspect-auto" />
            <Habit name={habits.minutes} image={minutes} dark className="aspect-[4/5] lg:aspect-auto" />
          </ul>
        </Section>

        <Section className="grid items-center gap-12 pb-20 sm:pb-28 lg:grid-cols-2 lg:gap-24">
          <DuelPlay copy={copy.duel} />
          <div className="max-w-xl max-lg:order-first">
            <h2 className={heading}>{copy.duel.title}</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted sm:text-xl">{copy.duel.intro}</p>
            <p className="mt-6 text-lg leading-relaxed">
              {copy.duel.study}{' '}
              <a
                href="https://doi.org/10.1001/jamainternmed.2019.3505"
                className="font-medium whitespace-nowrap underline underline-offset-4"
              >
                {copy.duel.source}
              </a>
            </p>
          </div>
        </Section>

        <div className="bg-surface">
          <Section className="py-20 sm:py-28">
            <Film copy={copy.film} />
          </Section>
        </div>

        <Section className="py-20 sm:py-28">
          <div className="max-w-2xl">
            <h2 className={heading}>{endings.title}</h2>
            <p className="mt-4 text-lg text-muted sm:text-xl">{endings.intro}</p>
          </div>
          <ul className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2">
            {endings.rows.map(({ when, why, you, friend }, index) => (
              <li key={when}>
                <Image src={payouts[index]!} alt="" sizes="(min-width: 40rem) 45vw, 92vw" className="w-full rounded-3xl" />
                <h3 className="mt-5 text-2xl font-bold tracking-tight">{when}</h3>
                <p className="text-lg text-muted">{why}</p>
                <dl className="mt-3 flex flex-wrap gap-x-8 text-lg">
                  <Payout label={endings.you} amount={you} none={endings.nothing} color="bg-you" />
                  {friend !== null && (
                    <Payout label={endings.friend} amount={friend} none={endings.nothing} color="bg-rival" />
                  )}
                </dl>
              </li>
            ))}
          </ul>
          <div className="mt-16 max-w-2xl">
            <h3 className="text-2xl font-bold tracking-tight">{endings.outage[0]}</h3>
            <p className="mt-1 text-lg text-muted">{endings.outage[1]}</p>
          </div>
        </Section>

        <div className="bg-night text-white lg:grid lg:grid-cols-2">
          <Image
            src={vault}
            alt=""
            sizes="(min-width: 64rem) 50vw, 100vw"
            className="aspect-[4/3] h-full w-full object-cover lg:aspect-auto"
          />
          <div className="px-5 py-16 sm:px-8 sm:py-24 lg:max-w-[40rem] lg:pl-16">
            <h2 className={heading}>{proof.title}</h2>
            <p className="mt-5 text-lg text-white/80">{proof.intro}</p>
            <ol className="mt-8 divide-y divide-white/20 border-y border-white/20 text-lg">
              {proof.transactions.map(([text, hash]) => (
                <li key={hash} className="flex items-center justify-between gap-6 py-2">
                  <span>{text}</span>
                  <a
                    href={`https://stellar.expert/explorer/testnet/tx/${hash}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${proof.link}: ${text}`}
                    className="flex min-h-11 shrink-0 items-center font-medium text-sun underline underline-offset-4 focus-visible:outline-white"
                  >
                    {proof.link}
                  </a>
                </li>
              ))}
            </ol>
            <code className="mt-10 block rounded-2xl bg-white/10 px-6 py-4 sm:text-lg">
              pnpm install && pnpm demo
            </code>
            <p className="mt-4 text-white/80">
              {proof.terminal}{' '}
              <a
                href="https://github.com/chainsmt/stakehabit"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-white underline underline-offset-4 focus-visible:outline-white"
              >
                {proof.code}
              </a>
            </p>
          </div>
        </div>

        <Section className="py-20 sm:py-28">
          <h2 className={heading}>{compare.title}</h2>
          <p className="mt-4 text-lg text-muted">{compare.intro}</p>
          <Comparison {...compare} />
        </Section>

        <Section className="grid gap-10 pb-20 sm:pb-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
          <h2 className={heading}>{trust.title}</h2>
          <dl className="divide-y divide-line">
            {trust.items.map(([title, text]) => (
              <div key={title} className="py-6 first:pt-0 last:pb-0">
                <dt className="text-xl font-semibold">{title}</dt>
                <dd className="mt-1 text-lg text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <div className="daylight relative isolate min-h-[calc(27rem+50vw)] bg-sun text-ink xl:grid xl:min-h-[38rem] xl:items-center">
          <Backdrop wide={rivals} tall={rivalsTall} alt="" />
          <Section className="w-full pt-14 xl:py-20">
            <div className="max-w-xl xl:max-w-[42%]">
              <h2 className="font-display text-5xl leading-[0.95] font-extrabold tracking-[-0.025em] lg:text-7xl">
                {copy.end.title}
              </h2>
              <p className="mt-4 text-xl">{copy.end.text}</p>
              <div className="mt-7">
                <StartLink start={copy.start} open={copy.open} />
              </div>
            </div>
          </Section>
        </div>
      </main>
      <SiteFooter language={language} />
    </div>
  );
}

function Section({ className, children }: { className: string; children: ReactNode }) {
  return (
    <section className={`mx-auto max-w-7xl px-5 sm:px-8 ${className}`}>{children}</section>
  );
}

/** A picture behind a whole section, framed differently for tall screens. */
function Backdrop({
  wide,
  tall,
  alt,
  first = false,
}: {
  wide: StaticImageData;
  tall: StaticImageData;
  alt: string;
  /** Whether it is on screen when the page opens. */
  first?: boolean;
}) {
  const common = { alt, sizes: '100vw' };
  const { props } = getImageProps({
    ...common,
    src: tall,
    ...(first && { loading: 'eager', fetchPriority: 'high' }),
  });
  const { srcSet } = getImageProps({ ...common, src: wide }).props;
  if (first) {
    // Otherwise the fonts and scripts in the head come before the picture.
    const options = { as: 'image', imageSizes: '100vw', fetchPriority: 'high' } as const;
    preload(props.src, { ...options, imageSrcSet: props.srcSet, media: '(width < 80rem)' });
    preload(wide.src, { ...options, imageSrcSet: srcSet, media: '(min-width: 80rem)' });
  }
  return (
    <picture>
      <source
        media="(min-width: 80rem)"
        srcSet={srcSet}
        sizes="100vw"
      />
      <img {...props} alt={alt} className="absolute inset-0 -z-10 h-full w-full object-cover object-bottom xl:object-right-bottom" />
    </picture>
  );
}

function Habit({
  name,
  image,
  dark = false,
  className,
}: {
  name: string;
  image: StaticImageData;
  /** Whether the picture is dark, so that the name is white. */
  dark?: boolean;
  className: string;
}) {
  return (
    <li className={`daylight relative overflow-hidden rounded-3xl ${dark ? 'text-white' : 'text-ink'} ${className}`}>
      <Image
        src={image}
        alt=""
        fill
        sizes="(min-width: 64rem) 50vw, 92vw"
        className="object-cover"
      />
      <span className="absolute top-4 left-5 font-display text-2xl leading-none font-bold sm:top-6 sm:left-7 sm:text-4xl">
        {name}
      </span>
    </li>
  );
}

function Payout({
  label,
  amount,
  none,
  color,
}: {
  label: string;
  amount: number;
  none: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className={`daylight size-3 rounded-full ring-1 ring-white/70 ${color}`} aria-hidden />
      <dt>{label}</dt>
      <dd className="font-bold">{amount ? `${amount} XLM` : none}</dd>
    </div>
  );
}

function Comparison({ columns, rows }: LandingCopy['compare']) {
  return (
    <>
      <table className="mt-12 hidden w-full table-fixed text-left lg:table">
        <thead>
          <tr className="align-bottom">
            <td aria-hidden />
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={`px-5 py-4 text-lg font-semibold ${index === 3 ? 'rounded-t-2xl bg-you-soft' : ''}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([question, ...answers], row) => (
            <tr key={question} className="border-t border-line align-top">
              <th scope="row" className="py-4 pr-5 font-semibold">
                {question}
              </th>
              {answers.map((answer, index) => (
                <td
                  key={columns[index]}
                  className={`px-5 py-4 ${index === 3 ? `bg-you-soft font-semibold ${row === rows.length - 1 ? 'rounded-b-2xl' : ''}` : 'text-muted'}`}
                >
                  {answer}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Four columns do not fit on a phone. */}
      <div className="mt-10 space-y-8 lg:hidden">
        {rows.map(([question, ...answers]) => (
          <div key={question}>
            <h3 className="text-lg font-semibold">{question}</h3>
            <dl className="mt-2">
              {[3, 0, 1, 2].map((index) => (
                <div
                  key={index}
                  className={`grid grid-cols-2 gap-4 px-3 py-2 ${index === 3 ? 'rounded-xl bg-you-soft font-semibold' : 'text-muted'}`}
                >
                  <dt>{columns[index]}</dt>
                  <dd>{answers[index]}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}
