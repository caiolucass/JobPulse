import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/** As dependências apontam para o domínio: cada camada só conhece as de dentro. */
const layer = (name, forbidden) => ({
  files: [`src/${name}/**`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [{ group: forbidden.map((other) => `**/${other}/**`), message: `${name} não conhece essa camada.` }],
      },
    ],
  },
});

export default [
  { ignores: ['dist', 'src/serviceWorker.js', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'react-hooks': hooks },
    rules: { 'react-hooks/rules-of-hooks': 'error', 'react-hooks/exhaustive-deps': 'error' },
  },
  layer('domain', ['infrastructure', 'application', 'ui']),
  layer('infrastructure', ['application', 'ui']),
  layer('application', ['ui']),
  { files: ['*.config.js', 'tests/**'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
];
