import { describe, expect, it } from '@jest/globals';
import { hasUniqueSolution, nextStep, parsePosition, PEERS, type Digit } from '@sudoku/core';
import { LESSONS, walkThrough, type Lesson } from './lessons';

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

    it('starts with the introduction and ends by placing the step’s digit', () => {
        expect(frames[0]).toEqual({ text: lesson.intro, marks: new Map(), arrows: [], placed: [] });
        expect(last.placed).toEqual(nextStep(board)!.placements);
        expect(last.marks.get(last.placed[0].cell)).toBe('answer');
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
