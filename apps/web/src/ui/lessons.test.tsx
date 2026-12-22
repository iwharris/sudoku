import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { memoryStorage } from '../../test/memoryStorage';
import { maskOf, parseBoard } from '@sudoku/core';
import { LESSONS, walkThrough, type Frame } from '../game/lessons';
import { App } from './App';
import { LessonBoard } from './LessonBoard';

const PUZZLE = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const explanation = () => screen.getByRole('status', { name: 'Explanation' });
const lessonCell = (row: number, column: number) =>
    within(screen.getByRole('grid', { name: 'Lesson board' })).getByRole('gridcell', {
        name: new RegExp(`^Row ${row}, column ${column}:`),
    });
const note = (cell: HTMLElement, digit: number) => within(cell).getByText(String(digit));
const arrows = () => document.querySelectorAll('svg g[data-from]');

function openAt(hash: string) {
    window.history.replaceState(null, '', `/${hash}`);
    return render(<App storage={memoryStorage()} random={() => 0} />);
}

const reset = () => window.history.replaceState(null, '', '/');
beforeEach(reset);
afterEach(reset);

describe('the list of lessons', () => {
    it('opens from the start screen and closes back to it', async () => {
        const user = userEvent.setup();
        openAt('');

        await user.click(await screen.findByRole('button', { name: 'Learn the techniques' }));
        expect(window.location.hash).toBe('#learn');
        expect(screen.getByRole('heading', { name: 'Lessons' })).toBeInTheDocument();
        const easy = screen.getByRole('region', { name: 'Easy' });
        expect(
            within(easy)
                .getAllByRole('button')
                .map((lesson) => lesson.textContent)
        ).toEqual([
            'Hidden singleA digit that has only one place left in a row, column or box.',
            'Naked singleA cell where only one digit can go.',
        ]);
        expect(
            within(screen.getByRole('region', { name: 'Advanced' })).getAllByRole('button')[0]
        ).toHaveTextContent(/^X-Wing/);
        expect(screen.queryByText('Coming soon.')).not.toBeInTheDocument();

        await user.click(button('Close'));
        expect(window.location.hash).toBe('');
        expect(screen.getByText('Choose a difficulty to start.')).toBeInTheDocument();
    });

    it('opens from Help in a test board, which is still there afterwards', async () => {
        const user = userEvent.setup();
        openAt(`#board=${PUZZLE}`);

        await user.click(await screen.findByRole('button', { name: 'Help' }));
        await user.click(button('Lessons'));
        await user.click(button(/^Naked single/));
        await user.click(button('All lessons'));
        await user.click(button('Close'));

        expect(window.location.hash).toBe(`#board=${PUZZLE}`);
        expect(screen.getByText('Test board')).toBeInTheDocument();
    });

    it('opens for an address that names no lesson', async () => {
        openAt('#learn/no-such-lesson');

        expect(await screen.findByRole('heading', { name: 'Lessons' })).toBeInTheDocument();
    });

    it('offers Settings to switch themes, without Help', async () => {
        const user = userEvent.setup();
        openAt('#learn');
        await screen.findByRole('heading', { name: 'Lessons' });

        expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
        await user.click(button('Settings'));
        const dialog = screen.getByRole('dialog', { name: 'Settings' });
        await user.click(within(dialog).getByRole('radio', { name: 'Dark' }));

        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
        document.documentElement.removeAttribute('data-theme');
    });
});

describe('a lesson', () => {
    it('steps through its example with Next and Previous', async () => {
        const user = userEvent.setup();
        openAt('#learn/hidden-single');

        expect(await screen.findByRole('heading', { name: 'Hidden single' })).toBeInTheDocument();
        expect(explanation()).toHaveTextContent(/^Every row, column and box needs each digit/);
        expect(button('Previous')).toBeDisabled();
        expect(screen.getByText('1 of 5')).toBeInTheDocument();

        await user.click(button('Next'));
        expect(explanation()).toHaveTextContent('Where can the 3 go in the top-middle box?');
        expect(lessonCell(1, 4)).toHaveAttribute('data-mark', 'house');

        await user.click(button('Next'));
        expect(lessonCell(3, 3)).toHaveAttribute('data-mark', 'source');
        expect(lessonCell(3, 4)).toHaveAttribute('data-mark', 'ruledOut');
        expect(arrows()).toHaveLength(1);

        await user.click(button('Previous'));
        expect(lessonCell(3, 4)).toHaveAttribute('data-mark', 'house');
        expect(arrows()).toHaveLength(0);

        await user.click(button('Next'));
        await user.click(button('Next'));
        expect(lessonCell(1, 5)).toHaveAccessibleName('Row 1, column 5: empty');
        await user.click(button('Next'));
        expect(screen.getByText('5 of 5')).toBeInTheDocument();
        expect(lessonCell(1, 5)).toHaveAccessibleName('Row 1, column 5: 3');
        expect(lessonCell(1, 5)).toHaveAttribute('data-mark', 'answer');
        expect(lessonCell(1, 5)).toHaveAttribute('aria-readonly', 'false');
        expect(lessonCell(1, 1)).toHaveAttribute('aria-readonly', 'true');

        await user.click(button('Next lesson'));
        expect(window.location.hash).toBe('#learn/naked-single');
        expect(screen.getByRole('heading', { name: 'Naked single' })).toBeInTheDocument();
        expect(screen.getByText('1 of 6')).toBeInTheDocument();
    });

    it('steps with the arrow keys and stops at either end', async () => {
        const user = userEvent.setup();
        openAt('#learn/naked-single');
        await screen.findByRole('heading', { name: 'Naked single' });

        await user.keyboard('{ArrowLeft}');
        expect(screen.getByText('1 of 6')).toBeInTheDocument();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(explanation()).toHaveTextContent('Its row already has 1, 2, 3 and 6.');
        // One arrow along the row, from its farthest digit.
        expect(arrows()).toHaveLength(1);
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(explanation()).toHaveTextContent('Its box adds 7 and 9.');
        expect(arrows()).toHaveLength(2);
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        await user.keyboard('{Control>}{ArrowRight}{/Control}{Shift>}{ArrowRight}{/Shift}');
        expect(screen.getByText('4 of 6')).toBeInTheDocument();
        await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
        expect(screen.getByText('6 of 6')).toBeInTheDocument();
        await user.keyboard('{ArrowLeft}');
        expect(screen.getByText('5 of 6')).toBeInTheDocument();
    });

    it('ends the last lesson with Done, back to the list', async () => {
        const user = userEvent.setup();
        const last = LESSONS[LESSONS.length - 1];
        openAt(`#learn/${last.slug}`);
        await screen.findByRole('heading', { name: last.title });

        await user.keyboard(`{ArrowRight>${walkThrough(last).frames.length - 1}/}`);
        await user.click(button('Done'));

        expect(window.location.hash).toBe('#learn');
        expect(screen.getByRole('heading', { name: 'Lessons' })).toBeInTheDocument();
    });

    it('follows Back and Forward', async () => {
        const user = userEvent.setup();
        openAt('#learn');
        await user.click(await screen.findByRole('button', { name: /^Hidden single/ }));

        window.history.back();
        expect(await screen.findByRole('heading', { name: 'Lessons' })).toBeInTheDocument();
    });

    it('offers Settings without Help and ignores arrow keys while Settings is open', async () => {
        const user = userEvent.setup();
        openAt('#learn/hidden-single');
        await screen.findByRole('heading', { name: 'Hidden single' });

        expect(screen.queryByRole('button', { name: 'Help' })).not.toBeInTheDocument();
        await user.click(button('Settings'));
        const dialog = screen.getByRole('dialog', { name: 'Settings' });
        await user.keyboard('{ArrowRight}');
        expect(screen.getByText('1 of 5')).toBeInTheDocument();

        await user.click(within(dialog).getByRole('radio', { name: 'Dark' }));
        expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

        await user.click(within(dialog).getByRole('button', { name: 'Done' }));
        await user.keyboard('{ArrowRight}');
        expect(screen.getByText('2 of 5')).toBeInTheDocument();
        document.documentElement.removeAttribute('data-theme');
    });
});

describe('a moderate lesson', () => {
    // Pointing: the 1 notes in row 3 outside the top-left box are ruled out in frame 3.
    it('strikes the notes it rules out, then ghosts them', async () => {
        const user = userEvent.setup();
        openAt('#learn/pointing');
        await screen.findByRole('heading', { name: 'Pointing' });

        await user.click(button('Next'));
        await user.click(button('Next'));
        expect(lessonCell(3, 4)).toHaveAccessibleName(/: empty, notes .*; 1 ruled out$/);
        expect(note(lessonCell(3, 4), 1)).toHaveAttribute('data-note', 'struck');

        await user.click(button('Next'));
        expect(note(lessonCell(3, 4), 1)).toHaveAttribute('data-note', 'gone');
    });

    it('draws a new board for each frame, so going back and forward replays it', async () => {
        const user = userEvent.setup();
        openAt('#learn/pointing');
        await screen.findByRole('heading', { name: 'Pointing' });

        await user.click(button('Next'));
        await user.click(button('Next'));
        const first = screen.getByRole('grid', { name: 'Lesson board' });
        await user.click(button('Previous'));
        await user.click(button('Next'));

        expect(screen.getByRole('grid', { name: 'Lesson board' })).not.toBe(first);
        expect(note(lessonCell(3, 4), 1)).toHaveAttribute('data-note', 'struck');
    });

    it('lists five lessons under Advanced', async () => {
        openAt('#learn');
        const advanced = await screen.findByRole('region', { name: 'Advanced' });
        expect(within(advanced).getAllByRole('button')).toHaveLength(5);
    });

    it('is listed under Moderate', async () => {
        openAt('#learn');
        const moderate = await screen.findByRole('region', { name: 'Moderate' });
        expect(within(moderate).getAllByRole('button')).toHaveLength(6);
    });
});

describe('the labels of a lesson board', () => {
    const frame = (struck: Frame['struck'], gone: Frame['gone']): Frame => ({
        text: '',
        marks: new Map(),
        arrows: [],
        placed: [],
        struck,
        gone,
        links: [],
    });
    const withNotes = (mask: number) => {
        const board = parseBoard('.'.repeat(81));
        return { ...board, candidates: board.candidates.map((_, cell) => (cell === 0 ? mask : 0)) };
    };

    it('lists the notes left and the notes ruled out', () => {
        render(
            <LessonBoard
                board={withNotes(maskOf(3, 5, 8))}
                frame={frame([{ cell: 0, digit: 3 }], [{ cell: 0, digit: 8 }])}
            />
        );
        expect(lessonCell(1, 1)).toHaveAccessibleName(
            'Row 1, column 1: empty, notes 5; 3 and 8 ruled out'
        );
        expect(lessonCell(1, 2)).toHaveAccessibleName('Row 1, column 2: empty');
    });

    it('says "none" when every note of a cell is ruled out', () => {
        render(
            <LessonBoard
                board={withNotes(maskOf(2, 3))}
                frame={frame(
                    [],
                    [
                        { cell: 0, digit: 2 },
                        { cell: 0, digit: 3 },
                    ]
                )}
            />
        );
        expect(lessonCell(1, 1)).toHaveAccessibleName(
            'Row 1, column 1: empty, notes none; 2 and 3 ruled out'
        );
    });

    it('names the colour of a coloured cell', () => {
        const coloured: Frame = {
            ...frame([], []),
            marks: new Map([
                [0, 'colourA'],
                [1, 'colourB'],
            ]),
        };
        render(<LessonBoard board={withNotes(maskOf(5, 7))} frame={coloured} />);
        expect(lessonCell(1, 1)).toHaveAccessibleName('Row 1, column 1: empty, notes 5, 7; blue');
        expect(lessonCell(1, 2)).toHaveAccessibleName('Row 1, column 2: empty; amber');
    });

    it('draws a dashed line for each link', () => {
        const linked: Frame = { ...frame([], []), links: [{ from: 0, to: 4 }] };
        render(<LessonBoard board={withNotes(0)} frame={linked} />);
        expect(
            document.querySelectorAll('svg g[data-link-from="0"][data-link-to="4"] line')
        ).toHaveLength(1);
    });

    it('lists notes when none are ruled out', () => {
        render(<LessonBoard board={withNotes(maskOf(3, 5))} frame={frame([], [])} />);
        expect(lessonCell(1, 1)).toHaveAccessibleName('Row 1, column 1: empty, notes 3, 5');
    });

    it('drops a placed digit from the notes around it', () => {
        const placed = { ...frame([], []), placed: [{ cell: 1, digit: 3 as const }] };
        render(<LessonBoard board={withNotes(maskOf(3, 5))} frame={placed} />);
        expect(lessonCell(1, 1)).toHaveAccessibleName('Row 1, column 1: empty, notes 5');
        expect(within(lessonCell(1, 1)).queryByText('3')).toBeNull();
        expect(lessonCell(1, 2)).toHaveAccessibleName('Row 1, column 2: 3');
    });
});
