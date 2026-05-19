import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

interface FeatureCard {
  title: string;
  body: string;
  anchor?: string;
}

const FEATURES: readonly FeatureCard[] = [
  {
    title: 'Standalone & signals-first',
    body: 'Built ground-up for Angular 17+. No NgModules, observables only as bridges, signals as the primary state surface.',
  },
  {
    title: 'Directive auto-cleanup',
    body: '(ngrHotkey) registers on init and unregisters on destroy. No manual add/remove in lifecycle hooks.',
    anchor: 'simple',
  },
  {
    title: 'Multi-combo per binding',
    body: 'Pass `[hotkey]="[\'mod+s\', \'mod+shift+s\']"` to wire several combos to one handler. Direct parity with angular2-hotkeys.',
    anchor: 'multi-combo',
  },
  {
    title: 'Sequences (g i, g d, …)',
    body: 'Gmail / GitHub / Linear-style multi-key navigation. Press two keys within 1 second to fire.',
    anchor: 'sequences',
  },
  {
    title: 'Scopes for modals & palettes',
    body: 'Wrap a dialog in [ngrHotkeyScope] and its Esc binding shadows the global one — automatically, with no manual lifecycle wiring.',
    anchor: 'scopes',
  },
  {
    title: 'Themable cheatsheet',
    body: 'Drop-in <ngr-hotkey-cheatsheet> with optional search and per-binding categories. Themable via CSS custom properties.',
    anchor: 'cheatsheet',
  },
  {
    title: 'Dev-mode warnings',
    body: 'Two console.warns at registration time: same-scope conflicts (silent shadowing) and OS-reserved combos (mod+n, mod+t, …) that never fire.',
    anchor: 'warnings',
  },
  {
    title: 'SSR-safe & zero deps',
    body: 'All DOM access guarded by isPlatformBrowser. No runtime dependencies — ~2 KB gzipped core, ~4 KB with cheatsheet.',
  },
];

@Component({
  selector: 'app-features',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero">
      <span class="hero__badge">Angular 17–21 · Standalone · Signals</span>
      <h1 class="hero__title">
        Modern Angular <span class="hero__title-mark">keyboard shortcuts</span>
      </h1>
      <p class="hero__subtitle">
        Signals-first, SSR-safe, zero runtime dependencies. Auto-cleaning directives, modal
        scopes, multi-step sequences, multi-combo bindings, and a searchable cheatsheet.
        Replaces <code>angular2-hotkeys</code> end-to-end.
      </p>
      <div class="hero__actions">
        <a routerLink="/quick-start" class="btn btn--primary">Quick Start →</a>
        <a routerLink="/examples" class="btn">See examples</a>
        <a
          href="https://github.com/aboudbadra/ngrithms-hotkeys"
          target="_blank"
          rel="noopener"
          class="btn"
        >
          GitHub
        </a>
      </div>
      <div class="hero__install">
        <span class="hero__install-prompt">$</span>
        <code>npm install &#64;ngrithms/hotkeys</code>
      </div>

      <div class="badges">
        <a
          class="badge"
          href="https://www.npmjs.com/package/@ngrithms/hotkeys"
          target="_blank"
          rel="noopener"
          aria-label="npm version"
        >
          <span class="badge__label">npm</span>
          <span class="badge__value">v0.1.0</span>
        </a>
        <span class="badge">
          <span class="badge__label">bundle</span>
          <span class="badge__value">~9 KB gz</span>
        </span>
        <span class="badge">
          <span class="badge__label">+ cheatsheet</span>
          <span class="badge__value">~13 KB gz</span>
        </span>
        <span class="badge">
          <span class="badge__label">deps</span>
          <span class="badge__value">0</span>
        </span>
        <span class="badge">
          <span class="badge__label">angular</span>
          <span class="badge__value">17 → 21</span>
        </span>
        <span class="badge">
          <span class="badge__label">tests</span>
          <span class="badge__value">52 passing</span>
        </span>
        <span class="badge">
          <span class="badge__label">SSR</span>
          <span class="badge__value">safe</span>
        </span>
        <span class="badge">
          <span class="badge__label">license</span>
          <span class="badge__value">MIT</span>
        </span>
      </div>
    </section>

    <section class="cards">
      @for (f of features; track f.title) {
        @if (f.anchor) {
          <a class="card card--link" [routerLink]="['/examples']" [fragment]="f.anchor">
            <h3 class="card__title">{{ f.title }}</h3>
            <p class="card__body">{{ f.body }}</p>
            <span class="card__cta">See example →</span>
          </a>
        } @else {
          <div class="card">
            <h3 class="card__title">{{ f.title }}</h3>
            <p class="card__body">{{ f.body }}</p>
          </div>
        }
      }
    </section>

  `,
  styles: [
    `
      :host {
        display: block;
      }
      .hero {
        position: relative;
        text-align: center;
        padding: 56px 16px 40px;
      }
      .hero::before {
        content: '';
        position: absolute;
        inset: 0 -200px;
        background:
          radial-gradient(ellipse 60% 80% at 50% 0%, var(--brand-soft) 0%, transparent 60%);
        pointer-events: none;
        z-index: -1;
      }
      .hero__badge {
        display: inline-block;
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--brand);
        background: var(--brand-soft);
        padding: 5px 10px;
        border-radius: 999px;
        margin-bottom: 18px;
      }
      .hero__title {
        margin: 0 0 12px;
        font-size: 48px;
        font-weight: 800;
        letter-spacing: -0.025em;
        color: var(--ink);
        line-height: 1.05;
      }
      .hero__title-mark {
        background: linear-gradient(120deg, var(--brand) 0%, #6366f1 100%);
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
      }
      .hero__subtitle {
        margin: 0 auto;
        max-width: 620px;
        color: var(--ink-soft);
        font-size: 17px;
        line-height: 1.55;
      }
      .hero__actions {
        margin-top: 28px;
        display: flex;
        gap: 10px;
        justify-content: center;
        flex-wrap: wrap;
      }
      .btn {
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        padding: 10px 18px;
        border-radius: var(--r-md);
        border: 1px solid var(--border-strong);
        background: var(--surface);
        cursor: pointer;
        color: var(--ink);
        text-decoration: none;
        transition:
          background 120ms ease,
          border-color 120ms ease,
          transform 120ms ease;
      }
      .btn:hover {
        background: var(--surface-muted);
        text-decoration: none;
        transform: translateY(-1px);
      }
      .btn--primary {
        background: var(--ink);
        color: #ffffff;
        border-color: var(--ink);
      }
      .btn--primary:hover {
        background: #000;
        color: #ffffff;
      }
      .hero__install {
        margin-top: 22px;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: var(--surface-code);
        border-radius: var(--r-md);
        padding: 0;
        box-shadow: var(--shadow-md);
      }
      .hero__install-prompt {
        color: rgba(226, 232, 240, 0.45);
        font-family: var(--font-mono);
        font-size: 13px;
        padding: 10px 0 10px 14px;
        user-select: none;
      }
      .hero__install code {
        color: var(--surface-code-fg);
        font-size: 13px;
        font-family: var(--font-mono);
        padding: 10px 14px 10px 4px;
        background: transparent;
      }

      .badges {
        margin-top: 24px;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px;
      }
      .badge {
        display: inline-flex;
        align-items: stretch;
        font-family: var(--font-mono);
        font-size: 11px;
        font-weight: 500;
        border-radius: var(--r-sm);
        overflow: hidden;
        border: 1px solid var(--border);
        background: var(--surface);
        text-decoration: none;
        color: inherit;
        line-height: 1;
        transition: border-color 120ms ease;
      }
      a.badge:hover {
        border-color: var(--brand-soft-strong);
        text-decoration: none;
      }
      .badge__label {
        padding: 5px 7px;
        background: var(--surface-muted);
        color: var(--ink-muted);
        border-right: 1px solid var(--border);
      }
      .badge__value {
        padding: 5px 8px;
        color: var(--ink);
      }
      a.badge .badge__value {
        color: var(--brand);
        font-weight: 600;
      }

      .cards {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
        gap: 16px;
        margin-top: 20px;
      }
      @media (min-width: 1200px) {
        .cards {
          grid-template-columns: repeat(auto-fill, minmax(420px, 1fr));
        }
      }
      .card {
        position: relative;
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--r-lg);
        padding: 20px 20px 18px;
        text-decoration: none;
        color: inherit;
        box-shadow: var(--shadow-sm);
        transition:
          border-color 160ms ease,
          box-shadow 160ms ease,
          transform 160ms ease;
        overflow: hidden;
      }
      .card::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 3px;
        background: transparent;
        transition: background 160ms ease;
      }
      .card--link {
        cursor: pointer;
      }
      .card--link:hover {
        border-color: var(--brand-soft-strong);
        box-shadow: var(--shadow-hover);
        transform: translateY(-2px);
        text-decoration: none;
      }
      .card--link:hover::before {
        background: var(--brand);
      }
      .card__title {
        margin: 0 0 8px;
        font-size: 15px;
        font-weight: 600;
        color: var(--ink);
        letter-spacing: -0.005em;
      }
      .card__body {
        margin: 0;
        font-size: 13px;
        line-height: 1.55;
        color: var(--ink-soft);
      }
      .card__body code {
        background: var(--surface-muted);
        padding: 1px 5px;
        border-radius: 4px;
        font-size: 11.5px;
      }
      .card__cta {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-top: 12px;
        font-size: 12px;
        font-weight: 600;
        color: var(--brand);
      }
      @media (max-width: 640px) {
        .hero {
          padding: 32px 12px 24px;
        }
        .hero__title {
          font-size: 36px;
        }
        .hero__subtitle {
          font-size: 15px;
        }
      }
    `,
  ],
})
export class FeaturesComponent {
  protected readonly features = FEATURES;
}
