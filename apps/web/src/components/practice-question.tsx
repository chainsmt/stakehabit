'use client';

import { useEffect, useEffectEvent, useState } from 'react';
import { api, type SurveyChoice, type SurveyResults } from '@/lib/api';
import { t } from '@/lib/language';
import { getWhatsAppLink, share } from '@/lib/share';
import { useAction } from '@/lib/use-action';
import { Button, buttonClass } from './button';
import { FeedbackForm } from './feedback-form';
import { ErrorMessage } from './field';
import { Panel } from './ui';

/**
 * Asks what somebody would start with their own money, now that they know the
 * game. Our idea is that a duel attracts more people than a deposit.
 */
export function PracticeQuestion({
  challengeId,
  onAnswered,
}: {
  challengeId: string;
  onAnswered: () => void;
}) {
  const [choice, setChoice] = useState<SurveyChoice | null>(null);
  const [results, setResults] = useState<SurveyResults | null>(null);
  const [known, setKnown] = useState(false);
  const { pending, error, run } = useAction();
  // Kept out of the request below, so a new function does not repeat it.
  const report = useEffectEvent(onAnswered);
  useEffect(() => {
    if (known) report();
  }, [known]);

  useEffect(() => {
    let left = false;
    void api
      .surveyAnswer()
      .then(async (saved) => {
        if (!saved.choice) return;
        const counts = await api.surveyResults();
        if (left) return;
        setChoice(saved.choice);
        setResults(counts);
        setKnown(true);
      })
      // Without the earlier answer, the question is simply asked again.
      .catch(() => undefined);
    return () => {
      left = true;
    };
  }, []);

  return (
    <Panel title={t('One question', 'Tek soru')}>
      <p className="mt-1">
        {t('You want to keep a habit for a week, with your own money. What would you start?', 'Bir alışkanlığı kendi paranla bir hafta sürdürmek istiyorsun. Hangisine başlardın?')}
      </p>
      <div className="mt-4 grid gap-3">
        {getOptions(challengeId).map(({ value, title, detail }) => (
          <button
            key={value}
            aria-pressed={choice === value}
            disabled={pending !== null}
            onClick={() =>
              void run(value, async () => {
                setResults(await api.answerSurvey(value));
                setChoice(value);
                setKnown(true);
              })
            }
            className="rounded-xl border border-muted/60 bg-paper px-4 py-3 text-left transition-colors hover:border-ink aria-pressed:border-you aria-pressed:bg-you aria-pressed:text-on-you"
          >
            <span className="block font-semibold">{title}</span>
            {detail && <span className="block">{detail}</span>}
          </button>
        ))}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {results && (
        <p role="status" className="mt-4">
          {describeResults(results)}
        </p>
      )}
      {results && (
        <div className="mt-5 border-t border-line pt-5">
          <h3 className="mb-3 font-semibold">{t('What did you think of it?', 'Nasıl buldun?')}</h3>
          <FeedbackForm />
        </div>
      )}
      {results && <PassOn />}
    </Panel>
  );
}

/** Says nothing about the question, so the next answer stays independent. */
function PassOn() {
  const { error, run } = useAction();
  const link = `${window.location.origin}${t('/try', '/dene')}`;
  const message = t(
    'Play a practice round of StakeHabit. It takes three minutes and uses free test money:',
    "StakeHabit'te bir deneme turu oyna. Üç dakika sürüyor, ücretsiz test parasıyla:",
  );
  return (
    <div className="mt-5 border-t border-line pt-5">
      <p className="font-semibold">
        {t('Who should play next?', 'Sırada kim oynasın?')}
      </p>
      <div className="mt-3 flex flex-wrap gap-3 max-sm:flex-col">
        <a
          href={getWhatsAppLink(message, link)}
          target="_blank"
          rel="noreferrer"
          className={buttonClass('secondary')}
        >
          {t('Send on WhatsApp', "WhatsApp'tan gönder")}
        </a>
        {'share' in navigator && (
          <Button variant="secondary" onClick={() => void run('share', () => share(message, link))}>
            {t('Send another way', 'Başka yolla gönder')}
          </Button>
        )}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}

/** Half of the rounds show the deposit first, because the first one has an advantage. */
function getOptions(challengeId: string) {
  const duel = {
    value: 'duel' as const,
    title: t('A duel with a friend', 'Bir arkadaşımla düello'),
    detail: t('The one with more successful days gets both stakes.', 'Daha çok gün başaran iki tarafın parasını da alır.'),
  };
  const deposit = {
    value: 'deposit' as const,
    title: t('A deposit, alone', 'Tek başıma depozito'),
    detail: t('I get it back if I succeed, and lose it if I do not.', 'Başarırsam geri alırım, başaramazsam kaybederim.'),
  };
  const first = parseInt(challengeId.slice(0, 2), 16) % 2 === 0;
  return [
    ...(first ? [duel, deposit] : [deposit, duel]),
    { value: 'neither' as const, title: t('Neither', 'Hiçbiri'), detail: '' },
  ];
}

function describeResults({ duel, deposit, neither, total }: SurveyResults): string {
  return t(
    `Thank you. Of ${total} ${total === 1 ? 'person' : 'people'} so far, ${duel} would start a duel, ${deposit} a deposit, and ${neither} neither.`,
    `Teşekkürler. Şimdiye kadar ${total} kişiden ${duel} kişi düelloya, ${deposit} kişi depozitoya başlardı, ${neither} kişi hiçbirine.`,
  );
}
