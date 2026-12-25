import { cn } from '../../lib/utils';

/**
 * shadcn/ui Table primitives (see https://ui.shadcn.com/docs/components/table).
 * The Table component owns the responsive horizontal scroll container so every
 * consumer gets mobile-safe scrolling and semantic table markup.
 */
export function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div className="min-w-0 max-w-full overflow-x-auto">
      <table className={cn('w-full table-fixed border-collapse text-sm', className)} {...props} />
    </div>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead className={cn(className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody className={cn(className)} {...props} />;
}

export function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return <tr className={cn('border-b border-border last:border-0', className)} {...props} />;
}

export function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      scope="col"
      className={cn(
        'break-words px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted',
        className
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td className={cn('min-w-0 break-words px-3 py-2 align-middle', className)} {...props} />;
}
