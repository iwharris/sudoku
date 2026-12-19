import iwharris from '@iwharris/eslint-config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default [
    { ignores: ['**/dist/', '**/coverage/'] },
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
];
