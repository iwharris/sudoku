import { expect, it } from '@jest/globals';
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
