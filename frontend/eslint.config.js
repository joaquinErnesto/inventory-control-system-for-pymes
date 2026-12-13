import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'test-results', 'playwright-report']),
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'fetch',
          message: 'Use the shared Axios instance in shared/api/http; fetch is forbidden.',
        },
        {
          name: 'XMLHttpRequest',
          message:
            'Use the shared Axios instance in shared/api/http; XMLHttpRequest is forbidden.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/^https?:/]",
          message:
            'Do not hardcode URLs; use VITE_API_BASE_URL through shared/api/http.',
        },
      ],
    },
  },
  {
    files: ['src/features/**/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value=/^https?:/]",
          message:
            'Do not hardcode URLs; use VITE_API_BASE_URL through shared/api/http.',
        },
        {
          selector: "CallExpression[callee.name='useEffect']",
          message:
            'Pages compose; load data with TanStack Query hooks instead of useEffect.',
        },
      ],
    },
  },
  {
    files: [
      'src/features/**/components/**/*.{ts,tsx}',
      'src/features/**/pages/**/*.{ts,tsx}',
      'src/features/**/hooks/**/*.{ts,tsx}',
      'src/features/**/mappers/**/*.{ts,tsx}',
      'src/features/**/validators/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'axios',
              message: 'Feature UI code must not know Axios; call a feature service instead.',
            },
          ],
          patterns: [
            {
              group: ['**/api/http'],
              message:
                'Feature UI code must not import the HTTP instance; call a feature service instead.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [
      'src/features/**/mappers/**/*.{ts,tsx}',
      'src/features/**/mappers.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              message: 'Mappers must stay pure; no React imports.',
            },
            {
              name: 'react-dom',
              message: 'Mappers must stay pure; no React DOM imports.',
            },
            {
              name: '@tanstack/react-query',
              message: 'Mappers must stay pure; no server-state imports.',
            },
            {
              name: 'axios',
              message: 'Mappers must stay pure; no HTTP imports.',
            },
          ],
          patterns: [
            {
              group: [
                '**/services/**',
                '**/hooks/**',
                '**/components/**',
                '**/pages/**',
                '**/api/http',
              ],
              message:
                'Mappers are pure data transformations; move side effects to hooks or services.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'Mappers must be pure; no browser globals.' },
        { name: 'document', message: 'Mappers must be pure; no browser globals.' },
        { name: 'localStorage', message: 'Mappers must be pure; no browser globals.' },
        { name: 'sessionStorage', message: 'Mappers must be pure; no browser globals.' },
        { name: 'fetch', message: 'Mappers must not perform requests.' },
      ],
    },
  },
])
