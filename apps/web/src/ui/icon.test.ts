/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const svg = readFileSync(join(__dirname, '../../public/icon.svg'), 'utf8');
const css = readFileSync(join(__dirname, 'theme.css'), 'utf8');

/** The value of `--name` in the first theme.css rule whose selector is exactly `selector`. */
function themeColour(selector: string, name: string): string | undefined {
    const start = css.indexOf(`${selector} {`);
    const body = css.slice(start, css.indexOf('}', start));
    return body.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`))?.[1];
}

/** The colour the icon's `.name` class sets, in the light block or the dark media block. */
function iconColour(dark: boolean, name: string): string | undefined {
    const media = svg.indexOf('@media (prefers-color-scheme: dark)');
    const block = dark ? svg.slice(media) : svg.slice(0, media);
    return block.match(new RegExp(`\\.${name} \\{ (?:fill|stroke): (#[0-9a-f]{6}); \\}`))?.[1];
}

describe('favicon', () => {
    it.each(['paper', 'ink', 'highlighter'])('uses the theme %s colour in each mode', (name) => {
        expect(iconColour(false, name)).toBe(themeColour(':root', name));
        expect(iconColour(true, name)).toBe(themeColour(":root[data-theme='dark']", name));
    });
});
