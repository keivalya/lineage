import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', 'out/**', 'generated/**', 'next-env.d.ts', 'coverage/**', 'test-results/**', 'reels/.venv/**', 'reels/.cache/**', 'reels/library/*/out/**', 'reels/studio/**', 'reels/library/*/studio/**']),
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
    },
  },
  {
    // Data files hold literals only. The define helpers are the single allowed import.
    files: ['data/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ regex: '^(?!@/schema/define$).*', message: 'Data files may import only @/schema/define.' }],
      }],
    },
  },
  {
    // Tests build deliberately invalid fixtures, so loose types are allowed there.
    files: ['tests/**'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  {
    // elkjs is large and only runs at build time.
    files: ['src/app/**', 'src/components/**'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: 'elkjs', message: 'elkjs runs at build time only; use precomputed layouts.' }],
        patterns: [{ group: ['elkjs/*'], message: 'elkjs runs at build time only; use precomputed layouts.' }],
      }],
    },
  },
])
