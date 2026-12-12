import { defineConfig } from 'vitest/config'

process.env.DATABASE_URL = 'postgres://dermacare:dermacare@localhost:5434/dermacare_test'
process.env.JWT_SECRET = 'a-secret-that-is-only-used-in-tests'

export default defineConfig({
  test: {
    fileParallelism: false,
    globalSetup: './tests/global-setup.ts',
  },
})
