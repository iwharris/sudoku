import { createBoard, type Board } from './board';
import { autoCandidates, maskOf, type CandidateMask } from './candidates';
import { isDigit, type Digit } from './digits';
import { parseValues } from './format';
import { CELL_COUNT } from './houses';

/** Lines of a drawn grid with no cells on them, whose `+` doesn't mark a placed digit. */
const DIVIDERS = /^[\s|+-]+$/gm;
const DECORATION = /[\s|-]/g;

/**
 * Reads a board at any point in a game, in the notation of HoDoKu's library format:
 * `<cells>` or `<cells>:<removed notes>`.
 *
 * - Cells are as in `parseValues`, except that a `+` before a digit means the player placed it.
 * - Removed notes are digit, row, column, so `436` takes 4 out of row 3, column 6. Spaces or commas
 *   separate them.
 * - With the `:`, every empty cell gets the notes its peers allow, less the removed ones. Without it
 *   there are no notes.
 *
 * Whole library lines, which start with `:`, work too. Their other fields are ignored. The board may
 * break the rules or have no solution, as with `createBoard`.
 */
export function parsePosition(text: string): Board {
    const fields = text.trim().split(':');
    const isLibraryLine = fields[0] === '' && fields.length > 1;
    if (!isLibraryLine && fields.length > 2) {
        throw new SyntaxError('Expected one ":" at most, between the cells and the removed notes');
    }
    const [cells = '', removed] = isLibraryLine ? [fields[3], fields[4] ?? ''] : fields;

    const board = parseCells(cells);
    if (removed === undefined) return board;
    const noted = { ...board, ruledOut: parseRemoved(removed) };
    // The player's own notes match, so that the board looks the same with auto-fill on or off.
    return { ...noted, candidates: autoCandidates(noted) };
}

function parseCells(text: string): Board {
    const cells = text.replace(DIVIDERS, '').replace(DECORATION, '');
    const stray = /\+(?![1-9])/.exec(cells);
    if (stray) throw new SyntaxError('Expected a digit from 1 to 9 after every "+"');

    const values = parseValues(cells);
    const givens = parseValues(cells.replace(/\+\d/g, '.'));
    return { ...createBoard(givens), values };
}

function parseRemoved(text: string): CandidateMask[] {
    const masks = new Array<CandidateMask>(CELL_COUNT).fill(0);
    for (const note of text.split(/[\s,]+/).filter(Boolean)) {
        const [digit, row, column] = Array.from(note, Number);
        if (note.length !== 3 || ![digit, row, column].every(isDigit)) {
            throw new SyntaxError(
                `Expected a removed note as digit, row, column, such as 436, got "${note}"`
            );
        }
        masks[(row - 1) * 9 + column - 1] |= maskOf(digit as Digit);
    }
    return masks;
}
