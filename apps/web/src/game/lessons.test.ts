import { describe, expect, it } from '@jest/globals';
import {
    applyStep,
    hasUniqueSolution,
    nextStep,
    parsePosition,
    PEERS,
    TECHNIQUE_LEVELS,
    type Digit,
} from '@sudoku/core';
import { chainLinks, LESSONS, walkThrough, type Lesson } from './lessons';

const byTechnique = (technique: Lesson['technique']) =>
    LESSONS.find((lesson) => lesson.technique === technique)!;

describe.each(LESSONS.map((lesson) => [lesson.title, lesson] as const))('%s', (_, lesson) => {
    const board = parsePosition(lesson.position);
    const { frames } = walkThrough(lesson);
    const last = frames[frames.length - 1];

    it('teaches the first deduction in a board with one solution', () => {
        expect(hasUniqueSolution(board.values)).toBe(true);
        expect(nextStep(board)?.technique).toBe(lesson.technique);
    });

    it('starts with the introduction', () => {
        expect(frames[0]).toEqual({
            text: lesson.intro,
            marks: new Map(),
            arrows: [],
            placed: [],
            struck: [],
            gone: [],
            links: [],
        });
    });

    it('ends by placing the first digit the step leads to', () => {
        const step = nextStep(board)!;
        const expected =
            step.placements.length > 0
                ? step.placements
                : nextStep(applyStep(board, step))!.placements;
        expect(last.placed).toEqual(expected);
        expect(last.marks.get(last.placed[0].cell)).toBe('answer');
    });

    it('sits at the level of its technique', () => {
        expect(lesson.level).toBe(TECHNIQUE_LEVELS[lesson.technique]);
    });

    it('draws arrows from digits on the board', () => {
        for (const { arrows } of frames) {
            for (const { from, to } of arrows) {
                expect(board.values[from]).not.toBe(0);
                expect(from).not.toBe(to);
            }
        }
    });
});

describe('the hidden single lesson', () => {
    const lesson = byTechnique('hiddenSingle');
    const board = parsePosition(lesson.position);
    const step = nextStep(board)!;
    const [{ cell, digit }] = step.placements;
    const { frames } = walkThrough(lesson);
    const marks = frames[frames.length - 1].marks;

    it('rules out every other empty cell of the house', () => {
        const others = step.evidence.houses[0].cells.filter(
            (other) => other !== cell && board.values[other] === 0
        );
        expect(others.every((other) => marks.get(other) === 'ruledOut')).toBe(true);
    });

    it('rules them out with copies of the digit', () => {
        const sources = [...marks].filter(([, mark]) => mark === 'source');
        expect(sources.length).toBeGreaterThan(0);
        expect(sources.every(([source]) => board.values[source] === digit)).toBe(true);
    });

    it('says how many cells each copy rules out', () => {
        expect(frames.map((frame) => frame.text).slice(1)).toEqual([
            'Where can the 3 go in the top-middle box? It needs one, and 6 of its cells are empty.',
            'There’s a 3 in row 3 already, so row 3 can’t have another. That rules out 3 cells in the top-middle box.',
            'There’s a 3 in column 4 already, so column 4 can’t have another. That rules out 2 cells in the top-middle box.',
            'That leaves row 1, column 5 as the only place for the 3 in the top-middle box. Other digits may fit there too, but this is where the 3 has to go.',
        ]);
    });

    it('draws one arrow along a line, from the digit to the far side of the box', () => {
        expect(frames[2].arrows).toEqual([{ from: 20, to: 23 }]);
        expect(frames[3].arrows).toEqual([{ from: 48, to: 3 }]);
    });
});

describe('the naked single lesson', () => {
    const lesson = byTechnique('nakedSingle');
    const board = parsePosition(lesson.position);
    const [{ cell, digit }] = nextStep(board)!.placements;
    const { frames } = walkThrough(lesson);

    it('points at the eight other digits around the cell', () => {
        const sources = [...frames[frames.length - 1].marks]
            .filter(([, mark]) => mark === 'source')
            .map(([source]) => board.values[source] as Digit);
        expect(new Set(sources).size).toBe(8);
        expect(sources).not.toContain(digit);
    });

    it('takes the row, column and box in turn, naming only digits that are new', () => {
        expect(frames.map((frame) => frame.text).slice(1)).toEqual([
            'Which digits can go in row 1, column 1? Look along its row and column, and around its box.',
            'Its row already has 1, 2, 3 and 6.',
            'Its column adds 4 and 5.',
            'Its box adds 7 and 9.',
            'That rules out 8 digits, so 8 is the only one that can go in row 1, column 1.',
        ]);
    });

    it('draws one arrow along a line and one per digit in the box', () => {
        expect(frames.slice(2, 5).map((frame) => frame.arrows)).toEqual([
            [{ from: 6, to: 0 }],
            [{ from: 63, to: 0 }],
            [
                { from: 10, to: 0 },
                { from: 11, to: 0 },
            ],
        ]);
    });

    it('points every arrow at the cell from one of its houses', () => {
        for (const { arrows } of frames) {
            for (const arrow of arrows) {
                expect(arrow.to).toBe(cell);
                expect(PEERS[cell]).toContain(arrow.from);
            }
        }
    });
});

describe('walkThrough', () => {
    it('refuses an example that doesn’t start with its technique', () => {
        const lesson = {
            ...byTechnique('nakedSingle'),
            position: byTechnique('hiddenSingle').position,
        };
        expect(() => walkThrough(lesson)).toThrow('doesn’t start with a Naked single');
    });

    it('gives every lesson its own address', () => {
        const slugs = LESSONS.map((lesson) => lesson.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
    });
});

const MODERATE = LESSONS.filter((lesson) => lesson.level === 'moderate');

it('has a lesson for each moderate technique, in the order they are tried', () => {
    expect(MODERATE.map((lesson) => lesson.technique)).toEqual([
        'pointing',
        'claiming',
        'nakedPair',
        'hiddenPair',
        'nakedTriple',
        'hiddenTriple',
    ]);
});

describe.each(MODERATE.map((lesson) => [lesson.title, lesson] as const))(
    'the %s lesson',
    (_, lesson) => {
        const board = parsePosition(lesson.position);
        const step = nextStep(board)!;
        const { frames } = walkThrough(lesson);

        it('looks, strikes the notes, then places the digit they free', () => {
            expect(frames).toHaveLength(4);
            expect(frames[1]).toMatchObject({ struck: [], gone: [], placed: [] });
            expect(frames[2]).toMatchObject({ struck: step.eliminations, gone: [], placed: [] });
            expect(frames[3]).toMatchObject({ struck: [], gone: step.eliminations });
        });

        it('highlights the house the last frame names', () => {
            const single = nextStep(applyStep(board, step))!;
            const last = frames[frames.length - 1];
            if (single.technique !== 'hiddenSingle') return;
            for (const cell of single.evidence.houses[0].cells) {
                expect(last.marks.has(cell)).toBe(true);
            }
        });

        it('marks the cells of the pattern', () => {
            for (const cell of step.evidence.cells) {
                expect(frames[1].marks.get(cell)).toBe('source');
            }
        });
    }
);

describe('the pointing lesson', () => {
    it('says where the digit is confined and what that rules out', () => {
        const { frames } = walkThrough(byTechnique('pointing'));
        expect(frames.slice(1).map((frame) => frame.text)).toEqual([
            'Look at the 1s in the top-left box. Every note for 1 there is in row 3.',
            'So the 1 for the top-left box has to go in row 3, and no other cell of row 3 can be 1. That rules out 4 notes.',
            'With those notes gone, row 3, column 6 has only one note left: 8.',
        ]);
    });
});

describe.each([
    [
        'hidden-pair',
        'So these cells have to hold the 6 and 8, and their notes for 4, 5 and 9 can go. That rules out 4 notes.',
    ],
    [
        'hidden-triple',
        'So these cells have to hold the 3, 5 and 6, and their notes for 2, 8 and 9 can go. That rules out 5 notes.',
    ],
])('the %s lesson', (slug, text) => {
    it('names the digits it rules out', () => {
        const lesson = LESSONS.find((other) => other.slug === slug)!;
        expect(walkThrough(lesson).frames[2].text).toBe(text);
    });
});

it('names a lesson whose example isn’t followed by a single', () => {
    // A valid board from the Hard set, where pointing is followed by another pointing.
    const position =
        '5..78....+74+3.+516+8.9.8.465..+2..+4.+81.34.....+8.58.7+5.......469.2.8+6+821.+5.4....+824..6:';
    const board = parsePosition(position);
    expect(hasUniqueSolution(board.values)).toBe(true);
    expect(nextStep(applyStep(board, nextStep(board)!))?.technique).toBe('pointing');
    const lesson = { ...byTechnique('pointing'), position };
    expect(() => walkThrough(lesson)).toThrow(
        'The example for Pointing isn’t followed by a single'
    );
});

const ADVANCED = LESSONS.filter((lesson) => lesson.level === 'advanced');

it('has a lesson for each advanced technique, in the order they are tried', () => {
    expect(ADVANCED.map((lesson) => lesson.technique)).toEqual([
        'xWing',
        'swordfish',
        'xyWing',
        'simpleColouring',
        'simpleColouring',
    ]);
});

describe.each([
    [
        'xWing',
        [
            'Look at the 8s in rows 2 and 6. Each row has only two, and they’re in columns 1 and 8.',
            'Each row’s 8 is in one of those columns, so between them they fill both columns’ 8s. No other cell of columns 1 and 8 can be 8. That rules out one note.',
            'With those notes gone, row 3, column 8 has only one note left: 1.',
        ],
    ],
    [
        'swordfish',
        [
            'Look at the 7s in rows 3, 5 and 6. Each row has only two or three, and they’re all in columns 3, 5 and 9.',
            'Each row’s 7 is in one of those columns, so between them they fill all three columns’ 7s. No other cell of columns 3, 5 and 9 can be 7. That rules out 4 notes.',
            'With those notes gone, row 7, column 7 is the only place left for the 7 in the bottom-right box.',
        ],
    ],
] as const)('the %s lesson', (technique, texts) => {
    const lesson = byTechnique(technique);
    const board = parsePosition(lesson.position);
    const step = nextStep(board)!;
    const { frames } = walkThrough(lesson);
    const half = step.evidence.houses.length / 2;
    const [bases, covers] = [step.evidence.houses.slice(0, half), step.evidence.houses.slice(half)];

    it('looks at the rows, strikes in the columns, then places the digit they free', () => {
        expect(frames.slice(1).map((frame) => frame.text)).toEqual(texts);
        expect(frames[2]).toMatchObject({ struck: step.eliminations, gone: [] });
        expect(frames[3]).toMatchObject({ struck: [], gone: step.eliminations });
    });

    it('marks the rows, then the columns, with the digit’s cells as sources', () => {
        for (const cell of bases.flatMap((line) => line.cells)) {
            expect(frames[1].marks.get(cell)).toBe(
                step.evidence.cells.includes(cell) ? 'source' : 'house'
            );
        }
        for (const cell of covers.flatMap((line) => line.cells)) {
            expect(frames[1].marks.has(cell) || frames[2].marks.get(cell) === 'house').toBe(true);
        }
    });
});

describe('the XY-Wing lesson', () => {
    const lesson = byTechnique('xyWing');
    const step = nextStep(parsePosition(lesson.position))!;
    const [pivot, ...pincers] = step.evidence.cells;
    const { frames } = walkThrough(lesson);

    it('takes the pivot, then each pincer, then strikes and places', () => {
        expect(frames.slice(1).map((frame) => frame.text)).toEqual([
            'Row 7, column 8 can only be 2 or 5.',
            'If it’s 2, row 7, column 5 must be 6. If it’s 5, row 9, column 7 must be 6.',
            'Either way one of them is 6, so no cell that sees both can be 6. That rules out one note.',
            'With those notes gone, row 7, column 5 is the only place left for the 6 in row 7.',
        ]);
        expect(frames[3]).toMatchObject({ struck: step.eliminations, gone: [] });
        expect(frames[4]).toMatchObject({ struck: [], gone: step.eliminations });
    });

    it('marks the pivot, the pincers, then the cells that see both pincers', () => {
        expect(frames[1].marks.get(pivot)).toBe('focus');
        for (const cell of pincers) expect(frames[2].marks.get(cell)).toBe('source');
        const both = PEERS[pincers[0]].filter(
            (cell) => cell !== pivot && PEERS[pincers[1]].includes(cell)
        );
        for (const cell of both) expect(frames[3].marks.get(cell)).toBe('house');
        expect(frames[3].marks.get(pivot)).toBe('focus');
    });
});

const LINKS_TEXT = (digit: number) =>
    `Look at the ${digit}s that have only two places in a row, column or box. In each such pair, one cell is ${digit} and the other isn’t. Here the pairs join up into a chain.`;
const COLOURS_TEXT = (digit: number) =>
    `Colour the chain, alternating along it. Either every blue cell is ${digit} or every amber one is.`;

describe.each([
    [
        'colouring-trap',
        'trap',
        [
            LINKS_TEXT(3),
            COLOURS_TEXT(3),
            'A cell that sees both a blue and an amber cell can’t be 3, whichever colour is right. That rules out one note.',
            'With those notes gone, row 7, column 4 has only one note left: 5.',
        ],
    ],
    [
        'colouring-wrap',
        'wrap',
        [
            LINKS_TEXT(7),
            COLOURS_TEXT(7),
            'Two blue cells share row 3, so blue can’t be the colour that holds the 7s. None of the blue cells can be 7. That rules out 3 notes.',
            'With those notes gone, row 5, column 8 is the only place left for the 7 in the middle-right box.',
        ],
    ],
] as const)('the %s lesson', (slug, rule, texts) => {
    const lesson = LESSONS.find((other) => other.slug === slug)!;
    const step = nextStep(parsePosition(lesson.position))!;
    const [blue, amber] = step.evidence.colours!;
    const { frames } = walkThrough(lesson);

    it('uses its rule', () => {
        expect(lesson.rule).toBe(rule);
        const wrap = step.eliminations.every(({ cell }) => step.evidence.cells.includes(cell));
        expect(wrap ? 'wrap' : 'trap').toBe(rule);
    });

    it('shows the links, colours them, strikes, then places', () => {
        expect(frames.slice(1).map((frame) => frame.text)).toEqual(texts);
        expect(frames[3]).toMatchObject({ struck: step.eliminations, gone: [] });
        expect(frames[4]).toMatchObject({ struck: [], gone: step.eliminations });
    });

    it('marks the chain, then its colours, with the links drawn', () => {
        for (const cell of step.evidence.cells) expect(frames[1].marks.get(cell)).toBe('source');
        for (const cell of blue) expect(frames[2].marks.get(cell)).toBe('colourA');
        for (const cell of amber) expect(frames[2].marks.get(cell)).toBe('colourB');
        for (const frame of frames.slice(1, 4)) expect(frame.links).toEqual(chainLinks(step));
    });

    it('links each pair once, blue to amber', () => {
        const links = chainLinks(step);
        expect(links.length).toBeGreaterThan(0);
        const pairs = links.map(({ from, to }) => [from, to].sort((a, b) => a - b).join('-'));
        expect(new Set(pairs).size).toBe(links.length);
        for (const { from, to } of links) {
            expect(blue.includes(from) !== blue.includes(to)).toBe(true);
            expect(amber.includes(from) !== amber.includes(to)).toBe(true);
        }
    });
});

it('marks the house where two blue cells meet in the wrap lesson', () => {
    const lesson = LESSONS.find((other) => other.slug === 'colouring-wrap')!;
    const strike = walkThrough(lesson).frames[3];
    // Row 3: the blue cells 22 and 25 keep their colour, the rest of the row is marked.
    expect(strike.marks.get(22)).toBe('colourA');
    expect(strike.marks.get(25)).toBe('colourA');
    for (const cell of [18, 19, 20, 21, 23, 24, 26]) expect(strike.marks.get(cell)).toBe('house');
});

it('refuses a colouring lesson whose example uses the other rule', () => {
    const trap = LESSONS.find((lesson) => lesson.slug === 'colouring-trap')!;
    expect(() => walkThrough({ ...trap, rule: 'wrap' })).toThrow(
        'The example for Colour trap doesn’t use its rule'
    );
});
