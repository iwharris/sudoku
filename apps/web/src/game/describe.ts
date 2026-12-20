import type { CellIndex, House } from '@sudoku/core';

const BOX_NAMES = [
    'top-left',
    'top-middle',
    'top-right',
    'middle-left',
    'centre',
    'middle-right',
    'bottom-left',
    'bottom-middle',
    'bottom-right',
];

export function describeCell(cell: CellIndex): string {
    return `row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}`;
}

/** Boxes go by where they are, since nobody numbers them by eye. */
export function describeHouse({ type, index }: House): string {
    return type === 'box' ? `the ${BOX_NAMES[index]} box` : `${type} ${index + 1}`;
}

/** `1, 2 and 3`, or `1, 2 or 3`. */
export function listDigits(digits: readonly number[], conjunction: 'and' | 'or' = 'and'): string {
    if (digits.length < 2) return digits.join('');
    return `${digits.slice(0, -1).join(', ')} ${conjunction} ${digits[digits.length - 1]}`;
}
