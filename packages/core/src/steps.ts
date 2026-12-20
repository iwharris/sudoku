import type { Board, Values } from './board';
import { computeCandidates, hasCandidate } from './candidates';
import type { Digit } from './digits';
import { CELLS } from './houses';
import { applyMove } from './moves';
import { isSolved } from './rules';
import { solve } from './solver';
import { hiddenSingle } from './techniques/hiddenSingle';
import { claiming, pointing } from './techniques/lockedCandidates';
import { nakedSingle } from './techniques/nakedSingle';
import type { Step, Technique } from './techniques/step';
import { hiddenPair, hiddenTriple, nakedPair, nakedTriple } from './techniques/subsets';

/** Easiest first. The first technique that applies wins. */
const TECHNIQUES: readonly Technique[] = [
    hiddenSingle,
    nakedSingle,
    pointing,
    claiming,
    nakedPair,
    hiddenPair,
    nakedTriple,
    hiddenTriple,
];

/**
 * The easiest deduction available, or null if no known technique applies or the board can't
 * be solved from here. It reasons from the player's notes when every empty cell has some and
 * none of them rules out the right digit, and from freshly computed candidates otherwise.
 */
export function nextStep(board: Board): Step | null {
    const solution = solve(board.values);
    return solution && findStep(prepare(board, solution));
}

/**
 * Solves a board one step at a time, filling in a `fallback` digit from the solution whenever
 * the techniques stall. Yields nothing if the board can't be solved from here.
 */
export function* solveSteps(board: Board): Generator<Step, void, undefined> {
    const solution = solve(board.values);
    if (!solution) return;
    let current = prepare(board, solution);
    while (!isSolved(current.values)) {
        const step = findStep(current) ?? fallback(current, solution);
        yield step;
        current = applyStep(current, step);
    }
}

export function applyStep(board: Board, { placements, eliminations }: Step): Board {
    const placed = placements.reduce(
        (current, { cell, digit }) => applyMove(current, { type: 'setValue', cell, digit }),
        board
    );
    return applyMove(placed, { type: 'eliminate', targets: eliminations });
}

function findStep(board: Board): Step | null {
    for (const technique of TECHNIQUES) {
        const step = technique(board);
        if (step) return step;
    }
    return null;
}

/** Swaps the player's notes for candidates that the techniques can rely on. */
function prepare(board: Board, solution: Values): Board {
    const legal = computeCandidates(board.values);
    const notesAreUsable = CELLS.every(
        (cell) =>
            board.values[cell] !== 0 ||
            hasCandidate(board.candidates[cell], solution[cell] as Digit)
    );
    const candidates = notesAreUsable
        ? legal.map((mask, cell) => mask & board.candidates[cell])
        : legal;
    return { ...board, candidates };
}

function fallback(board: Board, solution: Values): Step {
    const cell = board.values.indexOf(0);
    const placement = { cell, digit: solution[cell] as Digit };
    return {
        technique: 'fallback',
        placements: [placement],
        eliminations: [],
        evidence: { cells: [cell], houses: [], candidates: [placement] },
    };
}
