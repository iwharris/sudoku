import { describe, expect, it } from '@jest/globals';
import {
    ALL_CANDIDATES,
    autoCandidates,
    computeCandidates,
    digitsIn,
    hasCandidate,
    maskOf,
} from './candidates';
import { DIGITS } from './digits';
import { parseBoard, parseValues } from './format';
import { PUZZLE, SOLUTION } from './testing/fixtures';

describe('candidate masks', () => {
    it('round-trips digits through a mask', () => {
        expect(digitsIn(maskOf(9, 1, 4))).toEqual([1, 4, 9]);
        expect(digitsIn(maskOf())).toEqual([]);
        expect(maskOf(...DIGITS)).toBe(ALL_CANDIDATES);
    });

    it('tests membership', () => {
        expect(hasCandidate(maskOf(2, 3), 3)).toBe(true);
        expect(hasCandidate(maskOf(2, 3), 4)).toBe(false);
    });
});

describe('computeCandidates', () => {
    it('allows every digit on an empty board', () => {
        const candidates = computeCandidates(parseValues('.'.repeat(81)));

        expect(candidates.every((mask) => mask === ALL_CANDIDATES)).toBe(true);
    });

    it('removes digits held by the row, column and box', () => {
        // Row 1 has 5, 3 and 7. Column 3 has 8. Box 1 has 5, 3, 6, 9 and 8.
        expect(digitsIn(computeCandidates(parseValues(PUZZLE))[2])).toEqual([1, 2, 4]);
    });

    it('leaves filled cells empty', () => {
        expect(computeCandidates(parseValues(SOLUTION)).every((mask) => mask === 0)).toBe(true);
    });
});

describe('autoCandidates', () => {
    it('shows every possible digit except those ruled out', () => {
        const board = parseBoard(PUZZLE);
        const ruledOut = board.ruledOut.map((mask, cell) => (cell === 2 ? maskOf(1, 9) : mask));

        expect(autoCandidates(board)).toEqual(computeCandidates(board.values));
        expect(digitsIn(autoCandidates({ ...board, ruledOut })[2])).toEqual([2, 4]);
    });
});
