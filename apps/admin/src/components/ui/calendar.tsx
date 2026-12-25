import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker, getDefaultClassNames } from 'react-day-picker';
import { cn } from '../../lib/utils';

const defaults = getDefaultClassNames();
const focus =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const navButton = `inline-flex min-h-11 min-w-11 items-center justify-center rounded hover:bg-surface-muted aria-disabled:text-muted aria-disabled:opacity-50 sm:min-h-12 sm:min-w-12 ${focus}`;
const touchTarget = 'h-11 w-11 min-h-11 min-w-11';

export function Calendar({
  className,
  classNames,
  components,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn(
        'inline-block w-full max-w-full rounded-md bg-background p-3 text-foreground sm:w-auto md:p-4',
        className
      )}
      classNames={{
        ...defaults,
        root: cn(defaults.root, classNames?.root),
        months: cn(
          defaults.months,
          'relative flex flex-wrap gap-2 sm:gap-3 md:gap-4',
          classNames?.months
        ),
        month: cn(defaults.month, 'w-full', classNames?.month),
        nav: cn(
          defaults.nav,
          'absolute top-0 flex w-full justify-between sm:px-1',
          classNames?.nav
        ),
        button_previous: cn(defaults.button_previous, navButton, classNames?.button_previous),
        button_next: cn(defaults.button_next, navButton, classNames?.button_next),
        month_caption: cn(
          defaults.month_caption,
          'flex min-h-11 items-center justify-center px-9 sm:px-11',
          classNames?.month_caption
        ),
        caption_label: cn(defaults.caption_label, 'text-sm font-medium', classNames?.caption_label),
        month_grid: cn(defaults.month_grid, 'w-full border-collapse', classNames?.month_grid),
        weekdays: cn(defaults.weekdays, 'border-b border-border', classNames?.weekdays),
        weekday: cn(
          defaults.weekday,
          'h-8 text-center text-xs font-normal text-muted-foreground',
          classNames?.weekday
        ),
        week: cn(defaults.week, classNames?.week),
        day: cn(defaults.day, touchTarget, 'p-0 text-center', classNames?.day),
        day_button: cn(
          defaults.day_button,
          touchTarget,
          'rounded text-sm hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring',
          focus,
          classNames?.day_button
        ),
        selected: cn(
          defaults.selected,
          '[&>button]:bg-primary [&>button]:text-primary-foreground',
          classNames?.selected
        ),
        today: cn(
          defaults.today,
          '[&:not([aria-selected=true])>button]:bg-surface-muted',
          classNames?.today
        ),
        outside: cn(defaults.outside, 'text-muted-foreground', classNames?.outside),
        disabled: cn(defaults.disabled, 'text-muted opacity-50', classNames?.disabled),
        hidden: cn(defaults.hidden, 'invisible', classNames?.hidden),
      }}
      components={{
        Chevron: ({ orientation, className }) => {
          const Icon = orientation === 'left' ? ChevronLeft : ChevronRight;
          return <Icon aria-hidden="true" className={cn('h-4 w-4', className)} />;
        },
        ...components,
      }}
      {...props}
    />
  );
}
