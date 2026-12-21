import type { Values } from '../src/board';
import { DIGITS, type Digit } from '../src/digits';
import { gradePuzzle, type Difficulty } from '../src/grade';
import { BOXES, CELL_COUNT, CELLS } from '../src/houses';
import { hasUniqueSolution, solve } from '../src/solver';

type Random = () => number;

/** How many clues to stop at, as an inclusive range. Zero means dig as far as possible. */
const CLUE_TARGETS: Record<Difficulty, readonly [min: number, max: number]> = {
    easy: [36, 40],
    medium: [27, 32],
    hard: [0, 0],
    advanced: [0, 0],
};

/** Generates a puzzle with one solution that `gradePuzzle` puts at the given difficulty. */
export function generatePuzzle(difficulty: Difficulty, random: Random): Values {
    const [min, max] = CLUE_TARGETS[difficulty];
    for (;;) {
        const clues = min + Math.floor(random() * (max - min + 1));
        const puzzle = dig(randomSolution(random), clues, random);
        if (gradePuzzle(puzzle) === difficulty) return puzzle;
    }
}

/** The three boxes on the diagonal share no house, so any digits in them can be completed. */
export function randomSolution(random: Random): Values {
    const values: (Digit | 0)[] = new Array(CELL_COUNT).fill(0);
    for (const box of [BOXES[0], BOXES[4], BOXES[8]]) {
        const digits = shuffle(DIGITS, random);
        box.cells.forEach((cell, i) => (values[cell] = digits[i]));
    }
    return solve(values)!;
}

/**
 * Removes clues in pairs that mirror each other through the centre, as long as the solution
 * stays unique and at least `minClues` remain.
 */
function dig(solution: Values, minClues: number, random: Random): Values {
    const values = [...solution];
    let clues = CELL_COUNT;
    const half = CELLS.filter((cell) => cell <= mirror(cell));
    for (const cell of shuffle(half, random)) {
        const pair = cell === mirror(cell) ? [cell] : [cell, mirror(cell)];
        if (clues - pair.length < minClues) continue;
        for (const member of pair) values[member] = 0;
        if (hasUniqueSolution(values)) clues -= pair.length;
        else for (const member of pair) values[member] = solution[member];
    }
    return values;
}

function mirror(cell: number): number {
    return CELL_COUNT - 1 - cell;
}

function shuffle<T>(items: readonly T[], random: Random): T[] {
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}
