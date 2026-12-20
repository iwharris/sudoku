import { expect, it } from '@jest/globals';
import { DEFAULT_PORT, devServerPort } from './devServer';

const worktree = (name: string) => `/home/me/sudoku/.claude/worktrees/${name}/apps/web`;

it('keeps the default port outside a worktree', () => {
    expect(devServerPort('/home/me/sudoku/apps/web')).toEqual({
        port: DEFAULT_PORT,
        strictPort: false,
    });
});

it('gives a worktree a fixed port in its own range', () => {
    const { port, strictPort } = devServerPort(worktree('dark-mode'));
    expect(strictPort).toBe(true);
    expect(port).toBeGreaterThanOrEqual(5200);
    expect(port).toBeLessThan(6000);
    expect(devServerPort(worktree('dark-mode')).port).toBe(port);
});

it('gives different worktrees different ports', () => {
    const names = ['dark-mode', 'auto-fill', 'highlights', 'hints', 'timer', 'undo'];
    const ports = new Set(names.map((name) => devServerPort(worktree(name)).port));
    expect(ports.size).toBe(names.length);
});

it('reads Windows paths', () => {
    expect(devServerPort('C:\\sudoku\\.claude\\worktrees\\dark-mode\\apps\\web')).toEqual(
        devServerPort(worktree('dark-mode'))
    );
});
