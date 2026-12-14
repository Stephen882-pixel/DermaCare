import { defineConfig } from 'vitest/config'

process.env.DATABASE_URL = 'postgres://dermacare:dermacare@localhost:5434/dermacare_test'
process.env.JWT_SECRET = 'a-secret-that-is-only-used-in-tests'
process.env.DEEPSEEK_API_KEY = 'a-key-for-tests'
process.env.DEEPSEEK_BASE_URL = 'http://localhost:5998'

export default defineConfig({
  test: {
    fileParallelism: false,
    globalSetup: './testing/global-setup.ts',
  },
})
