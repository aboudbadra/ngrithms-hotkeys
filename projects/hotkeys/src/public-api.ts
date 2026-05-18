/*
 * Public API surface of @ngrithms/hotkeys
 */

// Setup
export { provideHotkeys } from './lib/providers/provide-hotkeys';

// Service
export { HotkeysService } from './lib/services/hotkeys.service';

// Directives
export { HotkeyDirective } from './lib/directives/hotkey.directive';
export { HotkeyScopeDirective } from './lib/directives/hotkey-scope.directive';

// Tokens — for advanced override
export { HOTKEY_CONFIG, DEFAULT_HOTKEY_CONFIG } from './lib/tokens/config.token';

// Types
export type {
  HotkeyConfig,
  ResolvedHotkeyConfig,
  HotkeyBinding,
  HotkeyTriggerEvent,
} from './lib/types/hotkey-config';

// Display helpers (used by the cheatsheet entry point)
export { comboToDisplay, isMacPlatform } from './lib/internal/key-utils';
