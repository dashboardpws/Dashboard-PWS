//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

/**
 * Rule lokal untuk mencegah regresi risiko yang ditemukan di review:
 * - kompatibilitas WebView Android lama (`color-mix`),
 * - divergensi kunci KK antara server dan UI,
 * - alokasi `new Map()` di dalam loop render JSX,
 * - duplikasi payload array `anggotaKk` di setiap item warga.
 */
const pwsPlugin = {
  rules: {
    'no-color-mix': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'Larang color-mix() di UI demi kompatibilitas Chrome/WebView Android lama (<111).',
        },
        schema: [],
      },
      create(context) {
        const cek = (node, teks) => {
          if (typeof teks === 'string' && /color-mix\s*\(/i.test(teks)) {
            context.report({
              node,
              message:
                'Hindari color-mix() di UI karena tidak didukung Chrome/WebView Android lama (<111). Gunakan warna fallback eksplisit atau token Tailwind.',
            })
          }
        }
        return {
          Literal(node) {
            cek(node, node.value)
          },
          TemplateElement(node) {
            cek(node, node.value.raw)
          },
        }
      },
    },

    'no-ui-household-key': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'Larang pembangunan kunci pengelompokan KK di komponen UI agar tidak menyimpang dari kunci server.',
        },
        schema: [],
      },
      create(context) {
        const punyaPropertiNamaKk = (node) => {
          if (!node || typeof node !== 'object') return false
          if (
            node.type === 'MemberExpression' &&
            !node.computed &&
            node.property.type === 'Identifier' &&
            (node.property.name === 'namaKk' ||
              node.property.name === 'nama_kk')
          ) {
            return true
          }
          for (const key of Object.keys(node)) {
            if (key === 'parent') continue
            const val = node[key]
            if (Array.isArray(val)) {
              if (val.some(punyaPropertiNamaKk)) return true
            } else if (val && typeof val === 'object' && val.type) {
              if (punyaPropertiNamaKk(val)) return true
            }
          }
          return false
        }

        return {
          CallExpression(node) {
            if (
              node.callee.type !== 'MemberExpression' ||
              node.callee.computed ||
              node.callee.property.type !== 'Identifier'
            ) {
              return
            }
            const method = node.callee.property.name
            if (method !== 'toLocaleLowerCase' && method !== 'toLowerCase') {
              return
            }
            if (punyaPropertiNamaKk(node.callee.object)) {
              context.report({
                node,
                message:
                  'Jangan menormalisasi namaKk untuk kunci pengelompokan KK di UI. Kirim kunci/kelompok dari src/lib/ agar kunci server dan client tidak divergen.',
              })
            }
          },
        }
      },
    },

    'no-map-in-jsx-render-loop': {
      meta: {
        type: 'suggestion',
        docs: {
          description:
            'Larang alokasi new Map() di dalam callback .map() pada render JSX.',
        },
        schema: [],
      },
      create(context) {
        return {
          NewExpression(node) {
            if (
              node.callee.type !== 'Identifier' ||
              node.callee.name !== 'Map'
            ) {
              return
            }
            let cur = node.parent
            let dalamArrayMap = false
            while (cur) {
              // Event handler (mis. onClick) tidak berjalan saat render.
              if (cur.type === 'JSXAttribute') return
              if (
                cur.type === 'CallExpression' &&
                cur.callee.type === 'MemberExpression' &&
                !cur.callee.computed &&
                cur.callee.property.type === 'Identifier' &&
                cur.callee.property.name === 'map'
              ) {
                dalamArrayMap = true
              }
              if (cur.type === 'JSXExpressionContainer' && dalamArrayMap) {
                context.report({
                  node,
                  message:
                    'Jangan membuat new Map() di dalam loop render JSX (.map). Pindahkan ke useMemo agar tidak dihitung ulang setiap render.',
                })
                return
              }
              cur = cur.parent
            }
          },
        }
      },
    },

    'no-nested-household-array-per-warga': {
      meta: {
        type: 'problem',
        docs: {
          description:
            'Larang penyematan array anggotaKk pada tipe ringkas per-warga untuk mencegah duplikasi payload O(N×K×M).',
        },
        schema: [],
      },
      create(context) {
        const adalahArray = (typeNode) => {
          if (!typeNode) return false
          if (typeNode.type === 'TSArrayType') return true
          if (
            typeNode.type === 'TSTypeReference' &&
            typeNode.typeName.type === 'Identifier' &&
            (typeNode.typeName.name === 'Array' ||
              typeNode.typeName.name === 'ReadonlyArray')
          ) {
            return true
          }
          return false
        }

        return {
          TSPropertySignature(node) {
            if (
              node.key.type !== 'Identifier' ||
              (node.key.name !== 'anggotaKk' &&
                node.key.name !== 'anggotaKeluarga')
            ) {
              return
            }
            if (!adalahArray(node.typeAnnotation?.typeAnnotation)) return
            let cur = node.parent
            while (cur) {
              if (
                (cur.type === 'TSInterfaceDeclaration' ||
                  cur.type === 'TSTypeAliasDeclaration') &&
                cur.id.type === 'Identifier' &&
                /warga/i.test(cur.id.name)
              ) {
                context.report({
                  node,
                  message:
                    'Jangan menyematkan array anggotaKk di setiap item warga (duplikasi payload O(N×K×M)). Kelompokkan per KK atau kirim peta anggota terpisah.',
                })
                return
              }
              cur = cur.parent
            }
          },
        }
      },
    },
  },
}

export default [
  ...tanstackConfig,
  {
    plugins: {
      pws: pwsPlugin,
    },
    rules: {
      'import/no-cycle': 'off',
      'import/order': 'off',
      'sort-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/require-await': 'off',
      'pnpm/json-enforce-catalog': 'off',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'pws/no-color-mix': 'error',
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}', 'src/routes/**/*.{ts,tsx}'],
    rules: {
      'pws/no-ui-household-key': 'error',
      'pws/no-map-in-jsx-render-loop': 'error',
    },
  },
  {
    files: ['src/lib/**/*.ts'],
    rules: {
      'pws/no-nested-household-array-per-warga': 'error',
    },
  },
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
