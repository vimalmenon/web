import { expect, it } from 'vitest';
import { profileLabel } from './profileLabels';

it.each([
  ['admin', 'Admin'],
  ['completeautomate', 'Complete Automate'],
  [' vimalmenon ', 'Vimal Menon'],
  [' custom-profile ', 'custom-profile'],
  ['constructor', 'constructor'],
  [null, 'Unassigned'],
  [undefined, 'Unassigned'],
  ['', 'Unassigned'],
  ['  ', 'Unassigned'],
])('formats profile %j as %s', (name, label) => {
  expect(profileLabel(name)).toBe(label);
});

it('prefers a nonblank backend label and falls back when it is missing', () => {
  const profiles = [
    { name: 'admin', label: '  Operations  ' },
    { name: 'completeautomate', label: '  ' },
    { name: 'vimalmenon', label: null },
  ];
  expect(profileLabel('admin', profiles)).toBe('Operations');
  expect(profileLabel('completeautomate', profiles)).toBe('Complete Automate');
  expect(profileLabel('vimalmenon', profiles)).toBe('Vimal Menon');
});
