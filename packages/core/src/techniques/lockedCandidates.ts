import type { CellIndex } from '../board';
import { hasCandidate } from '../candidates';
import { DIGITS, type Digit } from '../digits';
import { BOXES, COLUMNS, HOUSES_OF, ROWS, type House } from '../houses';
import type { Step, Technique, TechniqueId } from './step';

/** A digit whose cells in a box all lie in one row or column, so the rest of that line can't have it. */
export const pointing: Technique = ({ candidates }) => {
    for (const box of BOXES) {
        for (const digit of DIGITS) {
            const cells = box.cells.filter((cell) => hasCandidate(candidates[cell], digit));
            if (cells.length < 2) continue;
            for (const line of sharedLines(cells)) {
                const step = lockedStep('pointing', cells, box, line, digit, candidates);
                if (step) return step;
            }
        }
    }
    return null;
};

/** A digit whose cells in a row or column all lie in one box, so the rest of that box can't have it. */
export const claiming: Technique = ({ candidates }) => {
    for (const line of [...ROWS, ...COLUMNS]) {
        for (const digit of DIGITS) {
            const cells = line.cells.filter((cell) => hasCandidate(candidates[cell], digit));
            if (cells.length < 2) continue;
            const box = boxOf(cells[0]);
            if (!cells.every((cell) => box.cells.includes(cell))) continue;
            const step = lockedStep('claiming', cells, line, box, digit, candidates);
            if (step) return step;
        }
    }
    return null;
};

/** The row, then the column, that holds every one of the cells. */
function sharedLines(cells: readonly CellIndex[]): House[] {
    const [row, column] = HOUSES_OF[cells[0]];
    return [row, column].filter((line) => cells.every((cell) => line.cells.includes(cell)));
}

function boxOf(cell: CellIndex): House {
    return HOUSES_OF[cell][2];
}

/** Rules the digit out of `target` outside `source`, or null if that removes nothing. */
function lockedStep(
    technique: TechniqueId,
    cells: readonly CellIndex[],
    source: House,
    target: House,
    digit: Digit,
    candidates: readonly number[]
): Step | null {
    const eliminations = target.cells
        .filter((cell) => !source.cells.includes(cell) && hasCandidate(candidates[cell], digit))
        .map((cell) => ({ cell, digit }));
    if (eliminations.length === 0) return null;
    return {
        technique,
        placements: [],
        eliminations,
        evidence: {
            cells,
            houses: [source, target],
            candidates: cells.map((cell) => ({ cell, digit })),
        },
    };
}
