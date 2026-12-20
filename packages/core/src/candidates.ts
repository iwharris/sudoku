import type { Board, Values } from './board';
import { DIGITS, type Digit } from './digits';
import { PEERS } from './houses';

/** A set of digits as 9 bits, where bit 0 is digit 1. */
export type CandidateMask = number;

export const ALL_CANDIDATES: CandidateMask = 0b111_111_111;

export function maskOf(...digits: readonly Digit[]): CandidateMask {
    return digits.reduce((mask, digit) => mask | (1 << (digit - 1)), 0);
}

export function hasCandidate(mask: CandidateMask, digit: Digit): boolean {
    return (mask & (1 << (digit - 1))) !== 0;
}

export function digitsIn(mask: CandidateMask): Digit[] {
    return DIGITS.filter((digit) => hasCandidate(mask, digit));
}

/** For each empty cell, the digits that no peer already holds. Filled cells get an empty set. */
export function computeCandidates(values: Values): CandidateMask[] {
    return values.map((value, cell) => {
        if (value !== 0) return 0;
        let mask = ALL_CANDIDATES;
        for (const peer of PEERS[cell]) {
            const digit = values[peer];
            if (digit !== 0) mask &= ~(1 << (digit - 1));
        }
        return mask;
    });
}

/** The notes to show under auto-fill: every possible digit, less those the player ruled out. */
export function autoCandidates({ values, ruledOut }: Board): CandidateMask[] {
    return computeCandidates(values).map((mask, cell) => mask & ~ruledOut[cell]);
}
