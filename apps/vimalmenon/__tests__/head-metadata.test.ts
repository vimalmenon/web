import { metadata } from '../src/app/layout';

describe('Vimal Menon head metadata', () => {
  it('matches the site metadata snapshot', () => {
    expect(metadata).toMatchSnapshot();
  });
});
