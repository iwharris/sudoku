/** @type {import('jest').Config} */
export default {
    testEnvironment: 'node',
    transform: {
        '^.+\\.tsx?$': [
            '@swc/jest',
            { jsc: { parser: { syntax: 'typescript' }, target: 'es2022' } },
        ],
    },
    collectCoverageFrom: [
        'src/**/*.ts',
        'scripts/generator.ts',
        '!src/**/*.test.ts',
        '!src/testing/**',
    ],
    coverageThreshold: {
        global: { lines: 80, branches: 80, functions: 80, statements: 80 },
    },
};
