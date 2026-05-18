import {
  Directive,
  EventEmitter,
  OnDestroy,
  OnInit,
  Output,
  inject,
  input,
} from '@angular/core';
import { HotkeysService } from '../services/hotkeys.service';
import { HotkeyScopeDirective } from './hotkey-scope.directive';

/**
 * Declarative shortcut binding. Registers on init, unregisters on destroy.
 *
 * ```html
 * <button (ngrHotkey)="save()" hotkey="mod+s" hotkeyDescription="Save">Save</button>
 * <div (ngrHotkey)="gotoInbox()" hotkey="g i" hotkeyDescription="Go to inbox"></div>
 * ```
 *
 * The host element does not need to be focused — matching is `document`-level.
 * Use `[ngrHotkeyScope]` on an ancestor to scope the binding to a UI region.
 */
@Directive({
  selector: '[ngrHotkey]',
  standalone: true,
})
export class HotkeyDirective implements OnInit, OnDestroy {
  private readonly hotkeys = inject(HotkeysService);
  // Inherit scope from the nearest ancestor `[ngrHotkeyScope]`, if any. This walks
  // the element-injector tree, so any ancestor element with the scope directive
  // wins. Read at ngOnInit time so the parent input is guaranteed set.
  private readonly parentScope = inject(HotkeyScopeDirective, { optional: true });

  /** Combo string (`'mod+s'`, `'g i'`, `'escape'`, ...). Required. */
  readonly hotkey = input.required<string>();
  /** Logical scope. Defaults to the surrounding `ngrHotkeyScope`, or `'global'`. */
  readonly hotkeyScope = input<string | undefined>(undefined);
  /** Description shown in the cheatsheet. Bindings without a description are hidden. */
  readonly hotkeyDescription = input<string | undefined>(undefined);
  /** Allow firing when focus is inside an input/textarea/contenteditable. */
  readonly hotkeyAllowInInputs = input<boolean | undefined>(undefined);
  /** Override `preventDefault` for this binding. */
  readonly hotkeyPreventDefault = input<boolean | undefined>(undefined);

  /** Fired when the combo is matched. The DOM `KeyboardEvent` is the payload. */
  @Output() readonly ngrHotkey = new EventEmitter<KeyboardEvent>();

  private dispose: (() => void) | null = null;

  ngOnInit(): void {
    const scope =
      this.hotkeyScope() ?? this.parentScope?.ngrHotkeyScope() ?? 'global';
    this.dispose = this.hotkeys.register({
      keys: this.hotkey(),
      scope,
      description: this.hotkeyDescription(),
      allowInInputs: this.hotkeyAllowInInputs(),
      preventDefault: this.hotkeyPreventDefault(),
      handler: (e) => this.ngrHotkey.emit(e),
    });
  }

  ngOnDestroy(): void {
    this.dispose?.();
    this.dispose = null;
  }
}
