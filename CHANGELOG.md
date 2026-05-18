# Changelog

All notable changes to `@ngrithms/hotkeys` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — 2026-05-19

Initial release. A modern Angular keyboard-shortcut library — standalone, signals-first, SSR-safe, zero runtime dependencies. Built ground-up rather than migrated from the NgModule-era `angular2-hotkeys` (inactive 2+ years).

### Added

- **`provideHotkeys({...})` functional config.** Registers the library for the application. Options: `cheatsheetHotkey` (default `'?'`), `allowInInputs` (default `false`), `sequenceTimeoutMs` (default `1000`), `preventDefault` (default `true`).
- **`(ngrHotkey)` directive — the primary registration path.** Combines an `Output` for the matched event with `[hotkey]`, `[hotkeyDescription]`, `[hotkeyScope]`, `[hotkeyAllowInInputs]`, `[hotkeyPreventDefault]` inputs. Registers on init and unregisters on destroy — no manual `add`/`remove` lifecycle wiring.
- **`[ngrHotkeyScope]` directive.** Pushes a hotkey scope while its host element is mounted and pops it on destroy. Child `(ngrHotkey)` bindings inherit the surrounding scope via element-injector lookup, so a modal's shortcuts shadow same-combo global bindings while the modal is open with zero per-binding boilerplate.
- **`HotkeysService` — programmatic surface.** `register(binding)` returns a disposer; `pushScope(name)` returns a popper. Signals: `registered`, `activeScope`, `lastTriggered`. Observable: `onTrigger`. SSR-safe — `register()` is a no-op on the server platform and signals stay empty.
- **`mod` modifier keyword.** Resolves to `meta` on macOS and `ctrl` everywhere else, matching the convention every keyboard-driven app (VS Code, Linear, Notion, GitHub, Slack) advertises in its docs. `meta`/`ctrl` literals remain available when you need a platform-specific binding.
- **Multi-step sequences.** `'g i'` (space-separated) fires when each combo is pressed within `sequenceTimeoutMs` of the previous. Gmail / GitHub / Linear-style navigation shortcuts work out of the box. Buffer resets cleanly on timeout, on an unrelated keystroke, or on a sequence completion.
- **Input filtering with per-binding override.** Shortcuts are blocked by default when focus is inside `<input>`, `<textarea>`, `<select>`, or `[contenteditable]` — matching the modern norm (Gmail, GitHub, Linear, Notion). Per-binding `[hotkeyAllowInInputs]="true"` opts in (typical use: `mod+enter` to submit, `escape` to blur).
- **`@ngrithms/hotkeys/cheatsheet` secondary entry point.** Drop-in `<ngr-hotkey-cheatsheet>` overlay that toggles on the configured key (default `?`), groups bindings by scope, lists only those with a `description`, and is themable via CSS custom properties (`--ngr-hotkey-bg`, `--ngr-hotkey-fg`, `--ngr-hotkey-kbd-bg`, ...). Ships as a separate entry point so the core stays small for apps that render their own cheatsheet UI.

### Tests

- 32 specs covering: hotkey-string parsing (modifiers, sequences, aliases, literal `+`, unknown-modifier rejection); `mod` resolution on Mac vs non-Mac; `provideHotkeys` defaults + merge + `null`-cheatsheet override; `HotkeysService.register` add/dispose and SSR no-op; basic matching + `preventDefault` + `lastTriggered`; sequence buffer matching and timeout reset; scope precedence (modal shadows global, global resumes once popped); input filtering with per-binding override; `isEditableTarget` for `INPUT`/`TEXTAREA`/`SELECT`/`contenteditable`.

### Known limitations

- **Non-US keyboard layouts and symbol shortcuts.** Matching uses `KeyboardEvent.key`, which means symbol-key bindings like `mod+/` may not fire on layouts where `/` requires `shift` to produce (e.g. AZERTY). Letter-key bindings (`mod+k`, `mod+s`) work universally because `key` reports the produced letter. A `code`-based opt-in is planned for a future release.
- **Mac AltGr / Option-key.** Pressing `Option+E` on macOS produces `´` rather than `e`, so `alt+e` does not fire. To pin a binding to Mac, use the `option`/`alt` modifier on a letter that doesn't produce a special character, or `mod+e` instead. A proper fix using `KeyboardEvent.code` when `alt` is set is planned.
- **Reserved browser / OS shortcuts.** `Cmd/Ctrl+N`, `Cmd/Ctrl+T`, `Cmd/Ctrl+W`, `Cmd/Ctrl+Shift+N`, and similar OS-level combos cannot be intercepted by any JavaScript — they never reach the page. The README lists the common ones.
