import { isGiven, type Board, type CellIndex } from './board';
import { autoCandidates, computeCandidates, maskOf, type CandidateMask } from './candidates';
import type { Digit } from './digits';
import { PEERS } from './houses';

export interface CellDigit {
    readonly cell: CellIndex;
    readonly digit: Digit;
}

/** Moves with `auto` change the auto-filled notes, and leave the player's own notes alone. */
export type Move =
    | { readonly type: 'setValue'; readonly cell: CellIndex; readonly digit: Digit }
    | { readonly type: 'clearValue'; readonly cell: CellIndex }
    | {
          readonly type: 'toggleCandidate';
          readonly cell: CellIndex;
          readonly digit: Digit;
          readonly auto?: boolean;
      }
    | {
          readonly type: 'eliminate';
          readonly targets: readonly CellDigit[];
          readonly auto?: boolean;
      }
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
            return move.auto
                ? toggleRuledOut(board, move.cell, move.digit)
                : toggleCandidate(board, move.cell, move.digit);
        case 'eliminate':
            return move.auto ? ruleOut(board, move.targets) : eliminate(board, move.targets);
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

/** A digit that a peer holds can't be toggled, since auto-fill wouldn't show it either way. */
function toggleRuledOut(board: Board, cell: CellIndex, digit: Digit): Board {
    const possible = computeCandidates(board.values)[cell];
    if (!(possible & maskOf(digit))) return board;

    const ruledOut = [...board.ruledOut];
    ruledOut[cell] ^= maskOf(digit);
    return { ...board, ruledOut };
}

function ruleOut(board: Board, targets: readonly CellDigit[]): Board {
    const shown = autoCandidates(board);
    const removed = targets.filter(({ cell, digit }) => shown[cell] & maskOf(digit));
    if (removed.length === 0) return board;

    const ruledOut = [...board.ruledOut];
    for (const { cell, digit } of removed) ruledOut[cell] |= maskOf(digit);
    return { ...board, ruledOut };
}

function withCandidates(board: Board, candidates: readonly CandidateMask[]): Board {
    const unchanged = candidates.every((mask, cell) => mask === board.candidates[cell]);
    return unchanged ? board : { ...board, candidates };
}
