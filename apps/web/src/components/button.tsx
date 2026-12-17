import type { ComponentProps } from 'react';

const styles = {
  primary: 'bg-ink text-white hover:bg-you',
  secondary: 'border-2 border-ink hover:bg-white',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: keyof typeof styles }) {
  return (
    <button
      className={`min-h-12 rounded-full px-6 py-2.5 text-lg font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}
