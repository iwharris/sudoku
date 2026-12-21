import type { CellIndex } from '../board';
import { hasCandidate } from '../candidates';
import { DIGITS, type Digit } from '../digits';
import { CELLS, HOUSES, PEERS, type House } from '../houses';
import type { Step, Technique } from './step';

interface Link {
    readonly house: House;
    readonly cells: readonly [CellIndex, CellIndex];
}

/**
 * Where a house has only two notes for a digit, one of them is the digit and the other isn't.
 * Chaining those pairs and giving their cells two colours, one colour holds the digit in every
 * cell and the other in none. If two cells of one colour share a house, that colour is the one
 * without it. A cell that sees both colours can't hold it either.
 */
export const simpleColouring: Technique = ({ candidates }) => {
    for (const digit of DIGITS) {
        const has = (cell: CellIndex) => hasCandidate(candidates[cell], digit);
        const links = HOUSES.flatMap((house): Link[] => {
            const cells = house.cells.filter(has);
            return cells.length === 2 ? [{ house, cells: [cells[0], cells[1]] }] : [];
        });
        const coloured = new Set<CellIndex>();
        for (const start of CELLS) {
            if (coloured.has(start) || !links.some(({ cells }) => cells.includes(start))) continue;
            const chain = colourChain(start, links);
            for (const cell of chain.colours.flat()) coloured.add(cell);
            if (chain.colours.flat().length < 3) continue;
            const step = wrap(chain, digit) ?? trap(chain, digit, has);
            if (step) return step;
        }
    }
    return null;
};

interface Chain {
    readonly colours: readonly [CellIndex[], CellIndex[]];
    readonly links: readonly Link[];
}

/** Colours every cell reachable from `start`, alternating along links. */
function colourChain(start: CellIndex, links: readonly Link[]): Chain {
    const colourOf = new Map<CellIndex, 0 | 1>([[start, 0]]);
    const used = new Set<Link>();
    const queue = [start];
    while (queue.length > 0) {
        const cell = queue.shift()!;
        for (const link of links) {
            if (!link.cells.includes(cell)) continue;
            used.add(link);
            const other = link.cells[0] === cell ? link.cells[1] : link.cells[0];
            if (colourOf.has(other)) continue;
            colourOf.set(other, colourOf.get(cell) === 0 ? 1 : 0);
            queue.push(other);
        }
    }
    const ofColour = (colour: 0 | 1) =>
        [...colourOf]
            .filter(([, c]) => c === colour)
            .map(([cell]) => cell)
            .sort((a, b) => a - b);
    return {
        colours: [ofColour(0), ofColour(1)],
        links: links.filter((link) => used.has(link)),
    };
}

/** Two cells of one colour in a house: that colour can't hold the digit anywhere. */
function wrap(chain: Chain, digit: Digit): Step | null {
    const clash = chain.colours.find((cells) =>
        cells.some((cell, i) => cells.slice(i + 1).some((other) => PEERS[cell].includes(other)))
    );
    return clash ? colouringStep(chain, digit, clash) : null;
}

/** Cells outside the chain that see a cell of each colour can't hold the digit. */
function trap(chain: Chain, digit: Digit, has: (cell: CellIndex) => boolean): Step | null {
    const [first, second] = chain.colours;
    const sees = (cell: CellIndex, cells: readonly CellIndex[]) =>
        cells.some((other) => PEERS[cell].includes(other));
    const trapped = CELLS.filter(
        (cell) =>
            has(cell) &&
            !first.includes(cell) &&
            !second.includes(cell) &&
            sees(cell, first) &&
            sees(cell, second)
    );
    return trapped.length > 0 ? colouringStep(chain, digit, trapped) : null;
}

function colouringStep(chain: Chain, digit: Digit, cells: readonly CellIndex[]): Step {
    const chainCells = chain.colours.flat().sort((a, b) => a - b);
    return {
        technique: 'simpleColouring',
        placements: [],
        eliminations: cells.map((cell) => ({ cell, digit })),
        evidence: {
            cells: chainCells,
            houses: chain.links.map(({ house }) => house),
            candidates: chainCells.map((cell) => ({ cell, digit })),
            colours: chain.colours,
        },
    };
}
