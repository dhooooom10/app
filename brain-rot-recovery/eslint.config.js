// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist-native/*', 'dist-web/*', 'e2e/*', '.expo/*'],
  },
  {
    // TypeScript already checks imported names; eslint-plugin-import cannot follow
    // `export *` through some packages' build output (e.g. expo-notifications enums).
    files: ['**/*.ts', '**/*.tsx'],
    rules: { 'import/namespace': 'off' },
  },
  {
    // Release tooling (store screenshots, evidence scripts) runs in Node, not in the app.
    files: ['release/**/*.js'],
    languageOptions: { globals: { __dirname: 'readonly', Buffer: 'readonly' } },
  },
  {
    // jest.mock factories are hoisted above imports, so they must use require().
    files: ['jest.setup.ts', '**/__tests__/**', '**/*.test.ts', '**/*.test.tsx'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
]);
