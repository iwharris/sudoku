import { expect, it, jest } from '@jest/globals';
import { HOUSES_OF, type TechniqueId } from '@sudoku/core';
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

it('doesn’t claim a single when notes had to be ruled out first', () => {
    const placement = { cell: 2, digit: 4 } as const;
    const evidence = { cells: [2], houses: HOUSES_OF[2], candidates: [placement] };
    const step = {
        technique: 'hiddenSingle',
        placements: [placement],
        eliminations: [],
        evidence,
    } as const;
    const via = {
        technique: 'claiming',
        placements: [],
        eliminations: [{ cell: 3, digit: 4 }],
        evidence: { cells: [5, 6], houses: [], candidates: [] },
    } as const;

    render(<HintMessage hint={{ hint: { type: 'step', step, via }, cell: 2, explained: true }} />);

    expect(screen.getByRole('status', { name: 'Hint' })).toHaveTextContent(
        'It’s 4. Some notes have to be ruled out first, which hints can’t explain yet.'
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
