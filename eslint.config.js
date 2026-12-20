import iwharris from '@iwharris/eslint-config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

// Globals that React Native lacks. Timers, fetch and the like exist in both.
const domGlobals = [
    ...Object.keys(globals.browser).filter((name) => !(name in globals['shared-node-browser'])),
    'localStorage',
    'navigator',
    'sessionStorage',
];

export default [
    { ignores: ['**/dist/', '**/coverage/', '.claude/worktrees/'] },
    ...iwharris,
    {
        rules: {
            // The core rule reports parameter names in type signatures as unused.
            // @typescript-eslint/no-unused-vars is already on and handles them.
            'no-unused-vars': 'off',
        },
    },
    {
        files: ['**/*.cjs'],
        rules: { '@typescript-eslint/no-require-imports': 'off' },
    },
    {
        files: ['apps/web/src/**/*.{ts,tsx}'],
        ...reactHooks.configs.flat.recommended,
        languageOptions: { globals: globals.browser },
    },
    {
        // The native app will reuse this folder, so it must not depend on the browser.
        files: ['apps/web/src/game/**/*.{ts,tsx}'],
        ignores: ['**/*.test.{ts,tsx}'],
        rules: {
            'no-restricted-globals': ['error', ...domGlobals],
            'no-restricted-imports': [
                'error',
                { patterns: ['react-dom', 'react-dom/*', '*.css', '**/ui/*'] },
            ],
        },
    },
];
