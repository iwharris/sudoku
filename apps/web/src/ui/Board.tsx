import { digitsIn, isGiven, PEERS, ROWS, type CellIndex, type Digit } from '@sudoku/core';
import { useEffect, useMemo, useRef, type Ref } from 'react';
import type { Game } from '../game/useGame';
import styles from './Board.module.css';

export function Board({ game }: { game: Game }) {
    const { board, selected } = game;
    const grid = useRef<HTMLDivElement>(null);
    const selectedCell = useRef<HTMLDivElement>(null);
    const peers = useMemo(() => new Set(selected === null ? [] : PEERS[selected]), [selected]);
    const selectedValue = selected === null ? 0 : board.values[selected];

    // Focus follows the selection, so arrow keys and screen readers stay in step with it.
    // With nothing selected no cell may keep it, or returning to the window would select that cell.
    useEffect(() => {
        if (selected !== null) selectedCell.current?.focus();
        else grid.current?.querySelector<HTMLElement>(':focus')?.blur();
    }, [selected]);

    return (
        <div ref={grid} role="grid" aria-label="Sudoku board" className={styles.board}>
            {ROWS.map((row) => (
                <div role="row" key={row.index} className={styles.row}>
                    {row.cells.map((cell) => (
                        <Cell
                            key={cell}
                            cell={cell}
                            game={game}
                            highlight={highlightOf(cell)}
                            ref={cell === selected ? selectedCell : undefined}
                        />
                    ))}
                </div>
            ))}
        </div>
    );

    function highlightOf(cell: CellIndex): Highlight | undefined {
        if (cell === selected) return undefined;
        if (selectedValue !== 0 && board.values[cell] === selectedValue) return 'match';
        return peers.has(cell) ? 'peer' : undefined;
    }
}

/**
 * How a cell relates to the selected one: `match` holds the same digit, and `peer` shares its row,
 * column or box. A match wins over a peer, and the conflict and selection styles win over both.
 */
type Highlight = 'match' | 'peer';

interface CellProps {
    cell: CellIndex;
    game: Game;
    highlight: Highlight | undefined;
    ref?: Ref<HTMLDivElement>;
}

function Cell({ cell, game, highlight, ref }: CellProps) {
    const { board, conflicts, selected, select } = game;
    const value = board.values[cell];
    const notes = digitsIn(game.notes[cell]);
    const given = isGiven(board, cell);
    const position = `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}`;

    return (
        <div
            ref={ref}
            role="gridcell"
            aria-label={`${position}: ${value || describeNotes(notes)}`}
            aria-selected={cell === selected}
            aria-readonly={given}
            aria-invalid={conflicts.has(cell)}
            tabIndex={cell === (selected ?? 0) ? 0 : -1}
            className={styles.cell}
            data-highlight={highlight}
            data-hint={cell === game.hint?.cell || undefined}
            onClick={() => select(cell)}
            onFocus={() => select(cell)}
        >
            {value || (notes.length > 0 && <Notes digits={notes} />)}
        </div>
    );
}

export type NoteState = 'struck' | 'gone';

interface NotesProps {
    digits: readonly Digit[];
    /** Lessons mark the notes they rule out. */
    states?: ReadonlyMap<Digit, NoteState>;
}

export function Notes({ digits, states }: NotesProps) {
    return (
        <div className={styles.notes}>
            {digits.map((digit) => (
                <span
                    key={digit}
                    style={{ gridArea: notePosition(digit) }}
                    data-note={states?.get(digit)}
                >
                    {digit}
                </span>
            ))}
        </div>
    );
}

/** Each digit keeps its own place in the cell: 1 at the top left, 9 at the bottom right. */
function notePosition(digit: Digit): string {
    return `${Math.ceil(digit / 3)} / ${((digit - 1) % 3) + 1}`;
}

function describeNotes(notes: readonly Digit[]): string {
    return notes.length > 0 ? `empty, notes ${notes.join(', ')}` : 'empty';
}
