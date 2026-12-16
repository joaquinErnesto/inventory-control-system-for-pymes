import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      'tests/**/*.test.ts',
    ],
    // Lazy route chunks are transformed on first import; with many jsdom
    // environments competing for the machine, the 5 s default is too tight.
    testTimeout: 15000,
    setupFiles: './src/test/setup.ts',
    css: false,
    env: {
      VITE_API_BASE_URL: 'http://localhost:8000/api/v1',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.d.ts'],
      thresholds: {
        statements: 80,
        lines: 80,
        branches: 75,
        'src/shared/lib/**': {
          statements: 90,
          lines: 90,
          branches: 90,
        },
        'src/**/mappers.ts': {
          statements: 90,
          lines: 90,
          branches: 90,
        },
        'src/**/validators/**': {
          statements: 90,
          lines: 90,
          branches: 90,
        },
      },
    },
  },
})
