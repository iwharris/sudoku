import { digitsIn, isGiven, ROWS, type CellIndex, type Digit } from '@sudoku/core';
import { useEffect, useRef, type Ref } from 'react';
import type { Game } from '../game/useGame';
import styles from './Board.module.css';

export function Board({ game }: { game: Game }) {
    const { selected } = game;
    const selectedCell = useRef<HTMLDivElement>(null);

    // Focus follows the selection, so arrow keys and screen readers stay in step with it.
    useEffect(() => selectedCell.current?.focus(), [selected]);

    return (
        <div role="grid" aria-label="Sudoku board" className={styles.board}>
            {ROWS.map((row) => (
                <div role="row" key={row.index} className={styles.row}>
                    {row.cells.map((cell) => (
                        <Cell
                            key={cell}
                            cell={cell}
                            game={game}
                            ref={cell === selected ? selectedCell : undefined}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}

interface CellProps {
    cell: CellIndex;
    game: Game;
    ref?: Ref<HTMLDivElement>;
}

function Cell({ cell, game, ref }: CellProps) {
    const { board, conflicts, selected, select } = game;
    const value = board.values[cell];
    const notes = digitsIn(board.candidates[cell]);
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
            onClick={() => select(cell)}
            onFocus={() => select(cell)}
        >
            {value || (notes.length > 0 && <Notes digits={notes} />)}
        </div>
    );
}

function Notes({ digits }: { digits: readonly Digit[] }) {
    return (
        <div className={styles.notes}>
            {digits.map((digit) => (
                <span key={digit} style={{ gridArea: notePosition(digit) }}>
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
