import type { ComponentProps } from 'react';

const variants = {
  primary: 'bg-you text-on-you hover:bg-ink hover:text-paper',
  /** For bright pictures, where green has too little contrast. */
  dark: 'bg-ink text-paper hover:bg-you hover:text-on-you',
  secondary: 'border border-muted/60 bg-paper hover:border-ink',
};
type Variant = keyof typeof variants;

/** Also used for links that lead to an action. */
export function buttonClass(variant: Variant = 'primary'): string {
  return `inline-flex min-h-12 items-center justify-center rounded-xl px-6 py-2.5 text-center text-lg font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60 ${variants[variant]}`;
}

export function Button({
  variant,
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: Variant }) {
  return (
    <button className={`${buttonClass(variant)} ${className}`} {...props} />
  );
}
