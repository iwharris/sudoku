import { describe, expect, it } from '@jest/globals';
import { createBoard, isGiven } from './board';
import { parseBoard } from './format';
import { PUZZLE } from './testing/fixtures';

describe('createBoard', () => {
    it('starts with no notes', () => {
        const { candidates } = parseBoard(PUZZLE);

        expect(candidates).toHaveLength(81);
        expect(candidates.every((mask) => mask === 0)).toBe(true);
    });

    it('does not alias the array it was given', () => {
        const givens = new Array(81).fill(0);
        const board = createBoard(givens);
        givens[0] = 5;

        expect(board.givens[0]).toBe(0);
    });

    it('rejects the wrong number of cells', () => {
        expect(() => createBoard([1, 2, 3])).toThrow('Expected 81 cells, got 3');
    });

    it('rejects values that are not digits', () => {
        const givens = new Array(81).fill(0);
        givens[4] = 12;

        expect(() => createBoard(givens)).toThrow('Invalid value 12 at cell 4');
    });
});

describe('isGiven', () => {
    it('is true only for cells filled at the start', () => {
        const board = parseBoard(PUZZLE);

        expect(isGiven(board, 0)).toBe(true);
        expect(isGiven(board, 2)).toBe(false);
    });
});
