import type { CellIndex } from './board';

export type HouseType = 'row' | 'column' | 'box';

export interface House {
    readonly type: HouseType;
    /** Position among houses of the same type, 0 to 8. Boxes count left to right, then down. */
    readonly index: number;
    readonly cells: readonly CellIndex[];
}

export const CELL_COUNT = 81;

export const CELLS: readonly CellIndex[] = Array.from({ length: CELL_COUNT }, (_, cell) => cell);

function buildHouses(type: HouseType, indexOf: (row: number, column: number) => number): House[] {
    const cells: CellIndex[][] = Array.from({ length: 9 }, () => []);
    for (const cell of CELLS) {
        cells[indexOf(Math.floor(cell / 9), cell % 9)].push(cell);
    }
    return cells.map((members, index) => ({ type, index, cells: members }));
}

export const ROWS: readonly House[] = buildHouses('row', (row) => row);
export const COLUMNS: readonly House[] = buildHouses('column', (_, column) => column);
export const BOXES: readonly House[] = buildHouses(
    'box',
    (row, column) => Math.floor(row / 3) * 3 + Math.floor(column / 3)
);
export const HOUSES: readonly House[] = [...ROWS, ...COLUMNS, ...BOXES];

/** The row, column and box that contain each cell, in that order. */
export const HOUSES_OF: readonly (readonly House[])[] = CELLS.map((cell) =>
    HOUSES.filter((house) => house.cells.includes(cell))
);

/** The 20 other cells that share a house with each cell, in ascending order. */
export const PEERS: readonly (readonly CellIndex[])[] = CELLS.map((cell) =>
    CELLS.filter(
        (other) => other !== cell && HOUSES_OF[cell].some((house) => house.cells.includes(other))
    )
);
