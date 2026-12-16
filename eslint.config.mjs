import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import astro from 'eslint-plugin-astro'
import sort from 'eslint-plugin-simple-import-sort'
import ts from 'typescript-eslint'

const noComments = {
  create(context) {
    return {
      Program() {
        const source = context.sourceCode
        const html = source.ast.tokens.filter(
          (token) => token.type === 'HTMLComment',
        )
        for (const comment of [...source.getAllComments(), ...html]) {
          context.report({ loc: comment.loc, message: 'Remove code comments.' })
        }
      },
    }
  },
}

export default defineConfig(
  { ignores: ['dist/**', '.astro/**', '.vercel/**', '.husky/**'] },
  { linterOptions: { noInlineConfig: true } },
  js.configs.recommended,
  {
    files: ['**/*.{ts,mts,cts,astro}'],
    extends: [ts.configs.strict, ts.configs.stylistic],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
  {
    files: ['src/**/*.{ts,mts,cts,astro}'],
    ignores: ['**/*.astro/*'],
    extends: [ts.configs.strictTypeChecked, ts.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        project: true,
        extraFileExtensions: ['.astro'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: { '@typescript-eslint/no-unsafe-type-assertion': 'error' },
  },
  astro.configs.recommended,
  astro.configs['jsx-a11y-strict'],
  {
    files: ['**/*.astro'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: { '@typescript-eslint/no-unsafe-return': 'off' },
  },
  {
    plugins: {
      'simple-import-sort': sort,
      local: { rules: { 'no-comments': noComments } },
    },
    rules: {
      'local/no-comments': 'error',
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      'no-console': 'error',
      'max-lines': ['error', 200],
      'max-lines-per-function': ['error', 40],
      'max-params': ['error', 4],
      'max-depth': ['error', 3],
      complexity: ['error', 10],
    },
  },
  {
    files: ['tests/site/**'],
    languageOptions: {
      globals: {
        URL: 'readonly',
        document: 'readonly',
        getComputedStyle: 'readonly',
        innerHeight: 'readonly',
        localStorage: 'readonly',
        process: 'readonly',
      },
    },
  },
  { files: ['**/*.astro'], rules: { 'max-lines': ['error', 250] } },
)
