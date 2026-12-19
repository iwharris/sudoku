import { describe, expect, it } from '@jest/globals';
import { parseValues } from './format';
import { findConflicts, isSolved } from './rules';
import { PUZZLE, SOLUTION } from './testing/fixtures';

function withDigits(text: string, digits: Record<number, number>) {
    const cells = [...text];
    for (const [cell, digit] of Object.entries(digits)) cells[Number(cell)] = String(digit);
    return parseValues(cells.join(''));
}

const EMPTY = '.'.repeat(81);

describe('findConflicts', () => {
    it('finds none in a valid board', () => {
        expect(findConflicts(parseValues(PUZZLE)).size).toBe(0);
        expect(findConflicts(parseValues(SOLUTION)).size).toBe(0);
    });

    it.each([
        ['row', 0, 8],
        ['column', 0, 72],
        ['box', 0, 20],
    ])('reports both cells of a repeat in a %s', (_, a, b) => {
        expect([...findConflicts(withDigits(EMPTY, { [a]: 5, [b]: 5 }))]).toEqual([a, b]);
    });

    it('ignores equal digits that share no house', () => {
        expect(findConflicts(withDigits(EMPTY, { 0: 5, 80: 5 })).size).toBe(0);
    });

    it('includes givens that the player contradicts', () => {
        // Cell 0 is a given 5.
        expect([...findConflicts(withDigits(PUZZLE, { 2: 5 }))]).toEqual([0, 2]);
    });
});

describe('isSolved', () => {
    it('accepts the solution', () => {
        expect(isSolved(parseValues(SOLUTION))).toBe(true);
    });

    it('rejects an incomplete board', () => {
        expect(isSolved(withDigits(SOLUTION, { 40: 0 }))).toBe(false);
    });

    it('rejects a full board with a conflict', () => {
        expect(isSolved(withDigits(SOLUTION, { 0: 3 }))).toBe(false);
    });
});
