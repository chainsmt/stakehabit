import type { ReactNode } from 'react';
import type { LandingCopy } from '@/lib/landing';
import { DuelPlay } from './duel-play';
import { Film } from './film';
import { SiteFooter, SiteHeader, StartLink, type Language } from './site';

const heading =
  'max-w-3xl font-score text-5xl leading-[0.95] font-extrabold text-balance sm:text-7xl';

export function Landing({ copy, language }: { copy: LandingCopy; language: Language }) {
  const { endings, compare, proof, trust } = copy;
  return (
    <div lang={language}>
      <SiteHeader language={language} translated />
      <main>
        <Section className="pt-6 pb-8 sm:pt-10">
          <h1 className="font-score text-[clamp(3.75rem,8.3vw,7.25rem)] leading-[0.88] font-extrabold text-balance">
            {copy.title}
          </h1>
          <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <p className="max-w-xl text-xl text-muted">{copy.intro}</p>
            <div className="lg:text-right">
              <StartLink start={copy.start} open={copy.open} />
              <p className="mt-2 max-w-md text-muted">{copy.startNote}</p>
            </div>
          </div>
        </Section>
        <p className="mx-auto mb-3 max-w-7xl px-5 text-lg font-semibold sm:px-8">
          {copy.duel.hint}
        </p>
        <DuelPlay copy={copy.duel} />

        <Section className="py-20 sm:py-28">
          <Film copy={copy.film} />
        </Section>

        <div className="bg-surface">
          <Section className="py-20 sm:py-28">
            <h2 className={heading}>{endings.title}</h2>
            <p className="mt-4 max-w-xl text-lg text-muted">{endings.intro}</p>
            <ul className="mt-10 space-y-8">
              {endings.rows.map(({ when, why, you, friend }) => (
                <li key={when} className="grid items-center gap-x-10 gap-y-3 lg:grid-cols-[22rem_1fr]">
                  <div>
                    <h3 className="text-xl font-bold">{when}</h3>
                    <p className="text-lg text-muted">{why}</p>
                  </div>
                  <dl className="flex gap-1.5">
                    <Payout label={endings.you} amount={you} none={endings.nothing} color="bg-you text-on-you" />
                    {friend !== null && (
                      <Payout label={endings.friend} amount={friend} none={endings.nothing} color="bg-rival text-night" />
                    )}
                  </dl>
                </li>
              ))}
            </ul>
            <div className="mt-12 max-w-2xl border-l-8 border-pool pl-5">
              <h3 className="text-xl font-bold">{endings.outage[0]}</h3>
              <p className="mt-1 text-lg">{endings.outage[1]}</p>
            </div>
          </Section>
        </div>

        <Section className="py-20 sm:py-28">
          <h2 className={heading}>{compare.title}</h2>
          <p className="mt-4 text-lg text-muted">{compare.intro}</p>
          <Comparison {...compare} />
        </Section>

        <div className="bg-night text-white">
          <Section className="py-20 sm:py-28">
            <h2 className={heading}>{proof.title}</h2>
            <p className="mt-4 max-w-2xl text-lg text-white/75">{proof.intro}</p>
            <ol className="mt-8 divide-y-2 divide-white/20 border-y-2 border-white/20 text-lg">
              {proof.transactions.map(([text, hash]) => (
                <li key={hash} className="flex flex-wrap justify-between gap-x-8 gap-y-1 py-4">
                  <span>{text}</span>
                  <a
                    href={`https://stellar.expert/explorer/testnet/tx/${hash}`}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${proof.link}: ${text}`}
                    className="font-semibold underline underline-offset-4 focus-visible:outline-pool"
                  >
                    {proof.link}
                  </a>
                </li>
              ))}
            </ol>
            <div className="mt-10 grid items-center gap-6 lg:grid-cols-2">
              <code className="rounded-xl bg-black/35 px-6 py-5 text-lg sm:text-xl">
                pnpm install && pnpm demo
              </code>
              <p className="max-w-xl text-lg text-white/75">{proof.terminal}</p>
            </div>
          </Section>
        </div>

        <Section className="py-20 sm:py-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
            <h2 className={heading}>{trust.title}</h2>
            <dl className="divide-y-2 divide-line">
              {trust.items.map(([title, text]) => (
                <div key={title} className="py-5 first:pt-0">
                  <dt className="text-2xl font-bold">{title}</dt>
                  <dd className="mt-1 text-lg text-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Section>

        <div className="bg-pool text-night">
          <Section className="py-20 text-center sm:py-24">
            <h2 className={`mx-auto ${heading}`}>{copy.end.title}</h2>
            <p className="mt-4 mb-8 text-xl">{copy.end.text}</p>
            <StartLink start={copy.start} open={copy.open} onPool />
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
      className={`flex min-h-20 min-w-28 flex-col justify-center rounded-md px-4 py-2 ${amount ? color : 'border-2 border-dashed border-line'}`}
      style={{ flexGrow: amount, flexBasis: 0 }}
    >
      <dt className="leading-tight">{label}</dt>
      <dd className="font-score text-3xl leading-none font-extrabold whitespace-nowrap">
        {amount ? `${amount} XLM` : none}
      </dd>
    </div>
  );
}

function Comparison({ columns, rows }: LandingCopy['compare']) {
  return (
    <>
      <table className="mt-10 hidden w-full table-fixed text-left text-lg lg:table">
        <thead>
          <tr className="align-bottom">
            <td />
            {columns.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={`px-5 py-4 text-xl ${index === 3 ? 'rounded-t-2xl bg-you text-on-you' : ''}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([question, ...answers], row) => (
            <tr key={question} className="border-t-2 border-line align-top">
              <th scope="row" className="py-4 pr-5 font-bold">
                {question}
              </th>
              {answers.map((answer, index) => (
                <td
                  key={columns[index]}
                  className={`px-5 py-4 ${index === 3 ? `bg-you font-semibold text-on-you ${row === rows.length - 1 ? 'rounded-b-2xl' : ''}` : 'text-muted'}`}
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
            <h3 className="text-xl font-bold">{question}</h3>
            <dl className="mt-2">
              {[3, 0, 1, 2].map((index) => (
                <div
                  key={index}
                  className={`grid grid-cols-2 gap-4 px-3 py-2 ${index === 3 ? 'rounded-md bg-you font-semibold text-on-you' : 'text-muted'}`}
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
