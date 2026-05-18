# ngrithms-hotkeys

Monorepo for **[`@ngrithms/hotkeys`](./projects/hotkeys/README.md)** — a modern Angular keyboard-shortcut library. Standalone, signals-first, SSR-safe, zero runtime dependencies. Register shortcuts with a directive that auto-cleans on destroy, scope them to modals or palettes, and define multi-step sequences like `g i` (Gmail / GitHub / Linear-style).

The full API + recipes documentation lives in **[`projects/hotkeys/README.md`](./projects/hotkeys/README.md)** — that's what npm shows on the package page.

## Repository layout

```
projects/
  hotkeys/             →  publishable library  (@ngrithms/hotkeys)
  hotkeys/cheatsheet/  →  secondary entry point  (@ngrithms/hotkeys/cheatsheet)
  demo/               →  showcase app
```

## Development

```bash
npm install
npm run build:lib       # build the library into dist/hotkeys
npm run start:demo      # serve the demo on http://localhost:4200
npm test                # run the library test suite
```

## Releasing

Versions are kept in lockstep between the root `package.json` and `projects/hotkeys/package.json`:

```bash
npm run release:patch   # 0.0.0 → 0.0.1
npm run release:minor   # 0.0.0 → 0.1.0
npm run release:major   # 0.0.0 → 1.0.0
```

After bumping, commit, tag (`v0.x.y`), and push — CI publishes to npm with provenance.

## CI

- **`ci.yml`** — builds the library and the demo on every push and PR.
- **`compat-matrix.yml`** — scaffolds a throwaway Angular CLI app for each supported Angular major (17 → 21), installs the packed library, and builds a production bundle that exercises `provideHotkeys`, `HotkeyDirective`, `HotkeyScopeDirective`, and the cheatsheet secondary entry point. Catches Angular-version breakage before users do.
- **`publish.yml`** — on a `v*` tag, builds the library and publishes to npm with provenance.

## License

MIT © Aboud Badra
