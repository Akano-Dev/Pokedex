import { defineConfig } from 'vitest/config'

// Kept separate from vite.config.ts so the production `tsc -b` (which type-checks
// vite.config.ts) doesn't pull in Vitest's bundled Vite types. The unit tests
// here are pure functions, so no app plugins are needed.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
