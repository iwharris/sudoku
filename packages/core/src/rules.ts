import type { CellIndex, Values } from './board';
import { CELLS, PEERS } from './houses';

/** Every cell whose digit is repeated in one of its houses. */
export function findConflicts(values: Values): ReadonlySet<CellIndex> {
    return new Set(
        CELLS.filter(
            (cell) =>
                values[cell] !== 0 && PEERS[cell].some((peer) => values[peer] === values[cell])
        )
    );
}

export function isSolved(values: Values): boolean {
    return values.every((value) => value !== 0) && findConflicts(values).size === 0;
}
