//#region web/eslint.config.js
/**
 * This file provides ESLint configuration for the web application. 
 * You can include built-in rules, how you want them enforced, plugins with custom rules, shareable configurations, 
 * which files you want rules to apply to, and more.
 * ESLint documentation: https://eslint.org/docs/latest/use/configure/configuration-files
 *  
 */
//#endregion
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dev-dist', 'android', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // `any` is used deliberately at API/offline boundaries; keep it visible as debt.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          args: 'after-used',
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrors: 'none',
          ignoreRestSiblings: true,
        },
      ],
      // shadcn primitives and Aib files export variants alongside components.
      'react-refresh/only-export-components': 'warn',
      // React Compiler-only rules: this app uses the classic JSX transform
      // (no babel-plugin-react-compiler), so these do not apply.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/immutability': 'off',
      'react-hooks/purity': 'off',
      'react-hooks/preserve-manual-memoization': 'off',
      'react-hooks/static-components': 'off',
      'react-hooks/exhaustive-deps': 'warn',
      // Empty catch blocks are intentional for best-effort storage/network calls.
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
])
