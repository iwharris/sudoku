import { describe, expect, it } from '@jest/globals';
import { formatValues } from '../src/format';
import { DIFFICULTIES, gradePuzzle } from '../src/grade';
import { isSolved } from '../src/rules';
import { hasUniqueSolution } from '../src/solver';
import { seededRandom } from '../src/testing/random';
import { generatePuzzle, randomSolution } from './generator';

describe('randomSolution', () => {
    it('makes a different finished board for each seed', () => {
        const a = randomSolution(seededRandom(1));
        const b = randomSolution(seededRandom(2));

        expect(isSolved(a)).toBe(true);
        expect(isSolved(b)).toBe(true);
        expect(a).not.toEqual(b);
    });
});

describe.each(DIFFICULTIES)('generatePuzzle(%s)', (difficulty) => {
    const puzzle = generatePuzzle(difficulty, seededRandom(3));

    it('has one solution and the requested grade', () => {
        expect(hasUniqueSolution(puzzle)).toBe(true);
        expect(gradePuzzle(puzzle)).toBe(difficulty);
    });

    it('places clues symmetrically', () => {
        const filled = puzzle.map((value) => value !== 0);

        expect(filled).toEqual([...filled].reverse());
    });

    it('gives the same puzzle for the same seed', () => {
        expect(formatValues(generatePuzzle(difficulty, seededRandom(3)))).toBe(
            formatValues(puzzle)
        );
    });
});
