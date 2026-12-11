const js = require('@eslint/js')
const globals = require('globals')
const prettier = require('eslint-plugin-prettier/recommended')
const tseslint = require('typescript-eslint')

module.exports = [
  { ignores: ['lib/**', 'lib_test/**', 'coverage/**'] },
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
]
