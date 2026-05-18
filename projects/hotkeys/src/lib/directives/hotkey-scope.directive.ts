import { Directive, OnDestroy, OnInit, inject, input } from '@angular/core';
import { HotkeysService } from '../services/hotkeys.service';

/**
 * Activates a hotkey scope while this directive's host element is mounted.
 *
 * Use this around a modal, dialog, drawer, or any region whose shortcuts should
 * shadow global bindings while it is open. The scope is auto-popped on destroy
 * — no manual lifecycle wiring needed.
 *
 * Child `(ngrHotkey)` bindings inherit this scope automatically via DI.
 *
 * ```html
 * <dialog *ngIf="open()" ngrHotkeyScope="modal">
 *   <button (ngrHotkey)="close()" hotkey="escape">Close</button>
 * </dialog>
 * ```
 *
 * While the dialog is mounted, `escape` fires `close()` instead of any global
 * `escape` binding. When the dialog unmounts, global bindings take over again.
 */
@Directive({
  selector: '[ngrHotkeyScope]',
  standalone: true,
})
export class HotkeyScopeDirective implements OnInit, OnDestroy {
  private readonly hotkeys = inject(HotkeysService);

  /** Scope name to push while this element is mounted. */
  readonly ngrHotkeyScope = input.required<string>();

  private release: (() => void) | null = null;

  ngOnInit(): void {
    this.release = this.hotkeys.pushScope(this.ngrHotkeyScope());
  }

  ngOnDestroy(): void {
    this.release?.();
    this.release = null;
  }
}
