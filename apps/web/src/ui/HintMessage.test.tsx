import { expect, it, jest } from '@jest/globals';
import {
    applyMove,
    BOXES,
    getHint,
    parseBoard,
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

const colouring = (eliminated: readonly number[]): Step => ({
    technique: 'simpleColouring',
    placements: [],
    eliminations: eliminated.map((cell) => ({ cell, digit: 5 })),
    evidence: {
        cells: [0, 4, 21, 27, 30],
        houses: [ROWS[0], ROWS[3], COLUMNS[0], COLUMNS[3]],
        candidates: [0, 4, 21, 27, 30].map((cell) => ({ cell, digit: 5 })),
        colours: [
            [0, 30],
            [4, 21, 27],
        ],
    },
});

const CHAIN =
    'Simple colouring: following the 5s that have only two places in a house, the cells split into two sets, and one of them holds every 5.';

it.each<[string, Step, string]>([
    [
        'X-Wing',
        removal('xWing', [ROWS[1], ROWS[6], COLUMNS[2], COLUMNS[7]], [11, 16, 56, 61], [4]),
        'X-Wing: the 4s in rows 2 and 7 are all in columns 3 and 8, so no other cell of those columns can be 4.',
    ],
    [
        'Swordfish',
        removal(
            'swordfish',
            [COLUMNS[0], COLUMNS[4], COLUMNS[8], ROWS[1], ROWS[5], ROWS[7]],
            [9, 13, 49, 53, 63, 71],
            [6]
        ),
        'Swordfish: the 6s in columns 1, 5 and 9 are all in rows 2, 6 and 8, so no other cell of those rows can be 6.',
    ],
    [
        'XY-Wing',
        {
            technique: 'xyWing',
            placements: [],
            eliminations: [{ cell: 1, digit: 3 }],
            evidence: {
                cells: [0, 3, 18],
                houses: [],
                candidates: [
                    { cell: 0, digit: 1 },
                    { cell: 0, digit: 2 },
                    { cell: 3, digit: 1 },
                    { cell: 3, digit: 3 },
                    { cell: 18, digit: 2 },
                    { cell: 18, digit: 3 },
                ],
            },
        },
        'XY-Wing: row 1, column 1 is 1 or 2, so row 1, column 4 or row 3, column 1 is 3, and no cell that sees both of them can be 3.',
    ],
    [
        'simple colouring trap',
        colouring([37, 38]),
        `${CHAIN} So no cell that sees both sets can be 5.`,
    ],
    [
        'simple colouring wrap',
        colouring([4, 21, 27]),
        `${CHAIN} One set would put two 5s in the top-middle box, so none of its cells can be 5.`,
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

it('explains a real board where simple colouring frees the cell', () => {
    const board = applyMove(
        parseBoard(
            '.3.9.187.8.2.3....9.78......9..5.3847.8...9513..198267.8.6721......8.7.6673419528'
        ),
        { type: 'fillCandidates' }
    );
    const hint = getHint(board)!;
    const cell = hint.type === 'step' ? hint.step.placements[0].cell : 0;

    render(<HintMessage hint={{ hint, cell, explained: true }} />);

    expect(screen.getByRole('status', { name: 'Hint' })).toHaveTextContent(
        /^Simple colouring: following the \ds .* That leaves \d for this cell\.$/
    );
});
