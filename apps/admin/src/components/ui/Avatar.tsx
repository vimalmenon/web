import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { useState } from 'react';
import { cn } from '../../lib/utils';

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
const IMG_CLASS = 'h-full w-full rounded-full object-cover object-center';

/** shadcn/ui AvatarImage primitive backed by @radix-ui/react-avatar. */
export function AvatarImage({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      className={cn('aspect-square size-full object-cover object-center', className)}
      {...props}
    />
  );
}

/** shadcn/ui AvatarFallback primitive backed by @radix-ui/react-avatar. */
export function AvatarFallback({
  className,
  ...props
}: React.ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      className={cn(
        'flex size-full items-center justify-center rounded-full bg-muted font-semibold text-primary',
        className
      )}
      {...props}
    />
  );
}

/**
 * Backwards-compatible Avatar built on the shadcn/ui Radix Avatar primitives
 * (@radix-ui/react-avatar). Preserves the legacy props API
 * (src/alt/initials/size/decorative/className) used across the admin app while
 * keeping the synchronous image/error fallback behaviour existing callers and
 * tests rely on.
 */
export function Avatar({
  src,
  alt,
  initials,
  size = 'md',
  decorative = false,
  className = '',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;
  const labelFallback = !showImage && !decorative;
  const fail = () => setFailed(true);

  return (
    <AvatarPrimitive.Root
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/5 font-semibold text-primary',
        sizes[size],
        className
      )}
      aria-hidden={!showImage && decorative ? true : undefined}
      role={labelFallback ? 'img' : undefined}
      aria-label={labelFallback ? alt : undefined}
    >
      {showImage ? (
        <img alt={alt} src={src ?? undefined} onError={fail} className={IMG_CLASS} />
      ) : (
        <AvatarFallback>{initials}</AvatarFallback>
      )}
    </AvatarPrimitive.Root>
  );
}
