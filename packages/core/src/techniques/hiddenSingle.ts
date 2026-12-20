import { hasCandidate } from '../candidates';
import { DIGITS } from '../digits';
import { BOXES, COLUMNS, ROWS } from '../houses';
import type { Technique } from './step';

/** Boxes come first because they are the easiest to scan by eye. */
const SCAN_ORDER = [...BOXES, ...ROWS, ...COLUMNS];

/** A digit that fits in only one cell of a house. */
export const hiddenSingle: Technique = ({ candidates }) => {
    for (const house of SCAN_ORDER) {
        for (const digit of DIGITS) {
            const cells = house.cells.filter((cell) => hasCandidate(candidates[cell], digit));
            if (cells.length !== 1) continue;
            const placement = { cell: cells[0], digit };
            return {
                technique: 'hiddenSingle',
                placements: [placement],
                eliminations: [],
                evidence: { cells, houses: [house], candidates: [placement] },
            };
        }
    }
    return null;
};
