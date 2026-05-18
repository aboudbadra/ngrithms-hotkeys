import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HOTKEY_CONFIG, HOTKEY_CONFIG } from '../tokens/config.token';
import { provideHotkeys } from './provide-hotkeys';

describe('provideHotkeys', () => {
  it('registers HOTKEY_CONFIG with defaults when called with no args', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideHotkeys()] });
    const config = TestBed.inject(HOTKEY_CONFIG);
    expect(config).toEqual(DEFAULT_HOTKEY_CONFIG);
  });

  it('merges user overrides on top of defaults', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHotkeys({ sequenceTimeoutMs: 1500, allowInInputs: true })],
    });
    const config = TestBed.inject(HOTKEY_CONFIG);
    expect(config.sequenceTimeoutMs).toBe(1500);
    expect(config.allowInInputs).toBe(true);
    expect(config.cheatsheetHotkey).toBe(DEFAULT_HOTKEY_CONFIG.cheatsheetHotkey);
    expect(config.preventDefault).toBe(DEFAULT_HOTKEY_CONFIG.preventDefault);
  });

  it('allows disabling the built-in cheatsheet trigger with null', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHotkeys({ cheatsheetHotkey: null })],
    });
    const config = TestBed.inject(HOTKEY_CONFIG);
    expect(config.cheatsheetHotkey).toBeNull();
  });
});
