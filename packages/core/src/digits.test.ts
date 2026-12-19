import { describe, expect, it } from '@jest/globals';
import { DIGITS, isDigit } from './digits';

describe('isDigit', () => {
    it('accepts 1 to 9', () => {
        expect(DIGITS.every(isDigit)).toBe(true);
    });

    it.each([0, 10, -1, 1.5, NaN, '1', null, undefined])('rejects %p', (value) => {
        expect(isDigit(value)).toBe(false);
    });
});
