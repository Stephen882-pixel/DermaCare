import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['**/dist'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['apps/web/**', 'packages/assistant-panel/**'],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ['packages/assistant/**', 'packages/assistant-panel/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@dermacare/(?!assistant/types$)|/apps/',
              message: 'The assistant works for any app. Let the app hand this over.',
            },
          ],
        },
      ],
    },
  },
  prettier,
)
