# Sudoku

See `README.md` for the layout and commands, and `docs/scope.md` for the design, decisions and planned features. Read the scope before building a feature, and update it in the same pull request when a feature ships or a decision changes.

## Work in a worktree

Several agents work on this repository at once, so never edit the main checkout. A hook refuses it. Cloud sessions are exempt, because each has its own clone.

1. Before your first edit, enter a worktree: use the `EnterWorktree` tool, or `git fetch origin && git worktree add .claude/worktrees/<name> -b <name> origin/master`. Use one worktree and branch per feature.
2. Run `npm ci` in it. Without its own `node_modules`, its tests run against the main checkout's copy of `@sudoku/core` and can pass when they should fail.
3. Give subagents that edit files `isolation: "worktree"`.
4. To see the web app, serve it from your worktree with the `serve-web` skill. Each worktree has its own port.
5. Don't write to the main checkout or to another agent's worktree from the shell either. The hook can't see that.

## Before opening a pull request

- Run `npm run check`. Every change needs tests.
- Open one pull request per feature against `master`, which only accepts changes that pass CI. If one depends on another, link them as a GitHub stack.
- Keep the worktree until the pull request is merged, then remove it with `git worktree remove`.
