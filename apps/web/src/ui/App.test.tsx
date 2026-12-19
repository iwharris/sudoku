import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { App } from './App';

it('shows a puzzle', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Sudoku' })).toBeInTheDocument();
    expect(screen.getAllByRole('gridcell')).toHaveLength(81);
});
