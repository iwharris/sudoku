import { expect, it } from '@jest/globals';
import { parseValues } from './format';
import { gradePuzzle } from './grade';
import { PUZZLES } from './puzzles';
import { NEEDS_ADVANCED, NEEDS_FALLBACK, PUZZLE, SOLUTION } from './testing/fixtures';

function addClues(puzzle: string, total: number) {
    const cells = [...puzzle];
    for (let cell = 0; cells.filter((char) => char !== '.').length < total; cell++) {
        cells[cell] = SOLUTION[cell];
    }
    return parseValues(cells.join(''));
}

it('splits singles-only puzzles into easy and medium at 34 clues', () => {
    expect(gradePuzzle(addClues(PUZZLE, 33))).toBe('medium');
    expect(gradePuzzle(addClues(PUZZLE, 34))).toBe('easy');
});

it('grades a puzzle that needs a moderate technique as hard', () => {
    expect(gradePuzzle(parseValues(PUZZLES.hard[0]))).toBe('hard');
});

it('gives no grade to a puzzle that needs more than the known techniques', () => {
    expect(gradePuzzle(parseValues(NEEDS_FALLBACK))).toBeNull();
});

it('grades a puzzle that needs an advanced technique as advanced', () => {
    expect(gradePuzzle(parseValues(NEEDS_ADVANCED))).toBe('advanced');
});
