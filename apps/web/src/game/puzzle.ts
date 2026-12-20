import type { Difficulty } from '@sudoku/core';
import { PUZZLES } from '@sudoku/core/puzzles';

/** Picks a random puzzle, never the one given as `current`. */
export function pickPuzzle(
    difficulty: Difficulty,
    random: () => number,
    current: string | null
): string {
    const choices = PUZZLES[difficulty].filter((puzzle) => puzzle !== current);
    return choices[Math.floor(random() * choices.length)];
}
