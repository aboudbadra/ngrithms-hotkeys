import { JsonPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  HotkeyDirective,
  HotkeyScopeDirective,
  HotkeysService,
} from '@ngrithms/hotkeys';

interface ActionDef {
  key: string;
  label: string;
  combo: string;
}

const ACTIONS: readonly ActionDef[] = [
  { key: 'save', label: 'Save', combo: '⌘/Ctrl + S · or ⇧S' },
  { key: 'new', label: 'New', combo: 'C' },
  { key: 'search', label: 'Search', combo: '/' },
  { key: 'inbox', label: 'Inbox', combo: 'G I' },
  { key: 'drafts', label: 'Drafts', combo: 'G D' },
  { key: 'blur', label: 'Blur input', combo: 'Esc' },
  { key: 'close-modal', label: 'Close modal', combo: 'Esc (modal)' },
  { key: 'palette', label: 'Palette', combo: '⌘/Ctrl + K' },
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

const CODE_MULTI = `<!-- Both combos fire the same handler -->
<button
  (ngrHotkey)="save()"
  [hotkey]="['mod+s', 'mod+shift+s']"
  hotkeyDescription="Save"
>
  Save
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

const CODE_SCOPES = `<button (click)="open.set(true)">Open modal</button>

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

const CODE_CHEATSHEET = `// app shell
<router-outlet />
<ngr-hotkey-cheatsheet [searchable]="true" />

// per binding
<button
  (ngrHotkey)="save()"
  hotkey="mod+s"
  hotkeyCategory="Editing"
  hotkeyDescription="Save"
>Save</button>`;

const CODE_PROGRAMMATIC = `const hotkeys = inject(HotkeysService);

// Register at runtime — returns a disposer
const dispose = hotkeys.register({
  keys: 'mod+k',
  scope: 'global',
  description: 'Open command palette',
  handler: () => this.palette.open(),
});

// Later: dispose() to remove`;

const CODE_WARNINGS = `// 1. Conflict — same combo + same scope
hotkeys.register({ keys: 'mod+k', description: 'Palette', handler: ... });
hotkeys.register({ keys: 'mod+k', description: 'Search', handler: ... });
// → console.warn: Two bindings registered for "mod+k" in scope "global". …

// 2. Reserved — OS swallows the combo
hotkeys.register({ keys: 'mod+n', handler: ... });
// → console.warn: "mod+n" is reserved by the browser / OS (new window) …

// Both warnings are dev-only; production builds emit nothing.`;

@Component({
  selector: 'app-examples',
  standalone: true,
  imports: [HotkeyDirective, HotkeyScopeDirective, JsonPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">Examples</h1>
    <p class="page-subtitle">
      Interactive demo of every feature. Each section ships a runnable binding plus the
      template snippet that drives it. Press <kbd>?</kbd> any time to see all bindings in the
      cheatsheet.
    </p>

    <!-- Sticky stats -->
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

    <!-- Simple shortcuts -->
    <section class="demo-section" id="simple">
      <header class="section__header">
        <h2>Simple shortcuts</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s1') === 'preview'" (click)="setTab('s1', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s1') === 'code'" (click)="setTab('s1', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        Place the directive on the actual button. Matching is document-level — the button does
        not need focus.
      </p>
      @if (tab('s1') === 'preview') {
        <div class="demo-grid">
          <button (ngrHotkey)="bump('save')" hotkey="mod+s" hotkeyCategory="Editing" hotkeyDescription="Save" class="demo-btn">
            Save <kbd>⌘/Ctrl + S</kbd>
          </button>
          <button (ngrHotkey)="bump('new')" hotkey="c" hotkeyCategory="Editing" hotkeyDescription="Create new" class="demo-btn">
            New <kbd>C</kbd>
          </button>
          <button (ngrHotkey)="bump('search')" hotkey="/" hotkeyCategory="Navigation" hotkeyDescription="Focus search" class="demo-btn">
            Search <kbd>/</kbd>
          </button>
        </div>
      } @else {
        <pre class="code"><code>{{ codeSimple }}</code></pre>
      }
    </section>

    <!-- Multi-combo -->
    <section class="demo-section" id="multi-combo">
      <header class="section__header">
        <h2>Multi-combo per binding</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s2') === 'preview'" (click)="setTab('s2', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s2') === 'code'" (click)="setTab('s2', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        Pass an array to map several combos to the same handler. <code>HotkeyTriggerEvent.combo</code>
        reports which specific combo fired — see the "Last:" line in the stats above.
      </p>
      @if (tab('s2') === 'preview') {
        <div class="demo-grid">
          <button
            (ngrHotkey)="bump('save')"
            [hotkey]="['mod+s', 'mod+shift+s']"
            hotkeyCategory="Editing"
            hotkeyDescription="Save (mod+s or mod+shift+s)"
            class="demo-btn"
          >
            Save <kbd>⌘/Ctrl + S</kbd> <kbd>⌘/Ctrl + ⇧ + S</kbd>
          </button>
        </div>
        <p class="muted">Try both — the same counter ticks and the trigger line shows which one matched.</p>
      } @else {
        <pre class="code"><code>{{ codeMulti }}</code></pre>
      }
    </section>

    <!-- Sequences -->
    <section class="demo-section" id="sequences">
      <header class="section__header">
        <h2>Sequences (Gmail-style)</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s3') === 'preview'" (click)="setTab('s3', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s3') === 'code'" (click)="setTab('s3', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        Type <kbd>G</kbd> then <kbd>I</kbd> within 1 second. Used by Gmail / GitHub / Linear
        for navigation.
      </p>
      @if (tab('s3') === 'preview') {
        <div class="demo-grid">
          <button (ngrHotkey)="bump('inbox')" hotkey="g i" hotkeyCategory="Navigation" hotkeyDescription="Go to inbox" class="demo-btn">
            Inbox <kbd>G I</kbd>
          </button>
          <button (ngrHotkey)="bump('drafts')" hotkey="g d" hotkeyCategory="Navigation" hotkeyDescription="Go to drafts" class="demo-btn">
            Drafts <kbd>G D</kbd>
          </button>
        </div>
      } @else {
        <pre class="code"><code>{{ codeSequence }}</code></pre>
      }
    </section>

    <!-- Scopes -->
    <section class="demo-section" id="scopes">
      <header class="section__header">
        <h2>Modal scopes</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s4') === 'preview'" (click)="setTab('s4', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s4') === 'code'" (click)="setTab('s4', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        While the modal is open, <kbd>Esc</kbd> closes it. Same combo could exist globally —
        the modal scope shadows it cleanly.
      </p>
      @if (tab('s4') === 'preview') {
        <button (click)="open.set(true)" class="demo-btn demo-btn--primary">Open modal</button>
        @if (open()) {
          <div ngrHotkeyScope="modal" class="modal" role="dialog">
            <div class="modal__panel">
              <p>While this modal is open, <kbd>Esc</kbd> closes it.</p>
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
        <pre class="code"><code>{{ codeScopes }}</code></pre>
      }
    </section>

    <!-- Input filtering -->
    <section class="demo-section" id="inputs">
      <header class="section__header">
        <h2>Input filtering</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s5') === 'preview'" (click)="setTab('s5', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s5') === 'code'" (click)="setTab('s5', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        Shortcuts don't fire while focus is in an input — pressing <kbd>C</kbd> or
        <kbd>/</kbd> just types. Opt specific bindings in via
        <code>[hotkeyAllowInInputs]="true"</code>.
      </p>
      @if (tab('s5') === 'preview') {
        <input
          class="demo-input"
          placeholder="Type here — letters won't fire shortcuts"
          (ngrHotkey)="bump('blur'); ipt.blur()"
          hotkey="escape"
          hotkeyDescription="Blur input"
          [hotkeyAllowInInputs]="true"
          #ipt
        />
        <p class="muted">
          <kbd>Esc</kbd> blurs the field because that binding opted in. <kbd>C</kbd> stays as
          a literal "c".
        </p>
      } @else {
        <pre class="code"><code>{{ codeInputs }}</code></pre>
      }
    </section>

    <!-- Cheatsheet -->
    <section class="demo-section" id="cheatsheet">
      <header class="section__header">
        <h2>Cheatsheet (searchable + categorized)</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s6') === 'preview'" (click)="setTab('s6', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s6') === 'code'" (click)="setTab('s6', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        Bindings on this page use <code>hotkeyCategory</code> values like "Editing" /
        "Navigation". The cheatsheet groups them under subheaders within each scope.
      </p>
      @if (tab('s6') === 'preview') {
        <p>
          Press <kbd>?</kbd> (or click the button below) to open the cheatsheet. Use the search
          input at the top to filter.
        </p>
        <button class="demo-btn demo-btn--primary" (click)="openCheatsheetHint()">
          How to open: press <kbd>?</kbd>
        </button>
      } @else {
        <pre class="code"><code>{{ codeCheatsheet }}</code></pre>
      }
    </section>

    <!-- Programmatic API -->
    <section class="demo-section" id="programmatic">
      <header class="section__header">
        <h2>Programmatic registration</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s7') === 'preview'" (click)="setTab('s7', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s7') === 'code'" (click)="setTab('s7', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        For shortcuts that aren't tied to a single component, register from a service and own
        the disposer.
      </p>
      @if (tab('s7') === 'preview') {
        <div class="demo-grid">
          @if (!paletteRegistered()) {
            <button class="demo-btn demo-btn--primary" (click)="registerPalette()">
              Register <kbd>⌘/Ctrl + K</kbd>
            </button>
          } @else {
            <button class="demo-btn" (click)="unregisterPalette()">
              Unregister <kbd>⌘/Ctrl + K</kbd>
            </button>
          }
        </div>
        <p class="muted">
          @if (paletteRegistered()) {
            Binding is live. Press <kbd>⌘/Ctrl + K</kbd> to fire it; the Palette tile above
            will tick. Click again to remove the binding.
          } @else {
            Binding is not yet registered. Click to add it at runtime.
          }
        </p>
      } @else {
        <pre class="code"><code>{{ codeProgrammatic }}</code></pre>
      }
    </section>

    <!-- Dev-mode warnings -->
    <section class="demo-section" id="warnings">
      <header class="section__header">
        <h2>Dev-mode warnings</h2>
        <div class="tabs" role="tablist">
          <button type="button" class="tab" [class.tab--active]="tab('s8') === 'preview'" (click)="setTab('s8', 'preview')">Preview</button>
          <button type="button" class="tab" [class.tab--active]="tab('s8') === 'code'" (click)="setTab('s8', 'code')">Code</button>
        </div>
      </header>
      <p class="section__lede">
        Two registration-time <code>console.warn</code>s in dev mode. Click each button below
        and open your devtools console. The library will surface the warning to this UI too.
      </p>
      @if (tab('s8') === 'preview') {
        <div class="demo-grid">
          <button class="demo-btn" (click)="triggerConflict()">Trigger conflict warning</button>
          <button class="demo-btn" (click)="triggerReserved()">Trigger reserved warning</button>
        </div>
        @if (warnings().length > 0) {
          <h4 class="warn-title">Console output</h4>
          <pre class="code code--warn">{{ warnings().join('\n\n') }}</pre>
          <button class="link-btn" (click)="warnings.set([])">Clear</button>
        }
      } @else {
        <pre class="code"><code>{{ codeWarnings }}</code></pre>
      }
    </section>

    <!-- Telemetry footer -->
    <section class="demo-section">
      <h2>Last trigger event</h2>
      <pre class="code"><code>{{ lastTriggered() | json }}</code></pre>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .page-title {
        margin: 0 0 6px;
        font-size: 34px;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--ink);
      }
      .page-subtitle {
        margin: 0 0 28px;
        color: var(--ink-soft);
        font-size: 16px;
        line-height: 1.55;
      }
      .stats {
        position: sticky;
        top: 64px;
        z-index: 5;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        padding: 18px 20px;
        margin-bottom: 28px;
        box-shadow: var(--shadow-md);
      }
      .stats__header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-bottom: 14px;
      }
      .stats__title {
        margin: 0;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ink-muted);
      }
      .stats__scope {
        font-size: 12px;
        color: var(--ink-muted);
      }
      .stats__scope code,
      .stats__footer code {
        background: var(--surface-muted);
        padding: 1.5px 6px;
        border-radius: 4px;
        font-size: 11px;
        border: 1px solid var(--border);
      }
      .stats__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(118px, 1fr));
        gap: 10px;
      }
      .stat {
        background: var(--surface-muted);
        border: 1px solid var(--border);
        border-radius: var(--r-md);
        padding: 12px 14px;
        text-align: left;
        transition:
          background 160ms ease,
          border-color 160ms ease,
          transform 160ms ease;
      }
      .stat--hot {
        background: var(--brand-soft);
        border-color: var(--brand-soft-strong);
      }
      .stat__value {
        font-size: 24px;
        font-weight: 800;
        line-height: 1;
        color: var(--ink);
        font-variant-numeric: tabular-nums;
        letter-spacing: -0.02em;
      }
      .stat--hot .stat__value {
        color: var(--brand-ink);
      }
      .stat__label {
        font-size: 12.5px;
        color: var(--ink-soft);
        margin-top: 4px;
        font-weight: 500;
      }
      .stat__combo {
        margin-top: 8px;
      }
      .stat__combo kbd {
        font-size: 10.5px;
        padding: 1.5px 6px;
      }
      .stats__footer {
        margin-top: 14px;
        padding-top: 12px;
        border-top: 1px dashed var(--border-dashed);
        font-size: 13px;
        color: var(--ink-soft);
      }
      .stats__muted {
        color: var(--ink-muted);
        margin-left: 4px;
      }
      .section__header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 10px;
      }
      .section__header h2 {
        margin: 0;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: -0.005em;
      }
      .section__lede {
        margin: 0 0 16px;
        color: var(--ink-soft);
        line-height: 1.55;
        font-size: 14px;
      }
      .tabs {
        display: inline-flex;
        background: var(--surface-muted);
        border: 1px solid var(--border);
        border-radius: var(--r-md);
        padding: 3px;
        gap: 2px;
      }
      .tab {
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        padding: 5px 12px;
        border: 0;
        background: transparent;
        color: var(--ink-muted);
        border-radius: var(--r-sm);
        cursor: pointer;
        transition:
          background 120ms ease,
          color 120ms ease;
      }
      .tab:hover {
        color: var(--ink);
      }
      .tab--active {
        background: var(--surface);
        color: var(--ink);
        box-shadow: var(--shadow-sm);
      }
      .demo-section {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        padding: 22px 24px;
        margin-bottom: 18px;
        scroll-margin-top: 100px;
        box-shadow: var(--shadow-sm);
      }
      .demo-section h2 {
        margin-top: 0;
      }
      .demo-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
        gap: 12px;
      }
      .demo-btn {
        font: inherit;
        font-weight: 500;
        padding: 10px 16px;
        border-radius: var(--r-md);
        border: 1px solid var(--border-strong);
        background: var(--surface);
        color: var(--ink);
        cursor: pointer;
        transition:
          background 120ms ease,
          border-color 120ms ease,
          transform 120ms ease;
      }
      .demo-btn:hover {
        background: var(--surface-muted);
        border-color: var(--brand-soft-strong);
        transform: translateY(-1px);
      }
      .demo-btn--primary {
        background: var(--ink);
        color: #ffffff;
        border-color: var(--ink);
      }
      .demo-btn--primary:hover {
        background: #000;
        color: #ffffff;
      }
      .demo-input {
        width: 100%;
        padding: 11px 14px;
        font: inherit;
        border-radius: var(--r-md);
        border: 1px solid var(--border-strong);
        background: var(--surface);
        box-sizing: border-box;
        color: var(--ink);
      }
      .demo-input:focus {
        outline: 2px solid var(--brand-soft-strong);
        outline-offset: -1px;
        border-color: var(--brand);
      }
      .modal {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        backdrop-filter: blur(2px);
        -webkit-backdrop-filter: blur(2px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 100;
      }
      .modal__panel {
        background: var(--surface);
        border-radius: var(--r-lg);
        padding: 24px 28px;
        max-width: 420px;
        box-shadow: var(--shadow-lg);
        animation: modal-in 160ms ease;
      }
      @keyframes modal-in {
        from {
          transform: scale(0.96);
          opacity: 0;
        }
        to {
          transform: scale(1);
          opacity: 1;
        }
      }
      .muted {
        color: var(--ink-muted);
        font-size: 13px;
        margin-top: 12px;
        line-height: 1.5;
      }
      .warn-title {
        margin: 18px 0 8px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: var(--ink-muted);
      }
      .code {
        background: var(--surface-code);
        color: var(--surface-code-fg);
        padding: 18px 20px;
        border-radius: var(--r-md);
        font-size: 13px;
        line-height: 1.6;
        overflow-x: auto;
        margin: 0;
      }
      .code--warn {
        background: var(--surface-warn);
        color: var(--surface-warn-fg);
        white-space: pre-wrap;
      }
      .code code {
        font-family: var(--font-mono);
      }
      .link-btn {
        margin-top: 8px;
        background: none;
        border: 0;
        color: var(--brand);
        font: inherit;
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        padding: 4px 0;
      }
      .link-btn:hover {
        text-decoration: underline;
      }
    `,
  ],
})
export class ExamplesComponent {
  protected readonly hotkeys = inject(HotkeysService);

  protected readonly actions = ACTIONS;
  protected readonly open = signal(false);
  protected readonly counts = signal<Record<string, number>>({});
  protected readonly warnings = signal<string[]>([]);
  protected readonly paletteRegistered = signal(false);

  protected readonly lastTriggered = this.hotkeys.lastTriggered;
  protected readonly activeScope = computed(() => this.hotkeys.activeScope());

  protected readonly codeSimple = CODE_SIMPLE;
  protected readonly codeMulti = CODE_MULTI;
  protected readonly codeSequence = CODE_SEQUENCE;
  protected readonly codeInputs = CODE_INPUTS;
  protected readonly codeScopes = CODE_SCOPES;
  protected readonly codeCheatsheet = CODE_CHEATSHEET;
  protected readonly codeProgrammatic = CODE_PROGRAMMATIC;
  protected readonly codeWarnings = CODE_WARNINGS;

  private readonly tabs = signal<Record<string, Tab>>({});
  private paletteDispose: (() => void) | null = null;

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

  protected registerPalette(): void {
    this.paletteDispose = this.hotkeys.register({
      keys: 'mod+k',
      scope: 'global',
      category: 'Navigation',
      description: 'Open command palette (programmatic)',
      handler: () => this.bump('palette'),
    });
    this.paletteRegistered.set(true);
  }

  protected unregisterPalette(): void {
    this.paletteDispose?.();
    this.paletteDispose = null;
    this.paletteRegistered.set(false);
  }

  protected triggerConflict(): void {
    const originalWarn = console.warn;
    const captured: string[] = [];
    console.warn = (...args: unknown[]) => {
      captured.push(args.map(String).join(' '));
      originalWarn.apply(console, args as []);
    };
    try {
      const d1 = this.hotkeys.register({
        keys: 'mod+shift+x',
        description: 'Demo binding A',
        handler: () => undefined,
      });
      const d2 = this.hotkeys.register({
        keys: 'mod+shift+x',
        description: 'Demo binding B',
        handler: () => undefined,
      });
      d1();
      d2();
    } finally {
      console.warn = originalWarn;
    }
    if (captured.length > 0) this.warnings.update((w) => [...w, ...captured]);
  }

  protected triggerReserved(): void {
    const originalWarn = console.warn;
    const captured: string[] = [];
    console.warn = (...args: unknown[]) => {
      captured.push(args.map(String).join(' '));
      originalWarn.apply(console, args as []);
    };
    try {
      const dispose = this.hotkeys.register({
        keys: 'mod+t',
        description: 'Demo reserved combo',
        handler: () => undefined,
      });
      dispose();
    } finally {
      console.warn = originalWarn;
    }
    if (captured.length > 0) this.warnings.update((w) => [...w, ...captured]);
  }

  protected openCheatsheetHint(): void {
    // Synthesize a '?' key event on the document — the cheatsheet's HostListener picks it up.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
  }
}
