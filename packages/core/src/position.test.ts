import { describe, expect, it } from '@jest/globals';
import { autoCandidates, computeCandidates, digitsIn } from './candidates';
import { formatValues, parseBoard } from './format';
import { parsePosition } from './position';
import { createSession, createSessionFrom, restoreSession } from './session';
import { PUZZLE, SOLUTION } from './testing/fixtures';

// The example puzzle with 4 and 6 placed in row 1, columns 3 and 4.
const PLACED = `53+4+6${PUZZLE.slice(4)}`;

describe('parsePosition', () => {
    it('reads a plain puzzle as parseBoard does', () => {
        expect(parsePosition(PUZZLE)).toEqual(parseBoard(PUZZLE));
    });

    it('tells placed digits from givens', () => {
        const board = parsePosition(PLACED);

        expect(formatValues(board.values)).toBe(`5346${PUZZLE.slice(4)}`);
        expect(formatValues(board.givens)).toBe(PUZZLE);
    });

    it('reads a drawn grid, whose dividers also use "+"', () => {
        const grid = `
            53+4 | .7. | ...
            6..  | 195 | ...
            .98  | ... | .6.
            -----+-----+----
            8..  | .6. | ..3
            4..  | 8.3 | ..1
            7..  | .2. | ..6
            -----+-----+----
            .6.  | ... | 28.
            ...  | 419 | ..5
            ...  | .8. | .79
        `;

        expect(parsePosition(grid)).toEqual(parsePosition(`53+4${PUZZLE.slice(3)}`));
    });

    it('has no notes without a ":", and every possible one with it', () => {
        expect(parsePosition(PLACED).candidates.every((mask) => mask === 0)).toBe(true);

        const board = parsePosition(`${PLACED}:`);
        expect(board.candidates).toEqual(computeCandidates(board.values));
    });

    it.each([`${PUZZLE}:113 213, 925`, `:0000:1:${PUZZLE}:113 213 925:113::`])(
        'takes out the removed notes, with auto-fill on or off: %s',
        (text) => {
            const board = parsePosition(text);

            // Row 1, column 3 could hold 1, 2 or 4.
            expect(digitsIn(board.candidates[2])).toEqual([4]);
            expect(autoCandidates(board)).toEqual(board.candidates);
        }
    );

    it('accepts boards that break the rules', () => {
        const session = createSessionFrom(parsePosition(`55${'.'.repeat(79)}`));

        expect([...session.getSnapshot().conflicts]).toEqual([0, 1]);
    });

    it.each([
        ['too few cells', PUZZLE.slice(1), 'Expected 81 cells, got 80'],
        ['nothing', '', 'Expected 81 cells, got 0'],
        ['a library line without cells', ':0000:1', 'Expected 81 cells, got 0'],
        ['an unknown character', `x${PUZZLE.slice(1)}`, 'Unexpected character "x" at cell 0'],
        ['a "+" with no digit', `+.${PUZZLE.slice(1)}`, 'after every "+"'],
        ['a third field', `${PUZZLE}:113:`, 'one ":" at most'],
        ['a short note', `${PUZZLE}:11`, 'got "11"'],
        ['a note off the board', `${PUZZLE}:110`, 'got "110"'],
        ['a note that is not a number', `${PUZZLE}:r1c`, 'got "r1c"'],
    ])('rejects %s', (_, text, message) => {
        expect(() => parsePosition(text)).toThrow(SyntaxError);
        expect(() => parsePosition(text)).toThrow(message);
    });
});

describe('createSessionFrom', () => {
    it('starts at the board, with no history before it', () => {
        const board = parsePosition(`${PLACED}:113`);
        const session = createSessionFrom(board);

        expect(session.getSnapshot()).toMatchObject({ board, canUndo: false, status: 'playing' });
        session.dispatch({ type: 'clearValue', cell: 2 });
        session.undo();
        expect(session.getSnapshot().board).toBe(board);
    });

    it('survives saving', () => {
        const session = createSessionFrom(parsePosition(`${PLACED}:113`));
        session.dispatch({ type: 'clearValue', cell: 2 });

        const restored = restoreSession(JSON.parse(JSON.stringify(session.serialize())))!;
        expect(restored.getSnapshot()).toEqual(session.getSnapshot());
    });

    it('is what createSession does with a puzzle', () => {
        expect(createSessionFrom(parseBoard(SOLUTION)).getSnapshot()).toEqual(
            createSession(parseBoard(SOLUTION).givens).getSnapshot()
        );
    });
});
