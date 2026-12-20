import { describe, expect, it } from '@jest/globals';
import type { Board } from '../board';
import { ALL_CANDIDATES, maskOf } from '../candidates';
import type { Digit } from '../digits';
import { parseBoard } from '../format';
import { BOXES, COLUMNS, HOUSES_OF, ROWS } from '../houses';
import { hiddenSingle } from './hiddenSingle';
import { claiming, pointing } from './lockedCandidates';
import { nakedSingle } from './nakedSingle';

/** An empty board with every candidate, except in the cells listed. */
function withCandidates(overrides: Record<number, number>): Board {
    const candidates = new Array(81).fill(ALL_CANDIDATES);
    for (const [cell, mask] of Object.entries(overrides)) candidates[Number(cell)] = mask;
    return { ...parseBoard('.'.repeat(81)), candidates };
}

describe('nakedSingle', () => {
    it('places the only candidate of a cell', () => {
        expect(nakedSingle(withCandidates({ 40: maskOf(7) }))).toEqual({
            technique: 'nakedSingle',
            placements: [{ cell: 40, digit: 7 }],
            eliminations: [],
            evidence: {
                cells: [40],
                houses: HOUSES_OF[40],
                candidates: [{ cell: 40, digit: 7 }],
            },
        });
    });

    it('finds nothing when every cell has two or more candidates', () => {
        expect(nakedSingle(withCandidates({ 40: maskOf(7, 8) }))).toBeNull();
    });
});

describe('hiddenSingle', () => {
    it.each([
        ['row', ROWS[4]],
        ['column', COLUMNS[4]],
        ['box', BOXES[4]],
    ])('places a digit that fits in only one cell of a %s', (_, house) => {
        const without7 = ALL_CANDIDATES & ~maskOf(7);
        const others = house.cells.filter((cell) => cell !== 40);
        const board = withCandidates(Object.fromEntries(others.map((cell) => [cell, without7])));

        expect(hiddenSingle(board)).toEqual({
            technique: 'hiddenSingle',
            placements: [{ cell: 40, digit: 7 }],
            eliminations: [],
            evidence: { cells: [40], houses: [house], candidates: [{ cell: 40, digit: 7 }] },
        });
    });

    it('finds nothing when every digit fits in two or more cells', () => {
        expect(hiddenSingle(withCandidates({}))).toBeNull();
    });
});

const without = (...digits: Digit[]) => ALL_CANDIDATES & ~maskOf(...digits);
const fill = (cells: readonly number[], mask: number) =>
    Object.fromEntries(cells.map((cell) => [cell, mask]));

describe('pointing', () => {
    it('rules a digit out of a row when it is confined to that row in a box', () => {
        // Box 0: the 5 can only go in cells 0 and 1, both in row 0.
        const board = withCandidates(fill([2, 9, 10, 11, 18, 19, 20], without(5)));

        expect(pointing(board)).toEqual({
            technique: 'pointing',
            placements: [],
            eliminations: [3, 4, 5, 6, 7, 8].map((cell) => ({ cell, digit: 5 })),
            evidence: {
                cells: [0, 1],
                houses: [BOXES[0], ROWS[0]],
                candidates: [
                    { cell: 0, digit: 5 },
                    { cell: 1, digit: 5 },
                ],
            },
        });
    });

    it('works along a column too', () => {
        // Box 0: the 5 only in cells 0 and 9, column 0.
        const board = withCandidates(fill([1, 2, 10, 11, 18, 19, 20], without(5)));

        expect(pointing(board)).toMatchObject({
            eliminations: [27, 36, 45, 54, 63, 72].map((cell) => ({ cell, digit: 5 })),
            evidence: { houses: [BOXES[0], COLUMNS[0]] },
        });
    });

    it('ignores a digit with one cell left in the box, which is a hidden single', () => {
        const board = withCandidates(fill([1, 2, 9, 10, 11, 18, 19, 20], without(5)));

        expect(pointing(board)).toBeNull();
    });

    it('finds nothing when the line has no other 5 to remove', () => {
        const board = withCandidates({
            ...fill([2, 9, 10, 11, 18, 19, 20], without(5)),
            ...fill([3, 4, 5, 6, 7, 8], without(5)),
        });

        expect(pointing(board)).toBeNull();
    });
});

describe('claiming', () => {
    it('rules a digit out of a box when a row confines it to that box', () => {
        // Row 0: the 5 only in cells 0 and 1, both in box 0.
        const board = withCandidates(fill([2, 3, 4, 5, 6, 7, 8], without(5)));

        expect(claiming(board)).toEqual({
            technique: 'claiming',
            placements: [],
            eliminations: [9, 10, 11, 18, 19, 20].map((cell) => ({ cell, digit: 5 })),
            evidence: {
                cells: [0, 1],
                houses: [ROWS[0], BOXES[0]],
                candidates: [
                    { cell: 0, digit: 5 },
                    { cell: 1, digit: 5 },
                ],
            },
        });
    });

    it('finds nothing on a board with every candidate', () => {
        expect(claiming(withCandidates({}))).toBeNull();
    });
});
