import { beforeEach, describe, expect, it } from '@jest/globals';
import { createSession, parseValues } from '@sudoku/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getCell, getDigitKey } from '../../test/board';
import { DEFAULT_SETTINGS } from '../game/settings';
import type { ActiveGame } from '../game/useCurrentGame';
import { GameView } from './GameView';

// Row 1 is 5 3 _ _ 7 _ _ _ _, and the solution starts 5 3 4.
const PUZZLE = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';

const game = (): ActiveGame => ({
    puzzle: PUZZLE,
    difficulty: 'medium',
    session: createSession(parseValues(PUZZLE)),
});

const view = (active: ActiveGame, autoNotes: boolean) => (
    <GameView
        game={active}
        saveFailed={false}
        onStart={() => {}}
        settings={{ ...DEFAULT_SETTINGS, autoNotes }}
        onSettingsChange={() => {}}
        onLoadBoard={() => {}}
        onOpenLessons={() => {}}
        onCloseTestBoard={() => {}}
        covered={false}
    />
);

let setAutoNotes: (on: boolean) => void;

beforeEach(() => {
    const active = game();
    const { rerender } = render(view(active, false));
    setAutoNotes = (on) => rerender(view(active, on));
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
        expect(screen.getByRole('button', { name: 'New game' })).toHaveFocus();

        await user.tab();
        expect(screen.getByRole('button', { name: 'Help' })).toHaveFocus();

        await user.tab();
        expect(screen.getByRole('button', { name: 'Settings' })).toHaveFocus();

        await user.tab();
        expect(getCell(1, 1)).toHaveFocus();
        expect(getCell(1, 1)).toHaveAttribute('aria-selected', 'true');

        await user.tab();
        expect(screen.getByRole('grid')).not.toContainElement(
            document.activeElement as HTMLElement
        );
    });
});

describe('highlights', () => {
    const highlightOf = (row: number, column: number) =>
        getCell(row, column).getAttribute('data-highlight');

    it('highlights nothing before a cell is selected', () => {
        expect(screen.getAllByRole('gridcell').filter((cell) => cell.dataset.highlight)).toEqual(
            []
        );
    });

    it("marks the selected cell's row, column and box", async () => {
        await userEvent.setup().click(getCell(1, 3));

        expect(highlightOf(1, 9)).toBe('peer');
        expect(highlightOf(9, 3)).toBe('peer');
        expect(highlightOf(3, 1)).toBe('peer');
        expect(highlightOf(4, 4)).toBeNull();
        expect(highlightOf(1, 3)).toBeNull();
        expect(
            screen.getAllByRole('gridcell').filter((cell) => cell.dataset.highlight)
        ).toHaveLength(20);
    });

    it('marks other cells with the same digit, over row, column and box', async () => {
        await userEvent.setup().click(getCell(1, 1));

        expect(highlightOf(2, 6)).toBe('match');
        expect(highlightOf(8, 9)).toBe('match');
        expect(highlightOf(1, 5)).toBe('peer');
        expect(highlightOf(1, 1)).toBeNull();
    });

    it('matches no digits from an empty cell', async () => {
        await userEvent.setup().click(getCell(1, 3));

        expect(
            screen.queryAllByRole('gridcell').filter((cell) => cell.dataset.highlight === 'match')
        ).toEqual([]);
    });

    it('matches a digit as soon as it is entered', async () => {
        const user = userEvent.setup();

        await user.click(getCell(1, 3));
        await user.click(getDigitKey(4));

        expect(highlightOf(5, 1)).toBe('match');
        expect(highlightOf(8, 4)).toBe('match');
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

describe('finished digits', () => {
    const isGhosted = (digit: number) => getDigitKey(digit).hasAttribute('data-finished');

    // The givens hold five 8s. These are the other four.
    const placeEights = async (cells: readonly (readonly [number, number])[]) => {
        const user = userEvent.setup();
        for (const [row, column] of cells) {
            await user.click(getCell(row, column));
            await user.click(getDigitKey(8));
        }
        return user;
    };
    const ALL_BUT_ONE = [
        [1, 6],
        [6, 7],
        [8, 2],
    ] as const;

    it('ghosts a key once all nine of its digit are placed, givens included', async () => {
        await placeEights(ALL_BUT_ONE);
        expect(isGhosted(8)).toBe(false);

        await placeEights([[2, 9]]);
        expect(isGhosted(8)).toBe(true);
        expect(getDigitKey(8)).toHaveAccessibleDescription('All placed');
        expect(isGhosted(5)).toBe(false);
        expect(getDigitKey(5)).not.toHaveAccessibleDescription();
    });

    it('brings the key back when one is erased, and follows undo', async () => {
        const user = await placeEights([...ALL_BUT_ONE, [2, 9]]);

        await user.click(screen.getByRole('button', { name: 'Erase' }));
        expect(isGhosted(8)).toBe(false);

        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(isGhosted(8)).toBe(true);
    });

    it('does not ghost nine that conflict', async () => {
        await placeEights([...ALL_BUT_ONE, [2, 8]]);

        expect(getCell(2, 8)).toHaveAttribute('aria-invalid', 'true');
        expect(isGhosted(8)).toBe(false);
    });

    it('can still be entered from the key', async () => {
        await placeEights([...ALL_BUT_ONE, [2, 9], [1, 3]]);

        expect(getDigitKey(8)).toBeEnabled();
        expect(getCell(1, 3)).toHaveTextContent('8');
        expect(isGhosted(8)).toBe(true);
    });
});

describe('hints', () => {
    const askForHint = () => userEvent.click(screen.getByRole('button', { name: 'Hint' }));
    const message = () => screen.getByRole('status', { name: 'Hint' });
    const hinted = () => screen.getAllByRole('gridcell').filter((cell) => cell.dataset.hint);

    it('points at a cell first, then gives the technique and digit', async () => {
        expect(message()).toBeEmptyDOMElement();

        await askForHint();
        expect(hinted()).toEqual([getCell(1, 6)]);
        expect(getCell(1, 6)).toHaveAttribute('aria-selected', 'true');
        expect(message()).toHaveTextContent('Look at row 1, column 6.');
        expect(message()).not.toHaveTextContent('8');

        await askForHint();
        expect(hinted()).toEqual([getCell(1, 6)]);
        expect(message()).toHaveTextContent('Hidden single: 8. It fits nowhere else in this box.');
        expect(getCell(1, 6)).toHaveAccessibleName('Row 1, column 6: empty');
    });

    it('stays while other cells are selected, and returns to its cell when asked again', async () => {
        await askForHint();
        await userEvent.click(getCell(9, 1));
        expect(hinted()).toEqual([getCell(1, 6)]);

        await askForHint();
        expect(getCell(1, 6)).toHaveAttribute('aria-selected', 'true');
    });

    it('ends when the board changes, and undo does not bring it back', async () => {
        await askForHint();
        await askForHint();
        await userEvent.click(getDigitKey(8));
        expect(hinted()).toEqual([]);
        expect(message()).toBeEmptyDOMElement();

        await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
        expect(hinted()).toEqual([]);

        await askForHint();
        expect(message()).toHaveTextContent('Look at row 1, column 6.');
    });

    it('reasons from the auto-filled notes when they are on', async () => {
        setAutoNotes(true);
        await userEvent.click(getCell(2, 2));
        await userEvent.keyboard('n4{ArrowRight}4');

        await askForHint();
        await askForHint();

        expect(hinted()).toEqual([getCell(1, 3)]);
        expect(message()).toHaveTextContent('Hidden single: 4.');
    });

    it('points at a wrong digit that breaks no rule', async () => {
        await userEvent.click(getCell(1, 3));
        await userEvent.click(getDigitKey(1));
        await userEvent.click(getCell(9, 1));
        await askForHint();

        expect(hinted()).toEqual([getCell(1, 3)]);
        expect(message()).toHaveTextContent('The 1 in row 1, column 3 is wrong.');

        await userEvent.click(screen.getByRole('button', { name: 'Erase' }));
        expect(message()).toBeEmptyDOMElement();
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

describe('more keyboard shortcuts', () => {
    const notes = () => screen.getByRole('button', { name: 'Notes' });
    const shortcuts = () => screen.queryByRole('dialog', { name: 'Keyboard shortcuts' });

    // user-event sends the unshifted character, so these events spell out what a layout produces.
    it.each([
        ['US', '!'],
        ['French', '1'],
    ])('toggles a note with Shift and a digit on a %s layout', async (_layout, key) => {
        await userEvent.setup().click(getCell(1, 3));
        const press = () =>
            fireEvent.keyDown(getCell(1, 3), { key, code: 'Digit1', shiftKey: true });

        press();
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1');
        expect(notes()).toHaveAttribute('aria-pressed', 'false');

        press();
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
    });

    it('still toggles a note with Shift in notes mode', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('n{Shift>}[Digit4]{/Shift}');

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 4');
        expect(notes()).toHaveAttribute('aria-pressed', 'true');
    });

    it('does not note anything with Shift when no cell is selected', async () => {
        await userEvent.setup().keyboard('{Shift>}[Digit4]{/Shift}');

        expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    });

    it('enters a digit where the number row needs Shift to type one', async () => {
        await userEvent.setup().click(getCell(1, 3));

        fireEvent.keyDown(getCell(1, 3), { key: '&', code: 'Digit1' });

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 1');
    });

    it('enters digits from the numeric keypad', async () => {
        await userEvent.setup().click(getCell(1, 3));

        fireEvent.keyDown(getCell(1, 3), { key: '4', code: 'Numpad4' });

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
    });

    it('switches notes mode with Space', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard(' 4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 4');
        await user.keyboard(' ');
        expect(notes()).toHaveAttribute('aria-pressed', 'false');
    });

    it('switches notes mode with Space after clicking the digit pad', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.click(getDigitKey(4));
        expect(getCell(1, 3)).toHaveFocus();

        await user.keyboard(' ');

        expect(notes()).toHaveAttribute('aria-pressed', 'true');
    });

    it('leaves Space to a button reached with Tab', async () => {
        const user = userEvent.setup();
        await user.tab();
        expect(screen.getByRole('button', { name: 'New game' })).toHaveFocus();

        await user.keyboard(' ');

        expect(screen.getByRole('dialog', { name: 'New game' })).toBeInTheDocument();
        expect(notes()).toHaveAttribute('aria-pressed', 'false');
    });

    it('clears the selection with Escape', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('{Escape}');
        expect(screen.queryAllByRole('gridcell', { selected: true })).toHaveLength(0);
        expect(getCell(1, 3)).not.toHaveFocus();

        await user.click(getCell(1, 3));
        expect(getCell(1, 3)).toHaveAttribute('aria-selected', 'true');
    });

    it('redoes with Ctrl+Y but leaves Cmd+Y to the browser', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.keyboard('4{Control>}z{/Control}');

        await user.keyboard('{Meta>}y{/Meta}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
        await user.keyboard('{Control>}y{/Control}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
    });

    it('lists the shortcuts with ?, and ignores the board until the list closes', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        expect(shortcuts()).not.toBeInTheDocument();

        await user.keyboard('?');
        expect(shortcuts()).toBeInTheDocument();
        await user.keyboard('4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');

        await user.click(screen.getByRole('button', { name: 'Done' }));
        expect(shortcuts()).not.toBeInTheDocument();
        await user.keyboard('4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
    });
});

describe('help', () => {
    it('opens from the ? button, and ignores the board until it closes', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.click(screen.getByRole('button', { name: 'Help' }));
        expect(screen.getByRole('dialog', { name: 'Help' })).toBeInTheDocument();
        await user.keyboard('4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');

        await user.click(screen.getByRole('button', { name: 'Done' }));
        expect(screen.queryByRole('dialog', { name: 'Help' })).not.toBeInTheDocument();
        await user.click(getCell(1, 3));
        await user.keyboard('4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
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

describe('notes', () => {
    const notes = () => screen.getByRole('button', { name: 'Notes' });

    it('toggles notes in the selected cell while notes mode is on', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.click(notes());
        expect(notes()).toHaveAttribute('aria-pressed', 'true');
        await user.click(getDigitKey(4));
        await user.click(getDigitKey(1));
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 4');

        await user.click(getDigitKey(4));
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1');

        await user.click(notes());
        await user.click(getDigitKey(4));
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
    });

    it('is switched by the N key', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('n4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 4');
        await user.keyboard('N4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
    });

    it('erases all notes in a cell as one move', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.keyboard('n124{Backspace}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');

        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2, 4');
    });
});

describe('auto-filled notes', () => {
    beforeEach(() => setAutoNotes(true));

    it("toggles with Shift and a digit, leaving the player's own notes alone", async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));

        await user.keyboard('{Shift>}[Digit4]{/Shift}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2');
        await user.keyboard('{Shift>}[Digit4]{/Shift}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2, 4');

        setAutoNotes(false);
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
    });

    it('shows the possible digits, and follows digits as they are placed and erased', async () => {
        const user = userEvent.setup();
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2, 4');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 2, 6');

        await user.click(getCell(1, 3));
        await user.keyboard('2');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 6');

        await user.keyboard('{Backspace}');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2, 4');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 2, 6');
    });

    it('keeps a digit removed by hand out until it is put back', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 4));
        await user.keyboard('n2n{ArrowLeft}2{Backspace}');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 6');

        await user.keyboard('{ArrowRight}n2');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 2, 6');
    });

    it('does not add a digit that the cell cannot hold', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.keyboard('n5');

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2, 4');
        expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    });

    it('undoes removing a digit', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.keyboard('n4');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2');

        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty, notes 1, 2, 4');
    });
});

describe('undo and redo', () => {
    const undo = () => screen.getByRole('button', { name: 'Undo' });
    const redo = () => screen.getByRole('button', { name: 'Redo' });

    it('is available only when there is something to undo or redo', async () => {
        const user = userEvent.setup();
        expect(undo()).toBeDisabled();
        expect(redo()).toBeDisabled();

        await user.click(getCell(1, 3));
        await user.click(getDigitKey(4));
        expect(undo()).toBeEnabled();

        await user.click(undo());
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
        expect(undo()).toBeDisabled();

        await user.click(redo());
        expect(getCell(1, 3)).toHaveTextContent('4');
        expect(redo()).toBeDisabled();
    });

    it('restores the notes that a digit removed', async () => {
        const user = userEvent.setup();
        await user.click(getCell(1, 4));
        await user.keyboard('n2n{ArrowLeft}2');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty');

        await user.click(undo());

        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 2');
    });

    it.each(['Control', 'Meta'])('works with %s+Z and Shift', async (modifier) => {
        const user = userEvent.setup();
        await user.click(getCell(1, 3));
        await user.keyboard('4');

        await user.keyboard(`{${modifier}>}z{/${modifier}}`);
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: empty');
        await user.keyboard(`{${modifier}>}{Shift>}Z{/Shift}{/${modifier}}`);
        expect(getCell(1, 3)).toHaveTextContent('4');
    });
});
