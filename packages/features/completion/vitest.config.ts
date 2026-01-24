
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        include: ['tests/integration/**/*.test.ts'], // Only run my new test
        testTimeout: 60000,
        setupFiles: ['./tests/setup.ts'],
    },
    resolve: {
        alias: {
            '@inline/shared': path.resolve(__dirname, '../../shared/src'),
            '@inline/language': path.resolve(__dirname, '../language/src'),
            '@inline/core': path.resolve(__dirname, '../../core/src'),
            '@inline/events': path.resolve(__dirname, '../events/src'),
            '@inline/accelerator': path.resolve(__dirname, '../accelerator/src'),
            '@inline/analyzer': path.resolve(__dirname, '../analyzer/src'),
            '@inline/intelligence': path.resolve(__dirname, '../intelligence/src'),
            '@inline/context': path.resolve(__dirname, '../context/src'),
            '@inline/storage': path.resolve(__dirname, '../storage/src')
        }
    },
    // Force vite to process workspace packages to apply aliases
    server: {
        deps: {
            inline: [/@inline\/.*/]
        }
    }
});
