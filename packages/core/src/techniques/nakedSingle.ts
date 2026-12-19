import { digitsIn } from '../candidates';
import { CELLS, HOUSES_OF } from '../houses';
import type { Technique } from './step';

/** A cell with only one candidate left. */
export const nakedSingle: Technique = ({ candidates }) => {
    for (const cell of CELLS) {
        const digits = digitsIn(candidates[cell]);
        if (digits.length !== 1) continue;
        const placement = { cell, digit: digits[0] };
        return {
            technique: 'nakedSingle',
            placements: [placement],
            eliminations: [],
            evidence: { cells: [cell], houses: HOUSES_OF[cell], candidates: [placement] },
        };
    }
    return null;
};
