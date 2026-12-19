import { expect, it } from '@jest/globals';
import { PUZZLES } from '@sudoku/core/puzzles';
import { pickPuzzle } from './puzzle';

it('picks from the whole set for a difficulty', () => {
    expect(pickPuzzle('hard', () => 0, null)).toBe(PUZZLES.hard[0]);
    expect(pickPuzzle('hard', () => 0.9999, null)).toBe(PUZZLES.hard.at(-1));
});

it('never repeats the current puzzle', () => {
    expect(pickPuzzle('easy', () => 0, PUZZLES.easy[0])).toBe(PUZZLES.easy[1]);
});
