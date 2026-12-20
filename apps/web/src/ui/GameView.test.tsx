import { beforeEach, describe, expect, it } from '@jest/globals';
import { createSession, parseValues } from '@sudoku/core';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getCell, getDigitKey } from '../../test/board';
import { GameView } from './GameView';

// Row 1 is 5 3 _ _ 7 _ _ _ _, and the solution starts 5 3 4.
const PUZZLE = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';

const session = () => createSession(parseValues(PUZZLE));

beforeEach(() => {
    render(<GameView session={session()} />);
});

describe('board', () => {
    it('is a grid of 9 rows with 9 labelled cells each', () => {
        const rows = within(screen.getByRole('grid', { name: 'Sudoku board' })).getAllByRole('row');

        expect(rows).toHaveLength(9);
        for (const row of rows) expect(within(row).getAllByRole('gridcell')).toHaveLength(9);
        expect(getCell(1, 1)).toHaveAccessibleName('Row 1, column 1: 5');
        expect(getCell(9, 1)).toHaveAccessibleName('Row 9, column 1: empty');
    });

    it('marks givens as read-only', () => {
        expect(getCell(1, 1)).toHaveAttribute('aria-readonly', 'true');
        expect(getCell(1, 3)).toHaveAttribute('aria-readonly', 'false');
    });

    it('is a single tab stop', async () => {
        const user = userEvent.setup();

        await user.tab();
        expect(getCell(1, 1)).toHaveFocus();
        expect(getCell(1, 1)).toHaveAttribute('aria-selected', 'true');

        await user.tab();
        expect(screen.getByRole('button', { name: 'Erase' })).toHaveFocus();
    });
});

describe('touch', () => {
    it('enters a digit in the selected cell', async () => {
        const user = userEvent.setup();

        await user.click(getCell(1, 3));
        await user.click(getDigitKey(4));

        expect(getCell(1, 3)).toHaveTextContent('4');
    });

    it('erases a digit', async () => {
        const user = userEvent.setup();

        await user.click(getCell(1, 3));
        await user.click(getDigitKey(4));
        await user.click(screen.getByRole('button', { name: 'Erase' }));

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
    });

    it('does not change givens', async () => {
        const user = userEvent.setup();

        await user.click(getCell(1, 1));
        await user.click(getDigitKey(4));
        await user.click(screen.getByRole('button', { name: 'Erase' }));

        expect(getCell(1, 1)).toHaveTextContent('5');
    });

    it('does nothing when no cell is selected', async () => {
        const user = userEvent.setup();

        await user.click(getDigitKey(4));
        await user.click(screen.getByRole('button', { name: 'Erase' }));

        expect(screen.queryAllByRole('gridcell', { selected: true })).toHaveLength(0);
    });
});

describe('keyboard', () => {
    it('starts at the first cell, then moves with the arrows and focuses the cell', async () => {
        const user = userEvent.setup();

        await user.keyboard('{ArrowDown}');
        expect(getCell(1, 1)).toHaveFocus();

        await user.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}{ArrowLeft}{ArrowUp}{ArrowUp}');
        expect(getCell(1, 2)).toHaveFocus();
        expect(screen.getAllByRole('gridcell', { selected: true })).toEqual([getCell(1, 2)]);
    });

    it('enters and erases digits', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('4');
        expect(getCell(1, 3)).toHaveTextContent('4');
        await user.keyboard('{Backspace}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
    });

    it('still works after using the digit pad', async () => {
        const user = userEvent.setup();

        await user.click(getCell(1, 3));
        await user.click(getDigitKey(1));
        await user.keyboard('{ArrowRight}2');

        expect(getCell(1, 4)).toHaveTextContent('2');
    });

    it('leaves browser shortcuts and other keys alone', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('{Control>}4{/Control}{Meta>}4{/Meta}{Alt>}4{/Alt}0x');

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
    });
});

describe('conflicts', () => {
    it('marks every cell in a conflict until it is fixed', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('5');
        expect(getCell(1, 1)).toHaveAttribute('aria-invalid', 'true');
        expect(getCell(1, 3)).toHaveAttribute('aria-invalid', 'true');
        expect(getCell(1, 2)).toHaveAttribute('aria-invalid', 'false');

        await user.keyboard('4');
        expect(getCell(1, 1)).toHaveAttribute('aria-invalid', 'false');
    });

    it('does not mark a wrong digit that breaks no rule', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.keyboard('1');

        expect(getCell(1, 3)).toHaveAttribute('aria-invalid', 'false');
    });
});
