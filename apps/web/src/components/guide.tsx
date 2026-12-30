import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import enCheckin from '@/images/guide/en-checkin.webp';
import enPractice from '@/images/guide/en-practice.webp';
import enQuestion from '@/images/guide/en-question.webp';
import enWallet from '@/images/guide/en-wallet.webp';
import trCheckin from '@/images/guide/tr-checkin.webp';
import trPractice from '@/images/guide/tr-practice.webp';
import trQuestion from '@/images/guide/tr-question.webp';
import trWallet from '@/images/guide/tr-wallet.webp';
import type { Language } from '@/lib/language';
import { SiteFooter, SiteHeader, StartLink } from './site';

interface Step {
  title: string;
  text: string;
  picture: StaticImageData;
  /** What the picture shows. */
  alt: string;
}

interface Copy {
  title: string;
  intro: string;
  game: string;
  /** The first thing that people ask about real challenges. */
  honesty: string;
  start: string;
  open: string;
  /** For people who do not want to open a wallet yet. */
  demo: { text: string; link: string };
  steps: Step[];
  feedback: { title: string; text: string; link: string };
  help: { title: string; items: [question: string, answer: string][] };
}

// The question at the end must stay independent, so nothing here says what
// other people answered or what we hope for.
const copies: Record<Language, Copy> = {
  en: {
    title: 'Try it in four minutes',
    intro: 'You play one round alone, on your phone or computer. The money is free test money, and there is nothing to install.',
    game: 'The game: two people stake the same amount on the same habit. Whoever has more successful days gets both stakes. In this round, an automatic opponent plays against you.',
    honesty: 'With a friend, each of you enters your own numbers and nobody checks them. So only play with someone you trust.',
    start: 'Start',
    open: 'Go on in the app',
    demo: { text: 'No wallet yet?', link: 'Watch a round play itself' },
    steps: [
      {
        title: 'Open your wallet',
        text: 'Type your name and press "Create wallet with a Passkey". Your device asks for your fingerprint, face, or screen lock. There is no password and no email.',
        picture: enWallet,
        alt: 'The start page with a field for your name and the button that creates a wallet',
      },
      {
        title: 'Start the practice round',
        text: 'Press "Play a practice round" and confirm. You stake 5 test XLM. If your wallet is empty, the app adds test money first.',
        picture: enPractice,
        alt: 'The panel "Try it alone first" with the button "Play a practice round"',
      },
      {
        title: 'Enter a number twice',
        text: 'A day lasts one minute here, and there are two. Type 10 or more push-ups, press "Check in", and confirm. You do not have to do them. Keep the page open, and do the same when day 2 starts.',
        picture: enCheckin,
        alt: 'The form for day 1 with a number of push-ups and the button "Check in"',
      },
      {
        title: 'Get paid and answer one question',
        text: 'The payout usually arrives within half a minute after day 2. Right below it is our survey, a single question. Tap the answer that is true for you, there is no right one.',
        picture: enQuestion,
        alt: 'The question after the round, with three answers to choose from',
      },
    ],
    feedback: {
      title: 'Then tell us what you think',
      text: 'After your answer there is a field for your own words. What confused you or annoyed you helps us the most. You can also write to us without playing.',
      link: 'Write feedback',
    },
    help: {
      title: 'If you get stuck',
      items: [
        ['The Passkey window does not open', 'Browsers inside other apps can block it. Open the link in Safari or Chrome, and make sure that your device has a screen lock.'],
        ['I missed a day', 'Nothing breaks. With one successful day it is a tie, with none you lose the test money. You can answer the question either way.'],
        ['I closed the page', 'Open the app again in the same browser. Your round is under Challenges.'],
      ],
    },
  },
  tr: {
    title: 'Dört dakikada dene',
    intro: 'Telefonunda ya da bilgisayarında tek başına bir tur oynarsın. Para ücretsiz test parası, bir şey indirmen de gerekmez.',
    game: 'Oyun şu: iki kişi aynı alışkanlığa aynı miktarı yatırır. Daha çok gün başaran ikisini de alır. Bu turda karşında otomatik bir rakip var.',
    honesty: 'Bir arkadaşınla oynarken herkes kendi sayısını girer, kimse kontrol etmez. O yüzden yalnızca güvendiğin biriyle oyna.',
    start: 'Başla',
    open: 'Uygulamada devam et',
    demo: { text: 'Henüz cüzdan açmak istemiyor musun?', link: 'Kendi kendine oynanan bir turu izle' },
    steps: [
      {
        title: 'Cüzdanını aç',
        text: 'Adını yaz ve "Passkey ile cüzdan oluştur"a bas. Cihazın parmak izini, yüzünü ya da ekran kilidini ister. Şifre ve e-posta yok.',
        picture: trWallet,
        alt: 'Ad alanı ve cüzdan oluşturma düğmesiyle başlangıç sayfası',
      },
      {
        title: 'Deneme turunu başlat',
        text: '"Deneme turu oyna"ya bas ve onayla. 5 test XLM yatırırsın. Cüzdanın boşsa uygulama önce test parası ekler.',
        picture: trPractice,
        alt: '"Önce tek başına dene" paneli ve "Deneme turu oyna" düğmesi',
      },
      {
        title: 'İki kez sayı gir',
        text: 'Burada bir gün bir dakika sürer, toplam iki gün var. 10 ya da daha çok şınav yaz, "Sonucu gir"e bas ve onayla. Gerçekten çekmen gerekmez. Sayfayı açık tut, 2. gün başlayınca aynısını yap.',
        picture: trCheckin,
        alt: 'Şınav sayısı ve "Sonucu gir" düğmesiyle 1. günün formu',
      },
      {
        title: 'Ödemeni al, tek soruyu yanıtla',
        text: 'Ödeme genellikle 2. günden sonra yarım dakika içinde gelir. Hemen altında anketimiz var, tek soru. Sana uyan yanıta dokun, doğru yanıt diye bir şey yok.',
        picture: trQuestion,
        alt: 'Tur bittikten sonra çıkan soru ve seçilebilecek üç yanıt',
      },
    ],
    feedback: {
      title: 'Sonra fikrini yaz',
      text: 'Yanıtından sonra kendi cümlelerinle yazabileceğin bir alan çıkar. En çok kafanı karıştıran ya da sinirini bozan şeyler işimize yarar. Oynamadan da yazabilirsin.',
      link: 'Fikrini yaz',
    },
    help: {
      title: 'Takılırsan',
      items: [
        ['Passkey penceresi açılmıyor', "Başka uygulamaların içindeki tarayıcılar bunu engelleyebilir. Linki Safari ya da Chrome'da aç, cihazında ekran kilidi olduğundan da emin ol."],
        ['Bir günü kaçırdım', 'Sorun değil. Bir başarılı günle berabere kalırsın, hiç yoksa test paranı kaybedersin. Soruyu iki durumda da yanıtlayabilirsin.'],
        ['Sayfayı kapattım', 'Uygulamayı aynı tarayıcıda yeniden aç. Turun Düellolar sayfasında duruyor.'],
      ],
    },
  },
};

/** For people who get the link in a message and have four minutes. */
export function Guide({ language }: { language: Language }) {
  const { title, intro, game, honesty, start, open, demo, steps, feedback, help } = copies[language];
  return (
    <div lang={language}>
      <SiteHeader language={language} otherHref={language === 'tr' ? '/try' : '/dene'} />
      <main className="mx-auto max-w-5xl px-5 pt-6 pb-20 sm:px-8">
        <div className="max-w-2xl">
          <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{title}</h1>
          <p className="mt-4 text-lg sm:text-xl">{intro}</p>
          <p className="mt-3 text-lg text-muted">{game}</p>
          <p className="mt-3 text-lg text-muted">{honesty}</p>
          <div className="mt-6">
            <StartLink start={start} open={open} />
          </div>
          <p className="mt-4 text-lg text-muted">
            {demo.text}{' '}
            <Link href="/demo" className="font-semibold text-ink underline underline-offset-4">
              {demo.link}
            </Link>
          </p>
        </div>

        <ol className="mt-14 grid gap-x-10 gap-y-14 sm:grid-cols-2">
          {steps.map((step, index) => (
            <li key={step.title}>
              <h2 className="text-2xl font-bold tracking-tight">
                {index + 1}. {step.title}
              </h2>
              <p className="mt-2 text-lg text-muted">{step.text}</p>
              <Image
                src={step.picture}
                alt={step.alt}
                sizes="(min-width: 64rem) 28rem, (min-width: 40rem) 45vw, 92vw"
                className="mt-5 w-full rounded-2xl border border-line"
              />
            </li>
          ))}
        </ol>

        <section className="mt-16 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight">{feedback.title}</h2>
          <p className="mt-2 text-lg text-muted">
            {feedback.text}{' '}
            <Link href="/feedback" className="font-semibold text-ink underline underline-offset-4">
              {feedback.link}
            </Link>
          </p>
        </section>

        <section className="mt-14 max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight">{help.title}</h2>
          <dl className="mt-3 divide-y divide-line">
            {help.items.map(([question, answer]) => (
              <div key={question} className="py-4">
                <dt className="text-lg font-semibold">{question}</dt>
                <dd className="mt-1 text-lg text-muted">{answer}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <StartLink start={start} open={open} />
          </div>
        </section>
      </main>
      <SiteFooter language={language} />
    </div>
  );
}
