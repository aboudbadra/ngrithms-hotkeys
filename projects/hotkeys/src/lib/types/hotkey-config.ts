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
  /**
   * Suppress the dev-mode warning when two bindings share the same combo + scope
   * (a same-scope collision — one will silently shadow the other). Default
   * `false`. Set `true` if you deliberately layer bindings and don't want the
   * warning. Production builds never emit the warning regardless.
   */
  allowDuplicateBindings?: boolean;
  /**
   * Suppress the dev-mode warning when a binding's combo is reserved by the
   * browser or OS (e.g. `mod+n`, `mod+t`) and cannot be intercepted by any JS.
   * Default `false`. Production builds never emit the warning regardless.
   */
  allowReservedShortcuts?: boolean;
}

/** Resolved (defaults-merged) shape used internally. */
export type ResolvedHotkeyConfig = Required<HotkeyConfig>;

/** A single registered shortcut. */
export interface HotkeyBinding {
  /**
   * Combo string, or an array of combo strings that all map to this handler.
   *
   * A single combo joins modifiers and a key with `+`; sequences (multi-step
   * shortcuts like `'g i'`) separate steps with a single space.
   *
   * Examples:
   * - `'mod+s'` — single combo
   * - `'g i'` — two-step sequence
   * - `['mod+s', 'mod+shift+s']` — one handler, two combos
   *
   * The `mod` modifier resolves to `meta` on macOS and `ctrl` everywhere else.
   * To pin to a specific platform, use `meta` or `ctrl` explicitly.
   */
  keys: string | readonly string[];
  /** Handler invoked when any of the binding's combos matches and it is active. */
  handler: (event: KeyboardEvent) => void;
  /**
   * Logical group for scoped activation. Bindings in `'global'` (default) always
   * fire when their combo is pressed. Bindings in any other scope only fire when
   * that scope is at the top of the scope stack — see `pushScope` and the
   * `ngrHotkeyScope` directive.
   */
  scope?: string;
  /**
   * Optional sub-grouping label for the cheatsheet. Bindings with the same
   * `category` appear under a shared subheader within their scope. Useful when
   * you have a dozen global shortcuts and want to break them into "Navigation",
   * "Editing", "View", etc.
   */
  category?: string;
  /** Human description for the cheatsheet. Bindings without a description are hidden. */
  description?: string;
  /** Allow firing when focus is inside an input/textarea/contenteditable. */
  allowInInputs?: boolean;
  /** Call `event.preventDefault()` on match. Inherits the global config when omitted. */
  preventDefault?: boolean;
}

/** Event emitted via `HotkeysService.onTrigger` (and reflected in `lastTriggered()`). */
export interface HotkeyTriggerEvent {
  /**
   * The specific combo string that matched. For a multi-combo binding, this is
   * the one that actually fired — not necessarily the first one registered.
   */
  combo: string;
  /** Scope the matched binding was registered in. */
  scope: string;
  /** `Date.now()` when the binding fired. */
  ts: number;
}
