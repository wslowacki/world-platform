import { defineConfig } from 'vitest/config';

// PDF tests launch Chromium, so they run only in the `test-pdf` target
// (see package.json) and in the pdf-sandbox workflow, not in `test`.
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/engine-pdf',
  test: {
    name: '@platform/engine:pdf',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['src/**/*.pdf.spec.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    reporters: ['default'],
  },
}));
