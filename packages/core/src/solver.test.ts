import { describe, expect, it } from '@jest/globals';
import { formatValues, parseValues } from './format';
import { isSolved } from './rules';
import { countSolutions, hasUniqueSolution, solve } from './solver';
import { PUZZLE, SOLUTION } from './testing/fixtures';

const EMPTY = '.'.repeat(81);
// Cell 8 sees 1 to 8 in its row and 9 in its column, but no two givens conflict.
const NO_CANDIDATES = `12345678.${'.'.repeat(17)}9${'.'.repeat(54)}`;
// These four cells hold 6 7 above 7 6, across two boxes, so swapping them is also a solution.
const TWO_SOLUTIONS = [3, 4, 30, 31].reduce(
    (text, cell) => `${text.slice(0, cell)}.${text.slice(cell + 1)}`,
    SOLUTION
);

describe('solve', () => {
    it('finds the solution', () => {
        expect(formatValues(solve(parseValues(PUZZLE))!)).toBe(SOLUTION);
    });

    it('does not change its input', () => {
        const values = parseValues(PUZZLE);
        solve(values);

        expect(formatValues(values)).toBe(PUZZLE);
    });

    it('returns a finished board as it is', () => {
        expect(formatValues(solve(parseValues(SOLUTION))!)).toBe(SOLUTION);
    });

    it('fills an empty board', () => {
        expect(isSolved(solve(parseValues(EMPTY))!)).toBe(true);
    });

    it.each([
        ['two givens conflict', `55${'.'.repeat(79)}`],
        ['a full board has a conflict', `3${SOLUTION.slice(1)}`],
        ['a cell has no candidates', NO_CANDIDATES],
        ['a wrong digit breaks no rule yet', `531${PUZZLE.slice(3)}`],
    ])('returns null when %s', (_, text) => {
        expect(solve(parseValues(text))).toBeNull();
    });
});

describe('countSolutions', () => {
    it.each([
        ['none', `531${PUZZLE.slice(3)}`, 0],
        ['one', PUZZLE, 1],
        ['two', TWO_SOLUTIONS, 2],
    ])('counts %s', (_, text, expected) => {
        expect(countSolutions(parseValues(text), 10)).toBe(expected);
    });

    it('stops at the limit, which is 2 by default', () => {
        expect(countSolutions(parseValues(EMPTY), 5)).toBe(5);
        expect(countSolutions(parseValues(EMPTY))).toBe(2);
    });
});

describe('hasUniqueSolution', () => {
    it.each([
        ['one solution', PUZZLE, true],
        ['two solutions', TWO_SOLUTIONS, false],
        ['no solution', NO_CANDIDATES, false],
    ])('checks a board with %s', (_, text, expected) => {
        expect(hasUniqueSolution(parseValues(text))).toBe(expected);
    });
});
