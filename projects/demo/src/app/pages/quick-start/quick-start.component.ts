import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

const CODE_PROVIDE = `// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideHotkeys } from '@ngrithms/hotkeys';

export const appConfig: ApplicationConfig = {
  providers: [provideHotkeys()],
};`;

const CODE_DIRECTIVE = `// any component
import { Component } from '@angular/core';
import { HotkeyDirective } from '@ngrithms/hotkeys';

@Component({
  standalone: true,
  imports: [HotkeyDirective],
  template: \`
    <button (ngrHotkey)="save()" hotkey="mod+s" hotkeyDescription="Save">
      Save
    </button>
  \`,
})
export class Toolbar {
  save() { /* ... */ }
}`;

const CODE_CHEATSHEET = `// app shell (next to <router-outlet>)
import { HotkeyCheatsheetComponent } from '@ngrithms/hotkeys/cheatsheet';

@Component({
  standalone: true,
  imports: [HotkeyCheatsheetComponent],
  template: \`
    <router-outlet />
    <ngr-hotkey-cheatsheet [searchable]="true" />
  \`,
})
export class App {}`;

@Component({
  selector: 'app-quick-start',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title">Quick Start</h1>
    <p class="page-subtitle">Working keyboard shortcut in 30 seconds.</p>

    <section class="step">
      <h2><span class="step__num">1</span> Install</h2>
      <pre class="code"><code>npm install &#64;ngrithms/hotkeys</code></pre>
      <p class="step__note">
        Peer-compatible with Angular <code>&gt;=17.2.0 &lt;22.0.0</code>. No runtime dependencies.
      </p>
    </section>

    <section class="step">
      <h2><span class="step__num">2</span> Register the provider</h2>
      <p>Call <code>provideHotkeys()</code> once in your <code>ApplicationConfig</code>:</p>
      <pre class="code"><code>{{ codeProvide }}</code></pre>
      <p class="step__note">
        Defaults are sensible for most apps. Pass options when you need them — see
        <a routerLink="/api">API → provideHotkeys</a>.
      </p>
    </section>

    <section class="step">
      <h2><span class="step__num">3</span> Add a shortcut</h2>
      <p>The <code>(ngrHotkey)</code> directive registers on init and unregisters on destroy:</p>
      <pre class="code"><code>{{ codeDirective }}</code></pre>
      <p class="step__note">
        Press <kbd>Cmd/Ctrl + S</kbd> anywhere on the page — <code>save()</code> fires. The button
        does <em>not</em> need to be focused. Matching happens at the document level.
      </p>
    </section>

    <section class="step">
      <h2><span class="step__num">4</span> (Optional) Drop in the cheatsheet</h2>
      <p>
        Add <code>&lt;ngr-hotkey-cheatsheet&gt;</code> once at your app shell and every binding
        with a <code>hotkeyDescription</code> automatically appears in it. Press <kbd>?</kbd> to toggle.
      </p>
      <pre class="code"><code>{{ codeCheatsheet }}</code></pre>
      <p class="step__note">
        Ships as a secondary entry point so the core stays small — if you don't import it,
        nothing lands in your bundle.
      </p>
    </section>

    <section class="next">
      <h2>That's it.</h2>
      <p>From here, dig into:</p>
      <ul>
        <li>
          <a routerLink="/examples">Examples</a> — interactive demos of every feature
          (sequences, scopes, multi-combo, dev warnings, …).
        </li>
        <li>
          <a routerLink="/api">API</a> — reference tables for every option, directive input,
          and service member.
        </li>
      </ul>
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
      .step {
        position: relative;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        padding: 22px 24px;
        margin-bottom: 16px;
        box-shadow: var(--shadow-sm);
        transition: box-shadow 160ms ease;
      }
      .step:hover {
        box-shadow: var(--shadow-md);
      }
      .step h2 {
        margin: 0 0 14px;
        font-size: 17px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 12px;
        letter-spacing: -0.005em;
      }
      .step__num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 999px;
        background: var(--brand);
        color: #ffffff;
        font-size: 13px;
        font-weight: 700;
        box-shadow: 0 0 0 4px var(--brand-soft);
      }
      .step p {
        margin: 0 0 12px;
        color: var(--ink-soft);
        line-height: 1.55;
      }
      .step__note {
        margin: 14px 0 0;
        padding: 12px 14px;
        background: var(--surface-muted);
        border-left: 3px solid var(--brand-soft-strong);
        border-radius: var(--r-sm);
        font-size: 13px;
        color: var(--ink-soft);
      }
      .step__note code {
        background: var(--surface);
        padding: 1px 6px;
        border-radius: 4px;
        font-size: 12px;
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
        box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.04);
      }
      .code code {
        font-family: var(--font-mono);
      }
      .next {
        background: linear-gradient(135deg, var(--brand-soft) 0%, rgba(99, 102, 241, 0.06) 100%);
        border: 1px solid var(--brand-soft-strong);
        border-radius: var(--r-lg);
        padding: 24px;
        margin-top: 28px;
      }
      .next h2 {
        margin: 0 0 8px;
        font-size: 18px;
        letter-spacing: -0.005em;
      }
      .next ul {
        margin: 12px 0 0;
        padding-left: 0;
        list-style: none;
      }
      .next li {
        margin: 8px 0;
        line-height: 1.5;
        padding-left: 22px;
        position: relative;
      }
      .next li::before {
        content: '→';
        position: absolute;
        left: 0;
        color: var(--brand);
        font-weight: 700;
      }
      .next a {
        color: var(--brand);
        font-weight: 600;
      }
    `,
  ],
})
export class QuickStartComponent {
  protected readonly codeProvide = CODE_PROVIDE;
  protected readonly codeDirective = CODE_DIRECTIVE;
  protected readonly codeCheatsheet = CODE_CHEATSHEET;
}
