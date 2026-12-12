import { defineConfig } from 'vitest/config'

process.env.DATABASE_URL = 'postgres://dermacare:dermacare@localhost:5434/dermacare_test'

export default defineConfig({
  test: {
    globalSetup: './tests/global-setup.ts',
  },
})
