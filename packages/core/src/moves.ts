import { isGiven, type Board, type CellIndex } from './board';
import { computeCandidates, maskOf, type CandidateMask } from './candidates';
import type { Digit } from './digits';
import { PEERS } from './houses';

export interface CellDigit {
    readonly cell: CellIndex;
    readonly digit: Digit;
}

export type Move =
    | { readonly type: 'setValue'; readonly cell: CellIndex; readonly digit: Digit }
    | { readonly type: 'clearValue'; readonly cell: CellIndex }
    | { readonly type: 'toggleCandidate'; readonly cell: CellIndex; readonly digit: Digit }
    | { readonly type: 'eliminate'; readonly targets: readonly CellDigit[] }
    | { readonly type: 'fillCandidates' };

/**
 * Returns the board after a move, or the same board object if the move changes nothing.
 * Moves on a given, or on a cell that is off the board, change nothing.
 */
export function applyMove(board: Board, move: Move): Board {
    switch (move.type) {
        case 'setValue':
            return setValue(board, move.cell, move.digit);
        case 'clearValue':
            return clearValue(board, move.cell);
        case 'toggleCandidate':
            return toggleCandidate(board, move.cell, move.digit);
        case 'eliminate':
            return eliminate(board, move.targets);
        case 'fillCandidates':
            return withCandidates(board, computeCandidates(board.values));
    }
}

/** Also drops the cell's notes, and the digit from its peers' notes. */
function setValue(board: Board, cell: CellIndex, digit: Digit): Board {
    if (isGiven(board, cell) || board.values[cell] === digit) return board;

    const values = [...board.values];
    values[cell] = digit;
    const candidates = [...board.candidates];
    candidates[cell] = 0;
    for (const peer of PEERS[cell]) candidates[peer] &= ~maskOf(digit);
    return { ...board, values, candidates };
}

function clearValue(board: Board, cell: CellIndex): Board {
    if (isGiven(board, cell) || board.values[cell] === 0) return board;

    const values = [...board.values];
    values[cell] = 0;
    return { ...board, values };
}

function toggleCandidate(board: Board, cell: CellIndex, digit: Digit): Board {
    if (board.values[cell] !== 0) return board;

    const candidates = [...board.candidates];
    candidates[cell] ^= maskOf(digit);
    return { ...board, candidates };
}

function eliminate(board: Board, targets: readonly CellDigit[]): Board {
    const candidates = [...board.candidates];
    for (const { cell, digit } of targets) {
        if (board.values[cell] === 0) candidates[cell] &= ~maskOf(digit);
    }
    return withCandidates(board, candidates);
}

function withCandidates(board: Board, candidates: readonly CandidateMask[]): Board {
    const unchanged = candidates.every((mask, cell) => mask === board.candidates[cell]);
    return unchanged ? board : { ...board, candidates };
}
