import { HOUSES, type House, type Step } from '@sudoku/core';

export interface ColourClash {
    /** Which of `evidence.colours` is ruled out. */
    readonly colour: 0 | 1;
    /** The first house, rows then columns then boxes, holding two cells of that colour. */
    readonly house: House;
}

/**
 * For a simple colouring step that rules out a whole colour, because two of its cells share a
 * house: that colour and house. Null when it rules out cells outside the chain instead.
 */
export function colourClash({ eliminations, evidence }: Step): ColourClash | null {
    const colour = evidence.colours?.findIndex((cells) => cells.includes(eliminations[0]?.cell));
    if (colour === undefined || colour < 0) return null;
    const cells = evidence.colours![colour];
    const house = HOUSES.find(
        (other) => cells.filter((cell) => other.cells.includes(cell)).length > 1
    );
    return house ? { colour: colour as 0 | 1, house } : null;
}
