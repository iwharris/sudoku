import { describe, expect, it, jest } from '@jest/globals';
import { digitsIn } from './candidates';
import type { Digit } from './digits';
import { parseBoard, parseValues } from './format';
import type { Move } from './moves';
import type { SavedBoard } from './save';
import { createSession, restoreSession, type GameSession } from './session';
import { PUZZLE, SOLUTION } from './testing/fixtures';
import { randomMove, seededRandom } from './testing/random';

const newSession = () => createSession(parseValues(PUZZLE));
const throughJson = (session: GameSession) => JSON.parse(JSON.stringify(session.serialize()));

function solve(session: GameSession) {
    [...SOLUTION].forEach((char, cell) =>
        session.dispatch({ type: 'setValue', cell, digit: Number(char) as Digit })
    );
}

describe('a new session', () => {
    it('has nothing to undo or redo', () => {
        expect(newSession().getSnapshot()).toMatchObject({
            status: 'playing',
            canUndo: false,
            canRedo: false,
        });
    });
});

describe('dispatch', () => {
    it('reports conflicts', () => {
        const session = newSession();
        session.dispatch({ type: 'setValue', cell: 2, digit: 5 });

        expect([...session.getSnapshot().conflicts]).toEqual([0, 2]);
    });

    it('reports a win', () => {
        const session = newSession();
        solve(session);

        expect(session.getSnapshot().status).toBe('solved');
    });

    it('notifies subscribers until they unsubscribe', () => {
        const session = newSession();
        const listener = jest.fn();
        const unsubscribe = session.subscribe(listener);

        session.dispatch({ type: 'setValue', cell: 2, digit: 4 });
        session.undo();
        session.redo();
        expect(listener).toHaveBeenCalledTimes(3);

        unsubscribe();
        session.undo();
        expect(listener).toHaveBeenCalledTimes(3);
    });

    it('keeps the snapshot and stays silent when nothing changes', () => {
        const session = newSession();
        const listener = jest.fn();
        session.subscribe(listener);
        const before = session.getSnapshot();

        session.dispatch({ type: 'setValue', cell: 0, digit: 1 });
        session.undo();
        session.redo();

        expect(session.getSnapshot()).toBe(before);
        expect(listener).not.toHaveBeenCalled();
    });
});

describe('undo and redo', () => {
    it('restores a digit and the notes it pruned together', () => {
        const session = newSession();
        session.dispatch({ type: 'toggleCandidate', cell: 3, digit: 4 });
        session.dispatch({ type: 'setValue', cell: 2, digit: 4 });
        session.undo();

        const { board } = session.getSnapshot();
        expect(board.values[2]).toBe(0);
        expect(digitsIn(board.candidates[3])).toEqual([4]);
    });

    it('redoes what was undone', () => {
        const session = newSession();
        session.dispatch({ type: 'setValue', cell: 2, digit: 4 });
        const after = session.getSnapshot().board;
        session.undo();
        expect(session.getSnapshot()).toMatchObject({ canUndo: false, canRedo: true });
        session.redo();

        expect(session.getSnapshot()).toMatchObject({ canUndo: true, canRedo: false });
        expect(session.getSnapshot().board).toBe(after);
    });

    it('drops the redo history after a new move', () => {
        const session = newSession();
        session.dispatch({ type: 'setValue', cell: 2, digit: 4 });
        session.undo();
        session.dispatch({ type: 'setValue', cell: 2, digit: 1 });

        expect(session.getSnapshot().canRedo).toBe(false);
        expect(session.getSnapshot().board.values[2]).toBe(1);
    });

    it.each([1, 2, 3, 4, 5])('returns to the first board after random moves (seed %i)', (seed) => {
        const session = newSession();
        const random = seededRandom(seed);
        for (let i = 0; i < 200; i++) session.dispatch(randomMove(random));

        while (session.getSnapshot().canUndo) session.undo();

        // Not the session's own first board, which would pass even if a move had changed it.
        expect(session.getSnapshot().board).toEqual(parseBoard(PUZZLE));
    });
});

describe('serialize and restoreSession', () => {
    it.each([1, 2, 3, 4, 5])('round-trips board, undo and redo (seed %i)', (seed) => {
        const session = newSession();
        const random = seededRandom(seed);
        for (let i = 0; i < 100; i++) session.dispatch(randomMove(random));
        for (let i = 0; i < 10; i++) session.undo();

        const restored = restoreSession(throughJson(session))!;
        expect(restored.getSnapshot()).toEqual(session.getSnapshot());

        for (const step of ['redo', 'undo'] as const) {
            for (let i = 0; i < 200; i++) {
                session[step]();
                restored[step]();
                expect(restored.getSnapshot().board).toEqual(session.getSnapshot().board);
            }
        }
    });

    const ruleOut: Move = { type: 'eliminate', targets: [{ cell: 2, digit: 4 }], auto: true };

    function savedGame() {
        const session = newSession();
        session.dispatch({ type: 'toggleCandidate', cell: 3, digit: 6 });
        session.dispatch({ type: 'setValue', cell: 2, digit: 4 });
        session.dispatch({ type: 'eliminate', targets: [{ cell: 3, digit: 6 }] });
        session.dispatch({ type: 'fillCandidates' });
        session.dispatch({ type: 'clearValue', cell: 2 });
        return throughJson(session);
    }

    it('keeps digits ruled out of the auto-filled notes, with their undo history', () => {
        const session = newSession();
        session.dispatch(ruleOut);

        const restored = restoreSession(throughJson(session))!;
        expect(digitsIn(restored.getSnapshot().board.ruledOut[2])).toEqual([4]);
        restored.undo();
        expect(digitsIn(restored.getSnapshot().board.ruledOut[2])).toEqual([]);
    });

    it('resumes a game saved before auto-fill, with its undo history', () => {
        const saved = savedGame();
        delete saved.start.ruledOut;
        delete saved.board.ruledOut;

        expect(restoreSession(saved)!.getSnapshot()).toEqual(
            restoreSession(savedGame())!.getSnapshot()
        );
        expect(restoreSession(saved)!.getSnapshot().canUndo).toBe(true);
    });

    it.each([[[0]], [Array(81).fill(512)], ['nope']])(
        'keeps the game when its ruled out digits are unusable (%#)',
        (ruledOut) => {
            const { board } = restoreSession(withBoard({ ruledOut }))!.getSnapshot();

            expect(board.ruledOut).toEqual(Array(81).fill(0));
        }
    );

    function withBoard(damage: object) {
        const saved = savedGame();
        return { ...saved, board: { ...saved.board, ...damage } };
    }

    /** Puts a digit in cell 2, which the moves leave empty and without notes. */
    function withWrongValue({ values, candidates }: SavedBoard): SavedBoard {
        return { values: `${values.slice(0, 2)}4${values.slice(3)}`, candidates };
    }

    it.each([
        ['another version', { version: 99 }],
        ['an unknown move', { moves: [{ type: 'teleport' }] }],
        ['a move that is not an object', { moves: [null] }],
        ['a move off the board', { moves: [{ type: 'clearValue', cell: 81 }] }],
        ['a move with a bad digit', { moves: [{ type: 'setValue', cell: 2, digit: 0 }] }],
        ['a bad elimination', { moves: [{ type: 'eliminate', targets: [{ cell: 2 }] }] }],
        ['an elimination with no targets', { moves: [{ type: 'eliminate' }] }],
        [
            'a note with a bad auto flag',
            { moves: [{ type: 'toggleCandidate', cell: 2, digit: 4, auto: 1 }] },
        ],
        ['an elimination with a bad auto flag', { moves: [{ ...ruleOut, auto: 'yes' }] }],
        ['no moves', { moves: undefined }],
        ['a position past the end', { position: 6 }],
        ['a negative position', { position: -1 }],
        ['a position that does not match the board', { position: 1 }],
        ['values that the moves do not lead to', { board: withWrongValue(savedGame().board) }],
        ['no starting board', { start: undefined }],
    ])('keeps the board but not the history when it has %s', (_, damage) => {
        const saved = { ...savedGame(), ...damage };
        const restored = restoreSession(saved)!;

        expect(restored.serialize()).toMatchObject({ givens: saved.givens, board: saved.board });
        expect(restored.getSnapshot()).toMatchObject({ canUndo: false, canRedo: false });
    });

    it('keeps the new history of a game that lost its old one', () => {
        const session = restoreSession({ ...savedGame(), moves: undefined })!;
        const start = session.getSnapshot().board;
        session.dispatch({ type: 'setValue', cell: 2, digit: 1 });

        const restored = restoreSession(throughJson(session))!;
        expect(restored.getSnapshot().board.values[2]).toBe(1);
        restored.undo();
        expect(restored.getSnapshot().board).toEqual(start);
        expect(restored.getSnapshot().canUndo).toBe(false);
    });

    it('drops notes on filled cells', () => {
        const saved = savedGame();
        saved.board.candidates[0] = 5;

        const { board, canUndo } = restoreSession(saved)!.getSnapshot();
        expect(board.candidates[0]).toBe(0);
        expect(canUndo).toBe(true);
    });

    it.each([
        ['not an object', () => 'nope'],
        ['null', () => null],
        ['missing givens', () => ({ ...savedGame(), givens: undefined })],
        ['unreadable givens', () => ({ ...savedGame(), givens: 'x'.repeat(81) })],
        ['missing its board', () => ({ ...savedGame(), board: undefined })],
        ['missing values', () => withBoard({ values: undefined })],
        ['values that contradict the givens', () => withBoard({ values: '.'.repeat(81) })],
        ['missing notes', () => withBoard({ candidates: undefined })],
        ['notes for too few cells', () => withBoard({ candidates: [0] })],
        ['notes out of range', () => withBoard({ candidates: Array(81).fill(512) })],
    ])('returns null when the saved game is %s', (_, saved) => {
        expect(restoreSession(saved())).toBeNull();
    });
});
