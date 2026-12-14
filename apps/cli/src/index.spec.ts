import { describeCli } from './index.js';

describe('describeCli', () => {
  it('uses the engine compiler entry point', () => {
    expect(describeCli()).toBe('world CLI (engine: compiler)');
  });
});
