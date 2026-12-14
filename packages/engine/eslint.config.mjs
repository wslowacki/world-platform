import baseConfig from '../../eslint.config.mjs';

const eslintConfig = [
  ...baseConfig,
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          ignoredFiles: [
            '{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}',
            '{projectRoot}/vitest.config.{js,ts,mjs,mts}',
          ],
        },
      ],
    },
    languageOptions: {
      parser: await import('jsonc-eslint-parser'),
    },
  },
  {
    // runtime and compiler run in the browser and in Web Workers: no Node APIs,
    // and no imports from the Node-only export entry point (engine PRD 1.3).
    files: ['src/runtime/**/*.ts', 'src/compiler/**/*.ts'],
    ignores: ['**/*.spec.ts', '**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['node:*'],
              message: 'runtime and compiler must not use Node APIs.',
            },
            {
              group: ['**/export', '**/export/**'],
              message: 'export is Node-only.',
            },
          ],
          paths: ['fs', 'path', 'os', 'crypto', 'child_process', 'url'].map(
            (name) => ({
              name,
              message: 'runtime and compiler must not use Node APIs.',
            }),
          ),
        },
      ],
    },
  },
  {
    // runtime is loaded by the player in the browser: no compiler code.
    files: ['src/runtime/**/*.ts'],
    ignores: ['**/*.spec.ts', '**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['node:*'], message: 'runtime must not use Node APIs.' },
            {
              group: [
                '**/export',
                '**/export/**',
                '**/compiler',
                '**/compiler/**',
              ],
              message: 'runtime must stay independent of compiler and export.',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: ['**/out-tsc'],
  },
];

export default eslintConfig;
