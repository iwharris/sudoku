import { createBoard, isGiven, type Board, type CellIndex } from './board';
import { ALL_CANDIDATES, type CandidateMask } from './candidates';
import { isDigit } from './digits';
import { formatValues, parseValues } from './format';
import { CELL_COUNT, CELLS } from './houses';
import { applyMove, type CellDigit, type Move } from './moves';

export const SAVE_VERSION = 1;

/** A game as plain JSON data. */
export interface SavedGame {
    readonly version: number;
    readonly givens: string;
    readonly values: string;
    readonly candidates: readonly CandidateMask[];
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
    const { givens, values, candidates } = boards[position];
    return {
        version: SAVE_VERSION,
        givens: formatValues(givens),
        values: formatValues(values),
        candidates,
        moves,
        position,
    };
}

/**
 * Reads saved data that may be corrupt or from another version. Undo history is kept only if
 * replaying the moves gives the saved board. Otherwise the game continues from the saved board
 * with no history, and its history stays unavailable each time it is restored. Returns null if
 * the board itself is unusable.
 */
export function loadHistory(saved: unknown): History | null {
    if (!isRecord(saved)) return null;
    const board = readBoard(saved);
    if (!board) return null;
    return replay(saved, board) ?? { boards: [board], moves: [], position: 0 };
}

function readBoard({ givens, values, candidates }: Record<string, unknown>): Board | null {
    if (typeof givens !== 'string' || typeof values !== 'string') return null;
    if (!Array.isArray(candidates) || candidates.length !== CELL_COUNT) return null;
    if (!candidates.every(isCandidateMask)) return null;
    try {
        const board: Board = {
            ...createBoard(parseValues(givens)),
            values: parseValues(values),
            candidates,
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
    const { version, moves, position } = saved;
    if (version !== SAVE_VERSION) return null;
    if (!Array.isArray(moves) || !moves.every(isMove)) return null;
    if (!isIntegerBetween(position, 0, moves.length)) return null;

    const boards = [createBoard(expected.givens)];
    for (const move of moves) boards.push(applyMove(boards[boards.length - 1], move));
    return sameBoard(boards[position], expected) ? { boards, moves, position } : null;
}

function sameBoard(a: Board, b: Board): boolean {
    return CELLS.every(
        (cell) => a.values[cell] === b.values[cell] && a.candidates[cell] === b.candidates[cell]
    );
}

function isMove(value: unknown): value is Move {
    if (!isRecord(value)) return false;
    switch (value.type) {
        case 'setValue':
        case 'toggleCandidate':
            return isCellDigit(value);
        case 'clearValue':
            return isCell(value.cell);
        case 'eliminate':
            return Array.isArray(value.targets) && value.targets.every(isCellDigit);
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

function isCandidateMask(value: unknown): value is CandidateMask {
    return isIntegerBetween(value, 0, ALL_CANDIDATES);
}

function isIntegerBetween(value: unknown, min: number, max: number): value is number {
    return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}
