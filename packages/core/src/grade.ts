import { createBoard, type Values } from './board';
import { solveSteps } from './steps';
import { TECHNIQUE_LEVELS } from './techniques/levels';

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

const EASY_MIN_CLUES = 34;

/**
 * Grades a puzzle that has one solution. Easy and medium need only singles and differ by clue
 * count, and hard needs a moderate technique. A puzzle that needs more than the known techniques
 * gets no grade, so hints never have to give a digit from the solution. Nor, until Advanced is a
 * difficulty, does one that needs an advanced technique.
 */
export function gradePuzzle(givens: Values): Difficulty | null {
    let moderate = false;
    for (const { technique } of solveSteps(createBoard(givens))) {
        if (technique === 'fallback' || TECHNIQUE_LEVELS[technique] === 'advanced') return null;
        if (TECHNIQUE_LEVELS[technique] === 'moderate') moderate = true;
    }
    if (moderate) return 'hard';
    return givens.filter((value) => value !== 0).length >= EASY_MIN_CLUES ? 'easy' : 'medium';
}
