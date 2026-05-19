import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  DestroyRef,
  Injectable,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  type Signal,
} from '@angular/core';
import { Observable, Subject } from 'rxjs';
import {
  ComboStep,
  isEditableTarget,
  isMacPlatform,
  parseHotkeyMulti,
  reservedComboReason,
  stepMatchesEvent,
} from '../internal/key-utils';
import { HOTKEY_CONFIG } from '../tokens/config.token';
import type { HotkeyBinding, HotkeyTriggerEvent } from '../types/hotkey-config';

/** Internal record. Public consumers see `HotkeyBinding` via `registered()`. */
interface StoredBinding {
  readonly id: number;
  readonly keys: HotkeyBinding['keys'];
  /** Normalized to an array regardless of whether the user passed a string. */
  readonly comboStrings: readonly string[];
  /** Parsed counterparts of `comboStrings`, parallel-indexed. */
  readonly combos: readonly ComboStep[][];
  readonly scope: string;
  readonly category?: string;
  readonly description?: string;
  readonly allowInInputs?: boolean;
  readonly preventDefault?: boolean;
  readonly handler: (event: KeyboardEvent) => void;
}

/** Internal match result — points at the specific combo that fired. */
interface BindingMatch {
  readonly binding: StoredBinding;
  readonly comboIndex: number;
}

/**
 * Registry and dispatcher for keyboard shortcuts.
 *
 * Bindings are registered either programmatically via `register()` or
 * declaratively via the `(ngrHotkey)` directive (recommended — the directive
 * auto-unregisters on destroy).
 *
 * A single binding can listen for multiple combos by passing `keys` as an
 * array (e.g. `['mod+s', 'mod+shift+s']`). The handler fires once when any of
 * them matches; the `HotkeyTriggerEvent.combo` reports which one actually fired.
 *
 * Matching is global at the `document` level. When multiple bindings share a
 * combo, scope precedence wins: bindings in the active (top-of-stack) scope
 * fire first; if none match there, `'global'` bindings fire.
 *
 * Sequences (e.g. `'g i'`) require pressing each step within
 * `config.sequenceTimeoutMs`. The buffer resets on any non-modifier key that
 * doesn't extend a known sequence prefix.
 *
 * SSR-safe: on the server platform, `register()` is a no-op and signals stay
 * empty. All DOM listeners are guarded by `isPlatformBrowser`.
 */
@Injectable({ providedIn: 'root' })
export class HotkeysService {
  private readonly config = inject(HOTKEY_CONFIG);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly mac = this.isBrowser ? isMacPlatform() : false;

  private readonly _bindings = signal<readonly StoredBinding[]>([]);
  private readonly _scopeStack = signal<readonly string[]>(['global']);
  private readonly _lastTriggered = signal<HotkeyTriggerEvent | null>(null);

  private readonly trigger$ = new Subject<HotkeyTriggerEvent>();

  /** All currently-registered bindings (read-only view for cheatsheets). */
  readonly registered: Signal<readonly HotkeyBinding[]> = computed(() =>
    this._bindings().map((b) => publicShape(b)),
  );

  /** Top-of-stack scope. Bindings in this scope (or `'global'`) are active. */
  readonly activeScope: Signal<string> = computed(
    () => this._scopeStack().at(-1) ?? 'global',
  );

  readonly lastTriggered: Signal<HotkeyTriggerEvent | null> = this._lastTriggered.asReadonly();

  readonly onTrigger: Observable<HotkeyTriggerEvent> = this.trigger$.asObservable();

  private nextId = 1;
  private sequenceBuffer: ComboStep[] = [];
  private sequenceTimerId: ReturnType<typeof setTimeout> | null = null;
  private keydownListener: ((e: KeyboardEvent) => void) | null = null;
  private listenerAttached = false;

  constructor() {
    if (!this.isBrowser) return;
    inject(DestroyRef).onDestroy(() => this.detachListener());
  }

  /**
   * Register a binding. Returns an unsubscribe function that removes it.
   * Idiomatic use is via the `(ngrHotkey)` directive, which calls this for you
   * and wires the unsubscribe into the host's `DestroyRef`.
   */
  register(binding: HotkeyBinding): () => void {
    if (!this.isBrowser) return () => undefined;

    const comboStrings: readonly string[] =
      typeof binding.keys === 'string' ? [binding.keys] : [...binding.keys];
    const combos = parseHotkeyMulti(binding.keys);

    const scope = binding.scope ?? 'global';
    const stored: StoredBinding = {
      id: this.nextId++,
      keys: binding.keys,
      comboStrings,
      combos,
      scope,
      category: binding.category,
      description: binding.description,
      allowInInputs: binding.allowInInputs,
      preventDefault: binding.preventDefault,
      handler: binding.handler,
    };

    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      this.maybeWarnConflict(stored);
      this.maybeWarnReserved(stored);
    }

    this._bindings.update((list) => [...list, stored]);
    this.ensureListener();

    return () => {
      this._bindings.update((list) => list.filter((b) => b.id !== stored.id));
    };
  }

  /**
   * Push a scope onto the activation stack. Returns a function that pops it.
   * Prefer the `[ngrHotkeyScope]` directive for component-bound scopes — it
   * auto-pops on destroy.
   */
  pushScope(name: string): () => void {
    if (!this.isBrowser) return () => undefined;
    this._scopeStack.update((s) => [...s, name]);
    return () => {
      this._scopeStack.update((s) => {
        // Remove the last occurrence of `name` so nested pushes of the same
        // scope don't accidentally pop a sibling.
        const idx = s.lastIndexOf(name);
        if (idx === -1) return s;
        return [...s.slice(0, idx), ...s.slice(idx + 1)];
      });
    };
  }

  private ensureListener(): void {
    if (this.listenerAttached || !this.isBrowser) return;
    this.keydownListener = (e: KeyboardEvent) => this.handleKeyDown(e);
    this.document.addEventListener('keydown', this.keydownListener);
    this.listenerAttached = true;
  }

  private detachListener(): void {
    if (!this.listenerAttached || this.keydownListener === null) return;
    this.document.removeEventListener('keydown', this.keydownListener);
    this.keydownListener = null;
    this.listenerAttached = false;
    this.clearSequenceTimer();
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Ignore pure modifier presses (Shift/Ctrl/Alt/Meta by themselves) — they're
    // never the "key" of a combo and would otherwise spam the sequence buffer.
    const key = e.key.toLowerCase();
    if (key === 'shift' || key === 'control' || key === 'alt' || key === 'meta') {
      return;
    }

    const editable = isEditableTarget(e.target);
    const activeScope = this.activeScope();
    const candidates = this._bindings();

    // Extend the sequence buffer with this keystroke and try to match.
    const newBuffer: ComboStep[] = [...this.sequenceBuffer, eventToComboStep(e)];

    // First pass: exact match against the new buffer (full sequence completed).
    const fullMatch = this.findBindingMatch(candidates, newBuffer, activeScope, editable);
    if (fullMatch !== null) {
      this.fire(fullMatch, e);
      this.resetSequence();
      return;
    }

    // Second pass: is any longer binding still in progress (newBuffer is a prefix)?
    if (this.hasPrefixMatch(candidates, newBuffer, activeScope, editable)) {
      this.sequenceBuffer = newBuffer;
      this.scheduleSequenceTimeout();
      return;
    }

    // Otherwise: maybe the *new* keystroke alone starts a fresh sequence.
    this.resetSequence();
    const freshBuffer: ComboStep[] = [eventToComboStep(e)];
    const freshMatch = this.findBindingMatch(candidates, freshBuffer, activeScope, editable);
    if (freshMatch !== null) {
      this.fire(freshMatch, e);
      return;
    }
    if (this.hasPrefixMatch(candidates, freshBuffer, activeScope, editable)) {
      this.sequenceBuffer = freshBuffer;
      this.scheduleSequenceTimeout();
    }
  }

  private findBindingMatch(
    bindings: readonly StoredBinding[],
    buffer: ComboStep[],
    activeScope: string,
    editable: boolean,
  ): BindingMatch | null {
    // Prefer the active scope over global when both match the same combo.
    const findIn = (scope: string): BindingMatch | null => {
      for (const b of bindings) {
        if (b.scope !== scope) continue;
        if (!this.respectsInputFilter(b, editable)) continue;
        const idx = exactComboIndex(b, buffer);
        if (idx !== -1) return { binding: b, comboIndex: idx };
      }
      return null;
    };

    const inActiveScope = findIn(activeScope);
    if (inActiveScope !== null) return inActiveScope;
    if (activeScope !== 'global') {
      const inGlobal = findIn('global');
      if (inGlobal !== null) return inGlobal;
    }
    return null;
  }

  private hasPrefixMatch(
    bindings: readonly StoredBinding[],
    buffer: ComboStep[],
    activeScope: string,
    editable: boolean,
  ): boolean {
    return bindings.some(
      (b) =>
        (b.scope === 'global' || b.scope === activeScope) &&
        this.respectsInputFilter(b, editable) &&
        b.combos.some((c) => c.length > buffer.length && bufferIsPrefixOf(buffer, c)),
    );
  }

  private respectsInputFilter(b: StoredBinding, editable: boolean): boolean {
    if (!editable) return true;
    const allow = b.allowInInputs ?? this.config.allowInInputs;
    return allow;
  }

  private fire(match: BindingMatch, e: KeyboardEvent): void {
    const { binding, comboIndex } = match;
    const preventDefault = binding.preventDefault ?? this.config.preventDefault;
    if (preventDefault) e.preventDefault();
    const event: HotkeyTriggerEvent = {
      combo: binding.comboStrings[comboIndex],
      scope: binding.scope,
      ts: Date.now(),
    };
    this._lastTriggered.set(event);
    this.trigger$.next(event);
    try {
      binding.handler(e);
    } catch (err) {
      // Don't let a handler error tear down the listener for everything else.
      console.error('[@ngrithms/hotkeys] handler threw', err);
    }
  }

  private scheduleSequenceTimeout(): void {
    this.clearSequenceTimer();
    this.sequenceTimerId = setTimeout(() => {
      this.resetSequence();
    }, this.config.sequenceTimeoutMs);
  }

  private clearSequenceTimer(): void {
    if (this.sequenceTimerId !== null) {
      clearTimeout(this.sequenceTimerId);
      this.sequenceTimerId = null;
    }
  }

  private resetSequence(): void {
    this.sequenceBuffer = [];
    this.clearSequenceTimer();
  }

  private maybeWarnConflict(stored: StoredBinding): void {
    if (this.config.allowDuplicateBindings) return;
    for (const existing of this._bindings()) {
      if (existing.scope !== stored.scope) continue;
      for (let i = 0; i < stored.combos.length; i++) {
        const newCombo = stored.combos[i];
        for (let j = 0; j < existing.combos.length; j++) {
          if (combosAreEqual(newCombo, existing.combos[j])) {
            const combo = stored.comboStrings[i];
            const existingLabel = existing.description ?? `(no description, id ${existing.id})`;
            const newLabel = stored.description ?? `(no description, id ${stored.id})`;
            console.warn(
              `[@ngrithms/hotkeys] Two bindings registered for "${combo}" in scope "${stored.scope}". ` +
                `The later registration will be shadowed.\n` +
                `  • ${existingLabel}\n` +
                `  • ${newLabel} ← new\n` +
                `Set provideHotkeys({ allowDuplicateBindings: true }) to silence.`,
            );
          }
        }
      }
    }
  }

  private maybeWarnReserved(stored: StoredBinding): void {
    if (this.config.allowReservedShortcuts) return;
    for (let i = 0; i < stored.combos.length; i++) {
      const combo = stored.combos[i];
      // Single-step combos with a modifier are the only realistic OS-reserved ones.
      // Skip sequence shortcuts.
      if (combo.length !== 1) continue;
      const reason = reservedComboReason(combo[0]);
      if (reason !== null) {
        console.warn(
          `[@ngrithms/hotkeys] "${stored.comboStrings[i]}" is reserved by the browser / OS (${reason}) ` +
            `and cannot be intercepted from JavaScript. The binding will not fire. ` +
            `See https://github.com/aboudbadra/ngrithms-hotkeys#reserved-shortcuts`,
        );
      }
    }
  }
}

function publicShape(b: StoredBinding): HotkeyBinding {
  return {
    keys: b.keys,
    handler: b.handler,
    scope: b.scope,
    category: b.category,
    description: b.description,
    allowInInputs: b.allowInInputs,
    preventDefault: b.preventDefault,
  };
}

function eventToComboStep(e: KeyboardEvent): ComboStep {
  return {
    key: e.key.toLowerCase(),
    mod: false,
    meta: e.metaKey,
    ctrl: e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
  };
}

function stepEquals(spec: ComboStep, actual: ComboStep): boolean {
  // `actual` always has `mod=false` (events carry explicit meta/ctrl). For a
  // spec written with `mod`, accept either modifier based on platform.
  if (spec.key !== actual.key) return false;
  const mac = isMacPlatform();
  const wantMeta = spec.meta || (spec.mod && mac);
  const wantCtrl = spec.ctrl || (spec.mod && !mac);
  if (wantMeta !== actual.meta) return false;
  if (wantCtrl !== actual.ctrl) return false;
  if (spec.alt !== actual.alt) return false;
  if (spec.shift !== actual.shift) return false;
  return true;
}

function exactComboIndex(b: StoredBinding, buffer: ComboStep[]): number {
  for (let i = 0; i < b.combos.length; i++) {
    const combo = b.combos[i];
    if (combo.length !== buffer.length) continue;
    if (combo.every((s, j) => stepEquals(s, buffer[j]))) return i;
  }
  return -1;
}

function bufferIsPrefixOf(buffer: ComboStep[], combo: ComboStep[]): boolean {
  if (buffer.length > combo.length) return false;
  return buffer.every((s, i) => stepEquals(s, combo[i]));
}

function combosAreEqual(a: ComboStep[], b: ComboStep[]): boolean {
  // Compare parsed combos directly (modifier-by-modifier, key, sequence length).
  // We do NOT collapse `mod` into ctrl/meta here — `mod+s` and `meta+s` may or
  // may not collide depending on platform, but they're written differently so
  // we treat them as distinct registrations. The runtime matcher handles the
  // platform resolution; the warning is about literal source-level collisions.
  if (a.length !== b.length) return false;
  return a.every((sa, i) => {
    const sb = b[i];
    return (
      sa.key === sb.key &&
      sa.mod === sb.mod &&
      sa.meta === sb.meta &&
      sa.ctrl === sb.ctrl &&
      sa.alt === sb.alt &&
      sa.shift === sb.shift
    );
  });
}

declare const ngDevMode: boolean | undefined;

// Re-export the event matcher used elsewhere so the rest of the lib has one path.
export { stepMatchesEvent };
