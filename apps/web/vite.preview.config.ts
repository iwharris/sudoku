import { defineConfig, mergeConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import config from './vite.config.ts';

// Pull request previews are served as one HTML file, so everything has to be inlined.
export default mergeConfig(config, defineConfig({ base: './', plugins: [viteSingleFile()] }));
