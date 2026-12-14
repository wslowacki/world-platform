import { EXPORT_ENTRY } from './index.js';

describe('export entry point', () => {
  it('is wired up', () => {
    expect(EXPORT_ENTRY).toBe('export');
  });
});
