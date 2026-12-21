import type { CellIndex } from '../board';
import { hasCandidate } from '../candidates';
import { DIGITS } from '../digits';
import { COLUMNS, ROWS, type House } from '../houses';
import type { Step, Technique, TechniqueId } from './step';
import { combinations } from './subsets';

/**
 * Two rows whose notes for a digit lie in only the same two columns. The digit fills one of
 * those columns in each row, so no other cell of either column can hold it. Rows and columns
 * can swap places.
 */
export const xWing: Technique = fish('xWing', 2);

/** An X-Wing across three rows and three columns. */
export const swordfish: Technique = fish('swordfish', 3);

function fish(technique: TechniqueId, size: number): Technique {
    return ({ candidates }) => {
        for (const digit of DIGITS) {
            for (const [bases, covers] of [
                [ROWS, COLUMNS],
                [COLUMNS, ROWS],
            ]) {
                const cellsIn = (line: House) =>
                    line.cells.filter((cell) => hasCandidate(candidates[cell], digit));
                const lines = bases.filter((line) => {
                    const count = cellsIn(line).length;
                    return count >= 2 && count <= size;
                });
                for (const group of combinations(lines, size)) {
                    const cells = group.flatMap(cellsIn).sort((a, b) => a - b);
                    const coverLines = covers.filter((cover) =>
                        cells.some((cell) => cover.cells.includes(cell))
                    );
                    if (coverLines.length !== size) continue;
                    const eliminations = coverLines.flatMap((cover) =>
                        cover.cells
                            .filter(
                                (cell) =>
                                    !group.some((base) => base.cells.includes(cell)) &&
                                    hasCandidate(candidates[cell], digit)
                            )
                            .map((cell) => ({ cell, digit }))
                    );
                    if (eliminations.length === 0) continue;
                    return step(technique, cells, [...group, ...coverLines], eliminations);
                }
            }
        }
        return null;
    };
}

function step(
    technique: TechniqueId,
    cells: readonly CellIndex[],
    houses: readonly House[],
    eliminations: Step['eliminations']
): Step {
    const [{ digit }] = eliminations;
    return {
        technique,
        placements: [],
        eliminations,
        evidence: { cells, houses, candidates: cells.map((cell) => ({ cell, digit })) },
    };
}
