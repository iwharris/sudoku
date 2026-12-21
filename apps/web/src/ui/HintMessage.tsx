import type { Step } from '@sudoku/core';
import { describeCell, describeHouse, listDigits } from '../game/describe';
import type { ShownHint } from '../game/useGame';
import styles from './HintMessage.module.css';

/** Always rendered, because screen readers only announce changes to a region they already know. */
export function HintMessage({ hint }: { hint: ShownHint | null }) {
    return (
        <p role="status" aria-label="Hint" className={styles.message}>
            {hint && describeHint(hint)}
        </p>
    );
}

function describeHint({ hint, cell, explained }: ShownHint): string {
    if (hint.type === 'mistake') {
        return `The ${hint.mistake.digit} in ${describeCell(cell)} is wrong. Erase or replace it.`;
    }
    if (explained && hint.via) {
        const [{ digit }] = hint.step.placements;
        return `${describeRemoval(hint.via)} That leaves ${digit} for this cell.`;
    }
    return explained
        ? describeStep(hint.step)
        : `Look at ${describeCell(cell)}. Press Hint again for the digit and the reason.`;
}

function describeStep({ technique, placements, evidence }: Step): string {
    const digit = placements[0]?.digit;
    switch (technique) {
        case 'hiddenSingle':
            return `Hidden single: ${digit}. It fits nowhere else in this ${evidence.houses[0].type}.`;
        case 'nakedSingle':
            return `Naked single: ${digit}. No other digit fits in this cell.`;
        case 'pointing':
        case 'claiming':
        case 'nakedPair':
        case 'nakedTriple':
        case 'hiddenPair':
        case 'hiddenTriple':
        case 'xWing':
        case 'swordfish':
        case 'xyWing':
        case 'simpleColouring':
            throw new Error(`A hint is always a placement, never a ${technique}`);
        case 'fallback':
            return `It’s ${digit}, from the solution. Hints can’t explain this one yet.`;
    }
}

const COUNTS = ['', '', 'two', 'three'];

const ADVANCED_NAMES = {
    xWing: 'X-Wing',
    swordfish: 'Swordfish',
    xyWing: 'XY-Wing',
    simpleColouring: 'Simple colouring',
} as const;

/** The step that ruled out notes and so freed the hinted cell. */
function describeRemoval({ technique, evidence }: Step): string {
    const [first, second] = evidence.houses.map(describeHouse);
    const digits = [...new Set(evidence.candidates.map(({ digit }) => digit))].sort(
        (a, b) => a - b
    );
    const count = COUNTS[evidence.cells.length];
    switch (technique) {
        case 'pointing':
            return `Pointing: the ${digits[0]}s in ${first} are all in ${second}, so no other cell of ${second} can be ${digits[0]}.`;
        case 'claiming':
            return `Claiming: the ${digits[0]}s in ${first} are all in ${second}, so no other cell of that box can be ${digits[0]}.`;
        case 'nakedPair':
        case 'nakedTriple':
            return `${technique === 'nakedPair' ? 'Naked pair' : 'Naked triple'}: ${count} cells of ${first} hold only ${listDigits(digits)} between them, so no other cell of ${first} can be ${listDigits(digits, 'or')}.`;
        case 'hiddenPair':
        case 'hiddenTriple':
            return `${technique === 'hiddenPair' ? 'Hidden pair' : 'Hidden triple'}: in ${first}, ${listDigits(digits)} fit in only ${count} cells, so those cells can’t hold any other digit.`;
        // Until each has its own line, so a hint still works on a board that needs one.
        case 'xWing':
        case 'swordfish':
        case 'xyWing':
        case 'simpleColouring':
            return `${ADVANCED_NAMES[technique]} rules out notes elsewhere on the board.`;
        default:
            throw new Error(`A ${technique} places a digit, so it never frees a cell`);
    }
}
