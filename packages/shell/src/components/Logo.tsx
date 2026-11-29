import Link from 'next/link';

import type { Brand } from '../types';

export interface LogoProps {
  brand: Brand;
}

export const Logo: React.FC<LogoProps> = ({ brand }) => {
  const href = brand.href ?? '/';

  return (
    <Link className="flex items-center gap-2 leading-none" href={href}>
      {brand.logo ?? (
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">
          {brand.initials ?? brand.name.slice(0, 2).toUpperCase()}
        </span>
      )}
      <span className="flex flex-col">
        <span className="text-lg font-semibold tracking-tight text-foreground">{brand.name}</span>
        {brand.tagline ? (
          <span className="hidden text-[0.7rem] uppercase tracking-[0.28em] text-muted-foreground md:inline">
            {brand.tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
};
