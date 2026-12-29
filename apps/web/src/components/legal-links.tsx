import Link from 'next/link';
import { getLanguage, type Language } from '@/lib/language';

const linkClass = 'underline underline-offset-4';

export function LegalLinks({ language = getLanguage() }: { language?: Language }) {
  const t = (en: string, tr: string) => (language === 'tr' ? tr : en);
  return (
    <>
      <Link href="/terms" className={linkClass}>
        {t('Terms of Service', 'Kullanım Şartları (İngilizce)')}
      </Link>{' '}
      {t('and', 've')}{' '}
      <Link href="/privacy" className={linkClass}>
        {t('Privacy Policy', 'Gizlilik Politikası (İngilizce)')}
      </Link>
    </>
  );
}
