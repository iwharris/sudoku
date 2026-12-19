import { describe, expect, it } from '@jest/globals';
import { parseValues, solve } from '@sudoku/core';
import { PUZZLES } from '@sudoku/core/puzzles';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { getCell, getDigitKey } from '../../test/board';
import { memoryStorage } from '../../test/memoryStorage';
import type { GameStorage } from '../game/storage';
import { App } from './App';

// With random() at 0, a new game is always the first puzzle that isn't the current one.
const FIRST_EASY = PUZZLES.easy[0];

const openApp = (storage: GameStorage) => render(<App storage={storage} random={() => 0} />);
const button = (name: string) => screen.getByRole('button', { name });
const shownValues = () =>
    screen
        .getAllByRole('gridcell')
        .map((cell) => cell.textContent || '.')
        .join('');

async function startGame(user: UserEvent, storage: GameStorage, difficulty = 'Easy') {
    const app = openApp(storage);
    await user.click(await screen.findByRole('button', { name: difficulty }));
    return app;
}

/** Fills the empty cells in order, leaving the last `leave` of them. */
async function play(user: UserEvent, { leave }: { leave: number }) {
    const solution = solve(parseValues(FIRST_EASY))!;
    const empty = screen
        .getAllByRole('gridcell')
        .flatMap((cell, index) => (cell.textContent ? [] : [{ cell, digit: solution[index] }]));
    for (const { cell, digit } of empty.slice(0, empty.length - leave)) {
        await user.click(cell);
        await user.keyboard(String(digit));
    }
}

describe('starting a game', () => {
    it.each([
        ['Easy', PUZZLES.easy[0]],
        ['Medium', PUZZLES.medium[0]],
        ['Hard', PUZZLES.hard[0]],
    ])('offers %s when there is no saved game', async (difficulty, puzzle) => {
        await startGame(userEvent.setup(), memoryStorage(), difficulty);

        expect(shownValues()).toBe(puzzle);
        expect(screen.getByText(difficulty)).toBeInTheDocument();
    });

    it('replaces the current game after asking for a difficulty', async () => {
        const user = userEvent.setup();
        await startGame(user, memoryStorage());

        await user.click(button('New game'));
        const dialog = screen.getByRole('dialog', { name: 'New game' });
        await user.click(within(dialog).getByRole('button', { name: 'Easy' }));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(shownValues()).toBe(PUZZLES.easy[1]);
    });

    it.each([
        ['the button', (user: UserEvent) => user.click(button('Keep playing'))],
        [
            'Escape',
            async () => {
                const cancel = new Event('cancel', { cancelable: true });
                fireEvent(screen.getByRole('dialog'), cancel);
            },
        ],
    ])('keeps the current game when the dialog is closed with %s', async (_, close) => {
        const user = userEvent.setup();
        await startGame(user, memoryStorage());

        await user.click(button('New game'));
        await close(user);

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(shownValues()).toBe(FIRST_EASY);
    });

    it('ignores board keys while the dialog is open', async () => {
        const user = userEvent.setup();
        await startGame(user, memoryStorage());
        await user.click(getCell(1, 3));
        await user.click(button('New game'));

        await user.keyboard('1');
        await user.click(button('Keep playing'));

        expect(shownValues()).toBe(FIRST_EASY);
    });
});

describe('saving', () => {
    it('starts a puzzle, resumes it with its undo history, and finishes it', async () => {
        const user = userEvent.setup();
        const entries = new Map<string, string>();

        const firstVisit = await startGame(user, memoryStorage(entries));
        await play(user, { leave: 1 });
        const before = shownValues();
        firstVisit.unmount();

        const secondVisit = openApp(memoryStorage(entries));
        await screen.findByRole('grid');
        expect(shownValues()).toBe(before);
        expect(screen.getByText('Easy')).toBeInTheDocument();
        await user.click(button('Undo'));
        expect(shownValues()).not.toBe(before);
        await user.click(button('Redo'));

        await play(user, { leave: 0 });
        expect(screen.getByRole('dialog', { name: 'Solved' })).toBeInTheDocument();
        await waitFor(() => expect(entries.size).toBe(0));
        secondVisit.unmount();

        openApp(memoryStorage(entries));
        expect(await screen.findByText('Choose a difficulty to start.')).toBeInTheDocument();
    }, 20_000);

    it.each([
        ['is not JSON', '{'],
        ['has no session', '{"difficulty":"easy"}'],
        ['is null', 'null'],
    ])('offers a new game when the save %s', async (_, saved) => {
        openApp(memoryStorage(new Map([['sudoku.game', saved]])));

        expect(await screen.findByText('Choose a difficulty to start.')).toBeInTheDocument();
    });

    it('offers a new game when the saved difficulty is unknown', async () => {
        const user = userEvent.setup();
        const entries = new Map<string, string>();
        (await startGame(user, memoryStorage(entries))).unmount();
        entries.set('sudoku.game', entries.get('sudoku.game')!.replace('"easy"', '"fiendish"'));

        openApp(memoryStorage(entries));

        expect(await screen.findByText('Choose a difficulty to start.')).toBeInTheDocument();
    });

    it('warns when progress is not being saved', async () => {
        const full = async () => {
            throw new Error('full');
        };
        await startGame(userEvent.setup(), { ...memoryStorage(), setItem: full });

        expect(await screen.findByRole('status')).toHaveTextContent(/isn’t saving your progress/);
    });
});

describe('winning', () => {
    it('locks the board and offers another game', async () => {
        const user = userEvent.setup();
        await startGame(user, memoryStorage());
        await play(user, { leave: 0 });

        await user.click(button('Look at the board'));
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        for (const control of [button('Undo'), button('Erase'), button('Notes'), getDigitKey(1)]) {
            expect(control).toBeDisabled();
        }
        const solved = shownValues();
        await user.keyboard('{Backspace}{Control>}z{/Control}');
        expect(shownValues()).toBe(solved);

        await user.click(button('New game'));
        await user.click(button('Hard'));
        expect(shownValues()).toBe(PUZZLES.hard[0]);
    }, 20_000);
});
