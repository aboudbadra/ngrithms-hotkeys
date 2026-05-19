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
  /** First / primary combo, shown prominently. */
  primary: string;
  /** Display string for the primary combo. */
  primaryDisplay: string;
  /** Additional combos that fire the same handler — shown as muted "also" badges. */
  aliases: ReadonlyArray<{ combo: string; display: string }>;
  scope: string;
  category: string | null;
  description: string;
}

interface CheatsheetSubgroup {
  /** Sub-grouping label within a scope. `null` = no category (rendered before categorized rows). */
  category: string | null;
  entries: CheatsheetEntry[];
}

interface CheatsheetGroup {
  scope: string;
  subgroups: CheatsheetSubgroup[];
}

/**
 * Drop-in cheatsheet overlay listing every registered hotkey that has a
 * `description`. Toggle with the `cheatsheetHotkey` config combo (default `'?'`)
 * or by setting `[open]` programmatically.
 *
 * ```html
 * <ngr-hotkey-cheatsheet />                       <!-- toggled by '?' -->
 * <ngr-hotkey-cheatsheet [open]="show()" />       <!-- controlled -->
 * <ngr-hotkey-cheatsheet [searchable]="true" />   <!-- adds a filter input -->
 * ```
 *
 * Bindings with the same `category` (set via `hotkeyCategory="..."` on the
 * directive, or `category` on the service) appear under a shared subheader
 * within their scope.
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
          @if (searchable()) {
            <div class="ngr-hotkey-cheatsheet__search">
              <input
                type="text"
                class="ngr-hotkey-cheatsheet__search-input"
                placeholder="Search shortcuts…"
                aria-label="Search shortcuts"
                [value]="query()"
                (input)="onSearch($event)"
                #searchInput
              />
            </div>
          }
          <div class="ngr-hotkey-cheatsheet__body">
            @if (filteredGroups().length === 0) {
              <p class="ngr-hotkey-cheatsheet__empty">
                @if (query()) {
                  No shortcuts match "{{ query() }}".
                } @else {
                  No shortcuts registered yet.
                }
              </p>
            }
            @for (group of filteredGroups(); track group.scope) {
              <section class="ngr-hotkey-cheatsheet__group">
                <h3 class="ngr-hotkey-cheatsheet__group-title">{{ group.scope }}</h3>
                @for (sub of group.subgroups; track sub.category) {
                  @if (sub.category !== null) {
                    <h4 class="ngr-hotkey-cheatsheet__category">{{ sub.category }}</h4>
                  }
                  <dl class="ngr-hotkey-cheatsheet__list">
                    @for (entry of sub.entries; track entry.primary + entry.description) {
                      <div class="ngr-hotkey-cheatsheet__row">
                        <dt class="ngr-hotkey-cheatsheet__keys">
                          <kbd>{{ entry.primaryDisplay }}</kbd>
                          @for (alias of entry.aliases; track alias.combo) {
                            <span class="ngr-hotkey-cheatsheet__alias">
                              <kbd>{{ alias.display }}</kbd>
                            </span>
                          }
                        </dt>
                        <dd class="ngr-hotkey-cheatsheet__desc">{{ entry.description }}</dd>
                      </div>
                    }
                  </dl>
                }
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
        --ngr-hotkey-input-bg: #ffffff;
        --ngr-hotkey-input-border: rgba(15, 23, 42, 0.16);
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
      .ngr-hotkey-cheatsheet__search {
        padding: 12px 18px;
        border-bottom: 1px solid var(--ngr-hotkey-border);
      }
      .ngr-hotkey-cheatsheet__search-input {
        width: 100%;
        font: inherit;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid var(--ngr-hotkey-input-border);
        background: var(--ngr-hotkey-input-bg);
        color: inherit;
        box-sizing: border-box;
      }
      .ngr-hotkey-cheatsheet__search-input:focus {
        outline: 2px solid rgba(37, 99, 235, 0.45);
        outline-offset: -1px;
        border-color: rgba(37, 99, 235, 0.6);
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
      .ngr-hotkey-cheatsheet__category {
        margin: 10px 0 4px;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngr-hotkey-fg);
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
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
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
      .ngr-hotkey-cheatsheet__alias {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        color: var(--ngr-hotkey-muted);
      }
      .ngr-hotkey-cheatsheet__alias::before {
        content: 'or';
        opacity: 0.7;
      }
      .ngr-hotkey-cheatsheet__alias kbd {
        opacity: 0.8;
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
  /** Show a search input that filters bindings by description / combo. Default `false`. */
  readonly searchable = input<boolean>(false);

  protected readonly mac = isMacPlatform();
  private readonly internalOpen = signal(false);
  protected readonly query = signal('');

  protected readonly visible = computed(() => this.open() ?? this.internalOpen());

  protected readonly groups = computed<CheatsheetGroup[]>(() => {
    const byScope = new Map<string, CheatsheetEntry[]>();
    for (const b of this.hotkeys.registered() as readonly HotkeyBinding[]) {
      if (!b.description) continue;
      const scope = b.scope ?? 'global';
      const combos = typeof b.keys === 'string' ? [b.keys] : [...b.keys];
      if (combos.length === 0) continue;
      const [primary, ...rest] = combos;
      const entry: CheatsheetEntry = {
        primary,
        primaryDisplay: safeDisplay(primary, this.mac),
        aliases: rest.map((combo) => ({ combo, display: safeDisplay(combo, this.mac) })),
        scope,
        category: b.category ?? null,
        description: b.description,
      };
      const list = byScope.get(scope);
      if (list === undefined) byScope.set(scope, [entry]);
      else list.push(entry);
    }
    return [...byScope.entries()]
      .sort(([a], [b]) => (a === 'global' ? -1 : b === 'global' ? 1 : a.localeCompare(b)))
      .map(([scope, entries]) => ({ scope, subgroups: groupByCategory(entries) }));
  });

  protected readonly filteredGroups = computed<CheatsheetGroup[]>(() => {
    const q = this.query().trim().toLowerCase();
    if (q === '') return this.groups();
    return this.groups()
      .map((g) => ({
        scope: g.scope,
        subgroups: g.subgroups
          .map((sub) => ({
            category: sub.category,
            entries: sub.entries.filter((e) => entryMatches(e, q)),
          }))
          .filter((sub) => sub.entries.length > 0),
      }))
      .filter((g) => g.subgroups.length > 0);
  });

  @HostListener('document:keydown', ['$event'])
  protected onKey(e: KeyboardEvent): void {
    if (this.open() !== undefined) return;
    const trigger = this.config.cheatsheetHotkey;
    // Ignore the trigger key when typed inside the search field — let the user type a `?`.
    const inSearch =
      e.target instanceof HTMLElement &&
      e.target.classList.contains('ngr-hotkey-cheatsheet__search-input');
    if (!inSearch && trigger !== null && e.key === trigger && !isModified(e)) {
      e.preventDefault();
      this.internalOpen.update((v) => !v);
      if (!this.internalOpen()) this.query.set('');
      return;
    }
    if (e.key === 'Escape' && this.internalOpen()) {
      this.internalOpen.set(false);
      this.query.set('');
    }
  }

  protected onSearch(e: Event): void {
    const target = e.target as HTMLInputElement;
    this.query.set(target.value);
  }

  protected close(): void {
    if (this.open() === undefined) this.internalOpen.set(false);
    this.query.set('');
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

function entryMatches(entry: CheatsheetEntry, q: string): boolean {
  if (entry.description.toLowerCase().includes(q)) return true;
  if (entry.primary.toLowerCase().includes(q)) return true;
  if (entry.primaryDisplay.toLowerCase().includes(q)) return true;
  return entry.aliases.some(
    (a) => a.combo.toLowerCase().includes(q) || a.display.toLowerCase().includes(q),
  );
}

function groupByCategory(entries: CheatsheetEntry[]): CheatsheetSubgroup[] {
  const byCategory = new Map<string | null, CheatsheetEntry[]>();
  for (const entry of entries) {
    const list = byCategory.get(entry.category);
    if (list === undefined) byCategory.set(entry.category, [entry]);
    else list.push(entry);
  }
  // Uncategorized first, then categorized alphabetically.
  const uncategorized = byCategory.get(null);
  const result: CheatsheetSubgroup[] = [];
  if (uncategorized !== undefined) {
    result.push({ category: null, entries: uncategorized });
  }
  for (const [category, list] of [...byCategory.entries()]
    .filter(([c]) => c !== null)
    .sort(([a], [b]) => (a as string).localeCompare(b as string))) {
    result.push({ category, entries: list });
  }
  return result;
}
