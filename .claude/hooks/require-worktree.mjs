/**
 * Blocks agents from editing this repository outside an installed worktree, so parallel agents
 * never share files. Exit code 2 refuses the edit and shows stderr to the agent.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// A cloud session has a clone to itself.
if (process.env.CLAUDE_CODE_REMOTE === 'true') process.exit(0);

const { cwd, tool_input: input } = JSON.parse(readFileSync(0, 'utf8'));
const checkout = findCheckout(resolve(cwd, input.file_path ?? input.notebook_path ?? '.'));

// Files outside this repository are not this hook's concern.
if (!checkout || !existsSync(join(checkout, '.claude/hooks/require-worktree.mjs'))) process.exit(0);

// The main checkout has a .git directory. A worktree has a .git file that points to it.
if (statSync(join(checkout, '.git')).isDirectory()) {
    refuse(
        'This is the main checkout, which agents must not edit. Move to a worktree with the ' +
            'EnterWorktree tool, or run: git fetch origin && git worktree add ' +
            '.claude/worktrees/<name> -b <name> origin/master. Then run npm ci in it.'
    );
}
if (!existsSync(join(checkout, 'node_modules'))) {
    refuse(
        `Run npm ci in ${checkout} first. Without its own node_modules, this worktree's tests ` +
            "would run against the main checkout's copy of @sudoku/core."
    );
}

function findCheckout(path) {
    if (existsSync(join(path, '.git'))) return path;
    const parent = dirname(path);
    return parent === path ? null : findCheckout(parent);
}

function refuse(reason) {
    console.error(reason);
    process.exit(2);
}
