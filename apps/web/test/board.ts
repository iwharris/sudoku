import { screen } from '@testing-library/react';

/** Finds a cell by its 1-based row and column. */
export function getCell(row: number, column: number): HTMLElement {
    return screen.getByRole('gridcell', { name: new RegExp(`^Row ${row}, column ${column}:`) });
}

export function getDigitKey(digit: number): HTMLElement {
    return screen.getByRole('button', { name: String(digit) });
}
