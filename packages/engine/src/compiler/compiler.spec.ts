import { COMPILER_ENTRY } from './index.js';

describe('compiler entry point', () => {
  it('is wired up', () => {
    expect(COMPILER_ENTRY).toBe('compiler');
  });
});
