import type { Step } from '@sudoku/core';
import { describeCell } from '../game/describe';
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
    return explained
        ? describeStep(hint.step)
        : `Look at ${describeCell(cell)}. Press Hint again for the digit and the reason.`;
}

function describeStep({ technique, placements: [{ digit }], evidence }: Step): string {
    switch (technique) {
        case 'hiddenSingle':
            return `Hidden single: ${digit}. It fits nowhere else in this ${evidence.houses[0].type}.`;
        case 'nakedSingle':
            return `Naked single: ${digit}. No other digit fits in this cell.`;
        // Hints only show placements until the removal that freed the cell is named.
        case 'pointing':
        case 'claiming':
        case 'nakedPair':
        case 'nakedTriple':
        case 'hiddenPair':
        case 'hiddenTriple':
            return `It’s ${digit}.`;
        case 'fallback':
            return `It’s ${digit}, from the solution. Hints can’t explain this one yet.`;
    }
}
