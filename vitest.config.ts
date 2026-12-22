import { defineConfig } from 'vitest/config'

// Kept apart from vite.config.ts so the crx plugin (manifest/build handling) doesn't run in tests.
export default defineConfig({
  test: {
    environment: 'happy-dom',
  },
})
