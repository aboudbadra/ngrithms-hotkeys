import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="demo-title">@ngrithms/hotkeys</h1>
    <p class="demo-subtitle">
      Modern Angular keyboard shortcuts — standalone, signals-first, scoped, SSR-safe, zero deps.
    </p>

    <section class="demo-section">
      <h2>Try it</h2>
      <p>Press <kbd>?</kbd> anywhere to open the cheatsheet, or jump to the live demo.</p>
      <p><a routerLink="/live-demo" class="demo-btn demo-btn--primary">Open live demo →</a></p>
    </section>

    <section class="demo-section">
      <h2>Install</h2>
      <pre><code>npm install &#64;ngrithms/hotkey</code></pre>
    </section>

    <section class="demo-section">
      <h2>One-line registration</h2>
      <pre><code>&lt;button (ngrHotkey)="save()" hotkey="mod+s" hotkeyDescription="Save"&gt;
  Save
&lt;/button&gt;</code></pre>
      <p>
        Auto-registers on init, auto-unregisters on destroy. No <code>ngOnDestroy</code> wiring,
        no manual <code>add</code>/<code>remove</code> calls.
      </p>
    </section>
  `,
})
export class HomeComponent {}
