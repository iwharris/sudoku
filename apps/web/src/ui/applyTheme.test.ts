/// <reference types="node" />
import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ThemeChoice } from '../game/settings';
import { applyTheme } from './applyTheme';

const root = document.documentElement;
const shownTheme = () => root.getAttribute('data-theme');

afterEach(() => {
    root.removeAttribute('data-theme');
    localStorage.clear();
    jest.restoreAllMocks();
});

describe('applyTheme', () => {
    it.each<[ThemeChoice, string | null]>([
        ['light', 'light'],
        ['dark', 'dark'],
        ['system', null],
    ])('shows %s', (theme, attribute) => {
        applyTheme(theme);

        expect(shownTheme()).toBe(attribute);
    });

    it('removes a forced theme for System', () => {
        root.setAttribute('data-theme', 'dark');

        applyTheme('system');

        expect(shownTheme()).toBeNull();
    });
});

describe('the script in index.html', () => {
    const html = readFileSync(join(__dirname, '../../index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
    const run = () => new Function(scripts[0])();

    it('is the only inline script', () => {
        expect(scripts).toHaveLength(1);
    });

    it.each(['light', 'dark'])('applies a saved %s theme', (theme) => {
        localStorage.setItem('sudoku.settings', JSON.stringify({ theme }));

        run();

        expect(shownTheme()).toBe(theme);
    });

    it.each([null, 'not json', 'null', '{"theme":"system"}', '{"theme":"blue"}'])(
        'leaves System for %p',
        (json) => {
            if (json !== null) localStorage.setItem('sudoku.settings', json);

            run();

            expect(shownTheme()).toBeNull();
        }
    );

    it('survives storage that throws', () => {
        jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('blocked');
        });

        expect(run).not.toThrow();
        expect(shownTheme()).toBeNull();
    });
});
