import {
    digitsIn,
    isGiven,
    PEERS,
    ROWS,
    type Board,
    type CellDigit,
    type CellIndex,
    type Digit,
} from '@sudoku/core';
import { COLOUR_NAMES, type Arrow, type Frame, type Link, type Mark } from '../game/lessons';
import { listDigits } from '../game/describe';
import { Notes, type NoteState } from './Board';
import boardStyles from './Board.module.css';
import styles from './LessonBoard.module.css';

/** A board to look at, not play on: it marks cells and draws arrows for one frame of a lesson. */
export function LessonBoard({ board, frame }: { board: Board; frame: Frame }) {
    const placed = new Map(frame.placed.map(({ cell, digit }) => [cell, digit]));
    const states = noteStates(frame);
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
                            // A digit the lesson places is no longer a note around it.
                            const notes = digitsIn(board.candidates[cell]).filter(
                                (digit) => !PEERS[cell].some((peer) => placed.get(peer) === digit)
                            );
                            const cellStates = states.get(cell);
                            return (
                                <div
                                    key={cell}
                                    role="gridcell"
                                    aria-label={`${describe(cell)}: ${value || describeNotes(notes, cellStates)}${colourOf(mark)}`}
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
                                            notes.length > 0 && (
                                                <Notes digits={notes} states={cellStates} />
                                            )
                                        ))}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
            <svg className={styles.arrows} viewBox="0 0 9 9" aria-hidden="true">
                {frame.links.map((link) => (
                    <LinkLine key={`link-${link.from}-${link.to}`} {...link} />
                ))}
                {frame.arrows.map((arrow) => (
                    <ArrowLine key={`${arrow.from}-${arrow.to}`} {...arrow} />
                ))}
            </svg>
        </div>
    );
}

/** For each cell, its notes that this frame strikes or earlier frames ruled out. */
function noteStates({ struck, gone }: Frame): Map<CellIndex, Map<Digit, NoteState>> {
    const states = new Map<CellIndex, Map<Digit, NoteState>>();
    const add = (notes: readonly CellDigit[], state: NoteState) => {
        for (const { cell, digit } of notes) {
            const cellStates = states.get(cell) ?? new Map<Digit, NoteState>();
            states.set(cell, cellStates.set(digit, state));
        }
    };
    add(gone, 'gone');
    add(struck, 'struck');
    return states;
}

/** `empty, notes 5; 3 and 8 ruled out`. */
function describeNotes(notes: readonly Digit[], states?: ReadonlyMap<Digit, NoteState>): string {
    if (notes.length === 0) return 'empty';
    const left = notes.filter((digit) => !states?.has(digit));
    const ruledOut = notes.filter((digit) => states?.has(digit));
    const shown = `empty, notes ${left.length > 0 ? left.join(', ') : 'none'}`;
    return ruledOut.length > 0 ? `${shown}; ${listDigits(ruledOut)} ruled out` : shown;
}

/** How far each end stops short of the centre of its cell, in cells. */
const START_GAP = 0.22;
const END_GAP = 0.36;
const HEAD_LENGTH = 0.26;
const HEAD_WIDTH = 0.2;
/** How far a link stops short of the centre of each cell, in cells. */
const LINK_GAP = 0.3;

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

/** Dashed, with no head, since a link runs both ways. */
function LinkLine({ from, to }: Link) {
    const [x1, y1] = centre(from);
    const [x2, y2] = centre(to);
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
    const [start, end] = [
        [x1 + dx * LINK_GAP, y1 + dy * LINK_GAP],
        [x2 - dx * LINK_GAP, y2 - dy * LINK_GAP],
    ].map((point) => point.map(round));
    return (
        <g data-link-from={from} data-link-to={to}>
            <line x1={start[0]} y1={start[1]} x2={end[0]} y2={end[1]} />
        </g>
    );
}

/** `; blue` for a cell in one of a chain's colours. */
function colourOf(mark?: Mark): string {
    return mark === 'colourA' || mark === 'colourB' ? `; ${COLOUR_NAMES[mark]}` : '';
}

function centre(cell: CellIndex): [number, number] {
    return [(cell % 9) + 0.5, Math.floor(cell / 9) + 0.5];
}

const round = (value: number) => Math.round(value * 1000) / 1000;

function describe(cell: CellIndex): string {
    return `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}`;
}
