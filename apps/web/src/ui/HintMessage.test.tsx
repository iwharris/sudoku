import { expect, it, jest } from '@jest/globals';
import {
    BOXES,
    COLUMNS,
    HOUSES_OF,
    ROWS,
    type Digit,
    type House,
    type Step,
    type TechniqueId,
} from '@sudoku/core';
import { render, screen } from '@testing-library/react';
import { HintMessage } from './HintMessage';

it.each<[TechniqueId, string]>([
    ['hiddenSingle', 'Hidden single: 4. It fits nowhere else in this row.'],
    ['nakedSingle', 'Naked single: 4. No other digit fits in this cell.'],
    ['fallback', 'It’s 4, from the solution.'],
])('explains a %s', (technique, text) => {
    const placement = { cell: 2, digit: 4 } as const;
    const evidence = { cells: [2], houses: HOUSES_OF[2], candidates: [placement] };
    const step = { technique, placements: [placement], eliminations: [], evidence };

    render(<HintMessage hint={{ hint: { type: 'step', step }, cell: 2, explained: true }} />);

    expect(screen.getByRole('status', { name: 'Hint' })).toHaveTextContent(text);
});

const single = {
    technique: 'hiddenSingle',
    placements: [{ cell: 2, digit: 4 }],
    eliminations: [],
    evidence: { cells: [2], houses: [ROWS[0]], candidates: [{ cell: 2, digit: 4 }] },
} as const;

const removal = (
    technique: TechniqueId,
    houses: readonly House[],
    cells: readonly number[],
    digits: readonly Digit[]
): Step => ({
    technique,
    placements: [],
    eliminations: [{ cell: 80, digit: digits[0] }],
    evidence: {
        cells,
        houses,
        candidates: cells.flatMap((cell) => digits.map((digit) => ({ cell, digit }))),
    },
});

it.each<[string, Step, string]>([
    [
        'pointing',
        removal('pointing', [BOXES[0], ROWS[0]], [0, 1], [5]),
        'Pointing: the 5s in the top-left box are all in row 1, so no other cell of row 1 can be 5.',
    ],
    [
        'claiming',
        removal('claiming', [ROWS[5], BOXES[3]], [45, 46], [2]),
        'Claiming: the 2s in row 6 are all in the middle-left box, so no other cell of that box can be 2.',
    ],
    [
        'naked pair',
        removal('nakedPair', [ROWS[1]], [9, 13], [3, 8]),
        'Naked pair: two cells of row 2 hold only 3 and 8 between them, so no other cell of row 2 can be 3 or 8.',
    ],
    [
        'naked triple',
        removal('nakedTriple', [BOXES[4]], [30, 31, 40], [1, 2, 3]),
        'Naked triple: three cells of the centre box hold only 1, 2 and 3 between them, so no other cell of the centre box can be 1, 2 or 3.',
    ],
    [
        'hidden pair',
        removal('hiddenPair', [COLUMNS[2]], [2, 11], [3, 8]),
        'Hidden pair: in column 3, 3 and 8 fit in only two cells, so those cells can’t hold any other digit.',
    ],
    [
        'hidden triple',
        removal('hiddenTriple', [ROWS[0]], [0, 4, 8], [1, 2, 3]),
        'Hidden triple: in row 1, 1, 2 and 3 fit in only three cells, so those cells can’t hold any other digit.',
    ],
])('names the %s that freed the cell', (_, via, reason) => {
    render(
        <HintMessage
            hint={{ hint: { type: 'step', step: single, via }, cell: 2, explained: true }}
        />
    );

    expect(screen.getByRole('status', { name: 'Hint' })).toHaveTextContent(
        `${reason} That leaves 4 for this cell.`
    );
});

it('refuses a hint that places no digit', () => {
    const step = {
        technique: 'claiming',
        placements: [],
        eliminations: [{ cell: 3, digit: 4 }],
        evidence: { cells: [5, 6], houses: [], candidates: [] },
    } as const;
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
        render(<HintMessage hint={{ hint: { type: 'step', step }, cell: 2, explained: true }} />)
    ).toThrow('A hint is always a placement, never a claiming');
    quiet.mockRestore();
});

it('refuses a removal that places a digit', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});

    expect(() =>
        render(
            <HintMessage
                hint={{
                    hint: { type: 'step', step: single, via: single },
                    cell: 2,
                    explained: true,
                }}
            />
        )
    ).toThrow('A hiddenSingle places a digit, so it never frees a cell');
    quiet.mockRestore();
});

it.each<[TechniqueId, string]>([
    ['xWing', 'X-Wing'],
    ['swordfish', 'Swordfish'],
    ['xyWing', 'XY-Wing'],
    ['simpleColouring', 'Simple colouring'],
])('names a %s that freed the cell, without crashing', (technique, name) => {
    const via: Step = {
        technique,
        placements: [],
        eliminations: [{ cell: 2, digit: 5 }],
        evidence: { cells: [], houses: [], candidates: [] },
    };
    render(
        <HintMessage
            hint={{ hint: { type: 'step', step: single, via }, cell: 2, explained: true }}
        />
    );

    expect(screen.getByRole('status', { name: 'Hint' })).toHaveTextContent(
        `${name} rules out notes elsewhere on the board. That leaves 4 for this cell.`
    );
});
