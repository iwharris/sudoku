import type { CellIndex } from '@sudoku/core';

export type Direction = 'up' | 'down' | 'left' | 'right';

/** The neighbouring cell, or the same cell at the edge of the board. */
export function neighbour(cell: CellIndex, direction: Direction): CellIndex {
    const column = cell % 9;
    switch (direction) {
        case 'up':
            return cell >= 9 ? cell - 9 : cell;
        case 'down':
            return cell < 72 ? cell + 9 : cell;
        case 'left':
            return column > 0 ? cell - 1 : cell;
        case 'right':
            return column < 8 ? cell + 1 : cell;
    }
}
