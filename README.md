# sudoku

A web-based sudoku app in TypeScript and React.

## Layout

- `packages/core`: the sudoku library. Pure TypeScript with no runtime dependencies, no React and no DOM.
- `apps/web`: the web app, built with Vite and React.

`core` is consumed as TypeScript source through its `exports`, so it has no build step.

The design, decisions and planned features are in [docs/scope.md](docs/scope.md).

## Development

Needs the Node version in `.nvmrc`.

```bash
npm ci
npm run dev             # dev server
npm run dev -- --host   # also serve on the LAN, to try it on a phone
npm run check           # everything CI runs
npm run format          # format with prettier
```

Jest enforces 80% coverage in each package.

The bundled puzzles in `packages/core/src/puzzles.ts` are generated. To rebuild them after changing the generator or the grading, run `npm run puzzles -w @sudoku/core`.

### Test boards

To open the app on a given board, add it to the address, or paste it into Load a test board from the start screen or New game:

```
http://localhost:5173/sudoku/#board=53+4.7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79:214,914
```

That is 81 cells, with `+` before a digit the player placed. The `:` fills in the notes, less any listed after it as digit, row, column. The board can be invalid, and it never replaces the saved game.

## Parallel agents

Start each Claude Code session in its own worktree, from the repository root:

```bash
claude --worktree auto-fill
claude --worktree highlights   # in another terminal
git worktree list              # see what is running
```

Each gets its own folder in `.claude/worktrees/` and a branch from the latest `master`. `CLAUDE.md` tells agents to work this way, and a hook stops them from editing the main checkout or a worktree that hasn't had `npm ci`. The hook only applies to agents, so you can still edit anywhere.

`npm run dev` in a worktree serves on a port picked from the worktree's name, such as <http://localhost:5806/sudoku/>, so several can run at once. The main checkout keeps 5173. `.claude/skills/serve-web` tells agents how to start and stop it.

## Deployment

Pushes to `master` that pass CI are published to GitHub Pages at <https://iwharris.github.io/sudoku/>. The repository's Pages source must be set to "GitHub Actions".

## Pull request previews

Each push to a pull request builds the app as a single HTML file and links it from the pull request as "View deployment". You need to be signed in to GitHub to open it, and it expires after 7 days.

## License

[MIT](LICENSE)
