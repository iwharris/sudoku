import {
    applyStep,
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
import { colourClash } from './colouring';
import { describeCell, describeHouse, describeLines, listDigits } from './describe';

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
    /** Which of simple colouring's two rules the example uses, for its lessons. */
    readonly rule?: 'trap' | 'wrap';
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
    {
        slug: 'pointing',
        technique: 'pointing',
        level: 'moderate',
        title: 'Pointing',
        summary: 'A digit confined to one row or column of a box.',
        intro: 'Sometimes every note for a digit in a box lies along one row or column. The box’s copy of that digit has to go somewhere on that line, so no other cell of the line, outside the box, can hold it.',
        position:
            '+7.64..9..9.23............7.61.7..+25+9..56.24+1+7+27...5+683.2........+6...97.8..7..61..:',
    },
    {
        slug: 'claiming',
        technique: 'claiming',
        level: 'moderate',
        title: 'Claiming',
        summary: 'A digit confined to one box within a row or column.',
        intro: 'Sometimes every note for a digit in a row or column falls inside one box. The line’s copy of that digit has to go in that box, so no other cell of the box can hold it.',
        position:
            '9.+3.1+5+7..5+6+482+7+3...17.3+95..7+382+64.+5...1+5+9+86+3+7+6..1+732+84..6.5.87.....86+4.3....4..+65:',
    },
    {
        slug: 'naked-pair',
        technique: 'nakedPair',
        level: 'moderate',
        title: 'Naked pair',
        summary: 'Two cells in a house that hold only the same two digits.',
        intro: 'When two cells of a row, column or box have only the same two notes, those two digits must fill those two cells, one each. No other cell of the house can hold either of them.',
        position:
            '...2....6..1....856.5817..+9.1....5.+7+56.798.2...7+1..+69+8...4718.337.+5+8+29..1..+9+36..+2:',
    },
    {
        slug: 'hidden-pair',
        technique: 'hiddenPair',
        level: 'moderate',
        title: 'Hidden pair',
        summary: 'Two digits that fit in only the same two cells of a house.',
        intro: 'When two digits fit in only the same two cells of a row, column or box, those cells must hold those digits, one each. Any other notes in the two cells can go.',
        position:
            '..91..2..8...72..6..2....4.9..6.8.3...3+2..8...8.7+34..9.9+8...3..4..82...5..7..64..:',
    },
    {
        slug: 'naked-triple',
        technique: 'nakedTriple',
        level: 'moderate',
        title: 'Naked triple',
        summary: 'Three cells in a house that hold only three digits between them.',
        intro: 'A naked pair works with three cells too. When three cells of a house hold only three digits between them, even if no cell has all three, those digits must fill those cells. No other cell of the house can hold them.',
        position:
            '..+42.18......4..9...6...5+145+89...+63+1.67.8.42+9.4....7+586.8...1...7..3....+4.56.7.+8.:312,221,222,322,223,332,265,266',
    },
    {
        slug: 'hidden-triple',
        technique: 'hiddenTriple',
        level: 'moderate',
        title: 'Hidden triple',
        summary: 'Three digits that fit in only the same three cells of a house.',
        intro: 'A hidden pair works with three digits too. When three digits fit in only the same three cells of a house, those cells must hold them, and any other notes in the three cells can go.',
        position:
            '.1+3.+7.96...46+18.....5.2........5.1..1+58...4.7..9.8+1.......4.3..+5.+21+376...31....5.:419,519,931,932,434,436,338,738,838,339,839,646',
    },
    {
        slug: 'x-wing',
        technique: 'xWing',
        level: 'advanced',
        title: 'X-Wing',
        summary: 'Two rows whose notes for a digit share the same two columns.',
        intro: 'When a digit fits in only two cells of each of two rows, and those cells line up in the same two columns, the two rows’ copies of the digit must fill those columns. No other cell of either column can hold it. Rows and columns can swap places.',
        position:
            '.3+9+8142...1.+2+59..3+2.4+36+79..4.+29+71+53...+3+6+4+8+1+9+2.9+15+23..7+3+28+49+57..9..1+3+2+85+4+1+4578+6+32+9:',
    },
    {
        slug: 'swordfish',
        technique: 'swordfish',
        level: 'advanced',
        title: 'Swordfish',
        summary: 'An X-Wing across three rows and three columns.',
        intro: 'An X-Wing works with three rows too. When a digit’s notes in three rows all lie in the same three columns, those rows’ copies of the digit fill the three columns, even if no row has all three. No other cell of those columns can hold it.',
        position:
            '9+2.46.3.+8..+4..2+9.5.3...9+624+4.2.+9..8..5.6.4+29..9..+2+84+5.58+92+4+3.6.7+1+39+8+6+5+4+2+2+46+751+8+39:',
    },
    {
        slug: 'xy-wing',
        technique: 'xyWing',
        level: 'advanced',
        title: 'XY-Wing',
        summary: 'Three cells with two notes each, where either choice leads to the same digit.',
        intro: 'Take a cell with only two notes, X and Y, and two cells it sees: one with only X and Z, the other with only Y and Z. Whichever of X or Y the first cell takes, one of the other two must be Z. So no cell that sees both of them can be Z.',
        position:
            '96.37...1.3....+7+9..+87+9..36.+65+879.+1.+3+24+36+81.7.+7+1+9.53.8.+391..+74...+7.....3.8+2..39.17:',
    },
    {
        slug: 'colouring-trap',
        technique: 'simpleColouring',
        rule: 'trap',
        level: 'advanced',
        title: 'Colour trap',
        summary: 'Simple colouring: a cell that sees both colours of a chain can’t hold its digit.',
        intro: 'Where a digit has only two places in a row, column or box, one holds it and the other doesn’t. Chain such pairs and colour them alternately: one colour holds the digit everywhere, the other nowhere. So a cell that sees both colours can’t hold it.',
        position:
            '+4..+9+1635.1.9..7.6+4.6+5.4+29...5.+2.14.+6..46835....64...3...1.6+4.9.+69.7.+81+45.481..+6..:',
    },
    {
        slug: 'colouring-wrap',
        technique: 'simpleColouring',
        rule: 'wrap',
        level: 'advanced',
        title: 'Colour wrap',
        summary:
            'Simple colouring: a colour that would put a digit twice in one house is the wrong one.',
        intro: 'Colour a chain of pairs as before: one colour holds the digit everywhere, the other nowhere. If two cells of one colour share a row, column or box, that colour would put the digit there twice, so none of its cells can hold it.',
        position:
            '82..+1.4+6...+643+25+1+8+41...6..+26+51+2.8.3+42.+8.5+4+1.6.4+91+6.8+25+1+8+26+4..5...4.21+6+8..+67...+241:',
    },
];

/**
 * How a cell is drawn in a frame. `house` is where to look, `focus` the cell in question,
 * `source` a digit that does the ruling out, `ruledOut` a cell it rules out, and `answer` the
 * cell the deduction fills.
 */
export type Mark = 'house' | 'focus' | 'source' | 'ruledOut' | 'answer' | 'colourA' | 'colourB';

/** The names a lesson gives the two colours of a simple colouring chain. */
export const COLOUR_NAMES = { colourA: 'blue', colourB: 'amber' } as const;

/** Two cells joined in a simple colouring chain, drawn as a dashed line. */
export interface Link {
    readonly from: CellIndex;
    readonly to: CellIndex;
}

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
    /** Notes this frame rules out, which animate away. */
    readonly struck: readonly CellDigit[];
    /** Notes earlier frames ruled out, shown as ghosts. */
    readonly gone: readonly CellDigit[];
    readonly links: readonly Link[];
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
    const intro = frame(lesson.intro, new Map());
    return { board, frames: [intro, ...framesFor(board, step, lesson)] };
}

function framesFor(board: Board, step: Step, lesson: Lesson): Frame[] {
    const { title } = lesson;
    switch (step.technique) {
        case 'hiddenSingle':
            return hiddenSingle(board, step);
        case 'nakedSingle':
            return nakedSingle(board, step);
        case 'pointing':
        case 'claiming':
            return lockedCandidates(board, step, title);
        case 'nakedPair':
        case 'nakedTriple':
        case 'hiddenPair':
        case 'hiddenTriple':
            return subset(board, step, title);
        case 'xWing':
        case 'swordfish':
            return fish(board, step, title);
        case 'xyWing':
            return xyWing(board, step, title);
        case 'simpleColouring':
            return colouring(board, step, lesson);
        case 'fallback':
            throw new Error(`The example for ${title} needs a digit from the solution`);
    }
}

function frame(
    text: string,
    marks: ReadonlyMap<CellIndex, Mark>,
    extra: Partial<Frame> = {}
): Frame {
    return {
        text,
        marks: new Map(marks),
        arrows: [],
        placed: [],
        struck: [],
        gone: [],
        links: [],
        ...extra,
    };
}

function hiddenSingle(board: Board, step: Step): Frame[] {
    const [house] = step.evidence.houses;
    const [placement] = step.placements;
    const { cell: answer, digit } = placement;
    const name = describeHouse(house);
    const empty = house.cells.filter((cell) => board.values[cell] === 0);

    const marks = new Map<CellIndex, Mark>(house.cells.map((cell) => [cell, 'house']));
    const frames = [
        frame(
            `Where can the ${digit} go in ${name}? It needs one, and ${empty.length} of its cells are empty.`,
            marks
        ),
    ];

    for (const { blocker, source, cells } of blockers(board, house, digit, answer)) {
        for (const cell of cells) marks.set(cell, 'ruledOut');
        marks.set(source, 'source');
        const where = describeHouse(blocker);
        frames.push(
            frame(
                `There’s a ${digit} in ${where} already, so ${where} can’t have another. That rules out ${count(cells.length)} in ${name}.`,
                marks,
                { arrows: arrowsFrom(source, blocker, cells) }
            )
        );
    }

    marks.set(answer, 'answer');
    frames.push(
        frame(
            `That leaves ${describeCell(answer)} as the only place for the ${digit} in ${name}. Other digits may fit there too, but this is where the ${digit} has to go.`,
            marks,
            { placed: [placement] }
        )
    );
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
    const frames = [
        frame(
            `Which digits can go in ${describeCell(cell)}? Look along its row and column, and around its box.`,
            marks
        ),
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
        frames.push(
            frame(`Its ${house.type} ${verb} ${listDigits(digits)}.`, marks, {
                arrows: arrowsTo(cell, house, sources),
            })
        );
    }

    marks.set(cell, 'answer');
    frames.push(
        frame(
            `That rules out ${seen.size} digits, so ${digit} is the only one that can go in ${describeCell(cell)}.`,
            marks,
            { placed: [placement] }
        )
    );
    return frames;
}

/** Pointing and claiming: a digit confined to where two houses cross. */
function lockedCandidates(board: Board, step: Step, title: string): Frame[] {
    const [from, to] = step.evidence.houses;
    const [{ digit }] = step.evidence.candidates;
    const [fromName, toName] = [describeHouse(from), describeHouse(to)];
    const marks = new Map<CellIndex, Mark>(from.cells.map((cell) => [cell, 'house']));
    for (const cell of step.evidence.cells) marks.set(cell, 'source');
    const look = frame(
        `Look at the ${digit}s in ${fromName}. Every note for ${digit} there is in ${toName}.`,
        marks
    );

    for (const cell of to.cells) if (!marks.has(cell)) marks.set(cell, 'house');
    const strike = frame(
        `So the ${digit} for ${fromName} has to go in ${toName}, and no other cell of ${toName} can be ${digit}. That rules out ${notes(step.eliminations.length)}.`,
        marks,
        { struck: step.eliminations }
    );
    return [look, strike, placeFreed(board, step, title, marks)];
}

/** Naked and hidden pairs and triples. */
function subset(board: Board, step: Step, title: string): Frame[] {
    const [house] = step.evidence.houses;
    const name = describeHouse(house);
    const digits = distinct(step.evidence.candidates);
    const size = step.evidence.cells.length === 2 ? 'two' : 'three';
    const naked = step.technique === 'nakedPair' || step.technique === 'nakedTriple';
    const marks = new Map<CellIndex, Mark>(house.cells.map((cell) => [cell, 'house']));
    for (const cell of step.evidence.cells) marks.set(cell, 'source');

    const look = frame(
        naked
            ? `Look at ${name}. These ${size} cells hold only ${listDigits(digits)} between them.`
            : `In ${name}, the ${listDigits(digits)} fit in only these ${size} cells.`,
        marks
    );
    const strike = frame(
        naked
            ? `Those ${size} digits have to fill these cells, so no other cell of ${name} can be ${listDigits(digits, 'or')}. That rules out ${notes(step.eliminations.length)}.`
            : `So these cells have to hold the ${listDigits(digits)}, and their notes for ${listDigits(distinct(step.eliminations))} can go. That rules out ${notes(step.eliminations.length)}.`,
        marks,
        { struck: step.eliminations }
    );
    return [look, strike, placeFreed(board, step, title, marks)];
}

/** X-Wing and Swordfish: a digit whose notes in some rows lie in as many columns, or the other way round. */
function fish(board: Board, step: Step, title: string): Frame[] {
    const half = step.evidence.houses.length / 2;
    const [bases, covers] = [step.evidence.houses.slice(0, half), step.evidence.houses.slice(half)];
    const [{ digit }] = step.evidence.candidates;
    const swordfish = bases.length === 3;
    const marks = new Map<CellIndex, Mark>(
        bases.flatMap((line) => line.cells).map((cell) => [cell, 'house'])
    );
    for (const cell of step.evidence.cells) marks.set(cell, 'source');
    const look = frame(
        `Look at the ${digit}s in ${describeLines(bases)}. Each ${bases[0].type} has only ${swordfish ? 'two or three' : 'two'}, and they’re ${swordfish ? 'all ' : ''}in ${describeLines(covers)}.`,
        marks
    );

    for (const cell of covers.flatMap((line) => line.cells)) {
        if (!marks.has(cell)) marks.set(cell, 'house');
    }
    const strike = frame(
        `Each ${bases[0].type}’s ${digit} is in one of those ${covers[0].type}s, so between them they fill ${swordfish ? 'all three' : 'both'} ${covers[0].type}s’ ${digit}s. No other cell of ${describeLines(covers)} can be ${digit}. That rules out ${notes(step.eliminations.length)}.`,
        marks,
        { struck: step.eliminations }
    );
    return [look, strike, placeFreed(board, step, title, marks)];
}

/** XY-Wing: whichever of its two digits the pivot takes, one pincer must be the third digit. */
function xyWing(board: Board, step: Step, title: string): Frame[] {
    const [pivot, pincerX, pincerY] = step.evidence.cells;
    const notesOf = (cell: CellIndex) =>
        step.evidence.candidates.filter((note) => note.cell === cell).map(({ digit }) => digit);
    const [x, y] = notesOf(pivot);
    const z = step.eliminations[0].digit;
    const marks = new Map<CellIndex, Mark>([[pivot, 'focus']]);
    const look = frame(`${capitalise(describeCell(pivot))} can only be ${x} or ${y}.`, marks);

    marks.set(pincerX, 'source').set(pincerY, 'source');
    const pincers = frame(
        `If it’s ${x}, ${describeCell(pincerX)} must be ${z}. If it’s ${y}, ${describeCell(pincerY)} must be ${z}.`,
        marks
    );

    for (const cell of PEERS[pincerX]) {
        if (PEERS[pincerY].includes(cell) && !marks.has(cell)) marks.set(cell, 'house');
    }
    const strike = frame(
        `Either way one of them is ${z}, so no cell that sees both can be ${z}. That rules out ${notes(step.eliminations.length)}.`,
        marks,
        { struck: step.eliminations }
    );
    return [look, pincers, strike, placeFreed(board, step, title, marks)];
}

function capitalise(text: string): string {
    return text[0].toUpperCase() + text.slice(1);
}

/** Simple colouring: a chain of pairs in two colours, one of which holds the digit. */
function colouring(board: Board, step: Step, lesson: Lesson): Frame[] {
    const clash = colourClash(step);
    if ((clash ? 'wrap' : 'trap') !== lesson.rule) {
        throw new Error(`The example for ${lesson.title} doesn’t use its rule`);
    }
    const [{ digit }] = step.eliminations;
    const [colourA, colourB] = step.evidence.colours!;
    const links = chainLinks(step);
    const marks = new Map<CellIndex, Mark>(step.evidence.cells.map((cell) => [cell, 'source']));
    const look = frame(
        `Look at the ${digit}s that have only two places in a row, column or box. In each such pair, one cell is ${digit} and the other isn’t. Here the pairs join up into a chain.`,
        marks,
        { links }
    );

    for (const cell of colourA) marks.set(cell, 'colourA');
    for (const cell of colourB) marks.set(cell, 'colourB');
    const colours = frame(
        `Colour the chain, alternating along it. Either every blue cell is ${digit} or every amber one is.`,
        marks,
        { links }
    );

    let text: string;
    if (clash) {
        for (const cell of clash.house.cells) if (!marks.has(cell)) marks.set(cell, 'house');
        const name = COLOUR_NAMES[clash.colour === 0 ? 'colourA' : 'colourB'];
        text = `Two ${name} cells share ${describeHouse(clash.house)}, so ${name} can’t be the colour that holds the ${digit}s. None of the ${name} cells can be ${digit}.`;
    } else {
        for (const { cell } of step.eliminations) marks.set(cell, 'house');
        text = `A cell that sees both a blue and an amber cell can’t be ${digit}, whichever colour is right.`;
    }
    const strike = frame(`${text} That rules out ${notes(step.eliminations.length)}.`, marks, {
        struck: step.eliminations,
        links,
    });
    return [look, colours, strike, placeFreed(board, step, lesson.title, marks)];
}

/**
 * The pairs that join a simple colouring chain: in each house of its evidence, the two chain
 * cells there, which are the only two places for the digit. A pair that shares a line and a box
 * is drawn once.
 */
export function chainLinks({ evidence }: Step): Link[] {
    const seen = new Set<string>();
    return evidence.houses.flatMap((house): Link[] => {
        const [from, to] = evidence.cells.filter((cell) => house.cells.includes(cell));
        const key = `${from}-${to}`;
        if (to === undefined || seen.has(key)) return [];
        seen.add(key);
        return [{ from, to }];
    });
}

/** The single that the step's removals leave, with those notes ghosted. */
function placeFreed(
    board: Board,
    step: Step,
    title: string,
    marks: ReadonlyMap<CellIndex, Mark>
): Frame {
    const single = nextStep(applyStep(board, step));
    if (single?.technique !== 'hiddenSingle' && single?.technique !== 'nakedSingle') {
        throw new Error(`The example for ${title} isn’t followed by a single`);
    }
    const [placement] = single.placements;
    const { cell, digit } = placement;
    const answer = new Map(marks);
    // A hidden single is about its house, so show it even where the pattern wasn't.
    if (single.technique === 'hiddenSingle') {
        for (const other of single.evidence.houses[0].cells) {
            if (!answer.has(other)) answer.set(other, 'house');
        }
    }
    answer.set(cell, 'answer');
    const gone = step.eliminations.length === 1 ? 'With that note gone' : 'With those notes gone';
    const text =
        single.technique === 'hiddenSingle'
            ? `${gone}, ${describeCell(cell)} is the only place left for the ${digit} in ${describeHouse(single.evidence.houses[0])}.`
            : `${gone}, ${describeCell(cell)} has only one note left: ${digit}.`;
    return frame(text, answer, { placed: [placement], gone: step.eliminations });
}

/** The digits among some notes, each once and in order. */
function distinct(notes: readonly CellDigit[]): Digit[] {
    return [...new Set(notes.map(({ digit }) => digit))].sort((a, b) => a - b);
}

function notes(count: number): string {
    return count === 1 ? 'one note' : `${count} notes`;
}

function count(cells: number): string {
    return cells === 1 ? 'one cell' : `${cells} cells`;
}
