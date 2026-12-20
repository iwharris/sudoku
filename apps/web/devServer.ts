/** Vite's default dev port, which the main checkout and cloud sessions keep. */
export const DEFAULT_PORT = 5173;

// Worktree ports come from this range, clear of Vite's 5173 and its fallbacks.
const FIRST_PORT = 5200;
const PORT_COUNT = 800;

/**
 * Picks the dev server port for the checkout that contains `dir`. Each git worktree in
 * `.claude/worktrees/<name>` gets a stable port of its own, so parallel agents can serve the app at
 * once and each knows its URL without asking Vite. Other checkouts keep Vite's default.
 */
export function devServerPort(dir: string): { port: number; strictPort: boolean } {
    const name = /[\\/]\.claude[\\/]worktrees[\\/]([^\\/]+)/.exec(dir)?.[1];
    // Off a worktree, falling forward to the next free port is what a person expects.
    if (!name) return { port: DEFAULT_PORT, strictPort: false };
    // In a worktree, a busy port belongs to another agent: fail rather than move to an unknown URL.
    return { port: FIRST_PORT + (hash(name) % PORT_COUNT), strictPort: true };
}

/** FNV-1a, which spreads short similar names well enough. */
function hash(text: string): number {
    let h = 0x811c9dc5;
    for (const char of text) {
        h ^= char.codePointAt(0)!;
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h;
}
