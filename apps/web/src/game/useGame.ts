import {
    autoCandidates,
    digitsIn,
    type CandidateMask,
    type CellIndex,
    type Digit,
    type GameSession,
    type GameState,
} from '@sudoku/core';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { neighbour, type Direction } from './navigation';

export interface Game extends GameState {
    /** The notes to show: the auto-filled ones if they are on, otherwise the player's own. */
    readonly notes: readonly CandidateMask[];
    readonly selected: CellIndex | null;
    /** Whether digits go in as notes rather than values. */
    readonly notesMode: boolean;
    select(cell: CellIndex): void;
    clearSelection(): void;
    /** Moves the selection, or selects the first cell if there is none. */
    moveSelection(direction: Direction): void;
    enterDigit(digit: Digit): void;
    /** Adds or removes a note, whichever mode is on. */
    toggleNote(digit: Digit): void;
    /** Clears the cell's digit, or all its notes if it has no digit. */
    erase(): void;
    toggleNotesMode(): void;
    undo(): void;
    redo(): void;
}

export function useGame(session: GameSession, autoNotes: boolean): Game {
    const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const { board } = state;
    const notes = useMemo(
        () => (autoNotes ? autoCandidates(board) : board.candidates),
        [autoNotes, board]
    );
    const [selected, setSelected] = useState<CellIndex | null>(null);
    const [notesMode, setNotesMode] = useState(false);

    const toggleNote = (digit: Digit) => {
        if (selected === null) return;
        session.dispatch({ type: 'toggleCandidate', cell: selected, digit, auto: autoNotes });
    };

    return {
        ...state,
        notes,
        selected,
        notesMode,
        select: setSelected,
        clearSelection: () => setSelected(null),
        moveSelection(direction) {
            setSelected((cell) => (cell === null ? 0 : neighbour(cell, direction)));
        },
        enterDigit(digit) {
            if (notesMode) toggleNote(digit);
            else if (selected !== null)
                session.dispatch({ type: 'setValue', cell: selected, digit });
        },
        toggleNote,
        erase() {
            if (selected === null) return;
            if (board.values[selected] !== 0) {
                session.dispatch({ type: 'clearValue', cell: selected });
            } else {
                const targets = digitsIn(notes[selected]).map((digit) => ({
                    cell: selected,
                    digit,
                }));
                session.dispatch({ type: 'eliminate', targets, auto: autoNotes });
            }
        },
        toggleNotesMode: () => setNotesMode((on) => !on),
        undo: session.undo,
        redo: session.redo,
    };
}
