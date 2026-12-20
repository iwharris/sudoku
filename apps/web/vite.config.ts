import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { devServerPort } from './devServer.ts';

export default defineConfig({
    // Matches https://iwharris.github.io/sudoku/
    base: '/sudoku/',
    plugins: [react()],
    // Each agent worktree serves on a port of its own. --port still overrides it.
    server: devServerPort(import.meta.dirname),
});
