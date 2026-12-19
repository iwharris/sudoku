import { describe, expect, it } from '@jest/globals';
import { formatValues, parseBoard, parseValues } from './format';
import { PUZZLE, SOLUTION } from './testing/fixtures';

describe('parseValues', () => {
    it.each([PUZZLE, SOLUTION])('round-trips through formatValues', (text) => {
        expect(formatValues(parseValues(text))).toBe(text);
    });

    it('treats ".", "0" and "_" as empty', () => {
        expect(parseValues('.0_'.repeat(27)).every((value) => value === 0)).toBe(true);
    });

    it('ignores grid decoration', () => {
        const grid = `
            53. | .7. | ...
            6.. | 195 | ...
            .98 | ... | .6.
            ----+-----+----
            8.. | .6. | ..3
            4.. | 8.3 | ..1
            7.. | .2. | ..6
            ----+-----+----
            .6. | ... | 28.
            ... | 419 | ..5
            ... | .8. | .79
        `;

        expect(formatValues(parseValues(grid))).toBe(PUZZLE);
    });

    it('rejects the wrong number of cells', () => {
        expect(() => parseValues(PUZZLE.slice(1))).toThrow('Expected 81 cells, got 80');
    });

    it('rejects unknown characters and says where they are', () => {
        expect(() => parseValues(`53x${PUZZLE.slice(3)}`)).toThrow(
            'Unexpected character "x" at cell 2'
        );
    });
});

describe('parseBoard', () => {
    it('makes the parsed values the givens', () => {
        const board = parseBoard(PUZZLE);

        expect(formatValues(board.givens)).toBe(PUZZLE);
        expect(board.values).toEqual(board.givens);
    });
});
