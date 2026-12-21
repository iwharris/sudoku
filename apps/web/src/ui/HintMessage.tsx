import { HOUSES, type CellIndex, type Digit, type House, type Step } from '@sudoku/core';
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

/** `rows 2 and 7`, for lines of one type. */
function describeLines(lines: readonly House[]): string {
    return `${lines[0].type}s ${listDigits(lines.map(({ index }) => index + 1))}`;
}

/** A cell's notes in the step's evidence. */
function digitsOf({ evidence }: Step, cell: CellIndex): Digit[] {
    return evidence.candidates.filter((note) => note.cell === cell).map(({ digit }) => digit);
}

/**
 * A colour is ruled out when two of its cells share a house, which the hint names. Otherwise the
 * removed notes are outside the chain, in cells that see both colours.
 */
function describeColouring({ eliminations, evidence }: Step): string {
    const { digit } = eliminations[0];
    const chain = `Simple colouring: following the ${digit}s that have only two places in a house, the cells split into two sets, and one of them holds every ${digit}.`;
    const ruledOut = evidence.colours?.find((colour) => colour.includes(eliminations[0].cell));
    const clash =
        ruledOut &&
        HOUSES.find((house) => ruledOut.filter((cell) => house.cells.includes(cell)).length > 1);
    return clash
        ? `${chain} One set would put two ${digit}s in ${describeHouse(clash)}, so none of its cells can be ${digit}.`
        : `${chain} So no cell that sees both sets can be ${digit}.`;
}

/** The step that ruled out notes and so freed the hinted cell. */
function describeRemoval(step: Step): string {
    const { technique, evidence } = step;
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
        case 'xWing':
        case 'swordfish': {
            const half = evidence.houses.length / 2;
            const [bases, covers] = [evidence.houses.slice(0, half), evidence.houses.slice(half)];
            return `${technique === 'xWing' ? 'X-Wing' : 'Swordfish'}: the ${digits[0]}s in ${describeLines(bases)} are all in ${describeLines(covers)}, so no other cell of those ${covers[0].type}s can be ${digits[0]}.`;
        }
        case 'xyWing': {
            const [pivot, pincerX, pincerY] = evidence.cells.map(describeCell);
            const [x, y] = digitsOf(step, evidence.cells[0]);
            const z = step.eliminations[0].digit;
            return `XY-Wing: ${pivot} is ${x} or ${y}, so ${pincerX} or ${pincerY} is ${z}, and no cell that sees both of them can be ${z}.`;
        }
        case 'simpleColouring':
            return describeColouring(step);
        default:
            throw new Error(`A ${technique} places a digit, so it never frees a cell`);
    }
}
