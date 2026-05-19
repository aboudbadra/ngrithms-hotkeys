/**
 * Internal helpers for parsing combo strings and matching `KeyboardEvent`s.
 *
 * Combo grammar:
 *   <step> ::= <modifier>+ ... + <key>
 *   <key>  ::= a printable character or special name (escape, enter, arrowup, ...)
 *   modifiers: mod | meta | ctrl | alt | shift
 *   sequences: <step> ' ' <step> ' ' ...
 *
 *   'mod+s'         → single step, mod (= meta on Mac, ctrl elsewhere) + s
 *   'shift+/'       → single step, shift + /
 *   'g i'           → two-step sequence: press g then i within sequenceTimeoutMs
 *   'mod+shift+k'   → mod + shift + k
 *
 * Key matching uses `KeyboardEvent.key` after lowercasing. This is the simplest
 * approach and matches what users type on a US layout. Non-US layouts may need
 * to bind by physical position — that's a future enhancement; for now use
 * letter-based bindings (`mod+k`) which work consistently across layouts since
 * `key` reports the produced letter.
 */

export interface ComboStep {
  /** Lowercased key name. */
  key: string;
  /** Platform-resolving modifier: meta on Mac, ctrl elsewhere. */
  mod: boolean;
  /** Explicit meta (cmd). */
  meta: boolean;
  /** Explicit ctrl. */
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
}

const SPECIAL_KEY_ALIASES: Record<string, string> = {
  esc: 'escape',
  return: 'enter',
  del: 'delete',
  ins: 'insert',
  space: ' ',
  spacebar: ' ',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  plus: '+',
};

let _isMac: boolean | null = null;
export function isMacPlatform(): boolean {
  if (_isMac !== null) return _isMac;
  if (typeof navigator === 'undefined') return (_isMac = false);
  // `navigator.platform` is deprecated but still the most reliable signal
  // for cmd-vs-ctrl resolution; userAgentData.platform is the modern alt.
  const platform =
    (navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform ??
    '';
  return (_isMac = /mac|iphone|ipad|ipod/i.test(platform));
}

/** Reset platform cache. Test-only. */
export function _resetPlatformCacheForTests(): void {
  _isMac = null;
}

/** Parse a combo string into one or more sequence steps. */
export function parseHotkey(spec: string): ComboStep[] {
  const steps = spec
    .trim()
    .split(/\s+/)
    .filter((s) => s.length > 0);
  if (steps.length === 0) {
    throw new Error(`[@ngrithms/hotkeys] empty combo string`);
  }
  return steps.map(parseStep);
}

/**
 * Parse a single combo string or an array of combo strings into an array of
 * step sequences (one entry per combo). The matcher tries each in order — a
 * binding fires if any of its combos match.
 */
export function parseHotkeyMulti(keys: string | readonly string[]): ComboStep[][] {
  const list = typeof keys === 'string' ? [keys] : [...keys];
  if (list.length === 0) {
    throw new Error(`[@ngrithms/hotkeys] keys array cannot be empty`);
  }
  return list.map(parseHotkey);
}

function parseStep(step: string): ComboStep {
  const lower = step.toLowerCase();
  const result: ComboStep = {
    key: '',
    mod: false,
    meta: false,
    ctrl: false,
    alt: false,
    shift: false,
  };

  // Split into modifier-part and key-part. The key is always the segment after
  // the LAST '+', except when the spec ends in '++' (literal '+' key) or is just '+'.
  let keyPart: string;
  let modifierPart: string;
  if (lower === '+') {
    keyPart = '+';
    modifierPart = '';
  } else if (lower.endsWith('++')) {
    keyPart = '+';
    modifierPart = lower.slice(0, -2);
  } else {
    const idx = lower.lastIndexOf('+');
    if (idx === -1) {
      keyPart = lower;
      modifierPart = '';
    } else {
      keyPart = lower.slice(idx + 1);
      modifierPart = lower.slice(0, idx);
    }
  }

  if (keyPart === '') {
    throw new Error(`[@ngrithms/hotkeys] no key specified in "${step}"`);
  }

  if (modifierPart !== '') {
    for (const p of modifierPart.split('+')) {
      if (p === '') continue;
      switch (p) {
        case 'mod':
          result.mod = true;
          break;
        case 'meta':
        case 'cmd':
        case 'command':
        case 'super':
        case 'win':
          result.meta = true;
          break;
        case 'ctrl':
        case 'control':
          result.ctrl = true;
          break;
        case 'alt':
        case 'option':
        case 'opt':
          result.alt = true;
          break;
        case 'shift':
          result.shift = true;
          break;
        default:
          throw new Error(`[@ngrithms/hotkeys] unknown modifier "${p}" in "${step}"`);
      }
    }
  }

  result.key = SPECIAL_KEY_ALIASES[keyPart] ?? keyPart;
  return result;
}

/** Compare a parsed step against an actual KeyboardEvent. */
export function stepMatchesEvent(step: ComboStep, e: KeyboardEvent, mac: boolean): boolean {
  const eventKey = e.key.toLowerCase();
  if (eventKey !== step.key) return false;

  // `mod` resolves to meta on Mac, ctrl elsewhere.
  const wantMeta = step.meta || (step.mod && mac);
  const wantCtrl = step.ctrl || (step.mod && !mac);

  if (wantMeta !== e.metaKey) return false;
  if (wantCtrl !== e.ctrlKey) return false;
  if (step.alt !== e.altKey) return false;
  if (step.shift !== e.shiftKey) return false;

  return true;
}

/** Render a combo step into a display string (used by the cheatsheet). */
export function comboToDisplay(combo: string, mac = isMacPlatform()): string {
  const steps = parseHotkey(combo);
  return steps
    .map((s) => {
      const parts: string[] = [];
      if (s.mod || s.meta) parts.push(mac ? '⌘' : 'Ctrl');
      if (s.ctrl && !s.mod) parts.push('Ctrl');
      if (s.alt) parts.push(mac ? '⌥' : 'Alt');
      if (s.shift) parts.push(mac ? '⇧' : 'Shift');
      parts.push(prettifyKey(s.key));
      return parts.join(mac ? '' : '+');
    })
    .join(' then ');
}

function prettifyKey(key: string): string {
  switch (key) {
    case ' ':
      return 'Space';
    case 'arrowup':
      return '↑';
    case 'arrowdown':
      return '↓';
    case 'arrowleft':
      return '←';
    case 'arrowright':
      return '→';
    case 'escape':
      return 'Esc';
    case 'enter':
      return '⏎';
    case 'backspace':
      return '⌫';
    case 'delete':
      return 'Del';
    case 'tab':
      return 'Tab';
    default:
      return key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1);
  }
}

/**
 * Combos reserved by browsers / operating systems that never reach the page,
 * regardless of `preventDefault()`. Used by the dev-mode warning so users learn
 * about the limitation at registration time rather than discovering it in
 * production. Source: empirical testing across Chrome / Safari / Firefox on
 * macOS, Windows, and Linux as of 2026.
 *
 * Returns `null` when the combo is fine, or a short human description when it
 * is reserved (used in the warning text).
 */
export function reservedComboReason(combo: ComboStep): string | null {
  // Multi-step bindings have at most one reserved step at the end; check each.
  // (Most reserved combos are single-key with a modifier.)
  const k = combo.key;
  const hasMod = combo.mod || combo.meta || combo.ctrl;

  if (hasMod && !combo.shift && !combo.alt) {
    // Single mod (Cmd or Ctrl) + key — the largest reserved set.
    switch (k) {
      case 'n':
        return 'new window';
      case 't':
        return 'new tab';
      case 'w':
        return 'close tab';
      case 'q':
        return 'quit application';
      case 'r':
        return 'reload page';
      case 'l':
        return 'focus address bar';
      case 'tab':
        return 'switch tabs';
    }
  }

  if (hasMod && combo.shift && !combo.alt) {
    switch (k) {
      case 'n':
        return 'open incognito / private window';
      case 't':
        return 'reopen closed tab';
      case 'w':
        return 'close all tabs';
      case 'tab':
        return 'switch tabs (reverse)';
    }
  }

  if (k === 'f11') return 'toggle fullscreen';
  if (k === 'f5') return 'reload page';

  // Cmd+M minimizes on macOS — only flag if explicit meta (not mod, since mod+m
  // on Linux/Windows is fine).
  if (combo.meta && !combo.ctrl && !combo.shift && !combo.alt && k === 'm') {
    return 'minimize window (macOS)';
  }

  return null;
}

/** True if focus is in an editable element. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  const el = target as HTMLElement;
  // `isContentEditable` is the canonical browser check, but jsdom does not
  // populate it for detached / freshly-attached elements. Fall back to the
  // attribute so tests and SSR-attached nodes behave the same as real browsers.
  if (el.isContentEditable) return true;
  const attr = el.getAttribute('contenteditable');
  return attr !== null && attr !== 'false';
}
