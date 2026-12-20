import type { Board } from './board';
import type { Digit } from './digits';
import { CELLS } from './houses';
import type { CellDigit } from './moves';
import { solve } from './solver';
import { solveSteps } from './steps';
import type { Step } from './techniques/step';

export type Hint =
    /** A digit the player got wrong, which leaves the board with no solution. */
    | { readonly type: 'mistake'; readonly mistake: CellDigit }
    /**
     * The next deduction that places a digit, or a `fallback` if no known technique leads to one.
     * `via` is the last step that only ruled out notes on the way there, which freed the cell. A
     * fallback has none, since no removal led to it.
     */
    | { readonly type: 'step'; readonly step: Step; readonly via?: Step };

/**
 * What to tell a player who is stuck, or null if the board is solved or its givens have no
 * solution. Reasons from `board.candidates` under the same conditions as `nextStep`.
 */
export function getHint(board: Board): Hint | null {
    let via: Step | undefined;
    for (const step of solveSteps(board)) {
        if (step.placements.length === 0) via = step;
        else if (via && step.technique !== 'fallback') return { type: 'step', step, via };
        else return { type: 'step', step };
    }

    const mistake = findMistake(board);
    return mistake && { type: 'mistake', mistake };
}

/** The first digit that differs from the solution of the givens. */
function findMistake({ givens, values }: Board): CellDigit | null {
    const solution = solve(givens);
    const cell = CELLS.find((index) => values[index] !== 0 && values[index] !== solution?.[index]);
    return solution && cell !== undefined ? { cell, digit: values[cell] as Digit } : null;
}
