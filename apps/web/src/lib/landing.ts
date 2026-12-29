type Pair = [title: string, text: string];

export interface LandingCopy {
  title: string;
  intro: string;
  start: string;
  open: string;
  /** Link to the demo that plays itself. */
  watch: string;
  startNote: string;
  /** Describes the opening picture. */
  picture: string;
  habits: {
    title: string;
    intro: string;
    pages: string;
    pushUps: string;
    water: string;
    minutes: string;
  };
  duel: {
    title: string;
    intro: string;
    label: string;
    goal: string;
    hint: string;
    pool: string;
    you: string;
    /** With {day} and {pages} to fill in. */
    day: string;
    win: string;
    lose: string;
    tie: string;
  };
  film: {
    title: string;
    intro: string;
    steps: Pair[];
    label: string;
    caption: string;
    play: string;
    pause: string;
  };
  endings: {
    title: string;
    intro: string;
    you: string;
    friend: string;
    nothing: string;
    rows: { when: string; why: string; you: number; friend: number | null }[];
    outage: Pair;
  };
  compare: {
    title: string;
    intro: string;
    columns: [string, string, string, string];
    rows: [question: string, ...answers: [string, string, string, string]][];
  };
  proof: {
    title: string;
    intro: string;
    link: string;
    transactions: [text: string, hash: string][];
    terminal: string;
    code: string;
  };
  trust: { title: string; items: Pair[] };
  end: { title: string; text: string };
}

const hashes = [
  '07c926f1c66e23291e281b91400f2b3a41a4f494a11feb7ebb7cd4fd6a2f6963',
  'a928637daa0b42ee04509e41879f64130adb4b7e25edb73fa40e0a39906a35c7',
  '157f41c03a68885c7678a27bd7cf48a5dc2fac84d7daf008ff72daec42e10e61',
  '52182bfc87de6215e6761ebf3f3b0214db7367f5d4162cb15b0132cee7bb0c97',
] as const;

export const en: LandingCopy = {
  title: 'Keep the habit or pay your friend',
  intro:
    'You and a friend stake the same amount on a daily goal. Whoever keeps it on more days gets both stakes.',
  start: 'Try it alone in four minutes',
  open: 'Open my challenges',
  watch: 'Watch a duel play itself',
  startNote: 'Free test money. No extension and no seed phrase.',
  picture:
    'Green books and a green kettlebell, the same set in navy, and a jar of coins between them',
  habits: {
    title: 'Anything you can count',
    intro: 'Pick the habit, the daily target, and how many days it lasts.',
    pages: '20 pages',
    pushUps: '30 push-ups',
    water: '8 glasses',
    minutes: '25 minutes',
  },
  duel: {
    title: 'Every day moves the score',
    intro:
      'You both enter a number each day. Reach the target and the day counts for you. After the last day, more days takes the pool.',
    label: 'Example week',
    goal: '20 pages a day',
    hint: 'Tap your days to change them.',
    pool: 'In the pool',
    you: 'You',
    day: 'Your day {day}: {pages} pages',
    win: 'You win. You get your 10 XLM back, and 10 from Deniz.',
    lose: 'Deniz is taking your 10 XLM. Tap a grey day.',
    tie: 'A tie. You both get your 10 XLM back.',
  },
  film: {
    title: 'See a whole challenge',
    intro:
      'This is the live app. In a practice round a day lasts one minute, and a scripted opponent of ours plays against you.',
    steps: [
      ['Open a wallet', 'A name and your fingerprint. That is the sign-up.'],
      ['Stake', 'Both stakes go to a contract on Stellar, not to us.'],
      ['Check in every day', 'Enter your number. You both see it at once.'],
      ['Get paid', 'The contract pays the winner. There is nothing to claim.'],
    ],
    label: 'Recording of a practice round, from an empty wallet to the payout',
    caption: 'The waiting is sped up.',
    play: 'Play the recording',
    pause: 'Pause the recording',
  },
  endings: {
    title: 'Every ending pays out',
    intro:
      'With 10 XLM each. The contract can send the stakes to the two of you, and to nobody else.',
    you: 'You get',
    friend: 'Your friend gets',
    nothing: 'nothing',
    rows: [
      { when: 'You keep more days', why: 'The pool is yours.', you: 20, friend: 0 },
      { when: 'Your friend keeps more days', why: 'The pool is theirs.', you: 0, friend: 20 },
      { when: 'A tie, even at zero', why: 'Both stakes go back.', you: 10, friend: 10 },
      { when: 'Nobody accepts within 48 hours', why: 'Your stake goes back.', you: 10, friend: null },
    ],
    outage: [
      'What if StakeHabit goes offline?',
      'One day after the end, anyone can trigger the payout on Stellar. The days recorded until then decide it.',
    ],
  },
  compare: {
    title: 'What makes this one different',
    intro: 'Each of these helps somebody.',
    columns: ['A habit tracker', 'A bet between friends', 'A deposit on yourself', 'StakeHabit'],
    rows: [
      ['What a missed day costs', 'Your streak', 'Whatever you agreed', 'Your own money', 'The lead'],
      ['What you can win', 'A badge', 'The bet', 'Usually your deposit back', "Your friend's stake"],
      ['Who holds the money', 'Nobody', 'One of you', 'The company', 'A contract'],
      ['Who checks', 'You', 'Both of you', 'You, a referee, or an app', 'Both of you'],
      ['Who pays out', 'Nobody', 'The loser, if they do', 'The company', 'The contract, by itself'],
      ['Best for', 'Keeping a record', 'One-off bets', 'People who go alone', 'Two people who trust each other'],
    ],
  },
  proof: {
    title: 'Check it on Stellar',
    intro:
      'A practice round that we played on the live site on 29 December 2026. Every challenge in the app has a list like this one.',
    link: 'View on Stellar',
    transactions: [
      ['The player stakes 5 XLM from a Passkey wallet', hashes[0]],
      ['The practice opponent stakes 5 XLM', hashes[1]],
      ['The last result is recorded, 16 seconds after the last day', hashes[2]],
      ['The contract pays 10 XLM to the winner, 5 seconds later', hashes[3]],
    ],
    terminal:
      'This plays a challenge between two new accounts and tries to break the rules eight times. The contract refuses all eight.',
    code: 'Read the code',
  },
  trust: {
    title: 'What you have to trust',
    items: [
      ['Your friend', 'Numbers are self-reported and nobody checks them. Play with someone whose word you take.'],
      ['Our server, for the score', 'It records who reached the target each day. It cannot take the stakes or change a recorded day, and your browser can check every result against Stellar.'],
      ['Code without an audit', 'So it runs on Stellar Testnet only, and the stakes have no real value.'],
    ],
  },
  end: {
    title: 'Who would you play against?',
    text: 'Start alone, then send one link.',
  },
};

export const tr: LandingCopy = {
  title: 'Ya alışkanlığını sürdür ya arkadaşına öde',
  intro:
    'Arkadaşınla günlük bir hedefe aynı miktarı yatırırsınız. Hedefi daha çok gün tutturan ikisini de alır.',
  start: 'Dört dakikada tek başına dene',
  open: 'Düellolarımı aç',
  watch: 'Kendi kendine oynanan düelloyu izle',
  startNote: 'Test parası ücretsiz. Eklenti ve gizli kelimeler yok.',
  picture:
    'Yeşil kitaplar ve yeşil bir kettlebell, aynı takımın laciverti ve ortalarında bir kavanoz para',
  habits: {
    title: 'Sayabildiğin her şey olur',
    intro: 'Alışkanlığı, günlük hedefi ve kaç gün süreceğini sen seçersin.',
    pages: '20 sayfa',
    pushUps: '30 şınav',
    water: '8 bardak su',
    minutes: '25 dakika',
  },
  duel: {
    title: 'Skor her gün değişir',
    intro:
      'İkiniz de her gün bir sayı girersiniz. Hedefi tutturduğun gün sana yazılır. Son günden sonra, daha çok günü olan ortadaki parayı alır.',
    label: 'Örnek hafta',
    goal: 'Günde 20 sayfa',
    hint: 'Değiştirmek için günlerine dokun.',
    pool: 'Ortadaki para',
    you: 'Sen',
    day: '{day}. günün: {pages} sayfa',
    win: "Kazandın. Kendi 10 XLM'ni ve Deniz'in 10 XLM'sini alırsın.",
    lose: "Deniz 10 XLM'ni alıyor. Gri bir güne dokun.",
    tie: 'Berabere. İkiniz de 10 XLM geri alırsınız.',
  },
  film: {
    title: 'Baştan sona bir düello',
    intro:
      'Bu, canlı uygulama. Deneme turunda bir gün bir dakika sürer ve karşında bizim otomatik rakibimiz oynar.',
    steps: [
      ['Cüzdan aç', 'Bir isim ve parmak izin. Kayıt bundan ibaret.'],
      ['Yatır', "İki taraf da bize değil, Stellar'daki bir sözleşmeye yatırır."],
      ['Her gün sonucunu gir', 'Sayını yaz. İkiniz de hemen görürsünüz.'],
      ['Ödemeni al', 'Sözleşme kazanana kendisi öder. Talep etmen gerekmez.'],
    ],
    label: 'Boş cüzdandan ödemeye kadar bir deneme turunun kaydı',
    caption: 'Bekleme süreleri hızlandırıldı.',
    play: 'Kaydı oynat',
    pause: 'Kaydı durdur',
  },
  endings: {
    title: 'Her sonuçta ödeme yapılır',
    intro:
      'Kişi başı 10 XLM ile. Sözleşme parayı yalnızca ikinize gönderebilir, başka kimseye değil.',
    you: 'Sen alırsın',
    friend: 'Arkadaşın alır',
    nothing: 'hiçbir şey',
    rows: [
      { when: 'Sen daha çok gün tutturursun', why: 'Hepsi senin.', you: 20, friend: 0 },
      { when: 'Arkadaşın daha çok gün tutturur', why: 'Hepsi onun.', you: 0, friend: 20 },
      { when: 'Berabere, sıfır sıfır bile olsa', why: 'İki taraf da parasını geri alır.', you: 10, friend: 10 },
      { when: '48 saat içinde kimse katılmaz', why: 'Paran geri gelir.', you: 10, friend: null },
    ],
    outage: [
      'StakeHabit kapanırsa ne olur?',
      "Bitişten bir gün sonra ödemeyi Stellar üzerinde herkes başlatabilir. O ana kadar kaydedilen günler sonucu belirler.",
    ],
  },
  compare: {
    title: 'Farkı ne?',
    intro: 'Bunların her biri birinin işine yarar.',
    columns: ['Alışkanlık takibi', 'Arkadaşla sözlü iddia', 'Kendine karşı depozito', 'StakeHabit'],
    rows: [
      ['Kaçan gün neye mal olur?', 'Serine', 'Ne konuştuysanız ona', 'Kendi parana', 'Üstünlüğüne'],
      ['Ne kazanabilirsin?', 'Rozet', 'İddiayı', 'Genelde depozitonu', 'Arkadaşının yatırdığını'],
      ['Para kimde durur?', 'Para yok', 'Birinizde', 'Şirkette', 'Sözleşmede'],
      ['Kim kontrol eder?', 'Sen', 'İkiniz', 'Sen, bir hakem ya da uygulama', 'İkiniz'],
      ['Kim öder?', 'Kimse', 'Kaybeden, öderse', 'Şirket', 'Sözleşme, kendiliğinden'],
      ['Kime uygun?', 'Kayıt tutmak isteyene', 'Tek seferlik iddialara', 'Tek başına ilerleyene', 'Birbirine güvenen iki kişiye'],
    ],
  },
  proof: {
    title: "Stellar'da kendin kontrol et",
    intro:
      '29 Aralık 2026’da canlı sitede oynadığımız bir deneme turu. Uygulamadaki her düelloda böyle bir liste var.',
    link: "Stellar'da gör",
    transactions: [
      ['Oyuncu, Passkey cüzdanından 5 XLM yatırır', hashes[0]],
      ['Otomatik rakip 5 XLM yatırır', hashes[1]],
      ['Son sonuç, son günden 16 saniye sonra kaydedilir', hashes[2]],
      ['Sözleşme 5 saniye sonra kazanana 10 XLM öder', hashes[3]],
    ],
    terminal:
      'Bu komut iki yeni hesap arasında bir düello oynatır ve kuralları sekiz kez bozmaya çalışır. Sözleşme sekizini de reddeder.',
    code: 'Kodu incele',
  },
  trust: {
    title: 'Neye güvenmen gerekiyor?',
    items: [
      ['Arkadaşına', 'Sayıları herkes kendisi girer, kimse denetlemez. Sözüne güvendiğin biriyle oyna.'],
      ['Skor için sunucumuza', 'Hedefi kimin tutturduğunu her gün o kaydeder. Parayı alamaz, kaydedilmiş bir günü değiştiremez. Tarayıcın da her sonucu Stellar ile karşılaştırabilir.'],
      ['Denetlenmemiş koda', "Bu yüzden yalnızca Stellar Testnet'te çalışır ve yatırılanların gerçek değeri yoktur."],
    ],
  },
  end: {
    title: 'Kiminle oynardın?',
    text: 'Önce tek başına dene, sonra bir link gönder.',
  },
};
