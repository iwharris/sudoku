import { digitsIn, isGiven, ROWS, type Board, type CellIndex } from '@sudoku/core';
import type { Arrow, Frame } from '../game/lessons';
import { Notes } from './Board';
import boardStyles from './Board.module.css';
import styles from './LessonBoard.module.css';

/** A board to look at, not play on: it marks cells and draws arrows for one frame of a lesson. */
export function LessonBoard({ board, frame }: { board: Board; frame: Frame }) {
    const placed = new Map(frame.placed.map(({ cell, digit }) => [cell, digit]));
    return (
        <div className={styles.frame}>
            <div
                role="grid"
                aria-label="Lesson board"
                aria-readonly="true"
                className={`${boardStyles.board} ${styles.board}`}
            >
                {ROWS.map((row) => (
                    <div role="row" key={row.index} className={boardStyles.row}>
                        {row.cells.map((cell) => {
                            const value = board.values[cell] || placed.get(cell) || 0;
                            const mark = frame.marks.get(cell);
                            const notes = digitsIn(board.candidates[cell]);
                            return (
                                <div
                                    key={cell}
                                    role="gridcell"
                                    aria-label={`${describe(cell)}: ${value || 'empty'}`}
                                    aria-readonly={isGiven(board, cell)}
                                    className={`${boardStyles.cell} ${styles.cell}`}
                                    data-mark={mark}
                                >
                                    {value ||
                                        (mark === 'ruledOut' ? (
                                            <span aria-hidden="true" className={styles.cross}>
                                                ×
                                            </span>
                                        ) : (
                                            notes.length > 0 && <Notes digits={notes} />
                                        ))}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
            <svg className={styles.arrows} viewBox="0 0 9 9" aria-hidden="true">
                {frame.arrows.map((arrow) => (
                    <ArrowLine key={`${arrow.from}-${arrow.to}`} {...arrow} />
                ))}
            </svg>
        </div>
    );
}

/** How far each end stops short of the centre of its cell, in cells. */
const START_GAP = 0.22;
const END_GAP = 0.36;
const HEAD_LENGTH = 0.26;
const HEAD_WIDTH = 0.2;

function ArrowLine({ from, to }: Arrow) {
    const [x1, y1] = centre(from);
    const [x2, y2] = centre(to);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
    const start = [x1 + dx * START_GAP, y1 + dy * START_GAP];
    const tip = [x2 - dx * END_GAP, y2 - dy * END_GAP];
    const base = [tip[0] - dx * HEAD_LENGTH, tip[1] - dy * HEAD_LENGTH];
    const [px, py] = [-dy * HEAD_WIDTH, dx * HEAD_WIDTH];
    const head = [tip, [base[0] + px, base[1] + py], [base[0] - px, base[1] - py]];
    return (
        <g data-from={from} data-to={to}>
            <line x1={start[0]} y1={start[1]} x2={base[0]} y2={base[1]} />
            <polygon points={head.map((point) => point.map(round).join(',')).join(' ')} />
        </g>
    );
}

function centre(cell: CellIndex): [number, number] {
    return [(cell % 9) + 0.5, Math.floor(cell / 9) + 0.5];
}

const round = (value: number) => Math.round(value * 1000) / 1000;

function describe(cell: CellIndex): string {
    return `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}`;
}
