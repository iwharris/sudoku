import type { CellIndex, Digit, GameSession, GameState } from '@sudoku/core';
import { useState, useSyncExternalStore } from 'react';
import { neighbour, type Direction } from './navigation';

export interface Game extends GameState {
    readonly selected: CellIndex | null;
    select(cell: CellIndex): void;
    /** Moves the selection, or selects the first cell if there is none. */
    moveSelection(direction: Direction): void;
    enterDigit(digit: Digit): void;
    erase(): void;
}

export function useGame(session: GameSession): Game {
    const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const [selected, setSelected] = useState<CellIndex | null>(null);

    return {
        ...state,
        selected,
        select: setSelected,
        moveSelection(direction) {
            setSelected((cell) => (cell === null ? 0 : neighbour(cell, direction)));
        },
        enterDigit(digit) {
            if (selected !== null) session.dispatch({ type: 'setValue', cell: selected, digit });
        },
        erase() {
            if (selected !== null) session.dispatch({ type: 'clearValue', cell: selected });
        },
    };
}
