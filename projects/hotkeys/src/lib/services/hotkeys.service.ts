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
  parseHotkey,
  stepMatchesEvent,
} from '../internal/key-utils';
import { HOTKEY_CONFIG } from '../tokens/config.token';
import type { HotkeyBinding, HotkeyTriggerEvent } from '../types/hotkey-config';

interface StoredBinding extends HotkeyBinding {
  readonly id: number;
  readonly steps: ComboStep[];
  readonly scope: string;
}

/**
 * Registry and dispatcher for keyboard shortcuts.
 *
 * Bindings are registered either programmatically via `register()` or
 * declaratively via the `(ngrHotkey)` directive (recommended — the directive
 * auto-unregisters on destroy).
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
    this._bindings().map(({ id: _id, steps: _steps, ...pub }) => pub),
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

    const stored: StoredBinding = {
      ...binding,
      id: this.nextId++,
      steps: parseHotkey(binding.keys),
      scope: binding.scope ?? 'global',
    };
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
    const isPrefix = candidates.some(
      (b) =>
        (b.scope === 'global' || b.scope === activeScope) &&
        b.steps.length > newBuffer.length &&
        this.bufferMatchesPrefix(newBuffer, b.steps) &&
        this.respectsInputFilter(b, editable),
    );

    if (isPrefix) {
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
    const freshIsPrefix = candidates.some(
      (b) =>
        (b.scope === 'global' || b.scope === activeScope) &&
        b.steps.length > 1 &&
        this.bufferMatchesPrefix(freshBuffer, b.steps) &&
        this.respectsInputFilter(b, editable),
    );
    if (freshIsPrefix) {
      this.sequenceBuffer = freshBuffer;
      this.scheduleSequenceTimeout();
    }
  }

  private findBindingMatch(
    bindings: readonly StoredBinding[],
    buffer: ComboStep[],
    activeScope: string,
    editable: boolean,
  ): StoredBinding | null {
    // Prefer the active scope over global when both match the same combo.
    const exact = (b: StoredBinding) =>
      b.steps.length === buffer.length &&
      b.steps.every((s, i) => stepEquals(s, buffer[i])) &&
      this.respectsInputFilter(b, editable);

    const inActiveScope = bindings.find((b) => b.scope === activeScope && exact(b));
    if (inActiveScope !== undefined) return inActiveScope;
    if (activeScope !== 'global') {
      const inGlobal = bindings.find((b) => b.scope === 'global' && exact(b));
      if (inGlobal !== undefined) return inGlobal;
    }
    return null;
  }

  private bufferMatchesPrefix(buffer: ComboStep[], steps: ComboStep[]): boolean {
    if (buffer.length > steps.length) return false;
    return buffer.every((s, i) => stepEquals(s, steps[i]));
  }

  private respectsInputFilter(b: StoredBinding, editable: boolean): boolean {
    if (!editable) return true;
    const allow = b.allowInInputs ?? this.config.allowInInputs;
    return allow;
  }

  private fire(b: StoredBinding, e: KeyboardEvent): void {
    const preventDefault = b.preventDefault ?? this.config.preventDefault;
    if (preventDefault) e.preventDefault();
    const event: HotkeyTriggerEvent = {
      combo: b.keys,
      scope: b.scope,
      ts: Date.now(),
    };
    this._lastTriggered.set(event);
    this.trigger$.next(event);
    try {
      b.handler(e);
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

// Re-export the event matcher used elsewhere so the rest of the lib has one path.
export { stepMatchesEvent };
