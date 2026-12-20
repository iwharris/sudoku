import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HOOK = fileURLToPath(new URL('require-worktree.mjs', import.meta.url));
let root, main, worktree;

before(() => {
    root = mkdtempSync(join(tmpdir(), 'require-worktree-'));
    main = join(root, 'repo');
    worktree = join(main, '.claude/worktrees/feature');
    const git = (...args) => execFileSync('git', ['-C', main, ...args], { stdio: 'pipe' });
    mkdirSync(join(main, '.claude/hooks'), { recursive: true });
    cpSync(HOOK, join(main, '.claude/hooks/require-worktree.mjs'));
    git('init', '-q');
    git('add', '.');
    const identity = ['-c', 'user.name=test', '-c', 'user.email=test@example.com'];
    git(...identity, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'init');
    git('worktree', 'add', '-q', worktree);
});

after(() => rmSync(root, { recursive: true, force: true }));

function edit(cwd, file, env = {}) {
    const input = JSON.stringify({ cwd, tool_input: { file_path: file } });
    const fullEnv = { ...process.env, CLAUDE_CODE_REMOTE: '', ...env };
    return spawnSync('node', [HOOK], { input, env: fullEnv, encoding: 'utf8' });
}

test('refuses edits in the main checkout, including new folders', () => {
    const result = edit(main, join(main, 'new/folder/file.ts'));
    assert.equal(result.status, 2);
    assert.match(result.stderr, /EnterWorktree/);
});

test('refuses edits to the main checkout from inside a worktree', () => {
    assert.equal(edit(worktree, join(main, 'file.ts')).status, 2);
});

test('refuses edits in a worktree until it is installed', () => {
    const before = edit(worktree, 'file.ts');
    assert.equal(before.status, 2);
    assert.match(before.stderr, /npm ci/);

    mkdirSync(join(worktree, 'node_modules'));
    assert.equal(edit(worktree, 'file.ts').status, 0);
});

test('allows files outside the repository', () => {
    assert.equal(edit(main, join(root, 'scratch.txt')).status, 0);
});

test('allows cloud sessions, which have their own clone', () => {
    const result = edit(main, join(main, 'file.ts'), { CLAUDE_CODE_REMOTE: 'true' });
    assert.equal(result.status, 0);
});
