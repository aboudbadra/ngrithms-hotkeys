/**
 * Public configuration for `@ngrithms/hotkeys`.
 *
 * Consumed via `provideHotkeys({...})` at application bootstrap, available at
 * runtime via the `HOTKEY_CONFIG` injection token (resolved against defaults).
 */
export interface HotkeyConfig {
  /**
   * Combo that toggles the built-in cheatsheet (if `@ngrithms/hotkeys/cheatsheet`
   * is rendered). Set to `null` to disable the auto-registered binding. Default `'?'`.
   */
  cheatsheetHotkey?: string | null;
  /**
   * Global default for whether shortcuts fire when focus is inside an
   * `<input>`, `<textarea>`, `<select>`, or `[contenteditable]` element.
   * Default `false` — block in inputs by default; per-binding override
   * via `hotkeyAllowInInputs="true"` (directive) or `allowInInputs: true`
   * (service).
   */
  allowInInputs?: boolean;
  /**
   * Maximum time (ms) between the first and last key of a sequence binding
   * such as `'g i'`. After this window elapses, the sequence buffer resets.
   * Default `1000`.
   */
  sequenceTimeoutMs?: number;
  /**
   * Global default for `event.preventDefault()` on a matched shortcut.
   * Default `true`. Override per binding when needed.
   */
  preventDefault?: boolean;
}

/** Resolved (defaults-merged) shape used internally. */
export type ResolvedHotkeyConfig = Required<HotkeyConfig>;

/** A single registered shortcut. */
export interface HotkeyBinding {
  /**
   * Combo string. Modifiers and key are joined with `+`. Sequences (multi-step
   * shortcuts like `'g i'`) are separated by a single space.
   *
   * Examples: `'mod+s'`, `'shift+/'`, `'g i'`, `'escape'`, `'mod+shift+k'`.
   *
   * The `mod` modifier resolves to `meta` on macOS and `ctrl` everywhere else.
   * To pin to a specific platform, use `meta` or `ctrl` explicitly.
   */
  keys: string;
  /** Handler invoked when the combo matches and the binding is active. */
  handler: (event: KeyboardEvent) => void;
  /**
   * Logical group for scoped activation. Bindings in `'global'` (default) always
   * fire when their combo is pressed. Bindings in any other scope only fire when
   * that scope is at the top of the scope stack — see `pushScope` and the
   * `ngrHotkeyScope` directive.
   */
  scope?: string;
  /** Human description for the cheatsheet. Bindings without a description are hidden. */
  description?: string;
  /** Allow firing when focus is inside an input/textarea/contenteditable. */
  allowInInputs?: boolean;
  /** Call `event.preventDefault()` on match. Inherits the global config when omitted. */
  preventDefault?: boolean;
}

/** Event emitted via `HotkeysService.onTrigger` (and reflected in `lastTriggered()`). */
export interface HotkeyTriggerEvent {
  /** The normalized combo string (e.g. `'mod+s'`). */
  combo: string;
  /** Scope the matched binding was registered in. */
  scope: string;
  /** `Date.now()` when the binding fired. */
  ts: number;
}
