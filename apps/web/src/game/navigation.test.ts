import { expect, it } from '@jest/globals';
import { neighbour, type Direction } from './navigation';

it.each<[Direction, number, number]>([
    ['up', 40, 31],
    ['down', 40, 49],
    ['left', 40, 39],
    ['right', 40, 41],
])('moves %s from %i to %i', (direction, from, to) => {
    expect(neighbour(from, direction)).toBe(to);
});

it.each<[Direction, number]>([
    ['up', 4],
    ['down', 76],
    ['left', 36],
    ['right', 44],
])('does not move %s off the board from %i', (direction, cell) => {
    expect(neighbour(cell, direction)).toBe(cell);
});
