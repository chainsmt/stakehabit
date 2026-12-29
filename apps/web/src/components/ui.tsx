import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import { t } from '@/lib/language';
import { Button } from './button';
import { ErrorMessage } from './field';

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-3xl leading-tight font-bold tracking-tight break-words sm:text-4xl">
      {children}
    </h1>
  );
}

export function Panel({
  title,
  label = title,
  children,
  className = '',
}: {
  title?: string;
  /** For panels that need no visible title. */
  label?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={label} className={`rounded-2xl bg-surface p-5 sm:p-6 ${className}`}>
      {title && <h2 className="text-lg font-bold">{title}</h2>}
      {children}
    </section>
  );
}

/** The picture of a habit, next to its name. */
export function Thumb({
  picture,
  className = 'size-14',
}: {
  picture: StaticImageData;
  className?: string;
}) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-xl ${className}`}>
      {/* The objects fill half of the picture, which is too little here. */}
      <Image src={picture} alt="" sizes="12rem" className="size-full scale-160 object-cover" />
    </span>
  );
}

export function Avatar({ name, you = false }: { name: string; you?: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid size-10 shrink-0 place-items-center rounded-full font-bold ${you ? 'bg-you text-on-you' : 'bg-rival text-on-rival'}`}
    >
      {[...name.trim()][0]?.toLocaleUpperCase() ?? '?'}
    </span>
  );
}

/** Stands in for content that is on its way. */
export function Loading({ blocks = ['h-10 w-1/2', 'h-44', 'h-28', 'h-28'] }: { blocks?: string[] }) {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">{t('Loading', 'Yükleniyor')}</span>
      {blocks.map((size, i) => (
        <div key={i} className={`rounded-2xl bg-surface motion-safe:animate-pulse ${size}`} />
      ))}
    </div>
  );
}

/** For a screen that has nothing to show, because its data did not arrive. */
export function LoadFailed({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div>
      <ErrorMessage>{error}</ErrorMessage>
      <Button variant="secondary" className="mt-4" onClick={onRetry}>
        {t('Try again', 'Tekrar dene')}
      </Button>
    </div>
  );
}
