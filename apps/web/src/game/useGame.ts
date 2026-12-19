import {
    digitsIn,
    type CellIndex,
    type Digit,
    type GameSession,
    type GameState,
} from '@sudoku/core';
import { useState, useSyncExternalStore } from 'react';
import { neighbour, type Direction } from './navigation';

export interface Game extends GameState {
    readonly selected: CellIndex | null;
    /** Whether digits go in as notes rather than values. */
    readonly notesMode: boolean;
    select(cell: CellIndex): void;
    /** Moves the selection, or selects the first cell if there is none. */
    moveSelection(direction: Direction): void;
    enterDigit(digit: Digit): void;
    /** Clears the cell's digit, or all its notes if it has no digit. */
    erase(): void;
    toggleNotesMode(): void;
    undo(): void;
    redo(): void;
}

export function useGame(session: GameSession): Game {
    const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const [selected, setSelected] = useState<CellIndex | null>(null);
    const [notesMode, setNotesMode] = useState(false);

    return {
        ...state,
        selected,
        notesMode,
        select: setSelected,
        moveSelection(direction) {
            setSelected((cell) => (cell === null ? 0 : neighbour(cell, direction)));
        },
        enterDigit(digit) {
            if (selected === null) return;
            const type = notesMode ? 'toggleCandidate' : 'setValue';
            session.dispatch({ type, cell: selected, digit });
        },
        erase() {
            if (selected === null) return;
            if (state.board.values[selected] !== 0) {
                session.dispatch({ type: 'clearValue', cell: selected });
            } else {
                const notes = digitsIn(state.board.candidates[selected]);
                const targets = notes.map((digit) => ({ cell: selected, digit }));
                session.dispatch({ type: 'eliminate', targets });
            }
        },
        toggleNotesMode: () => setNotesMode((on) => !on),
        undo: session.undo,
        redo: session.redo,
    };
}
