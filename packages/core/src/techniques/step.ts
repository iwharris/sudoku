import type { Board, CellIndex } from '../board';
import type { House } from '../houses';
import type { CellDigit } from '../moves';

/** `fallback` is a digit taken from the solution when no technique applies. */
export type TechniqueId =
    | 'hiddenSingle'
    | 'nakedSingle'
    | 'pointing'
    | 'claiming'
    | 'nakedPair'
    | 'nakedTriple'
    | 'hiddenPair'
    | 'hiddenTriple'
    | 'xWing'
    | 'swordfish'
    | 'xyWing'
    | 'simpleColouring'
    | 'fallback';

/** What justifies a step, for hints and tutorials to highlight. */
export interface Evidence {
    readonly cells: readonly CellIndex[];
    readonly houses: readonly House[];
    readonly candidates: readonly CellDigit[];
    /** The two colours of a simple colouring chain, each ascending. The first holds its lowest cell. */
    readonly colours?: readonly [readonly CellIndex[], readonly CellIndex[]];
}

/** One deduction. It places digits, rules out candidates, or both. */
export interface Step {
    readonly technique: TechniqueId;
    readonly placements: readonly CellDigit[];
    readonly eliminations: readonly CellDigit[];
    readonly evidence: Evidence;
}

/**
 * Looks for one deduction. `board.candidates` must hold every digit that is still possible
 * in each empty cell. Extra digits are safe, missing ones are not.
 */
export type Technique = (board: Board) => Step | null;
