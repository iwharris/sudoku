# sudoku

A web-based sudoku app in TypeScript and React.

## Layout

- `packages/core`: the sudoku library. Pure TypeScript with no runtime dependencies, no React and no DOM.
- `apps/web`: the web app, built with Vite and React.

`core` is consumed as TypeScript source through its `exports`, so it has no build step.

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

## Deployment

Pushes to `master` that pass CI are published to GitHub Pages at <https://iwharris.github.io/sudoku/>. The repository's Pages source must be set to "GitHub Actions".

## License

[MIT](LICENSE)
