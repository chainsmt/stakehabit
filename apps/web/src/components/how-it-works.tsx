'use client';

import Link from 'next/link';
import { getLanguage, t } from '@/lib/language';
import { LegalPage } from './legal';

export function HowItWorks() {
  return (
    <LegalPage
      language={getLanguage()}
      title={t('How it works', 'Nasıl çalışır?')}
      sections={[
        [
          t('A challenge from start to end', 'Baştan sona bir düello'),
          <ol key="steps" className="list-decimal space-y-2 pl-6">
            <li>
              {t('Pick a daily target, like 20 pages for 7 days, and stake on it.', 'Günlük bir hedef seç, örneğin 7 gün boyunca 20 sayfa, ve üzerine yatır.')}
            </li>
            <li>
              {t('Send the link to one friend. They have 48 hours to join with the same stake. Until then you can cancel and get yours back.', 'Linki bir arkadaşına gönder. Aynı miktarla katılmak için 48 saati var. O katılana kadar iptal edip paranı geri alabilirsin.')}
            </li>
            <li>
              {t('The first day starts at the next midnight in your time zone. You both enter your number every day.', 'İlk gün, senin saat dilimindeki ilk gece yarısı başlar. İkiniz de her gün sayınızı girersiniz.')}
            </li>
            <li>
              {t('Whoever reached the target on more days gets both stakes. With the same number of days, both stakes go back.', 'Hedefi daha çok gün tutturan ikisini de alır. Gün sayısı eşitse herkes kendi parasını geri alır.')}
            </li>
          </ol>,
        ],
        [
          t('Can I try it alone?', 'Tek başına deneyebilir miyim?'),
          <p key="p">
            {t('Yes. The live demo plays a whole challenge by itself in about three minutes. To play yourself, start a practice round under Challenges. It takes about three minutes. You play one day that lasts a minute against an account of ours, with test XLM and the same contract code.', 'Evet. Canlı demo bütün bir düelloyu yaklaşık üç dakikada kendi kendine oynar. Kendin oynamak istersen Düellolar sayfasındaki deneme turu yaklaşık üç dakika sürer. Bizim bir hesabımıza karşı bir dakika süren tek bir gün oynarsın, test XLM ve aynı sözleşme koduyla.')}
          </p>,
        ],
        [
          t('Who holds the stakes?', 'Para nerede durur?'),
          <p key="p">
            {t('A contract on the Stellar network. It can only pay the two of you, and nobody at StakeHabit can take the stakes out.', "Stellar ağındaki bir sözleşmede. Yalnızca ikinize ödeme yapabilir, StakeHabit'ten kimse parayı çekemez.")}
          </p>,
        ],
        [
          t('Can my friend cheat?', 'Arkadaşım hile yapabilir mi?'),
          <p key="p">
            {t('Yes. Numbers are self-reported, nobody checks them, and you cannot reject them. You both see every number, so play with someone you trust.', 'Evet. Sayıları herkes kendisi girer, kimse denetlemez ve sen reddedemezsin. İkiniz de her sayıyı görürsünüz, bu yüzden güvendiğin biriyle oyna.')}
          </p>,
        ],
        [
          t('What if I forget a check-in?', 'Sonuç girmeyi unutursam?'),
          <p key="p">
            {t('The day counts as missed. You can enter or change a number only until that day ends. Turn on reminders in Profile to get a message before that.', 'O gün kaçırılmış sayılır. Bir sayıyı yalnızca o gün bitene kadar girebilir ya da değiştirebilirsin. Önceden bildirim almak için Profil sayfasından hatırlatmaları aç.')}
          </p>,
        ],
        [
          t('When do I get paid?', 'Ödememi ne zaman alırım?'),
          <p key="p">
            {t('On its own, usually within a few hours after the last day. You do not have to do anything.', 'Kendiliğinden, genellikle son günden sonraki birkaç saat içinde. Bir şey yapman gerekmez.')}
          </p>,
        ],
        [
          t('Is this real money?', 'Bu gerçek para mı?'),
          <p key="p">
            {t('No. StakeHabit runs on Stellar Testnet. Add test XLM in Wallet, it is free and has no value.', 'Hayır. StakeHabit Stellar Testnet üzerinde çalışır. Cüzdan sayfasından test XLM ekle, ücretsizdir ve değeri yoktur.')}
          </p>,
        ],
        [
          t('What is a Passkey?', 'Passkey nedir?'),
          <p key="p">
            {t('Your fingerprint, face, or screen lock instead of a password. It opens your wallet and approves every stake. Add a backup under Wallet, because StakeHabit cannot restore a lost Passkey.', "Şifre yerine parmak izin, yüzün ya da ekran kilidin. Cüzdanını açar ve yatırdığın her parayı onaylar. Cüzdan sayfasından bir yedek ekle, çünkü StakeHabit kayıp bir Passkey'i geri getiremez.")}
          </p>,
        ],
        [
          t('Can a bug here leak my Passkey?', "Buradaki bir hata Passkey'imi sızdırabilir mi?"),
          <p key="p">
            {t('No. Your device or password manager keeps the secret part, and StakeHabit only receives a public key and signatures. This Passkey works on this site only, so your other accounts are not affected. A bug could still affect the stakes in this app.', 'Hayır. Gizli kısmı cihazın ya da parola yöneticin saklar, StakeHabit yalnızca bir açık anahtar ve imzalar alır. Bu Passkey yalnızca bu sitede çalışır, yani diğer hesapların etkilenmez. Yine de bir hata bu uygulamada yatırdıklarını etkileyebilir.')}
          </p>,
        ],
        [
          t('What does it cost?', 'Ne kadar tutar?'),
          <p key="p">
            {t('Nothing. StakeHabit pays the network fees and takes no share of the stakes.', 'Hiçbir şey. Ağ ücretlerini StakeHabit öder ve yatırılanlardan pay almaz.')}
          </p>,
        ],
        [
          t('Ready?', 'Hazır mısın?'),
          <p key="p">
            <Link href="/start" className="font-semibold underline underline-offset-4">
              {t('Start with StakeHabit', "StakeHabit'e başla")}
            </Link>
          </p>,
        ],
      ]}
    />
  );
}
