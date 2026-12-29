import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './index';

interface MobileFilterSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  title?: string;
  trigger?: ReactNode;
}

export function MobileFilterSheet({
  open,
  onOpenChange,
  children,
  title = 'Filters',
  trigger,
}: MobileFilterSheetProps) {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY;
    setIsDragging(true);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const currentY = e.touches[0].clientY;
    setDragOffset(Math.max(0, currentY - startYRef.current));
  };

  const handleTouchEnd = () => {
    if (!isDragging) return;
    setIsDragging(false);
    if (dragOffset > 100) {
      onOpenChange(false);
    }
    setDragOffset(0);
  };

  useEffect(() => {
    if (!open) {
      setDragOffset(0);
      setIsDragging(false);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent
        id="epic-mobile-filter-sheet"
        side="bottom"
        showCloseButton={false}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="md:hidden data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 duration-200 ease-out motion-reduce:animate-none"
        style={{
          transform: `translateY(${dragOffset}px)`,
          transition: isDragging ? 'none' : 'transform 0.2s ease-out',
        }}
      >
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto">
          <div className="flex flex-col items-center gap-2 pt-1" aria-hidden="true">
            <span
              data-testid="mobile-filter-drag-handle"
              className="h-1.5 w-12 rounded-full bg-muted"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <DialogHeader>
              <DialogTitle className="text-left">{title}</DialogTitle>
            </DialogHeader>
            <DialogClose
              aria-label="Close filters"
              className="grid min-h-11 min-w-11 place-items-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span aria-hidden="true" className="text-xl leading-none">
                ×
              </span>
            </DialogClose>
          </div>
          <div className="flex flex-col gap-4 pb-4">{children}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
