import { createBoard, type Values } from './board';
import { solveSteps } from './steps';

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

const EASY_MIN_CLUES = 34;

/**
 * Grades a puzzle that has one solution. This is coarse while singles are the only techniques:
 * easy and medium both need nothing else and differ by clue count, and hard is everything else.
 */
export function gradePuzzle(givens: Values): Difficulty {
    for (const step of solveSteps(createBoard(givens))) {
        if (step.technique === 'fallback') return 'hard';
    }
    return givens.filter((value) => value !== 0).length >= EASY_MIN_CLUES ? 'easy' : 'medium';
}
