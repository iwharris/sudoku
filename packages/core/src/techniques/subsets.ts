import type { CellIndex } from '../board';
import { digitsIn, hasCandidate, maskOf } from '../candidates';
import { DIGITS, type Digit } from '../digits';
import type { House } from '../houses';
import type { CellDigit } from '../moves';
import { SCAN_ORDER } from './scan';
import type { Step, Technique, TechniqueId } from './step';

/** n cells of a house that hold only n digits between them, so no other cell of the house can. */
function nakedSubset(technique: TechniqueId, size: number): Technique {
    return ({ candidates }) => {
        for (const house of SCAN_ORDER) {
            const open = house.cells.filter((cell) => {
                const count = digitsIn(candidates[cell]).length;
                return count >= 2 && count <= size;
            });
            for (const cells of combinations(open, size)) {
                const mask = cells.reduce((union, cell) => union | candidates[cell], 0);
                const digits = digitsIn(mask);
                if (digits.length !== size) continue;
                const eliminations = house.cells
                    .filter((cell) => !cells.includes(cell))
                    .flatMap((cell) =>
                        digits
                            .filter((digit) => hasCandidate(candidates[cell], digit))
                            .map((digit) => ({ cell, digit }))
                    );
                const step = subsetStep(technique, house, cells, mask, eliminations, candidates);
                if (step) return step;
            }
        }
        return null;
    };
}

/** n digits that fit in only the same n cells of a house, so those cells can't hold anything else. */
function hiddenSubset(technique: TechniqueId, size: number): Technique {
    return ({ candidates }) => {
        for (const house of SCAN_ORDER) {
            const cellsOf = (digit: Digit) =>
                house.cells.filter((cell) => hasCandidate(candidates[cell], digit));
            const open = DIGITS.filter((digit) => {
                const count = cellsOf(digit).length;
                return count >= 1 && count <= size;
            });
            for (const digits of combinations(open, size)) {
                const cells = [...new Set(digits.flatMap(cellsOf))].sort((a, b) => a - b);
                if (cells.length !== size) continue;
                const mask = maskOf(...digits);
                const eliminations = cells.flatMap((cell) =>
                    digitsIn(candidates[cell] & ~mask).map((digit) => ({ cell, digit }))
                );
                const step = subsetStep(technique, house, cells, mask, eliminations, candidates);
                if (step) return step;
            }
        }
        return null;
    };
}

function subsetStep(
    technique: TechniqueId,
    house: House,
    cells: readonly CellIndex[],
    mask: number,
    eliminations: readonly CellDigit[],
    candidates: readonly number[]
): Step | null {
    if (eliminations.length === 0) return null;
    return {
        technique,
        placements: [],
        eliminations,
        evidence: {
            cells,
            houses: [house],
            candidates: cells.flatMap((cell) =>
                digitsIn(candidates[cell] & mask).map((digit) => ({ cell, digit }))
            ),
        },
    };
}

/** Every way to choose `size` items, keeping their order. */
export function combinations<T>(items: readonly T[], size: number): T[][] {
    if (size === 0) return [[]];
    return items.flatMap((item, i) =>
        combinations(items.slice(i + 1), size - 1).map((rest) => [item, ...rest])
    );
}

export const nakedPair = nakedSubset('nakedPair', 2);
export const nakedTriple = nakedSubset('nakedTriple', 3);
export const hiddenPair = hiddenSubset('hiddenPair', 2);
export const hiddenTriple = hiddenSubset('hiddenTriple', 3);
