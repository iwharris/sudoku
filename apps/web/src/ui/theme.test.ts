/// <reference types="node" />
import { describe, expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type Declarations = Record<string, string>;

const css = readFileSync(join(__dirname, 'theme.css'), 'utf8');

/** The declarations of the first rule whose selector is exactly `selector`. */
function rule(selector: string): Declarations {
    const start = css.indexOf(`${selector} {`);
    if (start === -1) return {};
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
    return Object.fromEntries(
        body
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .split(';')
            .map((declaration) => declaration.split(':').map((part) => part.trim()))
            .filter(([name, value]) => name && value)
            .map(([name, value]) => [name, value])
    );
}

function luminance(hex: string): number {
    const [r, g, b] = [1, 3, 5]
        .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG 2 contrast ratio of two #rrggbb colours. */
function contrast(a: string, b: string): number {
    const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (lighter + 0.05) / (darker + 0.05);
}

/** CIE76 colour difference of two #rrggbb colours, via CIE Lab with a D65 white. */
function deltaE(a: string, b: string): number {
    const lab = (hex: string) => {
        const [r, g, bl] = [1, 3, 5]
            .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
            .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
        const xyz = [
            (0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047,
            0.2126 * r + 0.7152 * g + 0.0722 * bl,
            (0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883,
        ].map((t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116));
        return [116 * xyz[1] - 16, 500 * (xyz[0] - xyz[1]), 200 * (xyz[1] - xyz[2])];
    };
    const [p, q] = [lab(a), lab(b)];
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** Backgrounds a lesson shows side by side, which a player must tell apart at a glance. */
const DISTINCT = [
    ['colour-a', 'colour-b'],
    ['colour-a', 'match'], // a chain's cells before and after they're coloured
    ['colour-b', 'match'],
    ['colour-a', 'peer'], // the house where a colour clashes
    ['colour-b', 'peer'],
    ['colour-a', 'paper'],
    ['colour-b', 'paper'],
];

const light = rule(':root');
const forced = rule(":root[data-theme='dark']");
const system = rule(":root:not([data-theme='light'])");

describe('the dark theme', () => {
    it('writes the dark values once for System and once for Dark', () => {
        expect(Object.keys(forced)).not.toHaveLength(0);
        expect(system).toEqual(forced);
    });

    it('gives every colour a dark value', () => {
        expect(Object.keys(forced).sort()).toEqual(Object.keys(light).sort());
        expect(forced['color-scheme']).toBe('dark');
    });

    it('applies the System values only when the OS asks for dark', () => {
        expect(css).toMatch(
            /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme='light'\]\) \{/
        );
    });
});

// [text, background], as the components pair them.
const PAIRS = [
    ['ink', 'page'],
    ['ink', 'paper'],
    ['pen', 'paper'],
    ['pencil', 'paper'],
    ['ink', 'highlighter'], // also the selected cell's ring
    ['pen', 'highlighter'],
    ['pencil', 'highlighter'],
    ['ink', 'peer'],
    ['pen', 'peer'],
    ['pencil', 'peer'],
    ['ink', 'match'],
    ['pen', 'match'],
    ['ink', 'hint'], // also the ring, when the hinted cell is selected
    ['pen', 'hint'],
    ['pencil', 'hint'],
    ['error', 'hint'], // a wrong digit that also conflicts
    // A simple colouring lesson's two sets, whose notes a lesson may strike.
    ['ink', 'colour-a'],
    ['pen', 'colour-a'],
    ['pencil', 'colour-a'],
    ['error', 'colour-a'],
    ['ink', 'colour-b'],
    ['pen', 'colour-b'],
    ['pencil', 'colour-b'],
    ['error', 'colour-b'],
    ['error', 'error-paper'],
    ['error', 'page'],
    ['pen', 'key'],
    ['pencil', 'key'],
    ['pen', 'key-pressed'],
    ['paper', 'pencil'],
    ['paper', 'pen'],
    ['error', 'highlighter'], // a selected cell with a conflict
    ['pen', 'page'], // New game and the gear
    ['paper', 'ink'], // a pressed difficulty button
    ['pencil', 'key-pressed'], // a lesson's disabled Previous button
];

describe.each([
    ['light', light],
    ['dark', forced],
])('the %s theme', (_, theme) => {
    it('keeps text readable (WCAG AA, 4.5:1)', () => {
        const failing = PAIRS.map(([text, background]) => [
            text,
            background,
            contrast(theme[`--${text}`] ?? '', theme[`--${background}`] ?? ''),
        ]).filter(([, , ratio]) => !((ratio as number) >= 4.5));
        expect(failing).toEqual([]);
    });

    it('keeps a colouring lesson’s tints apart from each other and the other marks', () => {
        const close = DISTINCT.map(([one, other]) => [
            one,
            other,
            Math.round(deltaE(theme[`--${one}`] ?? '', theme[`--${other}`] ?? '')),
        ]).filter(([, , difference]) => !((difference as number) >= 20));
        expect(close).toEqual([]);
    });
});

it('stops animations for people who ask for reduced motion', () => {
    expect(css).toMatch(
        /@media \(prefers-reduced-motion: reduce\) \{[^}]*animation-duration: 0s !important;/
    );
});
