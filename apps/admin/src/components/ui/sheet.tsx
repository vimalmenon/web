import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetPortal = DialogPrimitive.Portal;

export function SheetOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn('fixed inset-0 z-50 bg-black/50', className)}
      {...props}
    />
  );
}

export function SheetContent({
  className,
  children,
  showCloseButton = true,
  side = 'bottom',
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean;
  side?: 'bottom' | 'top' | 'left' | 'right';
}) {
  const sideClasses = {
    bottom:
      'inset-x-0 bottom-0 border-t rounded-t-card translate-y-full data-[state=open]:translate-y-0',
    top: 'inset-x-0 top-0 border-b rounded-b-card -translate-y-full data-[state=open]:translate-y-0',
    left: 'inset-y-0 left-0 border-r rounded-r-card -translate-x-full data-[state=open]:translate-x-0',
    right:
      'inset-y-0 right-0 border-l rounded-l-card translate-x-full data-[state=open]:translate-x-0',
  };

  return (
    <SheetPortal>
      <SheetOverlay />
      <DialogPrimitive.Content
        aria-modal="true"
        {...(props['aria-label'] && { 'aria-labelledby': undefined })}
        className={cn(
          'fixed z-50 grid max-h-[calc(100dvh-2rem)] w-full gap-4 overflow-y-auto bg-surface p-4 shadow-lg transition-transform duration-200 ease-out data-[state=closed]:transition-none',
          sideClasses[side],
          showCloseButton && 'pt-14',
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetClose className="absolute top-2 right-2 grid min-h-11 min-w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <X aria-hidden className="h-5 w-5" />
            <span className="sr-only">Close</span>
          </SheetClose>
        )}
      </DialogPrimitive.Content>
    </SheetPortal>
  );
}

export function SheetHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-2', className)} {...props} />;
}

export function SheetFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col gap-2 sm:flex-row sm:justify-end', className)} {...props} />
  );
}

export function SheetTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn('text-lg font-semibold', className)} {...props} />;
}

export function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn('text-sm text-muted', className)} {...props} />;
}
