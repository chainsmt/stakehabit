import type { ReactNode } from 'react';

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="relative mx-auto w-full max-w-[21.5rem] overflow-hidden rounded-[3rem] border-[10px] border-bezel bg-paper shadow-[0_30px_60px_-20px_rgb(17_24_39/0.35)]">
      {children}
    </div>
  );
}
