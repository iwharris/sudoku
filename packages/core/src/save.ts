import { createBoard, isGiven, type Board, type CellIndex } from './board';
import { ALL_CANDIDATES, type CandidateMask } from './candidates';
import { isDigit } from './digits';
import { formatValues, parseValues } from './format';
import { CELL_COUNT, CELLS } from './houses';
import { applyMove, type CellDigit, type Move } from './moves';

export const SAVE_VERSION = 1;

export interface SavedBoard {
    readonly values: string;
    readonly candidates: readonly CandidateMask[];
    /** Missing from games saved before auto-fill. */
    readonly ruledOut?: readonly CandidateMask[];
}

/** A game as plain JSON data. */
export interface SavedGame {
    readonly version: number;
    readonly givens: string;
    /** The board that `moves` start from. */
    readonly start: SavedBoard;
    /** The board after `position` moves, which is kept even if the moves can't be replayed. */
    readonly board: SavedBoard;
    readonly moves: readonly Move[];
    /** How many of `moves` are applied. The rest can be redone. */
    readonly position: number;
}

export interface History {
    /** `boards[n]` is the board after `n` moves, so there is one more board than moves. */
    readonly boards: readonly Board[];
    readonly moves: readonly Move[];
    readonly position: number;
}

export function saveHistory({ boards, moves, position }: History): SavedGame {
    return {
        version: SAVE_VERSION,
        givens: formatValues(boards[0].givens),
        start: saveBoard(boards[0]),
        board: saveBoard(boards[position]),
        moves,
        position,
    };
}

function saveBoard({ values, candidates, ruledOut }: Board): SavedBoard {
    return { values: formatValues(values), candidates, ruledOut };
}

/**
 * Reads saved data that may be corrupt or from another version. Undo history is kept only if
 * replaying the moves gives the saved board. Otherwise the game continues from the saved board
 * and starts a new history there. Returns null if the board itself is unusable.
 */
export function loadHistory(saved: unknown): History | null {
    if (!isRecord(saved)) return null;
    const board = readBoard(saved.givens, saved.board);
    if (!board) return null;
    return replay(saved, board) ?? { boards: [board], moves: [], position: 0 };
}

function readBoard(givens: unknown, saved: unknown): Board | null {
    if (!isRecord(saved)) return null;
    const { values: savedValues, candidates, ruledOut } = saved;
    if (typeof givens !== 'string' || typeof savedValues !== 'string') return null;
    if (!isCandidateMasks(candidates)) return null;
    try {
        const values = parseValues(savedValues);
        const start = createBoard(parseValues(givens));
        const board: Board = {
            ...start,
            values,
            // Filled cells never have notes, so any in the save are dropped.
            candidates: candidates.map((mask, cell) => (values[cell] === 0 ? mask : 0)),
            // Not worth losing the game over, so unusable ones count as none.
            ruledOut: isCandidateMasks(ruledOut) ? ruledOut : start.ruledOut,
        };
        const keepsGivens = CELLS.every(
            (cell) => !isGiven(board, cell) || board.values[cell] === board.givens[cell]
        );
        return keepsGivens ? board : null;
    } catch {
        return null;
    }
}

function replay(saved: Record<string, unknown>, expected: Board): History | null {
    const { version, givens, moves, position } = saved;
    const start = readBoard(givens, saved.start);
    if (version !== SAVE_VERSION || !start) return null;
    if (!Array.isArray(moves) || !moves.every(isMove)) return null;
    if (!isIntegerBetween(position, 0, moves.length)) return null;

    const boards = [start];
    for (const move of moves) boards.push(applyMove(boards[boards.length - 1], move));
    return sameBoard(boards[position], expected) ? { boards, moves, position } : null;
}

function sameBoard(a: Board, b: Board): boolean {
    return CELLS.every(
        (cell) =>
            a.values[cell] === b.values[cell] &&
            a.candidates[cell] === b.candidates[cell] &&
            a.ruledOut[cell] === b.ruledOut[cell]
    );
}

function isMove(value: unknown): value is Move {
    if (!isRecord(value)) return false;
    switch (value.type) {
        case 'setValue':
            return isCellDigit(value);
        case 'toggleCandidate':
            return isCellDigit(value) && isOptionalBoolean((value as { auto?: unknown }).auto);
        case 'clearValue':
            return isCell(value.cell);
        case 'eliminate':
            return (
                Array.isArray(value.targets) &&
                value.targets.every(isCellDigit) &&
                isOptionalBoolean(value.auto)
            );
        case 'fillCandidates':
            return true;
        default:
            return false;
    }
}

function isCellDigit(value: unknown): value is CellDigit {
    return isRecord(value) && isCell(value.cell) && isDigit(value.digit);
}

function isCell(value: unknown): value is CellIndex {
    return isIntegerBetween(value, 0, CELL_COUNT - 1);
}

function isOptionalBoolean(value: unknown): value is boolean | undefined {
    return value === undefined || typeof value === 'boolean';
}

function isCandidateMasks(value: unknown): value is CandidateMask[] {
    return Array.isArray(value) && value.length === CELL_COUNT && value.every(isCandidateMask);
}

function isCandidateMask(value: unknown): value is CandidateMask {
    return isIntegerBetween(value, 0, ALL_CANDIDATES);
}

function isIntegerBetween(value: unknown, min: number, max: number): value is number {
    return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}
