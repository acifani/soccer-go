const js = require('@eslint/js')
const globals = require('globals')
const jest = require('eslint-plugin-jest')
const prettier = require('eslint-plugin-prettier/recommended')
const tseslint = require('typescript-eslint')

module.exports = [
  { ignores: ['lib/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    files: ['src/**/*.ts'],
    languageOptions: { globals: globals.node },
    rules: {
      '@typescript-eslint/no-use-before-define': ['error', { functions: false, classes: false }],
    },
  },
  {
    files: ['src/**/*.spec.ts'],
    ...jest.configs['flat/recommended'],
    languageOptions: {
      ...jest.configs['flat/recommended'].languageOptions,
      globals: { ...globals.node, ...globals.jest },
    },
  },
]
