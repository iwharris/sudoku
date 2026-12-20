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
    // Taken before any test runs the script, since a leaked global would outlive its test.
    const globalsBefore = new Set(Object.keys(window));
    const html = readFileSync(join(__dirname, '../../index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
    /** Runs the script as the page does, in the global scope, and returns any error it raised. */
    const run = () => {
        const errors: unknown[] = [];
        const onError = (event: ErrorEvent) => errors.push(event.error);
        window.addEventListener('error', onError);
        const script = document.createElement('script');
        script.textContent = scripts[0];
        document.head.append(script);
        script.remove();
        window.removeEventListener('error', onError);
        return errors;
    };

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

        expect(run()).toEqual([]);
        expect(shownTheme()).toBeNull();
    });

    it('leaves no globals behind', () => {
        localStorage.setItem('sudoku.settings', '{"theme":"dark"}');

        expect(run()).toEqual([]);

        expect(Object.keys(window).filter((key) => !globalsBefore.has(key))).toEqual([]);
    });
});
