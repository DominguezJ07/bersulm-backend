import globals from 'globals';
import js from '@eslint/js';

export default [
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.jest
      }
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'prefer-const': 'error',
      'no-var': 'error',
      eqeqeq: ['error', 'always']
    }
  },
  {
    files: ['src/database/migrations/**/*.js', 'src/database/seeders/**/*.js', 'scripts/**/*.js'],
    rules: { 'no-console': 'off' }
  },
  {
    ignores: ['node_modules/', 'dist/', 'coverage/', 'uploads/']
  }
];
