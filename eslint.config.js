//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

export default [
  ...tanstackConfig,
  {
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  // Batas arsitektur yang sebelumnya hanya ditulis di AGENTS.md / CONTRIBUTING.md.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/**/*.server.ts',
      'src/**/*.server.test.ts',
      'src/lib/api/server-fns.ts',
      'src/routes/cron.notifikasi.tsx',
    ],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/*.server',
                '**/*.server.ts',
                '**/db.server',
                '**/db.server.ts',
              ],
              allowTypeImports: true,
              message:
                'Client tidak boleh mengimpor nilai dari *.server.ts atau db.server.ts. Gunakan `import type` atau panggil lewat createServerFn di src/lib/api/server-fns.ts.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/api/server-fns.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-start',
              importNames: ['createServerFn'],
              message:
                'Semua createServerFn wajib didefinisikan di src/lib/api/server-fns.ts.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/schema/**', 'src/lib/api/server-fns.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@tanstack/react-start',
              importNames: ['createServerFn'],
              message:
                'Semua createServerFn wajib didefinisikan di src/lib/api/server-fns.ts.',
            },
            {
              name: 'drizzle-orm/pg-core',
              message:
                'Definisi tabel dan enum DB hanya boleh di src/lib/schema/.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/lib/**/*.ts'],
    ignores: [
      'src/lib/nav/**',
      'src/lib/api/server-fns.ts',
      'src/lib/schema/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              message: 'Modul murni di src/lib/ tidak boleh mengimpor React.',
            },
            {
              name: 'react-dom',
              message: 'Modul murni di src/lib/ tidak boleh mengimpor React.',
            },
            {
              name: '@tanstack/react-start',
              importNames: ['createServerFn'],
              message:
                'Semua createServerFn wajib didefinisikan di src/lib/api/server-fns.ts.',
            },
            {
              name: 'drizzle-orm/pg-core',
              message:
                'Definisi tabel dan enum DB hanya boleh di src/lib/schema/.',
            },
          ],
        },
      ],
    },
  },
  {
    ignores: [
      'eslint.config.js',
      'prettier.config.js',
      '.output/**',
      'public/**',
    ],
  },
]
