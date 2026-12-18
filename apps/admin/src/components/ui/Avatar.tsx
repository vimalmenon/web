import { useState } from 'react';

export interface AvatarProps {
  src?: string | null;
  alt: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg';
  decorative?: boolean;
  className?: string;
}

const sizes = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-lg',
};

export function Avatar({
  src,
  alt,
  initials,
  size = 'md',
  decorative = false,
  className = '',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;
  const labelFallback = !showImage && !decorative;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/5 font-semibold text-primary ${sizes[size]} ${className}`}
      aria-hidden={!showImage && decorative ? true : undefined}
      role={labelFallback ? 'img' : undefined}
      aria-label={labelFallback ? alt : undefined}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full rounded-full object-cover object-center"
        />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}
