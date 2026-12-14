import { RUNTIME_ENTRY } from './index.js';

describe('runtime entry point', () => {
  it('is wired up', () => {
    expect(RUNTIME_ENTRY).toBe('runtime');
  });
});
