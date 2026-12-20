import { isGiven, ROWS, type CellIndex } from '@sudoku/core';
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
    const given = isGiven(board, cell);
    const position = `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}`;

    return (
        <div
            ref={ref}
            role="gridcell"
            aria-label={`${position}: ${value || 'empty'}`}
            aria-selected={cell === selected}
            aria-readonly={given}
            aria-invalid={conflicts.has(cell)}
            tabIndex={cell === (selected ?? 0) ? 0 : -1}
            className={styles.cell}
            onClick={() => select(cell)}
            onFocus={() => select(cell)}
        >
            {value || null}
        </div>
    );
}
