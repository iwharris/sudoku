import type { Digit } from '../digits';
import type { Move } from '../moves';

/** A small seeded generator (mulberry32), so random tests are repeatable. */
export function seededRandom(seed: number): () => number {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
    };
}

export function randomMove(random: () => number): Move {
    const cell = Math.floor(random() * 81);
    const digit = (1 + Math.floor(random() * 9)) as Digit;
    const roll = random();
    if (roll < 0.4) return { type: 'setValue', cell, digit };
    if (roll < 0.5) return { type: 'clearValue', cell };
    if (roll < 0.7) return { type: 'toggleCandidate', cell, digit };
    if (roll < 0.85) return { type: 'toggleCandidate', cell, digit, auto: true };
    if (roll < 0.9) return { type: 'eliminate', targets: [{ cell, digit }] };
    if (roll < 0.95) return { type: 'eliminate', targets: [{ cell, digit }], auto: true };
    return { type: 'fillCandidates' };
}
