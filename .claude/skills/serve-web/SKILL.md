---
name: serve-web
description: Serve the sudoku web app from your worktree with the Vite dev server, to see or check a change in a browser. Use when asked to run, start, serve, open or screenshot the web app.
---

# Serve the web app

Run from the root of your worktree, after `npm ci`. Never start or stop a server in the main checkout or in another agent's worktree.

1. Start `npm run dev` in the background (`run_in_background: true`), since it does not exit.
2. Read its output for the URL, such as `http://localhost:5806/sudoku/`. The `/sudoku/` path is required: the server returns nothing useful at `/`.
3. Check that it serves with `curl -s -o /dev/null -w '%{http_code}' <url>`, which should print `200`. Vite reloads on file changes, so leave it running while you work.
4. When you are done, stop it by its task ID. Don't kill processes by port or by name, because they may belong to other agents.

Each worktree has a fixed port, picked from its folder name by `apps/web/devServer.ts`, so the URL stays the same across restarts. The main checkout keeps Vite's default, 5173.

## If it does not start

- `Found another Vite dev process for this project at <url>`: this worktree already has a server running. Use that URL. Stop it only if you started it.
- `Port <n> is already in use`: another worktree's name gave the same port, or something else holds it. Pass another one: `npm run dev -- --port 6123`.
- To try it on a phone on the same network, add `-- --host`.
