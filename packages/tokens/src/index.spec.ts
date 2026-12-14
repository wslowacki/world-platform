import { TOKENS_PACKAGE } from './index.js';

describe('tokens package', () => {
  it('is wired up', () => {
    expect(TOKENS_PACKAGE).toBe('@platform/tokens');
  });
});
