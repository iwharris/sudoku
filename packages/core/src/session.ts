import { createBoard, type Board, type CellIndex, type Values } from './board';
import { applyMove, type Move } from './moves';
import { findConflicts, isSolved } from './rules';
import { loadHistory, saveHistory, type History, type SavedGame } from './save';

export interface GameState {
    readonly board: Board;
    readonly status: 'playing' | 'solved';
    readonly conflicts: ReadonlySet<CellIndex>;
    readonly canUndo: boolean;
    readonly canRedo: boolean;
}

export interface GameSession {
    /** The same object until the game changes, as `useSyncExternalStore` requires. */
    getSnapshot(): GameState;
    subscribe(listener: () => void): () => void;
    /** Moves that change nothing are not recorded and do not notify. */
    dispatch(move: Move): void;
    undo(): void;
    redo(): void;
    serialize(): SavedGame;
}

export function createSession(givens: Values): GameSession {
    return createSessionFrom(createBoard(givens));
}

/** Starts part way through a game, with nothing to undo. */
export function createSessionFrom(board: Board): GameSession {
    return startSession({ boards: [board], moves: [], position: 0 });
}

/** Resumes a game from `serialize` output, or returns null if it has no usable board. */
export function restoreSession(saved: unknown): GameSession | null {
    const history = loadHistory(saved);
    return history && startSession(history);
}

function startSession(initial: History): GameSession {
    let history = initial;
    let snapshot = describe(history);
    const listeners = new Set<() => void>();

    function update(next: History) {
        history = next;
        snapshot = describe(history);
        for (const listener of [...listeners]) listener();
    }

    return {
        getSnapshot: () => snapshot,
        subscribe(listener) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
        dispatch(move) {
            const { boards, moves, position } = history;
            const board = applyMove(boards[position], move);
            if (board === boards[position]) return;
            update({
                boards: [...boards.slice(0, position + 1), board],
                moves: [...moves.slice(0, position), move],
                position: position + 1,
            });
        },
        undo() {
            if (snapshot.canUndo) update({ ...history, position: history.position - 1 });
        },
        redo() {
            if (snapshot.canRedo) update({ ...history, position: history.position + 1 });
        },
        serialize: () => saveHistory(history),
    };
}

function describe({ boards, moves, position }: History): GameState {
    const board = boards[position];
    return {
        board,
        status: isSolved(board.values) ? 'solved' : 'playing',
        conflicts: findConflicts(board.values),
        canUndo: position > 0,
        canRedo: position < moves.length,
    };
}
