/**
 * Shared focus-ring design token classes for interactive elements (COM-55).
 *
 * Mirrors the global `:focus-visible` rule in `index.css` (2px `--focus-ring`
 * outline with a 2px offset) so links, buttons, inputs and interactive cards
 * all show the same keyboard focus indicator.
 */
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export default focusRing;
