import parser from '@typescript-eslint/parser'

export default [
  { ignores: ['**/build/**'] },
  {
    files: ['**/*.{js,ts,mjs,mts}'],
    rules: {
      'constructor-super': 'error',
      eqeqeq: 'error',
      'no-async-promise-executor': 'error',
      'no-constant-condition': 'error',
      'no-const-assign': 'error',
      'no-dupe-args': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-eval': 'error',
      'no-fallthrough': 'error',
      'no-implied-eval': 'error',
      'no-self-assign': 'error',
      'no-unreachable': 'error',
      'no-unsafe-finally': 'error',
      'use-isnan': 'error',
    },
  },
  { files: ['**/*.ts', '**/*.mts'], languageOptions: { parser } },
  { files: ['**/*.mjs'], rules: { 'no-unused-vars': 'error' } },
  { files: ['app/src/main/assets/*.js'], languageOptions: { sourceType: 'script' } },
]
