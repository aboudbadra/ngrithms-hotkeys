import { InjectionToken } from '@angular/core';
import type { ResolvedHotkeyConfig } from '../types/hotkey-config';

/** Resolved hotkey configuration. Always returns a fully-defaulted object. */
export const HOTKEY_CONFIG = new InjectionToken<ResolvedHotkeyConfig>('HOTKEY_CONFIG');

export const DEFAULT_HOTKEY_CONFIG: ResolvedHotkeyConfig = {
  cheatsheetHotkey: '?',
  allowInInputs: false,
  sequenceTimeoutMs: 1000,
  preventDefault: true,
  allowDuplicateBindings: false,
  allowReservedShortcuts: false,
};
