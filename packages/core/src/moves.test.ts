import { describe, expect, it } from '@jest/globals';
import type { Board } from './board';
import { computeCandidates, digitsIn, maskOf } from './candidates';
import { parseBoard } from './format';
import { applyMove, type Move } from './moves';
import { PUZZLE } from './testing/fixtures';
import { randomMove, seededRandom } from './testing/random';

const GIVEN = 0; // holds 5
const EMPTY = 2;
const PEER = 3; // same row as EMPTY, also empty

function play(...moves: Move[]): Board {
    return moves.reduce(applyMove, parseBoard(PUZZLE));
}

function notes(board: Board, cell: number) {
    return digitsIn(board.candidates[cell]);
}

describe('applyMove', () => {
    it.each([1, 2, 3, 4, 5])('never changes the board it is given (seed %i)', (seed) => {
        const random = seededRandom(seed);
        let board = play();
        for (let i = 0; i < 200; i++) {
            const before = structuredClone(board);
            const after = applyMove(board, randomMove(random));
            expect(board).toEqual(before);
            board = after;
        }
    });
});

describe('setValue', () => {
    it('fills a cell and leaves the original board alone', () => {
        const before = play();
        const after = applyMove(before, { type: 'setValue', cell: EMPTY, digit: 4 });

        expect(after.values[EMPTY]).toBe(4);
        expect(before.values[EMPTY]).toBe(0);
        expect(after.givens).toBe(before.givens);
    });

    it("drops the cell's notes and the digit from its peers' notes", () => {
        const board = play(
            { type: 'toggleCandidate', cell: EMPTY, digit: 1 },
            { type: 'toggleCandidate', cell: PEER, digit: 4 },
            { type: 'toggleCandidate', cell: PEER, digit: 6 },
            { type: 'setValue', cell: EMPTY, digit: 4 }
        );

        expect(notes(board, EMPTY)).toEqual([]);
        expect(notes(board, PEER)).toEqual([6]);
    });

    it('keeps the digit in notes that are not peers', () => {
        const board = play(
            { type: 'toggleCandidate', cell: 78, digit: 4 },
            { type: 'setValue', cell: EMPTY, digit: 4 }
        );

        expect(notes(board, 78)).toEqual([4]);
    });

    it('replaces a value the player entered', () => {
        const board = play(
            { type: 'setValue', cell: EMPTY, digit: 4 },
            { type: 'setValue', cell: EMPTY, digit: 1 }
        );

        expect(board.values[EMPTY]).toBe(1);
    });
});

describe('clearValue', () => {
    it('empties a cell', () => {
        const board = play(
            { type: 'setValue', cell: EMPTY, digit: 4 },
            { type: 'clearValue', cell: EMPTY }
        );

        expect(board.values[EMPTY]).toBe(0);
    });

    it('leaves notes alone', () => {
        const board = play(
            { type: 'toggleCandidate', cell: PEER, digit: 6 },
            { type: 'setValue', cell: EMPTY, digit: 4 },
            { type: 'clearValue', cell: EMPTY }
        );

        expect(notes(board, PEER)).toEqual([6]);
        expect(notes(board, EMPTY)).toEqual([]);
    });
});

describe('toggleCandidate', () => {
    it('adds and removes a note', () => {
        const once = play({ type: 'toggleCandidate', cell: EMPTY, digit: 4 });
        const twice = applyMove(once, { type: 'toggleCandidate', cell: EMPTY, digit: 4 });

        expect(notes(once, EMPTY)).toEqual([4]);
        expect(notes(twice, EMPTY)).toEqual([]);
    });
});

describe('eliminate', () => {
    it('removes several notes in one move', () => {
        const board = play(
            { type: 'fillCandidates' },
            {
                type: 'eliminate',
                targets: [
                    { cell: EMPTY, digit: 1 },
                    { cell: EMPTY, digit: 2 },
                    { cell: PEER, digit: 6 },
                ],
            }
        );

        expect(notes(board, EMPTY)).toEqual([4]);
        expect(notes(board, PEER)).toEqual([2]);
    });
});

describe('fillCandidates', () => {
    it('replaces all notes with the digits each cell can still hold', () => {
        const board = play(
            { type: 'toggleCandidate', cell: EMPTY, digit: 9 },
            { type: 'fillCandidates' }
        );

        expect(board.candidates).toEqual(computeCandidates(board.values));
        expect(board.candidates[EMPTY]).toBe(maskOf(1, 2, 4));
    });
});

describe('moves that change nothing', () => {
    const filled = play({ type: 'setValue', cell: EMPTY, digit: 4 }, { type: 'fillCandidates' });

    it.each<[string, Move]>([
        ['setting a given', { type: 'setValue', cell: GIVEN, digit: 1 }],
        ['clearing a given', { type: 'clearValue', cell: GIVEN }],
        ['a note on a given', { type: 'toggleCandidate', cell: GIVEN, digit: 1 }],
        ['a note on a filled cell', { type: 'toggleCandidate', cell: EMPTY, digit: 1 }],
        ['setting the same digit again', { type: 'setValue', cell: EMPTY, digit: 4 }],
        ['clearing an empty cell', { type: 'clearValue', cell: PEER }],
        ['eliminating an absent note', { type: 'eliminate', targets: [{ cell: PEER, digit: 5 }] }],
        ['filling notes twice', { type: 'fillCandidates' }],
        ['setting a cell off the board', { type: 'setValue', cell: 81, digit: 1 }],
        ['clearing a cell off the board', { type: 'clearValue', cell: 81 }],
        ['a note off the board', { type: 'toggleCandidate', cell: 81, digit: 1 }],
        ['eliminating off the board', { type: 'eliminate', targets: [{ cell: 81, digit: 1 }] }],
    ])('returns the same board for %s', (_, move) => {
        expect(applyMove(filled, move)).toBe(filled);
    });
});
