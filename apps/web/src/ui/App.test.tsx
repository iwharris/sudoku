import { expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { App } from './App';

it('renders the placeholder page', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Sudoku' })).toBeInTheDocument();
});
