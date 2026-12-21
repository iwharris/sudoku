import { describe, expect, it } from '@jest/globals';
import type { Board, CellIndex } from './board';
import type { Digit } from './digits';
import { parseBoard } from './format';
import { getHint } from './hint';
import { applyMove } from './moves';
import { PUZZLES } from './puzzles';
import { applyStep, nextStep, solveSteps } from './steps';
import { NEEDS_FALLBACK, PUZZLE, SOLUTION } from './testing/fixtures';

const place = (board: Board, cell: CellIndex, digit: Digit) =>
    applyMove(board, { type: 'setValue', cell, digit });

describe('getHint', () => {
    it('gives the next step', () => {
        const board = parseBoard(PUZZLE);

        expect(getHint(board)).toEqual({ type: 'step', step: nextStep(board) });
    });

    it('gives a placement when the next step only rules out notes', () => {
        // Play the first Hard puzzle up to its first elimination-only step.
        let board = parseBoard(PUZZLES.hard[0]);
        for (const step of solveSteps(board)) {
            if (step.placements.length === 0) break;
            board = applyStep(board, step);
        }
        expect(nextStep(board)?.placements).toEqual([]);

        const hint = getHint(board);

        expect(hint).toMatchObject({ type: 'step' });
        expect(hint?.type === 'step' && hint.step.placements.length).toBeGreaterThan(0);
        expect(hint?.type === 'step' && hint.via?.placements).toEqual([]);
        expect(hint?.type === 'step' && hint.via?.eliminations.length).toBeGreaterThan(0);
    });

    it('falls back to the solution when no technique applies', () => {
        let board = applyMove(parseBoard(NEEDS_FALLBACK), { type: 'fillCandidates' });
        for (let step = nextStep(board); step; step = nextStep(board)) {
            board = applyStep(board, step);
        }

        expect(getHint(board)).toMatchObject({ type: 'step', step: { technique: 'fallback' } });
        expect(getHint(board)).not.toHaveProperty('via');
    });

    it.each([
        ['breaks no rule', 1],
        ['conflicts', 5],
    ] as const)('points at a wrong digit that %s', (_, digit) => {
        const board = place(place(parseBoard(PUZZLE), 3, 6), 2, digit);

        expect(getHint(board)).toEqual({ type: 'mistake', mistake: { cell: 2, digit } });
    });

    it('points at a wrong digit on a full board', () => {
        const board = place(parseBoard(`${PUZZLE.slice(0, 3)}${SOLUTION.slice(3)}`), 2, 1);

        expect(getHint(board)).toEqual({ type: 'mistake', mistake: { cell: 2, digit: 1 } });
    });

    it('accepts any digit that still leaves a solution', () => {
        const empty = parseBoard('.'.repeat(81));

        for (const digit of [1, 2] as const) {
            expect(getHint(place(empty, 0, digit))).toMatchObject({ type: 'step' });
        }
    });

    it.each([
        ['is solved', SOLUTION],
        ['has givens with no solution', `531${PUZZLE.slice(3)}`],
    ])('returns null when the board %s', (_, text) => {
        expect(getHint(parseBoard(text))).toBeNull();
    });
});

it('names an advanced removal that freed the cell', () => {
    const board = applyMove(
        parseBoard(
            '.3.9.187.8.2.3....9.78......9..5.3847.8...9513..198267.8.6721......8.7.6673419528'
        ),
        { type: 'fillCandidates' }
    );
    const hint = getHint(board);
    expect(hint?.type === 'step' && hint.via?.technique).toBe('simpleColouring');
});
