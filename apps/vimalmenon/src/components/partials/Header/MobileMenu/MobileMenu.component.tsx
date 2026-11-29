'use client';

import React, { useState } from 'react';

import Link from 'next/link';

import {
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@components';
import { Icons, mainNavigation } from '@data';

import { IHeaderProps } from '../Header';
import { ColorThemeSelector, ThemeToggle } from '../ThemeToggle';

export const MobileMenu: React.FC<IHeaderProps> = ({ url }) => {
  const [isOpen, setIsOpen] = useState(false);
  const isActive = (path: string): boolean => path === url;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden">
          <Icons.Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(20rem,100vw)] border-l p-0">
        <div className="flex h-full flex-col">
          <SheetHeader className="h-16 flex-row items-center gap-2 border-b px-4 py-0 pr-14 text-left">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
              VM
            </div>
            <SheetTitle className="text-lg font-semibold">Vimal Menon</SheetTitle>
            <SheetDescription className="sr-only">Personal website navigation</SheetDescription>
          </SheetHeader>

          <div className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            <nav aria-label="Mobile navigation" className="space-y-2">
              <p className="px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Explore
              </p>
              {mainNavigation.map((item) => {
                const active = isActive(item.url);
                const Icon = Icons[item.icon];

                return (
                  <Link
                    key={item.name}
                    href={item.url}
                    onClick={() => setIsOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className="block"
                  >
                    <Button
                      variant={active ? 'default' : 'ghost'}
                      className="h-11 w-full justify-start gap-3 rounded-lg px-3 text-left"
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="flex-1">{item.name}</span>
                      {active && <span className="size-1.5 rounded-full bg-current" />}
                    </Button>
                  </Link>
                );
              })}
            </nav>

            <Separator />

            <section className="space-y-4 rounded-xl border bg-card/50 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold">Appearance</h2>
                  <p className="text-xs text-muted-foreground">Theme and colors</p>
                </div>
                <ThemeToggle />
              </div>
              <ColorThemeSelector />
            </section>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};
