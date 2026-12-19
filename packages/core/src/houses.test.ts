import { describe, expect, it } from '@jest/globals';
import { BOXES, CELLS, COLUMNS, HOUSES, HOUSES_OF, PEERS, ROWS } from './houses';

describe('houses', () => {
    it('has 27 houses of 9 distinct cells', () => {
        expect(HOUSES).toHaveLength(27);
        for (const house of HOUSES) {
            expect(new Set(house.cells).size).toBe(9);
        }
    });

    it.each([
        ['row', ROWS],
        ['column', COLUMNS],
        ['box', BOXES],
    ])('covers the board exactly once with each %s', (_, houses) => {
        const covered = houses.flatMap((house) => house.cells).sort((a, b) => a - b);

        expect(covered).toEqual(CELLS);
    });

    it('lays out houses row-major', () => {
        expect(ROWS[1].cells).toEqual([9, 10, 11, 12, 13, 14, 15, 16, 17]);
        expect(COLUMNS[1].cells).toEqual([1, 10, 19, 28, 37, 46, 55, 64, 73]);
        expect(BOXES[5].cells).toEqual([33, 34, 35, 42, 43, 44, 51, 52, 53]);
    });
});

describe('HOUSES_OF', () => {
    it('gives the row, column and box of a cell', () => {
        expect(HOUSES_OF[40]).toEqual([ROWS[4], COLUMNS[4], BOXES[4]]);
        expect(HOUSES_OF[17]).toEqual([ROWS[1], COLUMNS[8], BOXES[2]]);
    });
});

describe('PEERS', () => {
    it('gives every cell 20 peers, not including itself', () => {
        for (const cell of CELLS) {
            expect(new Set(PEERS[cell]).size).toBe(20);
            expect(PEERS[cell]).not.toContain(cell);
        }
    });

    it('is symmetric', () => {
        for (const cell of CELLS) {
            expect(PEERS[cell].every((peer) => PEERS[peer].includes(cell))).toBe(true);
        }
    });
});
