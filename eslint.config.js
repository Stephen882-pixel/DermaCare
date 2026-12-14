import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig } from 'eslint/config'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['**/dist'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  { files: ['apps/web/**'], extends: [reactHooks.configs.flat.recommended] },
  {
    files: ['packages/assistant/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@dermacare/*', '**/apps/**'],
              message: 'The assistant works for any app. Let the connector hand this over.',
            },
          ],
        },
      ],
    },
  },
  prettier,
)
