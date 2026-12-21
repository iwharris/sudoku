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

/** `rows 2 and 7`, for lines of one type. */
export function describeLines(lines: readonly House[]): string {
    return `${lines[0].type}s ${listDigits(lines.map(({ index }) => index + 1))}`;
}

/** `1, 2 and 3`, or `1, 2 or 3`. */
export function listDigits(digits: readonly number[], conjunction: 'and' | 'or' = 'and'): string {
    if (digits.length < 2) return digits.join('');
    return `${digits.slice(0, -1).join(', ')} ${conjunction} ${digits[digits.length - 1]}`;
}
