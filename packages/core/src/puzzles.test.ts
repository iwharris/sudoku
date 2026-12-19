import { describe, expect, it } from '@jest/globals';
import type { Digit } from './digits';
import { formatValues, parseBoard, parseValues } from './format';
import { DIFFICULTIES, gradePuzzle } from './grade';
import { PUZZLES } from './puzzles';
import { createSession } from './session';
import { hasUniqueSolution, solve } from './solver';
import { applyStep, solveSteps } from './steps';
import { randomMove, seededRandom } from './testing/random';

/** Invariants of the core library, checked on every bundled puzzle. */
describe.each(DIFFICULTIES)('%s puzzles', (difficulty) => {
    const puzzles = PUZZLES[difficulty];

    it('are 100 different puzzles', () => {
        expect(new Set(puzzles).size).toBe(100);
    });

    it('have one solution and the right grade', () => {
        for (const text of puzzles) {
            const givens = parseValues(text);
            expect(hasUniqueSolution(givens)).toBe(true);
            expect(gradePuzzle(givens)).toBe(difficulty);
        }
    });

    it('are solved by steps that never contradict the solution', () => {
        for (const text of puzzles) {
            let board = parseBoard(text);
            const solution = solve(board.givens)!;
            for (const step of solveSteps(board)) {
                for (const { cell, digit } of step.placements) expect(solution[cell]).toBe(digit);
                for (const { cell, digit } of step.eliminations) {
                    expect(solution[cell]).not.toBe(digit);
                }
                board = applyStep(board, step);
            }
            expect(formatValues(board.values)).toBe(formatValues(solution));
        }
    });

    it('return to the first board when every move is undone', () => {
        const random = seededRandom(1);
        for (const text of puzzles) {
            const session = createSession(parseValues(text));
            const start = session.getSnapshot().board;
            for (let i = 0; i < 30; i++) session.dispatch(randomMove(random));
            solve(start.values)!.forEach((digit, cell) =>
                session.dispatch({ type: 'setValue', cell, digit: digit as Digit })
            );
            expect(session.getSnapshot().status).toBe('solved');

            while (session.getSnapshot().canUndo) session.undo();
            expect(session.getSnapshot().board).toEqual(start);
        }
    });
});
