import type { TechniqueId } from './step';

export type TechniqueLevel = 'easy' | 'moderate' | 'advanced';

/** How hard each technique is to spot, for grading puzzles and grouping lessons. */
export const TECHNIQUE_LEVELS: Readonly<Record<Exclude<TechniqueId, 'fallback'>, TechniqueLevel>> =
    {
        hiddenSingle: 'easy',
        nakedSingle: 'easy',
        pointing: 'moderate',
        claiming: 'moderate',
        nakedPair: 'moderate',
        hiddenPair: 'moderate',
        nakedTriple: 'moderate',
        hiddenTriple: 'moderate',
        xWing: 'advanced',
        swordfish: 'advanced',
        xyWing: 'advanced',
        simpleColouring: 'advanced',
    };
