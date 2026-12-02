'use client';

import { JSX, useEffect, useState } from 'react';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

const options = [
  { Icon: Sun, label: 'Light', value: 'light' },
  { Icon: Moon, label: 'Dark', value: 'dark' },
  { Icon: Monitor, label: 'System', value: 'system' },
] as const;

/**
 * Same control as vimalmenon.com's header: a ghost icon button that opens a menu,
 * instead of the segmented light/dark/system pill this app used to render. Both
 * sites share a shell, so a visitor moving between them should not meet two
 * different theme controls in the same 64px bar.
 */
export const ThemeToggle: React.FC = (): JSX.Element => {
  const { resolvedTheme, setTheme, theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === 'dark';

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          aria-label="Theme settings"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 size-9 rounded-md hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 relative"
          type="button"
        >
          <div>{isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}</div>
          <span className="sr-only">Theme settings</span>
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="z-50 w-56 overflow-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
          sideOffset={4}
        >
          <DropdownMenu.Label className="px-2 py-1.5 text-sm font-semibold">
            Theme Settings
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-border" />

          <DropdownMenu.Label className="px-2 py-1.5 text-xs tracking-wider text-muted-foreground uppercase">
            Appearance
          </DropdownMenu.Label>
          {options.map(({ Icon, label, value }) => (
            <DropdownMenu.Item
              className="relative flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm select-none outline-hidden focus:bg-accent focus:text-accent-foreground"
              key={value}
              onSelect={(): void => setTheme(value)}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
              {theme === value ? <Check className="ml-auto h-4 w-4 text-primary" /> : null}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
};
