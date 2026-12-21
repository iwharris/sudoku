import type { CellIndex } from '../board';
import { digitsIn, hasCandidate } from '../candidates';
import { CELLS, PEERS } from '../houses';
import type { Technique } from './step';

/**
 * A pivot with only X and Y, and two cells it sees, one with only X and Z and one with only Y
 * and Z. Whichever of X or Y the pivot takes, one of those two cells must be Z, so no cell that
 * sees both of them can be Z.
 */
export const xyWing: Technique = ({ candidates }) => {
    const pairOf = (cell: CellIndex) => {
        const digits = digitsIn(candidates[cell]);
        return digits.length === 2 ? digits : null;
    };
    for (const pivot of CELLS) {
        const pivotDigits = pairOf(pivot);
        if (!pivotDigits) continue;
        const [x, y] = pivotDigits;
        const wings = PEERS[pivot].filter((peer) => pairOf(peer));
        for (const pincerX of wings) {
            const [a, b] = pairOf(pincerX)!;
            const z = a === x ? b : b === x ? a : null;
            if (z === null || z === y) continue;
            for (const pincerY of wings) {
                const digits = pairOf(pincerY)!;
                if (!digits.includes(y) || !digits.includes(z)) continue;
                const eliminations = CELLS.filter(
                    (cell) =>
                        cell !== pivot &&
                        cell !== pincerX &&
                        cell !== pincerY &&
                        PEERS[pincerX].includes(cell) &&
                        PEERS[pincerY].includes(cell) &&
                        hasCandidate(candidates[cell], z)
                ).map((cell) => ({ cell, digit: z }));
                if (eliminations.length === 0) continue;
                const cells = [pivot, pincerX, pincerY];
                return {
                    technique: 'xyWing',
                    placements: [],
                    eliminations,
                    evidence: {
                        cells,
                        houses: [],
                        candidates: cells.flatMap((cell) =>
                            pairOf(cell)!.map((digit) => ({ cell, digit }))
                        ),
                    },
                };
            }
        }
    }
    return null;
};
