import { describe, expect, it } from '@jest/globals';
import type { Board, CellIndex } from './board';
import type { Digit } from './digits';
import { digitsIn } from './candidates';
import { formatValues, parseBoard } from './format';
import { CELLS } from './houses';
import { applyMove } from './moves';
import { PUZZLES } from './puzzles';
import { solve } from './solver';
import { applyStep, nextStep, solveSteps } from './steps';
import { PUZZLE, SOLUTION } from './testing/fixtures';

/** A hard puzzle played until no known technique applies, with complete notes. */
function stalledBoard() {
    let board = parseBoard(PUZZLES.hard[0]);
    for (let step = nextStep(board); step; step = nextStep(board)) board = applyStep(board, step);
    board = applyMove(board, { type: 'fillCandidates' });

    const solution = solve(board.values)!;
    const cell = CELLS.find((index) => board.values[index] === 0)!;
    return { board, cell, answer: solution[cell] as Digit };
}

function eliminate(board: Board, cell: CellIndex, digits: readonly Digit[]): Board {
    return applyMove(board, {
        type: 'eliminate',
        targets: digits.map((digit) => ({ cell, digit })),
    });
}

describe('nextStep', () => {
    it('finds a correct digit without any notes', () => {
        const step = nextStep(parseBoard(PUZZLE))!;
        const [{ cell, digit }] = step.placements;

        expect(step.technique).toBe('hiddenSingle');
        expect(String(digit)).toBe(SOLUTION[cell]);
    });

    it('returns null when no technique applies', () => {
        expect(nextStep(stalledBoard().board)).toBeNull();
    });

    it("reasons from the player's eliminations", () => {
        const { board, cell, answer } = stalledBoard();
        const wrong = digitsIn(board.candidates[cell]).filter((digit) => digit !== answer);

        expect(nextStep(eliminate(board, cell, wrong))!.placements).toEqual([
            { cell, digit: answer },
        ]);
    });

    it('ignores notes that rule out the right digit', () => {
        const { board, cell, answer } = stalledBoard();
        const others = digitsIn(board.candidates[cell]).filter((digit) => digit !== answer);
        const misled = eliminate(board, cell, [answer, ...others.slice(1)]);

        expect(digitsIn(misled.candidates[cell])).toHaveLength(1);
        expect(nextStep(misled)).toBeNull();
    });

    it('ignores notes that are incomplete', () => {
        const wrong = (Number(SOLUTION[2]) % 9) + 1;
        const board = applyMove(parseBoard(PUZZLE), {
            type: 'toggleCandidate',
            cell: 2,
            digit: wrong as Digit,
        });

        expect(nextStep(board)).toEqual(nextStep(parseBoard(PUZZLE)));
    });

    it.each([
        ['finished', SOLUTION],
        ['unsolvable', `531${PUZZLE.slice(3)}`],
    ])('returns null on a board that is %s', (_, text) => {
        expect(nextStep(parseBoard(text))).toBeNull();
    });
});

describe('solveSteps', () => {
    it('solves from a board in progress', () => {
        let board = applyMove(parseBoard(PUZZLE), { type: 'setValue', cell: 2, digit: 4 });
        for (const step of solveSteps(board)) board = applyStep(board, step);

        expect(formatValues(board.values)).toBe(SOLUTION);
    });

    it('marks digits taken from the solution as fallbacks', () => {
        const { board, cell, answer } = stalledBoard();
        const [first] = solveSteps(board);

        expect(first).toMatchObject({
            technique: 'fallback',
            placements: [{ cell, digit: answer }],
        });
    });

    it.each([
        ['finished', SOLUTION],
        ['unsolvable', `531${PUZZLE.slice(3)}`],
    ])('yields nothing on a board that is %s', (_, text) => {
        expect([...solveSteps(parseBoard(text))]).toEqual([]);
    });
});

describe('applyStep', () => {
    it('applies placements and eliminations', () => {
        const board = applyMove(parseBoard(PUZZLE), { type: 'fillCandidates' });
        const after = applyStep(board, {
            technique: 'fallback',
            placements: [{ cell: 2, digit: 4 }],
            eliminations: [{ cell: 3, digit: 2 }],
            evidence: { cells: [], houses: [], candidates: [] },
        });

        expect(after.values[2]).toBe(4);
        expect(digitsIn(board.candidates[3])).toEqual([2, 6]);
        expect(digitsIn(after.candidates[3])).toEqual([6]);
    });
});
