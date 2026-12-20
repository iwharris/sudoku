/// <reference types="node" />
import { expect, it } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, 'Board.module.css'), 'utf8');

// jsdom has no layout, so this works from the stylesheet. 1cqw is 1% of the board's width.
it('leaves at least a quarter of the cell height clear around three rows of notes', () => {
    const size = /\.notes \{[^}]*font-size: ([\d.]+)cqw/.exec(css)?.[1];
    const cellHeight = 100 / 9;
    expect((3 * Number(size)) / cellHeight).toBeLessThanOrEqual(0.75);
});
