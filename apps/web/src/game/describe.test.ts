import { describe, expect, it } from '@jest/globals';
import { BOXES, COLUMNS, ROWS } from '@sudoku/core';
import { describeCell, describeHouse, listDigits } from './describe';

describe('describeCell', () => {
    it('counts rows and columns from 1', () => {
        expect(describeCell(0)).toBe('row 1, column 1');
        expect(describeCell(80)).toBe('row 9, column 9');
    });
});

describe('describeHouse', () => {
    it('numbers rows and columns, and names boxes by where they are', () => {
        expect(describeHouse(ROWS[2])).toBe('row 3');
        expect(describeHouse(COLUMNS[8])).toBe('column 9');
        expect(BOXES.map(describeHouse)).toEqual([
            'the top-left box',
            'the top-middle box',
            'the top-right box',
            'the middle-left box',
            'the centre box',
            'the middle-right box',
            'the bottom-left box',
            'the bottom-middle box',
            'the bottom-right box',
        ]);
    });
});

describe('listDigits', () => {
    it.each([
        [[], ''],
        [[4], '4'],
        [[4, 5], '4 and 5'],
        [[1, 2, 3], '1, 2 and 3'],
    ])('lists %j as "%s"', (digits, text) => {
        expect(listDigits(digits)).toBe(text);
    });
});
