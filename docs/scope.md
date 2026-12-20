# Sudoku: project scope

Status, 2026-12-20: the MVP is complete. PRs 1 to 8 are merged in [iwharris/sudoku](https://github.com/iwharris/sudoku) and deployed to [ianharris.io/sudoku](https://ianharris.io/sudoku/). From the "After MVP" list, dark mode has shipped, with a settings panel for later options, and so have the row/column/box and matching-digit highlights, closing dialogs by tapping outside, auto-fill notes, ghosted keys for finished digits, the extra keyboard shortcuts, and hints. The moderate techniques are in `core`, Hard is regraded to need them, and each has a lesson.

## Decisions

| Area        | Decision                                                       | By                                          |
| ----------- | -------------------------------------------------------------- | ------------------------------------------- |
| Repo        | `iwharris/sudoku`, public, MIT                                 | Ian chose public; name and license proposed |
| Web UI      | React DOM + Vite                                               | Ian                                         |
| Styling     | CSS Modules + CSS custom properties, no component library      | Ian                                         |
| MVP puzzles | Bundled static set, by difficulty                              | Ian                                         |
| Hosting     | GitHub Pages, published by GitHub Actions                      | Ian                                         |
| Tests       | Jest + React Testing Library, 80% coverage gate                | Ian                                         |
| Workspace   | npm workspaces, no Nx or Turborepo                             | Proposed                                    |
| Lint/format | `@iwharris/eslint-config` 2.x, `@iwharris/prettier-config`     | Proposed                                    |
| App state   | `useSyncExternalStore` over the core session, no state library | Proposed                                    |

## Structure

```
packages/core   pure TS, zero runtime deps, no React or DOM
apps/web        Vite + React DOM
  src/game      hooks, selection and input mode, storage port; no DOM imports
  src/ui        components and CSS Modules
apps/native     later (Expo)
```

- `core` compiles with `lib: ["ES2022"]` and no `DOM` lib, so a browser dependency fails typecheck.
- `core` is consumed as TS source through workspace `exports`. Vite, Jest and Metro can all transpile it, so there is no build step unless it gets published to npm.
- `src/game` is kept free of DOM imports by a lint rule. It becomes its own package when the native app starts, not before.

## Core library

### Model

```ts
type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type CellIndex = number; // 0..80, row-major
type CandidateMask = number; // 9-bit set

interface Board {
    readonly givens: readonly (Digit | 0)[];
    readonly values: readonly (Digit | 0)[]; // includes givens
    readonly candidates: readonly CandidateMask[]; // the player's notes
    readonly ruledOut: readonly CandidateMask[]; // removed from the auto-filled notes
}

type Move =
    | { type: 'setValue'; cell: CellIndex; digit: Digit }
    | { type: 'clearValue'; cell: CellIndex }
    | { type: 'toggleCandidate'; cell: CellIndex; digit: Digit; auto?: boolean }
    | { type: 'eliminate'; targets: readonly { cell: CellIndex; digit: Digit }[]; auto?: boolean }
    | { type: 'fillCandidates' };
```

Boards are immutable and `applyMove(board, move)` is pure. Rows, columns, boxes and peers are precomputed tables, and all logic iterates over houses rather than doing row/column arithmetic. Only classic 9x9 is in scope, but this avoids hardcoding it everywhere.

Auto-filled notes are derived, never stored: `autoCandidates(board)` is every possible digit less `ruledOut`. That is why clearing or replacing a digit needs no extra bookkeeping. Moves with `auto` edit `ruledOut` and leave the player's notes alone, so both kinds of notes exist at once and the app chooses which to show.

### Session API

```ts
interface GameSession {
    getSnapshot(): GameState; // board, status, conflicts, canUndo, canRedo
    subscribe(listener: () => void): () => void;
    dispatch(move: Move): void;
    undo(): void;
    redo(): void;
    serialize(): SavedGame;
}
```

- This is the only stateful object in the library, and any UI can bind to it.
- Undo/redo holds references to immutable boards. Placing a digit and pruning it from peer notes is one move, so one undo restores both.
- `SavedGame` is versioned and stores the starting board, the move log and the current board. If a replay fails after a format change, the player loses undo history rather than the game, and a new history starts from the saved board.

### Solvers

There are two, with different jobs:

1. **Backtracking.** Bitmask search with fewest-candidates-first. Gives the solution, detects unsolvable boards, and checks uniqueness by stopping at two solutions.
2. **Step solver.** Runs an ordered list of human techniques and returns the first that applies.

```ts
interface Step {
    technique: TechniqueId;
    placements: readonly { cell: CellIndex; digit: Digit }[];
    eliminations: readonly { cell: CellIndex; digit: Digit }[];
    evidence: Evidence; // cells, houses and candidates that justify the step
}

function nextStep(board: Board): Step | null;
function solveSteps(board: Board): Iterable<Step>;
```

`Step` is the main design bet. Hints, self-solve, difficulty grading and tutorials all consume it:

- A hint is `nextStep`, partly revealed.
- Self-solve applies `solveSteps` one at a time. If the known techniques stall, it emits a placement from the backtracking solution, tagged `fallback`. Any board with a unique solution can therefore be solved in discrete turns from the first version, and fallbacks become rarer as techniques are added.
- Difficulty is the hardest technique a puzzle needs.
- A tutorial tip is a text template per technique, filled from `evidence`. Copy stays in the app and the library returns only data.

## Web app

- **Phone, portrait:** full-width board, then toolbar, then a 9-key digit pad. Cells are not inputs, so the OS keyboard never opens.
- **Wide screens:** board on the left, controls on the right.
- **Keyboard:** arrows, 1-9, Shift+1-9 for a note in either mode, N or Space for notes mode, Backspace/Delete, Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z or Ctrl+Y, Escape to clear the selection, and `?` for the list, which is also under Help. The list shows ⌘ on Apple devices and Ctrl elsewhere, going by `navigator.platform`, since browsers don't report the keyboard itself. Both keys work everywhere. The number row is matched on `event.code`, with and without Shift, so AZERTY works. Space still presses a button focused with Tab, and clicking the toolbar or digit pad leaves focus on the cell.
- **Accessibility:** `role="grid"` with roving tabindex and labelled cells. RTL queries use the same roles.
- **Theming:** colours are custom properties. `theme.css` holds the light values in `:root` and the same dark values twice: under `:root[data-theme='dark']`, and under `prefers-color-scheme: dark` for `:root:not([data-theme='light'])`. So System follows the OS live with no script, and a browser that reports no preference gets light. A test keeps the two dark blocks identical and checks WCAG AA contrast for the colour pairs the components use.
- **Favicon:** `icon.svg` carries its own `prefers-color-scheme: dark` styles, so it follows the OS rather than the in-app Theme setting. The browser's tab strip follows the OS too, so this keeps the icon readable there. Its colours are the theme's paper, ink and highlighter, and `icon.test.ts` keeps them in step with `theme.css`.
- **Help and Settings:** a question mark and a gear at the top right of both screens. Help explains the game and Settings changes it, so help items never go in Settings. Help holds Lessons and the keyboard shortcuts, collapsed since most phones have no keyboard. Below 22rem the game header tightens its gaps, title and New game padding so a test board's header still fits at 320px. The gear opens a Settings modal. It holds Theme (Light, Dark, System; default System) and Auto-fill notes (default off), and is where later toggles go. Load a test board sits under a Developer heading at the end. Settings are saved as JSON under `sudoku.settings`, through the same storage interface as games. An inline script in `index.html` applies a saved Light or Dark before first paint, so the page never flashes the wrong theme.
- **Persistence:** `localStorage` behind an async storage interface, because React Native's AsyncStorage is async.
- **Test boards:** `/sudoku/#board=<cells>:<removed notes>` opens a board in the notation of [HoDoKu's library format](https://hodoku.sourceforge.net/en/libs.php), which Ian chose. Core's `parsePosition` reads it. Cells are the usual 81 characters, with `+` before a digit the player placed. A `:` after them fills in every possible note, and the list after that takes some out: `436` is 4 at row 3, column 6. Use commas between them in a link, since spaces need encoding. The same text can be pasted under Settings. A test board is never saved and the player's own game is kept for when it closes. The address holds the starting board, so a reload starts it over. Hints need a board that has a solution, and are only dependable if it has just one.
- **Lessons:** `#learn` lists the lessons by level, and `#learn/<slug>` opens one. Like a test board they cover the player's game without touching it, and closing returns to whatever was open, a test board included. A lesson is a title, an introduction and an example position in test-board notation, in `src/game/lessons.ts`. Its frames are not written by hand: `walkThrough` runs `nextStep` on the example and builds them from the step, with one builder per technique, so a new lesson needs its technique's builder and an example, and a test fails if `nextStep` doesn't start with the technique being taught. Prev and Next, or the arrow keys, move between frames, and the last frame of a lesson leads to the next one. Cells are marked as the house to look at, the digits doing the ruling out, the cells they rule out (with a ×) and the answer. Arrows are an SVG over the board. Along a row or column one arrow from the farthest digit stands for all of them, so arrows never stack, and the shaft is faded so the digits under it stay readable. The text goes under the board on phones and beside it on wide screens. Moderate lessons start from a position with every note filled in, and have three frames after the introduction: look at the pattern, strike the notes it rules out, then place the single that removal frees. The digit it places drops out of the notes around it, as it would in play. A `Frame` carries `struck`, the notes it rules out, and `gone`, those ruled out earlier. Struck notes flash in the error colour, get a line through them and fade to 35% over 400 ms; earlier ones stay as ghosts, so a player who looked away still sees what changed. Each frame draws a new board, so going back and forward replays the animation. Under `prefers-reduced-motion: reduce`, a global rule in `theme.css` ends every animation at its last state, and the text always says what changed. Cell labels list the notes ruled out, as in "empty, notes 5; 3 and 8 ruled out". Advanced says "Coming soon" until its techniques are in `core`.
- **Routing:** none in the MVP, beyond the `#board=` and `#learn` fragments. Vite `base` is `/sudoku/` to match the Pages URL.

## Delivery

One PR per row. Each includes its tests. PR numbers below match GitHub. Dependent PRs are linked as a [GitHub stack](https://docs.github.com/en/pull-requests/reference/stacked-pull-requests), which Ian asked for so he can move between reviews in the UI. Merging a PR also merges every open PR below it, and GitHub then rebases and retargets the rest.

### MVP: play a full puzzle on your phone

| PR  | Scope                                                                                     |
| --- | ----------------------------------------------------------------------------------------- |
| 1   | Workspace scaffold, lint, Jest, CI, Pages deploy of a placeholder page                    |
| 2   | core: board model, parse/format, conflicts, win detection                                 |
| 3   | core: moves, notes, session, undo/redo, save format                                       |
| 4   | core: backtracking solver and uniqueness check                                            |
| 5   | core: step solver with naked and hidden singles; puzzle generation script and bundled set |
| 6   | web: board, selection, digit pad, keyboard, conflict highlighting, responsive layout      |
| 7   | web: notes mode, undo/redo controls                                                       |
| 8   | web: new game by difficulty, autosave and resume, win dialog                              |

The MVP is done when you can open the Pages URL on your phone, start a puzzle, close the tab, resume and finish it.

### After MVP, independently shippable

| Feature                       | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auto-fill candidates          | Requested by Ian. Shipped as **Auto-fill notes** in Settings: shows the possible digits in every unsolved cell and keeps them up to date as the board changes. It is a setting, not a move, so it applies to every game and undo never switches it. Undo does cover digits removed by hand, including while the toggle is off, when that shows no change. A digit that a peer holds can't be noted while it is on. See open question 5                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Highlight row, column and box | Requested by Ian. Selecting a cell subtly highlights the other cells in its row, column and 3x3 box. UI only, using `PEERS`. Shipped: a faint grey, `--peer`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Highlight matching digits     | Requested by Ian. Selecting a cell with a value subtly highlights other cells with the same value. UI only. Must stay distinct from the selection, row/column/box and conflict styles. Shipped: a soft blue, `--match`, which wins over the row/column/box tint. Notes holding the digit are not marked                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Finished digits on the pad    | Requested by Ian. Once all nine of a digit are on the board, givens included, its key on the digit pad is disabled or ghosted to show that digit is done. It returns if one is erased. UI only. Shipped: the key is ghosted once every row, column and box holds the digit, so nine that conflict don't count, and it stays pressable. See open question 6                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tap outside to close dialogs  | Requested by Ian. Clicking or tapping the backdrop closes a dialog, the same as Escape or its close button. UI only, in the shared `Dialog` component, so it covers every dialog. A press that starts inside the dialog and ends outside, such as a drag, does not close it, nor does one that starts outside and ends inside. Shipped: the content fills the `<dialog>` element, so a press whose down and up both land on the element itself is on the backdrop                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| More keyboard shortcuts       | Requested by Ian, for hardware keyboards, including ones connected to a phone or tablet. PR 6 already handles arrows, 1-9, Backspace/Delete, N for notes mode, Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z. Adds Shift+1-9 to toggle a note without changing mode, Ctrl+Y as a second redo, Space to toggle notes mode, Escape to clear the selection, and `?` to show the list. Match Shift+digit on `event.code`, because Shift+1 types `!` on a US layout and other symbols elsewhere. Not Ctrl/Cmd+1-9, which browsers use to switch tabs. Shipped, with the list also under Help, and Cmd+Y left to the browser (history on macOS). Still needs a check on a phone or iPad with a keyboard                                                                                                                                                                                                                                                                                                               |
| Hint mode                     | First tap highlights the next best cell, second shows technique and digit. If a wrong digit makes the board unsolvable, the hint points at that instead. Shipped: a Hint button in the toolbar. The first press selects and tints the cell (`--hint`), and the second gives the technique, the digit and a one-line reason under the pad. It never enters the digit, and any change to the board ends the hint. When the next deduction only rules out notes, the hint skips ahead to the first digit it leads to, and its one line names the last removal on the way, the one that freed the cell, in place of the single's reason, which isn't true yet on the player's board: "Claiming: the 2s in row 6 are all in the middle-left box, so no other cell of that box can be 2. That leaves 2 for this cell." Ian chose one line over a walkthrough on the live board. When no known technique applies, it gives a digit from the solution and says so, which no bundled puzzle needs any more |
| Self-solve                    | Step forward or play through                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Dark mode                     | Shipped. Light, Dark or System from the Settings panel, System by default                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Test boards                   | Requested by Ian, to test techniques and tutorials. Opens the app on any board, mid-game or invalid, from a `#board=` link or Settings > Load a test board. Shipped on the live site, which Ian chose over dev and preview builds only. See Test boards under Web app                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Techniques, moderate          | Locked candidates, naked and hidden pairs and triples; regrade the puzzle set. Shipped in `core`, with pointing and claiming as separate techniques, tried in the order pointing, claiming, naked pair, hidden pair, naked triple, hidden triple. Hard now needs one of them and nothing harder                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Techniques, advanced          | X-Wing, Swordfish, XY-Wing, simple colouring                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tutorial tips                 | One per technique, highlighting `evidence` on the live board                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Technique tutorials           | Requested by Ian. Lessons on the easy, moderate and advanced techniques, each explaining the strategy on a real sudoku board. Prev and Next walk through the example one step at a time, with arrows pointing at the cells in question and an annotation, over or under the board, saying what is happening. Separate from Tutorial tips, which explain the player's own game. Each lesson needs its technique in `core` first, so the easy ones (naked and hidden singles) can ship before the rest. See open question 7 Started: a Lessons screen at `#learn`, opened from the start screen and Help, with lessons on hidden and naked singles, and on the six moderate techniques, whose removed notes animate away. Ian asked for the animation, and for it to replay on coming back to a frame. See Lessons under Web app                                                                                                                                                                    |
| Help menu                     | Requested by Ian, because Settings was getting cluttered. A `?` button beside the gear opens a Help dialog with Lessons and the keyboard shortcuts, which move out of Settings. A dialog rather than a dropdown, to reuse `Dialog`. The `?` key still opens the shortcuts list directly. Shipped                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Offline / installable PWA     | Manifest and service worker                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Expo app                      | New views over `core` and `src/game`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

Not planned: accounts, sync, leaderboards, variants, on-device generation.

## Testing and CI

- Pull requests run lint, typecheck, tests with coverage, and build. Merges to the default branch deploy to Pages.
- Jest `coverageThreshold` is 80% for lines, branches, functions and statements, per package. `collectCoverageFrom` covers all of `src`, so files no test imports count as 0% instead of being skipped.
- Core invariants run across the whole bundled puzzle set:
    - Undoing every move returns the original board.
    - No step eliminates or contradicts a digit in the known solution.
    - `solveSteps` always ends at the backtracking solution.
- Web tests drive the UI through RTL by role. jsdom does no layout, so responsive behaviour is not covered by Jest. UI PRs need a look on a real phone.

## Constraints worth knowing

- **PR previews come from CI (PR 10).** Each push to a PR builds the app as one HTML file and links it as "View deployment". Ian confirmed that the app runs there and that a saved game survives closing the tab. The link needs a GitHub sign-in, expires after 7 days, and each push makes a new one, so a saved game may not carry over between pushes.
- **Branch protection.** The "Protect master" ruleset requires the CI `check` job to pass, blocks force pushes and deletion, and has no bypass. It does not require a PR or approvals, but CI only runs on PRs and on `master`, so in practice every change needs a PR. PRs that Claude opens are authored as Ian, and GitHub does not let authors approve their own. Renaming the `check` job means updating the ruleset too, or nothing can merge.
- **Puzzle licensing.** The repo is public, so the set is generated by our own script, not copied from a site. Technique test cases and tutorial examples are our own too. They use HoDoKu's notation, but none are copied from its regression library, which is under the GNU FDL. Ian chose this, and the repo stays MIT.
- **Grading.** Easy and Medium are singles-only, split at 34 clues. Hard needs at least one moderate technique and no fallback, and the generator throws away any puzzle that needs more, so a hint can explain every step of every bundled puzzle. Advanced puzzles come back as their own level once those techniques are in `core`. The set has 100 puzzles per difficulty and is rebuilt with `npm run puzzles -w @sudoku/core`.
- **TypeScript is pinned to 6.0.x.** `@iwharris/eslint-config` 2.0.1 peers on `<6.1.0`, so TypeScript 7 needs a release of that first.
- **Agents work in git worktrees (PR 11).** Start local sessions with `claude --worktree <name>`. `CLAUDE.md` has the rules, and a hook refuses Claude's file edits in the main checkout and in worktrees without `npm ci`. Cloud sessions are exempt.
- **Each worktree serves the app on its own port.** `apps/web/devServer.ts` hashes the worktree's folder name to a port from 5200 to 5999, with `strictPort`, so parallel agents can each run `npm run dev` and a clash fails instead of moving to a URL the agent doesn't know. The main checkout and cloud sessions keep 5173. Vite 8 also refuses a second dev server in the same worktree. The `serve-web` project skill tells agents how to start and stop it.
- **The site is on a custom domain.** Pages is enabled with GitHub Actions as its source. `iwharris.github.io/sudoku` redirects to `ianharris.io/sudoku`, and the `/sudoku/` base path is the same on both.
- **Jest and Vite do not share a transform.** Jest uses `@swc/jest`, with `tsc --noEmit` as a separate CI step. `import.meta.env` stays in the entry file, since Jest's CommonJS mode cannot parse it.
- **React version.** Expo SDKs pin React through React Native, so web and native must move together once the native app exists ([Atomic Object](https://spin.atomicobject.com/upgrade-expo-monorepo/)). Expo supports npm workspaces and configures Metro for monorepos automatically from SDK 52 ([Expo docs](https://docs.expo.dev/guides/monorepos/)).
- **`typescript-starter` is not the base.** It still uses ESLint 7, `.eslintrc` and an ES5 target. The scaffold uses the 2.x flat config, adding browser globals and React hooks rules, and turning off core `no-unused-vars`, which misreports TypeScript type signatures.

## Open questions

Each has a default, used unless Ian says otherwise.

1. **Wrong digits that break no rule yet.** Default: only rule conflicts are highlighted live. Comparing with the solution is an explicit "Check" action, added after the MVP.
2. **Whose notes do hints use?** Default: the player's notes if every empty cell has some and none rules out the correct digit. Otherwise candidates are computed fresh. With auto-fill on, pass `autoCandidates(board)` as the board's `candidates`, since `nextStep` only reads the player's own.
3. **Publish `core` to npm?** Default: no, keep it private to the workspace.
4. **Timer and stats?** Default: not in scope.
5. **What happens to the player's own notes under auto-fill?** Default: a digit the player removes by hand stays removed while the toggle is on, and turning it off brings back the notes they had before. Built that way. Removed digits are also remembered if the toggle is turned off and on again in the same game, and digits placed meanwhile still prune the player's own notes.
6. **Disabled or ghosted, for a finished digit's key?** Default: ghosted but still pressable, since nine placed can include a wrong digit that breaks no rule yet, and a disabled key would hide that. The keyboard shortcut behaves the same as the key. Built that way.
7. **How are tutorial steps annotated, and where do the examples come from?** Default: arrows and cell highlights over the board, with the text under it, so it covers no cells and fits on a phone. Examples are fixed positions from our own puzzles, one or more per technique, written in the same HoDoKu notation as test boards so each can also be opened with a `#board=` link, and a test checks that `nextStep` finds the technique being taught in each. Built that way for the singles, with one example each, taken from the bundled set: the hidden single at the start of an Easy puzzle, the naked single partway through a Medium one, where the hidden singles have run out. The moderate examples come from the Hard set, at a point where the technique is the next deduction and a single follows it, with notes filled in.
