import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { HotkeyDirective, HotkeyScopeDirective, HotkeysService } from '@ngrithms/hotkeys';

interface ActionDef {
  key: string;
  label: string;
  combo: string;
}

const ACTIONS: readonly ActionDef[] = [
  { key: 'save', label: 'Save', combo: '⌘/Ctrl + S' },
  { key: 'new', label: 'New', combo: 'C' },
  { key: 'search', label: 'Search', combo: '/' },
  { key: 'inbox', label: 'Inbox', combo: 'G I' },
  { key: 'drafts', label: 'Drafts', combo: 'G D' },
  { key: 'blur', label: 'Blur input', combo: 'Esc' },
  { key: 'close-modal', label: 'Close modal', combo: 'Esc (modal)' },
];

type Tab = 'preview' | 'code';

const CODE_SIMPLE = `<button (ngrHotkey)="save()" hotkey="mod+s" hotkeyDescription="Save">
  Save
</button>

<button (ngrHotkey)="create()" hotkey="c" hotkeyDescription="Create new">
  New
</button>

<button (ngrHotkey)="search()" hotkey="/" hotkeyDescription="Focus search">
  Search
</button>`;

const CODE_SEQUENCE = `<button (ngrHotkey)="gotoInbox()" hotkey="g i" hotkeyDescription="Go to inbox">
  Inbox
</button>

<button (ngrHotkey)="gotoDrafts()" hotkey="g d" hotkeyDescription="Go to drafts">
  Drafts
</button>`;

const CODE_INPUTS = `<input
  placeholder="Type here — letters won't fire shortcuts"
  (ngrHotkey)="onEscape(); ipt.blur()"
  hotkey="escape"
  hotkeyDescription="Blur input"
  [hotkeyAllowInInputs]="true"
  #ipt
/>`;

const CODE_MODAL = `<button (click)="open.set(true)">Open modal</button>

@if (open()) {
  <div ngrHotkeyScope="modal" class="modal">
    <button
      (ngrHotkey)="open.set(false)"
      hotkey="escape"
      hotkeyDescription="Close modal"
    >
      Close
    </button>
  </div>
}`;

@Component({
  selector: 'app-live-demo',
  standalone: true,
  imports: [HotkeyDirective, HotkeyScopeDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="demo-title">Live demo</h1>
    <p class="demo-subtitle">
      Press the shortcuts below — each is a real binding registered by the directive on the
      button it labels. Press <kbd>?</kbd> any time to see all of them in the cheatsheet.
    </p>

    <section class="stats" aria-label="Live activity">
      <header class="stats__header">
        <h2 class="stats__title">Live activity</h2>
        <span class="stats__scope">
          scope: <code>{{ hotkeys.activeScope() }}</code>
        </span>
      </header>
      <div class="stats__grid">
        @for (action of actions; track action.key) {
          <div class="stat" [class.stat--hot]="count(action.key) > 0">
            <div class="stat__value">{{ count(action.key) }}</div>
            <div class="stat__label">{{ action.label }}</div>
            <div class="stat__combo"><kbd>{{ action.combo }}</kbd></div>
          </div>
        }
      </div>
      <footer class="stats__footer">
        @if (lastTriggered(); as lt) {
          Last: <kbd>{{ lt.combo }}</kbd>
          <span class="stats__muted">in <code>{{ lt.scope }}</code></span>
        } @else {
          <span class="stats__muted">No shortcut fired yet — try one below.</span>
        }
      </footer>
    </section>

    <!-- Section 1 -->
    <section class="demo-section">
      <header class="section__header">
        <h2>1. Simple shortcuts</h2>
        <div class="tabs" role="tablist">
          <button
            type="button"
            class="tab"
            role="tab"
            [attr.aria-selected]="tab('s1') === 'preview'"
            [class.tab--active]="tab('s1') === 'preview'"
            (click)="setTab('s1', 'preview')"
          >
            Preview
          </button>
          <button
            type="button"
            class="tab"
            role="tab"
            [attr.aria-selected]="tab('s1') === 'code'"
            [class.tab--active]="tab('s1') === 'code'"
            (click)="setTab('s1', 'code')"
          >
            Code
          </button>
        </div>
      </header>
      @if (tab('s1') === 'preview') {
        <div class="demo-grid">
          <button
            (ngrHotkey)="bump('save')"
            hotkey="mod+s"
            hotkeyDescription="Save"
            class="demo-btn"
          >
            Save <kbd>⌘/Ctrl + S</kbd>
          </button>
          <button
            (ngrHotkey)="bump('new')"
            hotkey="c"
            hotkeyDescription="Create new"
            class="demo-btn"
          >
            New <kbd>C</kbd>
          </button>
          <button
            (ngrHotkey)="bump('search')"
            hotkey="/"
            hotkeyDescription="Focus search"
            class="demo-btn"
          >
            Search <kbd>/</kbd>
          </button>
        </div>
      } @else {
        <pre class="code"><code>{{ codeSimple }}</code></pre>
      }
    </section>

    <!-- Section 2 -->
    <section class="demo-section">
      <header class="section__header">
        <h2>2. Sequence: <code>g i</code> then <code>g d</code></h2>
        <div class="tabs" role="tablist">
          <button
            type="button"
            class="tab"
            [class.tab--active]="tab('s2') === 'preview'"
            (click)="setTab('s2', 'preview')"
          >
            Preview
          </button>
          <button
            type="button"
            class="tab"
            [class.tab--active]="tab('s2') === 'code'"
            (click)="setTab('s2', 'code')"
          >
            Code
          </button>
        </div>
      </header>
      @if (tab('s2') === 'preview') {
        <p>
          Type <kbd>G</kbd> then <kbd>I</kbd> within 1 second — like Gmail / GitHub navigation.
        </p>
        <div class="demo-grid">
          <button
            (ngrHotkey)="bump('inbox')"
            hotkey="g i"
            hotkeyDescription="Go to inbox"
            class="demo-btn"
          >
            Inbox <kbd>G I</kbd>
          </button>
          <button
            (ngrHotkey)="bump('drafts')"
            hotkey="g d"
            hotkeyDescription="Go to drafts"
            class="demo-btn"
          >
            Drafts <kbd>G D</kbd>
          </button>
        </div>
      } @else {
        <pre class="code"><code>{{ codeSequence }}</code></pre>
      }
    </section>

    <!-- Section 3 -->
    <section class="demo-section">
      <header class="section__header">
        <h2>3. Inputs — block by default, opt in per-binding</h2>
        <div class="tabs" role="tablist">
          <button
            type="button"
            class="tab"
            [class.tab--active]="tab('s3') === 'preview'"
            (click)="setTab('s3', 'preview')"
          >
            Preview
          </button>
          <button
            type="button"
            class="tab"
            [class.tab--active]="tab('s3') === 'code'"
            (click)="setTab('s3', 'code')"
          >
            Code
          </button>
        </div>
      </header>
      @if (tab('s3') === 'preview') {
        <p>
          Typing in the field below doesn't fire shortcuts. <kbd>Esc</kbd> still does because we
          opted that binding in with <code>[hotkeyAllowInInputs]="true"</code>.
        </p>
        <input
          class="demo-input"
          placeholder="Type here — letters won't fire shortcuts"
          (ngrHotkey)="bump('blur'); ipt.blur()"
          hotkey="escape"
          hotkeyDescription="Blur input"
          [hotkeyAllowInInputs]="true"
          #ipt
        />
      } @else {
        <pre class="code"><code>{{ codeInputs }}</code></pre>
      }
    </section>

    <!-- Section 4 -->
    <section class="demo-section">
      <header class="section__header">
        <h2>4. Modal scope — shadow globals while open</h2>
        <div class="tabs" role="tablist">
          <button
            type="button"
            class="tab"
            [class.tab--active]="tab('s4') === 'preview'"
            (click)="setTab('s4', 'preview')"
          >
            Preview
          </button>
          <button
            type="button"
            class="tab"
            [class.tab--active]="tab('s4') === 'code'"
            (click)="setTab('s4', 'code')"
          >
            Code
          </button>
        </div>
      </header>
      @if (tab('s4') === 'preview') {
        <button (click)="open.set(true)" class="demo-btn demo-btn--primary">Open modal</button>
        @if (open()) {
          <div ngrHotkeyScope="modal" class="modal" role="dialog">
            <div class="modal__panel">
              <p>
                While this modal is open, <kbd>Esc</kbd> closes it instead of any global Esc handler.
              </p>
              <button
                (ngrHotkey)="closeModal()"
                hotkey="escape"
                hotkeyDescription="Close modal"
                class="demo-btn"
              >
                Close <kbd>Esc</kbd>
              </button>
            </div>
          </div>
        }
      } @else {
        <pre class="code"><code>{{ codeModal }}</code></pre>
      }
    </section>
  `,
  styles: [
    `
      .stats {
        position: sticky;
        top: 60px;
        z-index: 5;
        background: #ffffff;
        border: 1px solid rgba(0, 0, 0, 0.08);
        border-radius: 12px;
        padding: 16px 18px;
        margin-bottom: 24px;
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
      }
      .stats__header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-bottom: 12px;
      }
      .stats__title {
        margin: 0;
        font-size: 14px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: rgba(31, 41, 55, 0.75);
      }
      .stats__scope {
        font-size: 12px;
        color: rgba(31, 41, 55, 0.6);
      }
      .stats__scope code,
      .stats__footer code {
        background: #f1f5f9;
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 11px;
      }
      .stats__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(110px, 1fr));
        gap: 10px;
      }
      .stat {
        background: #f8fafc;
        border: 1px solid rgba(0, 0, 0, 0.06);
        border-radius: 10px;
        padding: 10px 12px;
        text-align: left;
        transition:
          background 120ms ease,
          border-color 120ms ease;
      }
      .stat--hot {
        background: rgba(37, 99, 235, 0.06);
        border-color: rgba(37, 99, 235, 0.2);
      }
      .stat__value {
        font-size: 22px;
        font-weight: 700;
        line-height: 1.1;
        color: #111827;
        font-variant-numeric: tabular-nums;
      }
      .stat__label {
        font-size: 13px;
        color: rgba(31, 41, 55, 0.8);
        margin-top: 2px;
      }
      .stat__combo {
        margin-top: 6px;
      }
      .stat__combo kbd {
        font-size: 11px;
      }
      .stats__footer {
        margin-top: 12px;
        padding-top: 10px;
        border-top: 1px dashed rgba(0, 0, 0, 0.08);
        font-size: 13px;
        color: rgba(31, 41, 55, 0.85);
      }
      .stats__muted {
        color: rgba(31, 41, 55, 0.55);
        margin-left: 4px;
      }

      .section__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 12px;
      }
      .section__header h2 {
        margin: 0;
      }
      .tabs {
        display: inline-flex;
        background: #f1f5f9;
        border-radius: 8px;
        padding: 3px;
        gap: 2px;
      }
      .tab {
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        padding: 4px 12px;
        border: 0;
        background: transparent;
        color: rgba(31, 41, 55, 0.65);
        border-radius: 6px;
        cursor: pointer;
        transition:
          background 120ms ease,
          color 120ms ease;
      }
      .tab:hover {
        color: rgba(31, 41, 55, 0.9);
      }
      .tab--active {
        background: #ffffff;
        color: #111827;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
      }

      .code {
        background: #0f172a;
        color: #e5e7eb;
        padding: 16px;
        border-radius: 8px;
        font-size: 13px;
        line-height: 1.55;
        overflow-x: auto;
        margin: 0;
      }
      .code code {
        font-family: 'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
      }

      .demo-input {
        width: 100%;
        padding: 10px 12px;
        font: inherit;
        border-radius: 8px;
        border: 1px solid rgba(0, 0, 0, 0.16);
        box-sizing: border-box;
      }
      .modal {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
      }
      .modal__panel {
        background: #fff;
        border-radius: 12px;
        padding: 24px;
        max-width: 400px;
        box-shadow: 0 20px 50px rgba(2, 6, 23, 0.25);
      }
    `,
  ],
})
export class LiveDemoComponent {
  protected readonly hotkeys = inject(HotkeysService);

  protected readonly actions = ACTIONS;
  protected readonly open = signal(false);
  protected readonly counts = signal<Record<string, number>>({});

  protected readonly lastTriggered = this.hotkeys.lastTriggered;
  protected readonly activeScope = computed(() => this.hotkeys.activeScope());

  protected readonly codeSimple = CODE_SIMPLE;
  protected readonly codeSequence = CODE_SEQUENCE;
  protected readonly codeInputs = CODE_INPUTS;
  protected readonly codeModal = CODE_MODAL;

  private readonly tabs = signal<Record<string, Tab>>({});

  protected tab(section: string): Tab {
    return this.tabs()[section] ?? 'preview';
  }

  protected setTab(section: string, value: Tab): void {
    this.tabs.update((t) => ({ ...t, [section]: value }));
  }

  protected count(key: string): number {
    return this.counts()[key] ?? 0;
  }

  protected bump(key: string): void {
    this.counts.update((c) => ({ ...c, [key]: (c[key] ?? 0) + 1 }));
  }

  protected closeModal(): void {
    this.bump('close-modal');
    this.open.set(false);
  }
}
