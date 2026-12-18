import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

const alt = 'Product Owner portrait';
const src = '/avatars/product-owner.jpg';

afterEach(cleanup);

describe('Avatar', () => {
  it('renders an accessible, centered portrait crop', () => {
    render(<Avatar src={src} alt={alt} initials="PO" />);

    const image = screen.getByRole('img', { name: alt });
    expect(image.getAttribute('src')).toBe(src);
    expect(image.getAttribute('alt')).toBe(alt);
    for (const className of ['rounded-full', 'object-cover', 'object-center']) {
      expect(image.classList.contains(className)).toBe(true);
    }
  });

  it('renders accessible initials when no portrait is provided', () => {
    render(<Avatar alt={alt} initials="PO" />);

    expect(screen.getByRole('img', { name: alt }).textContent).toBe('PO');
  });

  it('replaces only the portrait that fails to load with initials', () => {
    render(
      <>
        <Avatar src={src} alt={alt} initials="PO" />
        <Avatar src="/avatars/other.jpg" alt="Another portrait" initials="AP" />
      </>
    );

    fireEvent.error(screen.getByAltText(alt));

    expect(screen.queryByAltText(alt)).toBeNull();
    expect(screen.getByRole('img', { name: alt }).textContent).toBe('PO');
    expect(screen.getByAltText('Another portrait')).toBeTruthy();
  });

  it('hides decorative initials from assistive technology', () => {
    render(<Avatar alt={alt} initials="PO" decorative />);

    const wrapper = screen.getByText('PO').parentElement;
    expect(wrapper?.getAttribute('aria-hidden')).toBe('true');
    expect(wrapper?.hasAttribute('role')).toBe(false);
    expect(wrapper?.hasAttribute('aria-label')).toBe(false);
  });
});
