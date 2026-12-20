import { BOXES, COLUMNS, ROWS } from '../houses';

/** Boxes come first because they are the easiest to scan by eye. */
export const SCAN_ORDER = [...BOXES, ...ROWS, ...COLUMNS];
