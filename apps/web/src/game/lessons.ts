import {
    BOXES,
    COLUMNS,
    HOUSES_OF,
    nextStep,
    parsePosition,
    PEERS,
    ROWS,
    type Board,
    type CellDigit,
    type CellIndex,
    type Digit,
    type House,
    type Step,
    type TechniqueId,
} from '@sudoku/core';
import { describeCell, describeHouse, listDigits } from './describe';

export type LessonLevel = 'easy' | 'moderate' | 'advanced';

export const LESSON_LEVELS: readonly LessonLevel[] = ['easy', 'moderate', 'advanced'];

export interface Lesson {
    /** In the address, as `#learn/<slug>`. */
    readonly slug: string;
    readonly technique: Exclude<TechniqueId, 'fallback'>;
    readonly level: LessonLevel;
    readonly title: string;
    /** One line for the list of lessons. */
    readonly summary: string;
    /** The first frame, before the example. */
    readonly intro: string;
    /**
     * The example, in the notation of test boards, so `#board=<position>` opens it to play. The
     * technique must be the first deduction `nextStep` finds in it, which a test checks.
     */
    readonly position: string;
}

/** Easiest first, which is also the order they are listed in. */
export const LESSONS: readonly Lesson[] = [
    {
        slug: 'hidden-single',
        technique: 'hiddenSingle',
        level: 'easy',
        title: 'Hidden single',
        summary: 'A digit that has only one place left in a row, column or box.',
        intro: 'Every row, column and box needs each digit once. When the digits already on the board rule out all but one cell of a house for some digit, that digit goes in the cell that is left, whatever else could fit there.',
        position:
            '4.5..1.727...45..1.13....9..7...8136...4.7...1583...2..6....24.2..65...334.1..7.5',
    },
    {
        slug: 'naked-single',
        technique: 'nakedSingle',
        level: 'easy',
        title: 'Naked single',
        summary: 'A cell where only one digit can go.',
        intro: 'A cell can’t hold any digit that is already in its row, column or box. When those three houses between them hold eight different digits, the ninth is the only one left for the cell.',
        position:
            '.23.1.6...975.6..35..3........26.9....8...3....9+873.......+52..14+7+21+3856+9..5.4.83+2',
    },
];

/**
 * How a cell is drawn in a frame. `house` is where to look, `focus` the cell in question,
 * `source` a digit that does the ruling out, `ruledOut` a cell it rules out, and `answer` the
 * cell the deduction fills.
 */
export type Mark = 'house' | 'focus' | 'source' | 'ruledOut' | 'answer';

export interface Arrow {
    readonly from: CellIndex;
    readonly to: CellIndex;
}

/** One press of Next. */
export interface Frame {
    readonly text: string;
    readonly marks: ReadonlyMap<CellIndex, Mark>;
    readonly arrows: readonly Arrow[];
    /** Digits the lesson has filled in so far, which the board doesn't hold. */
    readonly placed: readonly CellDigit[];
}

export interface WalkThrough {
    readonly board: Board;
    readonly frames: readonly Frame[];
}

/** Builds the frames of a lesson from the step that `nextStep` finds in its example. */
export function walkThrough(lesson: Lesson): WalkThrough {
    const board = parsePosition(lesson.position);
    const step = nextStep(board);
    if (step?.technique !== lesson.technique) {
        throw new Error(`The example for ${lesson.title} doesn’t start with a ${lesson.title}`);
    }
    const intro: Frame = { text: lesson.intro, marks: new Map(), arrows: [], placed: [] };
    const frames =
        step.technique === 'hiddenSingle' ? hiddenSingle(board, step) : nakedSingle(board, step);
    return { board, frames: [intro, ...frames] };
}

function hiddenSingle(board: Board, step: Step): Frame[] {
    const [house] = step.evidence.houses;
    const [placement] = step.placements;
    const { cell: answer, digit } = placement;
    const name = describeHouse(house);
    const empty = house.cells.filter((cell) => board.values[cell] === 0);

    const marks = new Map<CellIndex, Mark>(house.cells.map((cell) => [cell, 'house']));
    const frames: Frame[] = [
        {
            text: `Where can the ${digit} go in ${name}? It needs one, and ${empty.length} of its cells are empty.`,
            marks: new Map(marks),
            arrows: [],
            placed: [],
        },
    ];

    for (const { blocker, source, cells } of blockers(board, house, digit, answer)) {
        for (const cell of cells) marks.set(cell, 'ruledOut');
        marks.set(source, 'source');
        const where = describeHouse(blocker);
        frames.push({
            text: `There’s a ${digit} in ${where} already, so ${where} can’t have another. That rules out ${count(cells.length)} in ${name}.`,
            marks: new Map(marks),
            arrows: arrowsFrom(source, blocker, cells),
            placed: [],
        });
    }

    marks.set(answer, 'answer');
    frames.push({
        text: `That leaves ${describeCell(answer)} as the only place for the ${digit} in ${name}. Other digits may fit there too, but this is where the ${digit} has to go.`,
        marks,
        arrows: [],
        placed: [placement],
    });
    return frames;
}

interface Blocker {
    readonly blocker: House;
    readonly source: CellIndex;
    readonly cells: readonly CellIndex[];
}

/**
 * The houses whose copy of the digit rules out the other empty cells, the ones that rule out the
 * most first. Rows and columns come before boxes, because a line across the board is easier to
 * follow by eye.
 */
function blockers(board: Board, house: House, digit: Digit, answer: CellIndex): Blocker[] {
    const options = [...ROWS, ...COLUMNS, ...BOXES].flatMap((other) => {
        const source = other.cells.find((cell) => board.values[cell] === digit);
        return other !== house && source !== undefined ? [{ blocker: other, source }] : [];
    });
    let left = house.cells.filter((cell) => board.values[cell] === 0 && cell !== answer);
    const chosen: Blocker[] = [];
    while (left.length > 0) {
        const best = options
            .map((option) => ({
                ...option,
                cells: left.filter((cell) => option.blocker.cells.includes(cell)),
            }))
            .reduce((a, b) => (b.cells.length > a.cells.length ? b : a));
        // Only notes the example removed by hand could rule out the rest, and lessons have none.
        if (best.cells.length === 0) break;
        chosen.push(best);
        left = left.filter((cell) => !best.cells.includes(cell));
    }
    return chosen;
}

/** Along a row or column one arrow covers every cell. Within a box, one arrow each. */
function arrowsFrom(source: CellIndex, house: House, cells: readonly CellIndex[]): Arrow[] {
    if (house.type === 'box') return cells.map((to) => ({ from: source, to }));
    const distance = (cell: CellIndex) => Math.abs(cell - source);
    const farthest = cells.reduce((a, b) => (distance(b) > distance(a) ? b : a));
    return [{ from: source, to: farthest }];
}

/** The other way round: along a line, one arrow from the farthest digit covers the rest. */
function arrowsTo(target: CellIndex, house: House, sources: readonly CellIndex[]): Arrow[] {
    if (house.type === 'box') return sources.map((from) => ({ from, to: target }));
    const distance = (cell: CellIndex) => Math.abs(cell - target);
    const farthest = sources.reduce((a, b) => (distance(b) > distance(a) ? b : a));
    return [{ from: farthest, to: target }];
}

function nakedSingle(board: Board, step: Step): Frame[] {
    const [placement] = step.placements;
    const { cell, digit } = placement;
    const marks = new Map<CellIndex, Mark>(PEERS[cell].map((peer) => [peer, 'house']));
    marks.set(cell, 'focus');
    const frames: Frame[] = [
        {
            text: `Which digits can go in ${describeCell(cell)}? Look along its row and column, and around its box.`,
            marks: new Map(marks),
            arrows: [],
            placed: [],
        },
    ];

    const seen = new Set<Digit>();
    for (const house of HOUSES_OF[cell]) {
        const sources = house.cells.filter((peer) => {
            const value = board.values[peer];
            return value !== 0 && !seen.has(value);
        });
        if (sources.length === 0) continue;
        const digits = sources.map((source) => board.values[source] as Digit).sort((a, b) => a - b);
        const verb = seen.size === 0 ? 'already has' : 'adds';
        for (const source of sources) {
            seen.add(board.values[source] as Digit);
            marks.set(source, 'source');
        }
        frames.push({
            text: `Its ${house.type} ${verb} ${listDigits(digits)}.`,
            marks: new Map(marks),
            arrows: arrowsTo(cell, house, sources),
            placed: [],
        });
    }

    marks.set(cell, 'answer');
    frames.push({
        text: `That rules out ${seen.size} digits, so ${digit} is the only one that can go in ${describeCell(cell)}.`,
        marks,
        arrows: [],
        placed: [placement],
    });
    return frames;
}

function count(cells: number): string {
    return cells === 1 ? 'one cell' : `${cells} cells`;
}
