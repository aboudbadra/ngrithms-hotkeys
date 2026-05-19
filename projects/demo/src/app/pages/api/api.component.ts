import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-api',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">API reference</h1>
    <p class="page-subtitle">Every public option, input, signal, and method.</p>

    <!-- provideHotkeys -->
    <section class="api-section" id="provide-hotkeys">
      <h2>provideHotkeys(config?)</h2>
      <p>
        Registers the library. Call once in your <code>ApplicationConfig.providers</code>. All
        options are optional.
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Option</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>cheatsheetHotkey</code></td>
              <td><code>string | null</code></td>
              <td><code>'?'</code></td>
              <td>
                Combo that toggles the built-in cheatsheet. <code>null</code> disables the
                trigger entirely.
              </td>
            </tr>
            <tr>
              <td><code>allowInInputs</code></td>
              <td><code>boolean</code></td>
              <td><code>false</code></td>
              <td>
                Whether shortcuts fire while focus is in an input / textarea / contenteditable.
                Per-binding override available.
              </td>
            </tr>
            <tr>
              <td><code>sequenceTimeoutMs</code></td>
              <td><code>number</code></td>
              <td><code>1000</code></td>
              <td>Max gap between keys of a sequence binding before the buffer resets.</td>
            </tr>
            <tr>
              <td><code>preventDefault</code></td>
              <td><code>boolean</code></td>
              <td><code>true</code></td>
              <td>
                Whether to call <code>event.preventDefault()</code> on a matched shortcut.
                Per-binding override available.
              </td>
            </tr>
            <tr>
              <td><code>allowDuplicateBindings</code></td>
              <td><code>boolean</code></td>
              <td><code>false</code></td>
              <td>
                Silence the dev-mode warning when two bindings share combo + scope. Production
                builds never emit the warning regardless.
              </td>
            </tr>
            <tr>
              <td><code>allowReservedShortcuts</code></td>
              <td><code>boolean</code></td>
              <td><code>false</code></td>
              <td>
                Silence the dev-mode warning when a binding's combo is OS-reserved
                (<code>mod+n</code>, <code>mod+t</code>, …). Production builds never warn.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- (ngrHotkey) directive -->
    <section class="api-section" id="ngr-hotkey">
      <h2>(ngrHotkey) — directive</h2>
      <p>
        Selector <code>[ngrHotkey]</code>. Registers a binding on init, unregisters on destroy.
        Emits the matched <code>KeyboardEvent</code> when the combo fires.
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Input</th>
              <th>Type</th>
              <th>Required</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>hotkey</code></td>
              <td><code>string | string[]</code></td>
              <td>Yes</td>
              <td>
                Single combo or an array of combos sharing one handler. Examples:
                <code>'mod+s'</code>, <code>'g i'</code>, <code>['mod+s', 'mod+shift+s']</code>.
              </td>
            </tr>
            <tr>
              <td><code>hotkeyScope</code></td>
              <td><code>string</code></td>
              <td>—</td>
              <td>
                Logical group. Defaults to the nearest ancestor
                <code>[ngrHotkeyScope]</code>, or <code>'global'</code>.
              </td>
            </tr>
            <tr>
              <td><code>hotkeyCategory</code></td>
              <td><code>string</code></td>
              <td>—</td>
              <td>
                Sub-grouping label for the cheatsheet ("Navigation", "Editing", …). Bindings
                with the same category appear under a shared subheader.
              </td>
            </tr>
            <tr>
              <td><code>hotkeyDescription</code></td>
              <td><code>string</code></td>
              <td>—</td>
              <td>
                Label for the cheatsheet. Bindings without a description are hidden from the
                cheatsheet but still fire.
              </td>
            </tr>
            <tr>
              <td><code>hotkeyAllowInInputs</code></td>
              <td><code>boolean</code></td>
              <td>—</td>
              <td>
                Override the global <code>allowInInputs</code> for this binding. Common opt-in:
                <code>mod+enter</code> in a composer.
              </td>
            </tr>
            <tr>
              <td><code>hotkeyPreventDefault</code></td>
              <td><code>boolean</code></td>
              <td>—</td>
              <td>Override <code>preventDefault</code> for this binding.</td>
            </tr>
            <tr>
              <td><code>(ngrHotkey)</code></td>
              <td>
                <code>EventEmitter&lt;KeyboardEvent&gt;</code>
              </td>
              <td>Yes</td>
              <td>Output emitted when the combo matches.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- [ngrHotkeyScope] directive -->
    <section class="api-section" id="ngr-hotkey-scope">
      <h2>[ngrHotkeyScope] — directive</h2>
      <p>
        Selector <code>[ngrHotkeyScope]</code>. Pushes a scope while the host element is
        mounted, pops it on destroy. Child <code>(ngrHotkey)</code> bindings inherit the scope.
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Input</th>
              <th>Type</th>
              <th>Required</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>ngrHotkeyScope</code></td>
              <td><code>string</code></td>
              <td>Yes</td>
              <td>Scope name to push while this element is mounted.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- HotkeysService -->
    <section class="api-section" id="hotkeys-service">
      <h2>HotkeysService</h2>
      <p>Injectable at root. Programmatic surface for cross-cutting shortcuts.</p>

      <h3>Signals</h3>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>registered</code></td>
              <td><code>Signal&lt;readonly HotkeyBinding[]&gt;</code></td>
              <td>All current bindings. Read from a custom cheatsheet UI.</td>
            </tr>
            <tr>
              <td><code>activeScope</code></td>
              <td><code>Signal&lt;string&gt;</code></td>
              <td>Top of the scope stack.</td>
            </tr>
            <tr>
              <td><code>lastTriggered</code></td>
              <td>
                <code>Signal&lt;HotkeyTriggerEvent | null&gt;</code>
              </td>
              <td>Most recent fire. The <code>combo</code> field reflects the specific combo that matched (matters for multi-combo bindings).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Observable</h3>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Type</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>onTrigger</code></td>
              <td><code>Observable&lt;HotkeyTriggerEvent&gt;</code></td>
              <td>Stream of every fire. Useful for analytics.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Methods</h3>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Method</th>
              <th>Returns</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>register(binding: HotkeyBinding)</code>
              </td>
              <td><code>() =&gt; void</code></td>
              <td>
                Adds a binding. Returns a disposer that removes it. Prefer the
                <code>(ngrHotkey)</code> directive when the binding is component-scoped.
              </td>
            </tr>
            <tr>
              <td>
                <code>pushScope(name: string)</code>
              </td>
              <td><code>() =&gt; void</code></td>
              <td>
                Pushes a scope. Returns a popper. Prefer
                <code>[ngrHotkeyScope]</code> for component-bound scopes.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Types -->
    <section class="api-section" id="types">
      <h2>Types</h2>
      <h3>HotkeyBinding</h3>
      <pre class="code"><code>{{ codeHotkeyBinding }}</code></pre>

      <h3>HotkeyTriggerEvent</h3>
      <pre class="code"><code>{{ codeTriggerEvent }}</code></pre>

      <h3>HotkeyConfig</h3>
      <p>
        See the <a href="#provide-hotkeys">provideHotkeys</a> table above — every option is a
        field on <code>HotkeyConfig</code>.
      </p>
    </section>

    <!-- Cheatsheet component -->
    <section class="api-section" id="cheatsheet">
      <h2>&lt;ngr-hotkey-cheatsheet&gt;</h2>
      <p>
        From the secondary entry <code>&#64;ngrithms/hotkeys/cheatsheet</code>. Drop-in overlay
        that lists every binding with a <code>description</code>.
      </p>
      <div class="table-wrap">
        <table class="api-table">
          <thead>
            <tr>
              <th>Input</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>title</code></td>
              <td><code>string</code></td>
              <td><code>'Keyboard shortcuts'</code></td>
              <td>Cheatsheet header.</td>
            </tr>
            <tr>
              <td><code>open</code></td>
              <td><code>boolean | undefined</code></td>
              <td><code>undefined</code></td>
              <td>
                Externally control visibility. When <code>undefined</code>, the component manages
                its own state (toggled by <code>cheatsheetHotkey</code>).
              </td>
            </tr>
            <tr>
              <td><code>searchable</code></td>
              <td><code>boolean</code></td>
              <td><code>false</code></td>
              <td>
                Show a filter input that matches against description, combo, and rendered
                display.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <h3>CSS custom properties</h3>
      <p>Override any of these on the host element to theme the cheatsheet:</p>
      <pre class="code"><code>{{ codeCheatsheetVars }}</code></pre>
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
        margin: 0 0 36px;
        color: var(--ink-soft);
        font-size: 16px;
      }
      .api-section {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        padding: 24px 26px;
        margin-bottom: 18px;
        box-shadow: var(--shadow-sm);
        scroll-margin-top: 80px;
      }
      .api-section h2 {
        margin: 0 0 6px;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: var(--ink);
      }
      .api-section h3 {
        margin: 22px 0 10px;
        font-size: 11px;
        font-weight: 700;
        color: var(--ink-muted);
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .api-section p {
        margin: 0 0 14px;
        color: var(--ink-soft);
        line-height: 1.6;
      }
      .table-wrap {
        overflow-x: auto;
        margin: 10px 0;
        border: 1px solid var(--border);
        border-radius: var(--r-md);
      }
      .api-table {
        width: 100%;
        border-collapse: separate;
        border-spacing: 0;
        font-size: 13px;
        background: var(--surface);
      }
      .api-table th,
      .api-table td {
        text-align: left;
        padding: 11px 14px;
        vertical-align: top;
        line-height: 1.5;
      }
      .api-table thead th {
        background: var(--surface-muted);
        color: var(--ink-muted);
        font-weight: 600;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        border-bottom: 1px solid var(--border);
      }
      .api-table tbody tr:not(:last-child) td {
        border-bottom: 1px solid var(--border);
      }
      .api-table tbody tr:hover {
        background: var(--surface-muted);
      }
      .api-table td:nth-child(2),
      .api-table td:nth-child(3) {
        white-space: nowrap;
      }
      .api-table td:first-child code {
        background: var(--brand-soft);
        color: var(--brand-ink);
        border: none;
        font-weight: 600;
      }
      code {
        background: var(--surface-muted);
        padding: 1.5px 6px;
        border-radius: 4px;
        font-size: 12px;
        font-family: var(--font-mono);
        border: 1px solid var(--border);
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
      .code code {
        background: transparent;
        color: inherit;
        padding: 0;
        border: none;
        font-size: 13px;
      }
    `,
  ],
})
export class ApiComponent {
  protected readonly codeHotkeyBinding = `interface HotkeyBinding {
  keys: string | readonly string[];
  handler: (event: KeyboardEvent) => void;
  scope?: string;            // default 'global'
  category?: string;         // cheatsheet sub-group
  description?: string;      // shown in the cheatsheet
  allowInInputs?: boolean;   // per-binding override
  preventDefault?: boolean;  // per-binding override
}`;

  protected readonly codeTriggerEvent = `interface HotkeyTriggerEvent {
  combo: string;   // the specific combo that fired (matters for multi-combo bindings)
  scope: string;   // scope the binding was registered in
  ts: number;      // Date.now() at fire time
}`;

  protected readonly codeCheatsheetVars = `ngr-hotkey-cheatsheet {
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
}`;
}
