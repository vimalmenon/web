import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TabLinks, Tabs } from './Tabs';

afterEach(cleanup);

const options = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
  { value: 'three', label: 'Three' },
];

function renderTabs(value = 'one', onValueChange = vi.fn(), tabOptions = options) {
  render(
    <Tabs
      options={tabOptions}
      value={value}
      onValueChange={onValueChange}
      aria-label="Example tabs"
    />
  );
  return onValueChange;
}

describe('Tabs', () => {
  it('renders the tablist and marks the active tab', () => {
    renderTabs('one');

    const activeTab = screen.getByRole('tab', { name: 'One' });
    const inactiveTab = screen.getByRole('tab', { name: 'Two' });
    expect(screen.getByRole('tablist')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Three' })).toBeTruthy();
    expect(activeTab.getAttribute('aria-current')).toBe('true');
    expect(activeTab.getAttribute('aria-selected')).toBe('true');
    expect(inactiveTab.hasAttribute('aria-current')).toBe(false);
    expect(inactiveTab.getAttribute('aria-selected')).toBe('false');
    expect(activeTab.classList.contains('min-h-11')).toBe(true);
    expect(activeTab.classList.contains('focus-visible:outline-primary')).toBe(true);
  });

  it('calls onValueChange when a tab is clicked', () => {
    const onValueChange = renderTabs();

    fireEvent.click(screen.getByRole('tab', { name: 'Two' }));

    expect(onValueChange).toHaveBeenCalledWith('two');
  });

  it('moves forward with ArrowRight', () => {
    function ExampleTabs() {
      const [value, setValue] = useState('two');
      return (
        <Tabs options={options} value={value} onValueChange={setValue} aria-label="Example tabs" />
      );
    }
    render(<ExampleTabs />);

    const previousTab = screen.getByRole('tab', { name: 'Two', selected: true });
    fireEvent.keyDown(previousTab, { key: 'ArrowRight' });

    const selectedTab = screen.getByRole('tab', { name: 'Three', selected: true });
    expect(selectedTab.getAttribute('aria-current')).toBe('true');
    expect(selectedTab.tabIndex).toBe(0);
    expect(previousTab.hasAttribute('aria-current')).toBe(false);
    expect(previousTab.tabIndex).toBe(-1);
  });

  it('wraps ArrowRight from the last tab to the first', () => {
    const onValueChange = renderTabs('three');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Three' }), { key: 'ArrowRight' });

    expect(onValueChange).toHaveBeenCalledWith('one');
  });

  it('moves backward with ArrowLeft and wraps from first to last', () => {
    const onValueChange = renderTabs('one');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'One' }), { key: 'ArrowLeft' });

    expect(onValueChange).toHaveBeenCalledWith('three');
  });

  it('treats ArrowDown like ArrowRight', () => {
    const onValueChange = renderTabs('one');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'One' }), { key: 'ArrowDown' });

    expect(onValueChange).toHaveBeenCalledWith('two');
  });

  it('treats ArrowUp like ArrowLeft', () => {
    const onValueChange = renderTabs('two');

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Two' }), { key: 'ArrowUp' });

    expect(onValueChange).toHaveBeenCalledWith('one');
  });

  it('selects the first and last enabled options with Home and End', () => {
    const tabOptions = [
      { value: 'one', label: 'One', disabled: true },
      { value: 'two', label: 'Two' },
      { value: 'three', label: 'Three' },
    ];
    const onValueChange = vi.fn();
    renderTabs('two', onValueChange, tabOptions);

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Two' }), { key: 'Home' });
    expect(onValueChange).toHaveBeenCalledWith('two');

    onValueChange.mockClear();
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Two' }), { key: 'End' });
    expect(onValueChange).toHaveBeenCalledWith('three');
  });

  it('skips disabled options during ArrowRight navigation', () => {
    const tabOptions = [
      { value: 'one', label: 'One' },
      { value: 'two', label: 'Two', disabled: true },
      { value: 'three', label: 'Three' },
    ];
    const onValueChange = vi.fn();
    renderTabs('one', onValueChange, tabOptions);

    fireEvent.keyDown(screen.getByRole('tab', { name: 'One' }), { key: 'ArrowRight' });

    expect(onValueChange).toHaveBeenCalledWith('three');
  });

  it('uses the full-width tablist class', () => {
    renderTabs();

    expect(screen.getByRole('tablist').className).toContain('w-full');
  });

  it('has scroll container classes for mobile horizontal scrolling', () => {
    renderTabs();

    const tablist = screen.getByRole('tablist');
    expect(tablist.className).toContain('flex');
    expect(tablist.className).toContain('overflow-x-auto');
    expect(tablist.className).toContain('min-w-0');
    expect(tablist.className).toContain('max-w-full');
  });

  it('enforces >=44px touch targets on tabs (min-h-11)', () => {
    renderTabs();

    const tabs = screen.getAllByRole('tab');
    for (const tab of tabs) {
      expect(tab.className).toContain('min-h-11');
    }
  });
});

describe('TabLinks', () => {
  it('renders full-width navigation links and marks the active link', () => {
    render(
      <MemoryRouter initialEntries={['/settings']}>
        <TabLinks
          aria-label="Example links"
          options={[
            { to: '/', label: 'Home' },
            { to: '/settings', label: 'Settings' },
          ]}
        />
      </MemoryRouter>
    );

    const navigation = screen.getByRole('navigation');
    expect(navigation.className).toContain('w-full');
    expect(navigation.className).not.toContain('w-fit');
    expect(screen.getByRole('link', { name: 'Home' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('aria-current')).toBe(
      'page'
    );
  });

  it('has scroll container classes for mobile horizontal scrolling', () => {
    render(
      <MemoryRouter>
        <TabLinks
          aria-label="Example links"
          scrollable
          options={[
            { to: '/', label: 'Home' },
            { to: '/settings', label: 'Settings' },
          ]}
        />
      </MemoryRouter>
    );

    const navigation = screen.getByRole('navigation');
    expect(navigation.className).toContain('flex');
    expect(navigation.className).toContain('overflow-x-auto');
    expect(navigation.className).toContain('min-w-0');
    expect(navigation.className).toContain('max-w-full');
  });

  it('enforces >=44px touch targets on links (min-h-11)', () => {
    render(
      <MemoryRouter>
        <TabLinks
          aria-label="Example links"
          options={[
            { to: '/', label: 'Home' },
            { to: '/settings', label: 'Settings' },
          ]}
        />
      </MemoryRouter>
    );

    const links = screen.getAllByRole('link');
    for (const link of links) {
      expect(link.className).toContain('min-h-11');
    }
  });
});
