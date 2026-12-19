import type { CellIndex, Values } from './board';
import { ALL_CANDIDATES, type CandidateMask } from './candidates';
import type { Digit } from './digits';
import { CELLS, HOUSES, HOUSES_OF } from './houses';
import { findConflicts } from './rules';

/** Positions in `HOUSES` of the three houses that contain each cell. */
const HOUSE_IDS: readonly (readonly number[])[] = HOUSES_OF.map((houses) =>
    houses.map((house) => HOUSES.indexOf(house))
);

/** The first solution found, or null if there is none. */
export function solve(values: Values): Values | null {
    return search(values, 1).first;
}

/** Counts solutions, stopping at `limit`. */
export function countSolutions(values: Values, limit = 2): number {
    return search(values, limit).count;
}

export function hasUniqueSolution(values: Values): boolean {
    return countSolutions(values) === 1;
}

function search(start: Values, limit: number): { count: number; first: Values | null } {
    let count = 0;
    let first: Values | null = null;
    if (findConflicts(start).size > 0) return { count, first };

    const values = [...start];
    const used: CandidateMask[] = new Array(HOUSES.length).fill(0);
    const empty: CellIndex[] = [];
    for (const cell of CELLS) {
        const digit = values[cell];
        if (digit === 0) empty.push(cell);
        else for (const house of HOUSE_IDS[cell]) used[house] |= 1 << (digit - 1);
    }

    /** Fills `empty[depth..]`, choosing the cell with the fewest candidates each time. */
    function fill(depth: number): void {
        if (depth === empty.length) {
            count++;
            first ??= [...values];
            return;
        }

        let best = depth;
        let bestMask = 0;
        let bestSize = 10;
        for (let i = depth; i < empty.length && bestSize > 1; i++) {
            const [row, column, box] = HOUSE_IDS[empty[i]];
            const mask = ALL_CANDIDATES & ~(used[row] | used[column] | used[box]);
            const size = bitCount(mask);
            if (size < bestSize) [best, bestMask, bestSize] = [i, mask, size];
        }

        const cell = empty[best];
        [empty[depth], empty[best]] = [cell, empty[depth]];
        for (let mask = bestMask; mask !== 0 && count < limit; mask &= mask - 1) {
            const bit = mask & -mask;
            values[cell] = (32 - Math.clz32(bit)) as Digit;
            for (const house of HOUSE_IDS[cell]) used[house] |= bit;
            fill(depth + 1);
            for (const house of HOUSE_IDS[cell]) used[house] &= ~bit;
        }
        values[cell] = 0;
        [empty[depth], empty[best]] = [empty[best], cell];
    }

    fill(0);
    return { count, first };
}

function bitCount(mask: CandidateMask): number {
    let count = 0;
    for (let rest = mask; rest !== 0; rest &= rest - 1) count++;
    return count;
}
