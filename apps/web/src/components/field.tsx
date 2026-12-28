import type { ComponentProps, ReactNode } from 'react';

const control =
  'mt-1.5 block min-h-12 w-full rounded-xl border-2 border-ink bg-surface px-4 text-lg';

export function Field({
  label,
  hint,
  ...props
}: ComponentProps<'input'> & { label: string; hint?: string }) {
  return (
    <Labelled label={label} hint={hint}>
      <input className={control} {...props} />
    </Labelled>
  );
}

export function SelectField({
  label,
  ...props
}: ComponentProps<'select'> & { label: string }) {
  return (
    <Labelled label={label}>
      <select className={control} {...props} />
    </Labelled>
  );
}

function Labelled({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="block font-semibold">
        {label}
        {children}
      </label>
      {hint && <p className="mt-1 text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorMessage({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <p role="alert" className="mt-4 font-semibold text-alert">
      {children}
    </p>
  );
}
