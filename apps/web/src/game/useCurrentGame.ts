import {
    createSession,
    DIFFICULTIES,
    formatValues,
    parseValues,
    restoreSession,
    type Difficulty,
    type GameSession,
} from '@sudoku/core';
import { useEffect, useState } from 'react';
import { pickPuzzle } from './puzzle';
import { createWriter, type GameStorage } from './storage';

const SAVE_KEY = 'sudoku.game';

export interface ActiveGame {
    /** The givens, which also identify the game. */
    readonly puzzle: string;
    readonly difficulty: Difficulty;
    readonly session: GameSession;
}

export interface CurrentGame {
    /** Undefined while the saved game loads, then null if there is none. */
    readonly game: ActiveGame | null | undefined;
    /** Whether the last attempt to save failed. */
    readonly saveFailed: boolean;
    startGame(difficulty: Difficulty): void;
}

/** Resumes the saved game, and saves the current one after every change until it is solved. */
export function useCurrentGame(
    storage: GameStorage,
    random: () => number = Math.random
): CurrentGame {
    const [game, setGame] = useState<ActiveGame | null>();
    const [saveFailed, setSaveFailed] = useState(false);

    useEffect(() => {
        let cancelled = false;
        void loadGame(storage).then((saved) => {
            if (!cancelled) setGame(saved);
        });
        return () => {
            cancelled = true;
        };
    }, [storage]);

    useEffect(() => {
        if (!game) return;
        const { session, difficulty } = game;
        const write = createWriter(storage, SAVE_KEY, (saved) => setSaveFailed(!saved));
        const save = () => {
            const solved = session.getSnapshot().status === 'solved';
            write(solved ? null : JSON.stringify({ difficulty, session: session.serialize() }));
        };
        save();
        return session.subscribe(save);
    }, [game, storage]);

    return {
        game,
        saveFailed,
        startGame(difficulty) {
            const puzzle = pickPuzzle(difficulty, random, game?.puzzle ?? null);
            setGame({ puzzle, difficulty, session: createSession(parseValues(puzzle)) });
        },
    };
}

/** A save that can't be read counts as no save, so the player can always start a new game. */
async function loadGame(storage: GameStorage): Promise<ActiveGame | null> {
    try {
        const saved = JSON.parse((await storage.getItem(SAVE_KEY)) ?? 'null');
        const session = restoreSession(saved?.session);
        if (!session || !DIFFICULTIES.includes(saved.difficulty)) return null;
        const puzzle = formatValues(session.getSnapshot().board.givens);
        return { puzzle, difficulty: saved.difficulty, session };
    } catch {
        return null;
    }
}
