import type { ReactNode } from 'react';
import type { LandingCopy } from '@/lib/landing';
import { DuelPlay } from './duel-play';
import { Film } from './film';
import type { Language } from '@/lib/language';
import { SiteFooter, SiteHeader, StartLink } from './site';

const heading = 'text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl';

export function Landing({ copy, language }: { copy: LandingCopy; language: Language }) {
  const { endings, compare, proof, trust } = copy;
  return (
    <div lang={language}>
      <SiteHeader language={language} translated />
      <main>
        <Section className="grid items-center gap-14 pt-8 pb-24 lg:grid-cols-[1fr_auto] lg:gap-20 lg:pt-12">
          <div className="max-w-2xl">
            <h1 className="text-[clamp(2.9rem,6.2vw,5.5rem)] leading-[1.02] font-bold tracking-[-0.04em]">
              {copy.title}
            </h1>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-muted">{copy.intro}</p>
            <div className="mt-9">
              <StartLink start={copy.start} open={copy.open} />
            </div>
            <p className="mt-4 max-w-md text-muted">{copy.startNote}</p>
          </div>
          <div className="lg:w-[21.5rem]">
            <DuelPlay copy={copy.duel} />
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
            <p className="mt-4 text-lg text-muted">{endings.intro}</p>
          </div>
          <ul className="mt-12 space-y-8">
            {endings.rows.map(({ when, why, you, friend }) => (
              <li key={when} className="grid items-center gap-x-10 gap-y-3 lg:grid-cols-[20rem_1fr]">
                <div>
                  <h3 className="text-lg font-semibold">{when}</h3>
                  <p className="text-muted">{why}</p>
                </div>
                <dl className="flex gap-2">
                  <Payout label={endings.you} amount={you} none={endings.nothing} color="bg-you text-on-you" />
                  {friend !== null && (
                    <Payout label={endings.friend} amount={friend} none={endings.nothing} color="bg-rival text-on-rival" />
                  )}
                </dl>
              </li>
            ))}
          </ul>
          <div className="mt-14 grid gap-2 rounded-3xl bg-surface p-7 sm:p-9 lg:grid-cols-[20rem_1fr] lg:gap-10">
            <h3 className="text-lg font-semibold">{endings.outage[0]}</h3>
            <p className="max-w-2xl text-lg text-muted">{endings.outage[1]}</p>
          </div>
        </Section>

        <Section className="pb-20 sm:pb-28">
          <h2 className={heading}>{compare.title}</h2>
          <p className="mt-4 text-lg text-muted">{compare.intro}</p>
          <Comparison {...compare} />
        </Section>

        <div className="bg-[#111827] text-white dark:bg-surface">
          <Section className="py-20 sm:py-28">
            <div className="max-w-2xl">
              <h2 className={heading}>{proof.title}</h2>
              <p className="mt-4 text-lg text-white/75">{proof.intro}</p>
            </div>
            <ol className="mt-10 divide-y divide-white/20 border-y border-white/20 text-lg">
              {proof.transactions.map(([text, hash]) => (
                <li key={hash} className="flex flex-wrap items-center justify-between gap-x-8 py-3">
                  <span>{text}</span>
                  <a
                    href={`https://stellar.expert/explorer/testnet/tx/${hash}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${proof.link}: ${text}`}
                    className="flex min-h-11 items-center font-medium text-[#4ade80] underline underline-offset-4 focus-visible:outline-white"
                  >
                    {proof.link}
                  </a>
                </li>
              ))}
            </ol>
            <div className="mt-12 grid items-center gap-6 lg:grid-cols-2 lg:gap-12">
              <code className="rounded-2xl bg-white/10 px-6 py-5 text-base sm:text-lg">
                pnpm install && pnpm demo
              </code>
              <p className="max-w-xl text-lg text-white/75">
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
          </Section>
        </div>

        <Section className="grid gap-10 py-20 sm:py-28 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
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

        <div className="bg-you-soft">
          <Section className="flex flex-col justify-between gap-8 py-16 sm:py-24 lg:flex-row lg:items-center">
            <div>
              <h2 className={heading}>{copy.end.title}</h2>
              <p className="mt-3 text-xl">{copy.end.text}</p>
            </div>
            <div className="shrink-0">
              <StartLink start={copy.start} open={copy.open} />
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

/** A share of the pool, as wide as the amount. */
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
    <div
      className={`flex min-h-20 min-w-32 flex-col justify-center rounded-2xl px-5 py-2 ${amount ? color : 'border border-dashed border-muted/60'}`}
      style={{ flexGrow: amount, flexBasis: 0 }}
    >
      <dt className="text-sm leading-tight">{label}</dt>
      <dd className="mt-1 text-xl leading-none font-bold whitespace-nowrap">
        {amount ? `${amount} XLM` : none}
      </dd>
    </div>
  );
}

function Comparison({ columns, rows }: LandingCopy['compare']) {
  return (
    <>
      <table className="mt-12 hidden w-full table-fixed text-left lg:table">
        <thead>
          <tr className="align-bottom">
            <td />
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
