import { NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  HOTKEY_CONFIG,
  HotkeysService,
  comboToDisplay,
  isMacPlatform,
  type HotkeyBinding,
} from '@ngrithms/hotkeys';

interface CheatsheetEntry {
  combo: string;
  display: string;
  scope: string;
  description: string;
}

interface CheatsheetGroup {
  scope: string;
  entries: CheatsheetEntry[];
}

/**
 * Drop-in cheatsheet overlay listing every registered hotkey that has a
 * `description`. Toggle with the `cheatsheetHotkey` config combo (default `'?'`)
 * or by setting `[open]` programmatically.
 *
 * ```html
 * <ngr-hotkey-cheatsheet />                  <!-- toggled by '?' -->
 * <ngr-hotkey-cheatsheet [open]="show()" />  <!-- controlled -->
 * ```
 *
 * Themable via CSS custom properties — see the component styles for the
 * available `--ngr-hotkey-*` vars.
 */
@Component({
  selector: 'ngr-hotkey-cheatsheet',
  standalone: true,
  imports: [NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <div
        class="ngr-hotkey-cheatsheet"
        [ngClass]="'ngr-hotkey-cheatsheet--' + (mac ? 'mac' : 'pc')"
        role="dialog"
        aria-label="Keyboard shortcuts"
      >
        <div class="ngr-hotkey-cheatsheet__backdrop" (click)="close()"></div>
        <div class="ngr-hotkey-cheatsheet__panel">
          <header class="ngr-hotkey-cheatsheet__header">
            <h2 class="ngr-hotkey-cheatsheet__title">{{ title() }}</h2>
            <button
              type="button"
              class="ngr-hotkey-cheatsheet__close"
              aria-label="Close"
              (click)="close()"
            >
              ×
            </button>
          </header>
          <div class="ngr-hotkey-cheatsheet__body">
            @if (groups().length === 0) {
              <p class="ngr-hotkey-cheatsheet__empty">No shortcuts registered yet.</p>
            }
            @for (group of groups(); track group.scope) {
              <section class="ngr-hotkey-cheatsheet__group">
                <h3 class="ngr-hotkey-cheatsheet__group-title">{{ group.scope }}</h3>
                <dl class="ngr-hotkey-cheatsheet__list">
                  @for (entry of group.entries; track entry.combo + entry.description) {
                    <div class="ngr-hotkey-cheatsheet__row">
                      <dt class="ngr-hotkey-cheatsheet__keys">
                        <kbd>{{ entry.display }}</kbd>
                      </dt>
                      <dd class="ngr-hotkey-cheatsheet__desc">{{ entry.description }}</dd>
                    </div>
                  }
                </dl>
              </section>
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        --ngr-hotkey-backdrop: rgba(15, 23, 42, 0.45);
        --ngr-hotkey-bg: #ffffff;
        --ngr-hotkey-fg: #0f172a;
        --ngr-hotkey-muted: rgba(15, 23, 42, 0.6);
        --ngr-hotkey-border: rgba(15, 23, 42, 0.08);
        --ngr-hotkey-kbd-bg: #f1f5f9;
        --ngr-hotkey-kbd-fg: #0f172a;
        --ngr-hotkey-radius: 12px;
      }
      .ngr-hotkey-cheatsheet {
        position: fixed;
        inset: 0;
        z-index: 9999;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--ngr-hotkey-fg);
        font: 14px/1.4 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
      }
      .ngr-hotkey-cheatsheet__backdrop {
        position: absolute;
        inset: 0;
        background: var(--ngr-hotkey-backdrop);
      }
      .ngr-hotkey-cheatsheet__panel {
        position: relative;
        background: var(--ngr-hotkey-bg);
        border-radius: var(--ngr-hotkey-radius);
        box-shadow: 0 20px 50px rgba(2, 6, 23, 0.25);
        max-width: 520px;
        width: calc(100% - 32px);
        max-height: calc(100vh - 64px);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .ngr-hotkey-cheatsheet__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid var(--ngr-hotkey-border);
      }
      .ngr-hotkey-cheatsheet__title {
        margin: 0;
        font-size: 16px;
        font-weight: 600;
      }
      .ngr-hotkey-cheatsheet__close {
        background: none;
        border: 0;
        font-size: 22px;
        line-height: 1;
        cursor: pointer;
        color: var(--ngr-hotkey-muted);
        padding: 4px 8px;
        border-radius: 6px;
      }
      .ngr-hotkey-cheatsheet__close:hover {
        background: var(--ngr-hotkey-kbd-bg);
      }
      .ngr-hotkey-cheatsheet__body {
        padding: 8px 18px 18px;
        overflow-y: auto;
      }
      .ngr-hotkey-cheatsheet__group + .ngr-hotkey-cheatsheet__group {
        margin-top: 18px;
      }
      .ngr-hotkey-cheatsheet__group-title {
        margin: 12px 0 8px;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ngr-hotkey-muted);
      }
      .ngr-hotkey-cheatsheet__list {
        margin: 0;
      }
      .ngr-hotkey-cheatsheet__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 6px 0;
      }
      .ngr-hotkey-cheatsheet__keys {
        margin: 0;
        flex: 0 0 auto;
      }
      .ngr-hotkey-cheatsheet__keys kbd {
        background: var(--ngr-hotkey-kbd-bg);
        color: var(--ngr-hotkey-kbd-fg);
        border-radius: 6px;
        padding: 3px 8px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        white-space: nowrap;
      }
      .ngr-hotkey-cheatsheet__desc {
        margin: 0;
        text-align: right;
        color: var(--ngr-hotkey-fg);
      }
      .ngr-hotkey-cheatsheet__empty {
        margin: 12px 0;
        color: var(--ngr-hotkey-muted);
      }
    `,
  ],
})
export class HotkeyCheatsheetComponent {
  private readonly hotkeys = inject(HotkeysService);
  private readonly config = inject(HOTKEY_CONFIG);

  /** Cheatsheet title. */
  readonly title = input<string>('Keyboard shortcuts');
  /** Externally control visibility. When `undefined`, the component manages its own state. */
  readonly open = input<boolean | undefined>(undefined);

  protected readonly mac = isMacPlatform();
  private readonly internalOpen = signal(false);

  protected readonly visible = computed(() => this.open() ?? this.internalOpen());

  protected readonly groups = computed<CheatsheetGroup[]>(() => {
    const byScope = new Map<string, CheatsheetEntry[]>();
    for (const b of this.hotkeys.registered() as readonly HotkeyBinding[]) {
      if (!b.description) continue;
      const scope = b.scope ?? 'global';
      const entry: CheatsheetEntry = {
        combo: b.keys,
        display: safeDisplay(b.keys, this.mac),
        scope,
        description: b.description,
      };
      const list = byScope.get(scope);
      if (list === undefined) byScope.set(scope, [entry]);
      else list.push(entry);
    }
    return [...byScope.entries()]
      .sort(([a], [b]) => (a === 'global' ? -1 : b === 'global' ? 1 : a.localeCompare(b)))
      .map(([scope, entries]) => ({ scope, entries }));
  });

  @HostListener('document:keydown', ['$event'])
  protected onKey(e: KeyboardEvent): void {
    if (this.open() !== undefined) return;
    const trigger = this.config.cheatsheetHotkey;
    if (trigger !== null && e.key === trigger && !isModified(e)) {
      e.preventDefault();
      this.internalOpen.update((v) => !v);
      return;
    }
    if (e.key === 'Escape' && this.internalOpen()) {
      this.internalOpen.set(false);
    }
  }

  protected close(): void {
    if (this.open() === undefined) this.internalOpen.set(false);
  }
}

function isModified(e: KeyboardEvent): boolean {
  return e.metaKey || e.ctrlKey || e.altKey;
}

function safeDisplay(combo: string, mac: boolean): string {
  try {
    return comboToDisplay(combo, mac);
  } catch {
    return combo;
  }
}
