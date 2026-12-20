import { isDigit, type Digit } from './digits';
import type { CandidateMask } from './candidates';
import { CELL_COUNT } from './houses';

/** 0 to 80, row-major. */
export type CellIndex = number;

/** 81 cells, row-major, where 0 is an empty cell. */
export type Values = readonly (Digit | 0)[];

export interface Board {
    readonly givens: Values;
    /** Includes the givens. */
    readonly values: Values;
    /** The player's notes. */
    readonly candidates: readonly CandidateMask[];
    /**
     * Digits the player removed from the auto-filled notes, which `autoCandidates` leaves out. Kept
     * apart from `candidates` so that switching between the two kinds of notes loses neither.
     */
    readonly ruledOut: readonly CandidateMask[];
}

/**
 * Starts a board from its givens. They may break the rules or have no solution,
 * which is for `findConflicts` and the solver to report.
 */
export function createBoard(givens: Values): Board {
    if (givens.length !== CELL_COUNT) {
        throw new RangeError(`Expected ${CELL_COUNT} cells, got ${givens.length}`);
    }
    const invalid = givens.findIndex((value) => value !== 0 && !isDigit(value));
    if (invalid !== -1) {
        throw new RangeError(`Invalid value ${givens[invalid]} at cell ${invalid}`);
    }
    const values = [...givens];
    const none = new Array<CandidateMask>(CELL_COUNT).fill(0);
    return { givens: values, values, candidates: none, ruledOut: none };
}

export function isGiven(board: Board, cell: CellIndex): boolean {
    return board.givens[cell] !== 0;
}
