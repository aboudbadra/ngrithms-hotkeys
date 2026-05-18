import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { DEFAULT_HOTKEY_CONFIG, HOTKEY_CONFIG } from '../tokens/config.token';
import type { HotkeyConfig } from '../types/hotkey-config';

/**
 * Register `@ngrithms/hotkeys` for the application.
 *
 * ```ts
 * // app.config.ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideHotkeys({ sequenceTimeoutMs: 1000 })],
 * };
 * ```
 */
export function provideHotkeys(config: HotkeyConfig = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    {
      provide: HOTKEY_CONFIG,
      useValue: { ...DEFAULT_HOTKEY_CONFIG, ...config },
    },
  ]);
}
