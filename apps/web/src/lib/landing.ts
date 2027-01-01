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
  /** A week of messages between two friends. */
  story: {
    title: string;
    intro: string;
    you: string;
    play: string;
    pause: string;
    lines: [from: 'day' | 'you' | 'friend' | 'app', text: string][];
  };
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
    study: string;
    source: string;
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
  'efb96f525ab76b8943a1e40fd244a23a625f2e6513d419350b077b8ffbdafc36',
  '1b9c837b40397a562cedf5c8430bc3a432f1fbcfe5a60dfc526aa3e8d93a0fc7',
  '81a3d098b8954f978ffbd7c2c5f3b64dda8f4eb875331345b398fcdf005c8166',
  '3858d498186fec968512f053f728cd2561ae7b8e1264a8cdc72c3965429c82b5',
] as const;

export const en: LandingCopy = {
  title: 'Keep the habit or pay your friend',
  intro:
    'You and a friend stake the same amount on a daily goal. Whoever keeps it on more days gets both stakes.',
  start: 'Try it alone in three minutes',
  open: 'Open my challenges',
  watch: 'Watch the live demo',
  startNote: 'Free test money. No extension and no seed phrase.',
  picture:
    'Green books and a green kettlebell, the same set in navy, and a jar of coins between them',
  story: {
    title: 'It starts with a dare',
    intro:
      'One message, one habit, and a friend who will not let you forget it. This is how a week can go.',
    you: 'You',
    play: 'Play the conversation',
    pause: 'Pause the conversation',
    lines: [
      ['day', 'Monday'],
      ['friend', 'bet you can’t read 20 pages a day'],
      ['you', 'for a week? 10 XLM each'],
      ['app', '20 XLM locked in the contract'],
      ['day', 'Thursday'],
      ['you', '24 pages. you?'],
      ['friend', '14. fell asleep on the couch'],
      ['friend', 'what if I just say 20?'],
      ['you', 'then you’re lying to a friend for 10 XLM'],
      ['friend', 'ok ok. 14'],
      ['day', 'Sunday'],
      ['app', 'You 5 days, Deniz 4. You get 20 XLM'],
      ['friend', 'rematch. tomorrow.'],
    ],
  },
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
    study:
      'A rival helps. In a trial with 602 adults, competition was the only step game whose effect was still significant after the game ended.',
    source: 'Patel et al., 2019',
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
      'The days you both signed are on Stellar already. After the last one, anyone can have them counted and trigger the payout.',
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
      ['The player signs the last day with a Passkey', hashes[1]],
      ['The referee contract counts that day for both players', hashes[2]],
      ['The contract pays 10 XLM to the winner, 5 seconds later', hashes[3]],
    ],
    terminal:
      'This plays a challenge between two new accounts and tries to break the rules eleven times, twice as our own server. All eleven fail.',
    code: 'Read the code',
  },
  trust: {
    title: 'What you have to trust',
    items: [
      ['Your friend', 'Numbers are self-reported and nobody checks them. Play with someone whose word you take.'],
      ['Not our server', 'Each of you signs your own days with a fingerprint, and a contract counts them. We cannot touch the score or the stakes.'],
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
  start: 'Üç dakikada tek başına dene',
  open: 'Düellolarımı aç',
  watch: 'Canlı demoyu izle',
  startNote: 'Test parası ücretsiz. Eklenti ve gizli kelimeler yok.',
  picture:
    'Yeşil kitaplar ve yeşil bir kettlebell, aynı takımın laciverti ve ortalarında bir kavanoz para',
  story: {
    title: 'Her şey bir iddiayla başlar',
    intro:
      'Bir mesaj, bir alışkanlık ve unutmana izin vermeyen bir arkadaş. Bir hafta böyle geçebilir.',
    you: 'Sen',
    play: 'Konuşmayı oynat',
    pause: 'Konuşmayı durdur',
    lines: [
      ['day', 'Pazartesi'],
      ['friend', 'günde 20 sayfa okuyamazsın, iddiaya varım'],
      ['you', 'bir hafta mı? 10’ar XLM'],
      ['app', '20 XLM sözleşmede kilitlendi'],
      ['day', 'Perşembe'],
      ['you', '24 sayfa. sen?'],
      ['friend', '14. koltukta uyuyakalmışım'],
      ['friend', '20 desem ne olur?'],
      ['you', '10 XLM için arkadaşına yalan söylemiş olursun'],
      ['friend', 'tamam tamam. 14'],
      ['day', 'Pazar'],
      ['app', 'Sen 5 gün, Deniz 4. 20 XLM senin'],
      ['friend', 'rövanş. yarın.'],
    ],
  },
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
    study:
      'Rakip işe yarıyor. 602 yetişkinle yapılan deneyde, oyun bittikten sonra da anlamlı etkisi süren tek adım oyunu rekabetli olandı.',
    source: 'Patel ve ark., 2019',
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
      "İkinizin imzaladığı günler zaten Stellar'da. Son günden sonra onları herkes saydırabilir ve ödemeyi başlatabilir.",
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
      ['Oyuncu son günü Passkey ile imzalar', hashes[1]],
      ['Hakem sözleşmesi o günü iki oyuncu için de sayar', hashes[2]],
      ['Sözleşme 5 saniye sonra kazanana 10 XLM öder', hashes[3]],
    ],
    terminal:
      'Bu komut iki yeni hesap arasında bir düello oynatır ve kuralları on bir kez bozmaya çalışır, ikisinde bizim sunucumuz olarak. Hiçbiri başaramaz.',
    code: 'Kodu incele',
  },
  trust: {
    title: 'Neye güvenmen gerekiyor?',
    items: [
      ['Arkadaşına', 'Sayıları herkes kendisi girer, kimse denetlemez. Sözüne güvendiğin biriyle oyna.'],
      ['Sunucumuza değil', 'Herkes kendi gününü parmak iziyle imzalar, bir sözleşme sayar. Skora da paraya da dokunamayız.'],
      ['Denetlenmemiş koda', "Bu yüzden yalnızca Stellar Testnet'te çalışır ve yatırılanların gerçek değeri yoktur."],
    ],
  },
  end: {
    title: 'Kiminle oynardın?',
    text: 'Önce tek başına dene, sonra bir link gönder.',
  },
};
