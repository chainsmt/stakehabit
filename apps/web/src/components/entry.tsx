import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import { t } from '@/lib/language';
import { LanguageSwitch } from './language';
import { Logo } from './site';

/** Frame for people who are not signed in yet: a picture next to one task. */
export function Entry({
  picture,
  children,
}: {
  picture: StaticImageData;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <div className="relative h-52 overflow-hidden sm:h-72 lg:order-last lg:h-auto">
        <Image
          src={picture}
          alt=""
          fill
          priority
          sizes="(min-width: 64rem) 75vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo href={t('/', '/tr')} />
          <LanguageSwitch />
        </div>
        <main className="my-auto py-8 lg:py-12">{children}</main>
      </div>
    </div>
  );
}
