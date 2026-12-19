import { createBoard, type Board, type Values } from './board';
import type { Digit } from './digits';
import { CELL_COUNT } from './houses';

const DECORATION = /[\s|+-]/g;

/**
 * Reads 81 cells, row by row. `.`, `0` and `_` are empty. Whitespace, `|`, `-` and `+`
 * are ignored, so boards drawn as a grid parse too.
 */
export function parseValues(text: string): Values {
    const cells = text.replace(DECORATION, '');
    if (cells.length !== CELL_COUNT) {
        throw new SyntaxError(`Expected ${CELL_COUNT} cells, got ${cells.length}`);
    }
    return Array.from(cells, (char, cell) => {
        if (char === '.' || char === '_') return 0;
        if (char >= '0' && char <= '9') return Number(char) as Digit | 0;
        throw new SyntaxError(`Unexpected character "${char}" at cell ${cell}`);
    });
}

export function parseBoard(text: string): Board {
    return createBoard(parseValues(text));
}

/** The inverse of `parseValues`: 81 characters with `.` for empty cells. */
export function formatValues(values: Values): string {
    return values.map((value) => value || '.').join('');
}
