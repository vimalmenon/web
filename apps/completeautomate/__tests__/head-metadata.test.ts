import { metadata } from '../src/app/layout';

describe('Complete Automate head metadata', () => {
  it('matches the site metadata snapshot', () => {
    expect(metadata).toMatchSnapshot();
  });
});
