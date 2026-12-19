/** @type {import('jest').Config} */
export default {
    testEnvironment: 'jsdom',
    setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
    transform: {
        '^.+\\.tsx?$': [
            '@swc/jest',
            {
                jsc: {
                    parser: { syntax: 'typescript', tsx: true },
                    target: 'es2022',
                    transform: { react: { runtime: 'automatic' } },
                },
            },
        ],
    },
    moduleNameMapper: {
        '\\.module\\.css$': '<rootDir>/test/cssModule.cjs',
        '\\.css$': '<rootDir>/test/empty.cjs',
    },
    // main.tsx only mounts the app. It is the one place allowed to use import.meta.env,
    // which Jest's CommonJS mode cannot parse.
    collectCoverageFrom: [
        'src/**/*.{ts,tsx}',
        '!src/**/*.test.{ts,tsx}',
        '!src/**/*.d.ts',
        '!src/main.tsx',
    ],
    coverageThreshold: {
        global: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
};
