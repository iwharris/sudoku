import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
    // Matches https://iwharris.github.io/sudoku/
    base: '/sudoku/',
    plugins: [react()],
});
