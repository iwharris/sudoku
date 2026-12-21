import { createBoard, type Values } from './board';
import { solveSteps } from './steps';
import { TECHNIQUE_LEVELS, type TechniqueLevel } from './techniques/levels';

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'advanced'] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

const EASY_MIN_CLUES = 34;

/**
 * Grades a puzzle that has one solution. Easy and medium need only singles and differ by clue
 * count, hard needs a moderate technique, and advanced an advanced one. A puzzle that needs more
 * than the known techniques gets no grade, so hints never have to give a digit from the solution.
 */
export function gradePuzzle(givens: Values): Difficulty | null {
    const levels = new Set<TechniqueLevel>();
    for (const { technique } of solveSteps(createBoard(givens))) {
        if (technique === 'fallback') return null;
        levels.add(TECHNIQUE_LEVELS[technique]);
    }
    if (levels.has('advanced')) return 'advanced';
    if (levels.has('moderate')) return 'hard';
    return givens.filter((value) => value !== 0).length >= EASY_MIN_CLUES ? 'easy' : 'medium';
}
