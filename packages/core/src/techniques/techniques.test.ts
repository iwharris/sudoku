import { describe, expect, it } from '@jest/globals';
import type { Board } from '../board';
import { ALL_CANDIDATES, maskOf } from '../candidates';
import type { Digit } from '../digits';
import { parseBoard } from '../format';
import { BOXES, COLUMNS, HOUSES_OF, ROWS, type House } from '../houses';
import { hiddenSingle } from './hiddenSingle';
import { claiming, pointing } from './lockedCandidates';
import { hiddenPair, hiddenTriple, nakedPair, nakedTriple } from './subsets';
import { nakedSingle } from './nakedSingle';
import { swordfish, xWing } from './fish';
import { xyWing } from './xyWing';
import { simpleColouring } from './colouring';
import { TECHNIQUE_LEVELS } from './levels';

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

describe('nakedPair', () => {
    it('rules the pair’s digits out of the rest of the row', () => {
        const board = withCandidates({ 0: maskOf(3, 8), 4: maskOf(3, 8) });

        expect(nakedPair(board)).toEqual({
            technique: 'nakedPair',
            placements: [],
            eliminations: [1, 2, 3, 5, 6, 7, 8].flatMap((cell) => [
                { cell, digit: 3 },
                { cell, digit: 8 },
            ]),
            evidence: {
                cells: [0, 4],
                houses: [ROWS[0]],
                candidates: [
                    { cell: 0, digit: 3 },
                    { cell: 0, digit: 8 },
                    { cell: 4, digit: 3 },
                    { cell: 4, digit: 8 },
                ],
            },
        });
    });

    it('skips a pair that removes nothing and finds the next one', () => {
        // Row 0's pair 3/8 is already the only place for 3 and 8 in the row; row 1 has a live one.
        const board = withCandidates({
            0: maskOf(3, 8),
            4: maskOf(3, 8),
            ...fill([1, 2, 3, 5, 6, 7, 8], without(3, 8)),
            9: maskOf(1, 2),
            13: maskOf(1, 2),
        });

        expect(nakedPair(board)).toMatchObject({
            evidence: { cells: [9, 13], houses: [ROWS[1]] },
        });
    });
});

describe('nakedTriple', () => {
    it('finds three cells that share three digits between them', () => {
        const board = withCandidates({ 0: maskOf(1, 2), 4: maskOf(2, 3), 8: maskOf(1, 3) });

        expect(nakedTriple(board)).toMatchObject({
            technique: 'nakedTriple',
            eliminations: [1, 2, 3, 5, 6, 7].flatMap((cell) =>
                [1, 2, 3].map((digit) => ({ cell, digit }))
            ),
            evidence: { cells: [0, 4, 8], houses: [ROWS[0]] },
        });
    });
});

describe('hiddenPair', () => {
    it('clears the other notes from two cells that alone hold two digits', () => {
        const board = withCandidates(fill([1, 2, 3, 5, 6, 7, 8], without(3, 8)));

        expect(hiddenPair(board)).toEqual({
            technique: 'hiddenPair',
            placements: [],
            eliminations: [0, 4].flatMap((cell) =>
                [1, 2, 4, 5, 6, 7, 9].map((digit) => ({ cell, digit }))
            ),
            evidence: {
                cells: [0, 4],
                houses: [ROWS[0]],
                candidates: [
                    { cell: 0, digit: 3 },
                    { cell: 0, digit: 8 },
                    { cell: 4, digit: 3 },
                    { cell: 4, digit: 8 },
                ],
            },
        });
    });
});

describe('hiddenTriple', () => {
    it('clears the other notes from three cells that alone hold three digits', () => {
        const board = withCandidates(fill([1, 2, 3, 5, 6, 7], without(1, 2, 3)));

        expect(hiddenTriple(board)).toMatchObject({
            technique: 'hiddenTriple',
            eliminations: [0, 4, 8].flatMap((cell) =>
                [4, 5, 6, 7, 8, 9].map((digit) => ({ cell, digit }))
            ),
            evidence: { cells: [0, 4, 8], houses: [ROWS[0]] },
        });
    });
});

it.each([nakedPair, nakedTriple, hiddenPair, hiddenTriple])(
    'finds nothing on a board with every candidate',
    (technique) => expect(technique(withCandidates({}))).toBeNull()
);

it('puts the four new techniques at the advanced level', () => {
    for (const id of ['xWing', 'swordfish', 'xyWing', 'simpleColouring'] as const) {
        expect(TECHNIQUE_LEVELS[id]).toBe('advanced');
    }
});

/** Leaves `digit` only in `keep` within the given houses. */
const onlyIn = (digit: Digit, houses: readonly House[], keep: readonly number[]) =>
    fill(
        houses.flatMap((house) => house.cells).filter((cell) => !keep.includes(cell)),
        without(digit)
    );
const notes = (digit: Digit, cells: readonly number[]) => cells.map((cell) => ({ cell, digit }));

describe('xWing', () => {
    // The 4s in rows 2 and 7 lie only in columns 3 and 8.
    const corners = [11, 16, 56, 61];
    const board = withCandidates(onlyIn(4, [ROWS[1], ROWS[6]], corners));

    it('rules the digit out of the two columns outside the two rows', () => {
        expect(xWing(board)).toEqual({
            technique: 'xWing',
            placements: [],
            eliminations: notes(4, [2, 20, 29, 38, 47, 65, 74, 7, 25, 34, 43, 52, 70, 79]),
            evidence: {
                cells: corners,
                houses: [ROWS[1], ROWS[6], COLUMNS[2], COLUMNS[7]],
                candidates: notes(4, corners),
            },
        });
    });

    it('finds the same pattern with columns as the base', () => {
        const transposed = [19, 24, 64, 69];
        const step = xWing(withCandidates(onlyIn(4, [COLUMNS[1], COLUMNS[6]], transposed)));
        expect(step?.eliminations).toEqual(
            notes(4, [18, 20, 21, 22, 23, 25, 26, 63, 65, 66, 67, 68, 70, 71])
        );
        expect(step?.evidence.houses).toEqual([COLUMNS[1], COLUMNS[6], ROWS[2], ROWS[7]]);
    });

    it('finds nothing when one row has a third note for the digit', () => {
        const third = withCandidates(onlyIn(4, [ROWS[1], ROWS[6]], [...corners, 13]));
        expect(xWing(third)).toBeNull();
    });

    it('finds nothing when the columns hold the digit nowhere else', () => {
        const clean = withCandidates(
            onlyIn(4, [ROWS[1], ROWS[6], COLUMNS[2], COLUMNS[7]], corners)
        );
        expect(xWing(clean)).toBeNull();
    });
});

describe('swordfish', () => {
    // The 4s in rows 1, 5 and 9 lie only in columns 2, 6 and 8.
    const fins = [1, 5, 41, 43, 73, 79];
    const board = withCandidates(onlyIn(4, [ROWS[0], ROWS[4], ROWS[8]], fins));

    it('rules the digit out of three columns outside three rows', () => {
        expect(swordfish(board)).toEqual({
            technique: 'swordfish',
            placements: [],
            eliminations: notes(
                4,
                [10, 19, 28, 46, 55, 64, 14, 23, 32, 50, 59, 68, 16, 25, 34, 52, 61, 70]
            ),
            evidence: {
                cells: fins,
                houses: [ROWS[0], ROWS[4], ROWS[8], COLUMNS[1], COLUMNS[5], COLUMNS[7]],
                candidates: notes(4, fins),
            },
        });
    });

    it('leaves an X-Wing to xWing', () => {
        expect(
            swordfish(withCandidates(onlyIn(4, [ROWS[1], ROWS[6]], [11, 16, 56, 61])))
        ).toBeNull();
    });
});

describe('xyWing', () => {
    // Pivot r1c1 holds 1 and 2. Pincers r1c4 (1, 3) and r3c1 (2, 3) each see it.
    const board = withCandidates({ 0: maskOf(1, 2), 3: maskOf(1, 3), 18: maskOf(2, 3) });

    it('rules the third digit out of the cells that see both pincers', () => {
        expect(xyWing(board)).toEqual({
            technique: 'xyWing',
            placements: [],
            eliminations: notes(3, [1, 2, 21, 22, 23]),
            evidence: {
                cells: [0, 3, 18],
                houses: [],
                candidates: [
                    { cell: 0, digit: 1 },
                    { cell: 0, digit: 2 },
                    { cell: 3, digit: 1 },
                    { cell: 3, digit: 3 },
                    { cell: 18, digit: 2 },
                    { cell: 18, digit: 3 },
                ],
            },
        });
    });

    it('finds nothing when a pincer doesn’t see the pivot', () => {
        // r5c5 holds 2 and 3 but shares no house with r1c1.
        const blind = withCandidates({ 0: maskOf(1, 2), 3: maskOf(1, 3), 40: maskOf(2, 3) });
        expect(xyWing(blind)).toBeNull();
    });

    it('finds nothing when the pincers share no third digit', () => {
        const apart = withCandidates({ 0: maskOf(1, 2), 3: maskOf(1, 3), 18: maskOf(2, 4) });
        expect(xyWing(apart)).toBeNull();
    });
});

describe('simpleColouring', () => {
    it('rules the digit out of a cell that sees both colours', () => {
        // The 5s pair up in row 1 (r1c1, r1c5), column 1 (r1c1, r5c1) and column 5 (r1c5, r5c5).
        const chain = [0, 4, 36, 40];
        const board = withCandidates(onlyIn(5, [ROWS[0], COLUMNS[0], COLUMNS[4]], chain));
        expect(simpleColouring(board)).toEqual({
            technique: 'simpleColouring',
            placements: [],
            eliminations: notes(5, [37, 38, 39, 41, 42, 43, 44]),
            evidence: {
                cells: chain,
                houses: [ROWS[0], COLUMNS[0], COLUMNS[4]],
                candidates: notes(5, chain),
                colours: [
                    [0, 40],
                    [4, 36],
                ],
            },
        });
    });

    it('rules out a colour that appears twice in one house', () => {
        // Pairs in row 1, column 1, row 4 and column 4. r1c5 and r3c4 share a colour and a box.
        const chain = [0, 4, 21, 27, 30];
        const board = withCandidates(onlyIn(5, [ROWS[0], COLUMNS[0], ROWS[3], COLUMNS[3]], chain));
        const step = simpleColouring(board);
        expect(step?.eliminations).toEqual(notes(5, [4, 21, 27]));
        expect(step?.evidence.cells).toEqual(chain);
        expect(step?.evidence.colours).toEqual([
            [0, 30],
            [4, 21, 27],
        ]);
        expect(step?.evidence.houses).toEqual([ROWS[0], ROWS[3], COLUMNS[0], COLUMNS[3]]);
    });

    it('keeps a second chain of the same digit apart', () => {
        // The trap above, plus a chain in row 9 and the bottom-left box that touches none of it.
        const chain = [0, 4, 36, 40];
        const board = withCandidates({
            ...onlyIn(5, [ROWS[0], COLUMNS[0], COLUMNS[4]], chain),
            ...onlyIn(5, [ROWS[8], BOXES[6]], [56, 74, 78]),
        });
        const step = simpleColouring(board);
        expect(step?.evidence.cells).toEqual(chain);
        expect(step?.eliminations).toEqual(notes(5, [37, 38, 39, 41, 42, 43, 44]));
    });

    it('lists both houses of a pair that shares a row and a box', () => {
        // r1c1 and r1c2 are the only 5s in row 1 and in the top-left box.
        const board = withCandidates(
            onlyIn(5, [ROWS[0], BOXES[0], COLUMNS[0], COLUMNS[1]], [0, 1, 36, 37])
        );
        const step = simpleColouring(board);
        expect(step?.evidence.houses).toEqual([ROWS[0], COLUMNS[0], COLUMNS[1], BOXES[0]]);
        expect(step?.evidence.colours).toEqual([
            [0, 37],
            [1, 36],
        ]);
        expect(step?.eliminations).toEqual(notes(5, [29, 38, 39, 40, 41, 42, 43, 44, 47]));
    });

    it('finds nothing without a chain of three cells', () => {
        expect(simpleColouring(withCandidates(onlyIn(5, [ROWS[0]], [0, 4])))).toBeNull();
    });
});
