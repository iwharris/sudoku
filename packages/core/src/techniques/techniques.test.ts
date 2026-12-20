import { describe, expect, it } from '@jest/globals';
import type { Board } from '../board';
import { ALL_CANDIDATES, maskOf } from '../candidates';
import { parseBoard } from '../format';
import { BOXES, COLUMNS, HOUSES_OF, ROWS } from '../houses';
import { hiddenSingle } from './hiddenSingle';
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
