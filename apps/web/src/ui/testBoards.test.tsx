import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { PUZZLES } from '@sudoku/core/puzzles';
import { getCell } from '../../test/board';
import { memoryStorage } from '../../test/memoryStorage';
import { App } from './App';

// Row 1 is 5 3 _ _ 7 _ _ _ _, and the solution starts 5 3 4.
const PUZZLE = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const PLACED = `53+4${PUZZLE.slice(3)}`;
const SOLVED = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

const button = (name: string) => screen.getByRole('button', { name });
const shownValues = () =>
    screen
        .getAllByRole('gridcell')
        .map((cell) => cell.textContent || '.')
        .join('');

function openAt(hash: string, entries = new Map<string, string>()) {
    window.history.replaceState(null, '', `/${hash}`);
    return render(<App storage={memoryStorage(entries)} random={() => 0} />);
}

async function openLoader(user: UserEvent) {
    const newGame = screen.queryByRole('button', { name: 'New game' });
    if (newGame) await user.click(newGame);
    await user.click(await screen.findByRole('button', { name: 'Load a test board' }));
    return screen.getByRole('dialog', { name: 'Load a test board' });
}

async function load(user: UserEvent, text: string) {
    const dialog = await openLoader(user);
    await user.click(within(dialog).getByRole('textbox'));
    await user.paste(text);
    await user.click(button('Load'));
}

const reset = () => window.history.replaceState(null, '', '/');
beforeEach(reset);
afterEach(reset);

describe('a board in the address', () => {
    it('opens with its placed digits and notes', async () => {
        openAt(`#board=${PLACED}:214,914`);

        expect(await screen.findByText('Test board')).toBeInTheDocument();
        expect(getCell(1, 1)).toHaveAttribute('aria-readonly', 'true');
        expect(getCell(1, 3)).toHaveAccessibleName('Row 1, column 3: 4');
        expect(getCell(1, 3)).toHaveAttribute('aria-readonly', 'false');
        // 2 is removed. 6 is the only other digit that fits.
        expect(getCell(1, 4)).toHaveAccessibleName('Row 1, column 4: empty, notes 6');
    });

    it('can be encoded', async () => {
        openAt(`#board=${encodeURIComponent(`${PLACED}:214 914`)}`);

        expect(await screen.findByText('Test board')).toBeInTheDocument();
    });

    it('can break the rules', async () => {
        openAt(`#board=55${'.'.repeat(79)}`);

        await screen.findByText('Test board');
        expect(getCell(1, 2)).toHaveAttribute('aria-invalid', 'true');
    });

    it('follows the address when it changes without a reload', async () => {
        openAt(`#board=${PUZZLE}`);
        await screen.findByText('Test board');

        window.history.replaceState(null, '', `/#board=${PLACED}`);
        act(() => void window.dispatchEvent(new Event('hashchange')));
        expect(getCell(1, 3)).toHaveTextContent('4');

        window.history.replaceState(null, '', '/');
        act(() => void window.dispatchEvent(new Event('hashchange')));
        expect(screen.getByText('Choose a difficulty to start.')).toBeInTheDocument();
    });

    it.each([
        ['is cut short', `#board=${PUZZLE.slice(1)}`, 'Expected 81 cells, got 80'],
        ['has a stray %', `#board=%${PUZZLE.slice(1)}`, 'Unexpected character "%"'],
    ])('says what is wrong when it %s', async (_, hash, message) => {
        const user = userEvent.setup();
        openAt(hash);

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(screen.getByRole('textbox')).toHaveValue(hash.slice('#board='.length));

        await user.click(button('Cancel'));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(window.location.hash).toBe('');
    });

    it('offers no new game once solved', async () => {
        openAt(`#board=${SOLVED}`);

        const dialog = await screen.findByRole('dialog', { name: 'Solved' });
        expect(within(dialog).queryByRole('group')).not.toBeInTheDocument();
    });
});

describe('loading a board from the start screen and New game', () => {
    it('shows the board and puts it in the address', async () => {
        const user = userEvent.setup();
        openAt('');

        await load(user, `${PLACED}:`);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(shownValues().startsWith('534')).toBe(true);
        expect(decodeURIComponent(window.location.hash)).toBe(`#board=${PLACED}:`);
    });

    it('starts over when the same board is loaded again', async () => {
        const user = userEvent.setup();
        openAt(`#board=${PUZZLE}`);
        await screen.findByText('Test board');
        await user.click(getCell(1, 3));
        await user.keyboard('4');
        expect(getCell(1, 3)).toHaveTextContent('4');

        await user.click(button('Close'));
        await load(user, PUZZLE);

        expect(shownValues()).toBe(PUZZLE);
        expect(button('Undo')).toBeDisabled();
    });

    it('keeps the dialog open, with the reason, when the text is not a board', async () => {
        const user = userEvent.setup();
        openAt('');

        await load(user, '123');

        expect(screen.getByRole('alert')).toHaveTextContent('Expected 81 cells, got 3');
        expect(screen.getByRole('textbox')).toHaveValue('123');
        expect(window.location.hash).toBe('');
    });

    it('leaves the board alone while typing in the dialog', async () => {
        const user = userEvent.setup();
        openAt('');
        await user.click(await screen.findByRole('button', { name: 'Easy' }));
        const initial = shownValues();
        await user.click(getCell(1, 2));

        await user.type(within(await openLoader(user)).getByRole('textbox'), '4');
        expect(screen.getByRole('textbox')).toHaveValue('4');
        await user.click(button('Cancel'));

        expect(shownValues()).toBe(initial);
    });
});

describe("the player's own game", () => {
    it('is neither changed nor replaced by a test board', async () => {
        const user = userEvent.setup();
        const entries = new Map<string, string>();
        openAt('', entries);
        await user.click(await screen.findByRole('button', { name: 'Easy' }));
        await waitFor(() => expect(entries.has('sudoku.game')).toBe(true));
        const saved = entries.get('sudoku.game');

        await load(user, PUZZLE);
        await user.click(getCell(1, 3));
        await user.keyboard('4');
        expect(entries.get('sudoku.game')).toBe(saved);

        await user.click(button('Close'));
        expect(screen.getByText('Easy')).toBeInTheDocument();
        expect(shownValues()).toBe(PUZZLES.easy[0]);
        expect(window.location.hash).toBe('');
    });

    it('is still there after opening a link', async () => {
        const user = userEvent.setup();
        const entries = new Map<string, string>();
        const visit = openAt('', entries);
        await user.click(await screen.findByRole('button', { name: 'Easy' }));
        await waitFor(() => expect(entries.has('sudoku.game')).toBe(true));
        visit.unmount();

        openAt(`#board=${PUZZLE}`, entries);
        await screen.findByText('Test board');
        await user.click(button('Close'));

        expect(shownValues()).toBe(PUZZLES.easy[0]);
    });
});
