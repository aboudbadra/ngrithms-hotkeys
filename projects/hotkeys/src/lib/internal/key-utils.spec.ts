import { afterEach, describe, expect, it } from 'vitest';
import {
  _resetPlatformCacheForTests,
  isEditableTarget,
  isMacPlatform,
  parseHotkey,
  parseHotkeyMulti,
  reservedComboReason,
  stepMatchesEvent,
} from './key-utils';

function setPlatform(platform: string): void {
  Object.defineProperty(navigator, 'platform', {
    configurable: true,
    get: () => platform,
  });
  _resetPlatformCacheForTests();
}

describe('parseHotkey', () => {
  it('parses a single modifier+key combo', () => {
    const [step] = parseHotkey('mod+s');
    expect(step).toMatchObject({ key: 's', mod: true, shift: false });
  });

  it('parses multiple modifiers', () => {
    const [step] = parseHotkey('mod+shift+k');
    expect(step).toMatchObject({ key: 'k', mod: true, shift: true });
  });

  it('parses a multi-step sequence', () => {
    const steps = parseHotkey('g i');
    expect(steps).toHaveLength(2);
    expect(steps[0]).toMatchObject({ key: 'g' });
    expect(steps[1]).toMatchObject({ key: 'i' });
  });

  it('aliases special keys (esc → escape, return → enter, up → arrowup)', () => {
    expect(parseHotkey('esc')[0].key).toBe('escape');
    expect(parseHotkey('return')[0].key).toBe('enter');
    expect(parseHotkey('up')[0].key).toBe('arrowup');
  });

  it('accepts a literal "+" as the key', () => {
    const [step] = parseHotkey('shift++');
    expect(step).toMatchObject({ key: '+', shift: true });
  });

  it('accepts platform aliases for meta (cmd, command, win) and alt (option)', () => {
    expect(parseHotkey('cmd+s')[0].meta).toBe(true);
    expect(parseHotkey('command+s')[0].meta).toBe(true);
    expect(parseHotkey('win+s')[0].meta).toBe(true);
    expect(parseHotkey('option+s')[0].alt).toBe(true);
  });

  it('throws on an unknown modifier', () => {
    expect(() => parseHotkey('weird+s')).toThrow(/unknown modifier/);
  });

  it('throws on an empty combo', () => {
    expect(() => parseHotkey('')).toThrow(/empty combo/);
  });
});

describe('isMacPlatform / mod resolution', () => {
  afterEach(() => {
    setPlatform('MacIntel'); // restore a known state for subsequent tests
  });

  it('is true on Mac platforms', () => {
    setPlatform('MacIntel');
    expect(isMacPlatform()).toBe(true);
  });

  it('is false on non-Mac platforms', () => {
    setPlatform('Win32');
    expect(isMacPlatform()).toBe(false);
  });
});

describe('stepMatchesEvent', () => {
  afterEach(() => setPlatform('MacIntel'));

  it('matches when modifiers and key align', () => {
    setPlatform('Win32');
    const [step] = parseHotkey('mod+s');
    const e = new KeyboardEvent('keydown', { key: 's', ctrlKey: true });
    expect(stepMatchesEvent(step, e, false)).toBe(true);
  });

  it('rejects when a modifier is missing', () => {
    setPlatform('Win32');
    const [step] = parseHotkey('mod+s');
    const e = new KeyboardEvent('keydown', { key: 's', ctrlKey: false });
    expect(stepMatchesEvent(step, e, false)).toBe(false);
  });

  it('mod resolves to meta on Mac, ctrl elsewhere', () => {
    const [step] = parseHotkey('mod+s');
    expect(
      stepMatchesEvent(step, new KeyboardEvent('keydown', { key: 's', metaKey: true }), true),
    ).toBe(true);
    expect(
      stepMatchesEvent(step, new KeyboardEvent('keydown', { key: 's', ctrlKey: true }), true),
    ).toBe(false);
    expect(
      stepMatchesEvent(step, new KeyboardEvent('keydown', { key: 's', ctrlKey: true }), false),
    ).toBe(true);
  });
});

describe('isEditableTarget', () => {
  it('returns true for INPUT, TEXTAREA, SELECT', () => {
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const select = document.createElement('select');
    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(textarea)).toBe(true);
    expect(isEditableTarget(select)).toBe(true);
  });

  it('returns true for contenteditable elements', () => {
    const div = document.createElement('div');
    div.setAttribute('contenteditable', 'true');
    document.body.appendChild(div);
    expect(isEditableTarget(div)).toBe(true);
    document.body.removeChild(div);
  });

  it('returns false for plain elements and null', () => {
    expect(isEditableTarget(document.createElement('div'))).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});

describe('parseHotkeyMulti', () => {
  it('returns a single-entry array when given a string', () => {
    const result = parseHotkeyMulti('mod+s');
    expect(result).toHaveLength(1);
    expect(result[0][0]).toMatchObject({ key: 's', mod: true });
  });

  it('returns one entry per string when given an array', () => {
    const result = parseHotkeyMulti(['mod+s', 'mod+shift+s']);
    expect(result).toHaveLength(2);
    expect(result[0][0]).toMatchObject({ key: 's', mod: true, shift: false });
    expect(result[1][0]).toMatchObject({ key: 's', mod: true, shift: true });
  });

  it('preserves order across the array', () => {
    const result = parseHotkeyMulti(['a', 'b', 'c']);
    expect(result.map((r) => r[0].key)).toEqual(['a', 'b', 'c']);
  });

  it('throws on an empty array', () => {
    expect(() => parseHotkeyMulti([])).toThrow(/keys array cannot be empty/);
  });
});

describe('reservedComboReason', () => {
  it('flags mod+n as new-window', () => {
    const [step] = parseHotkey('mod+n');
    expect(reservedComboReason(step)).toBe('new window');
  });

  it('flags mod+t as new-tab', () => {
    const [step] = parseHotkey('mod+t');
    expect(reservedComboReason(step)).toBe('new tab');
  });

  it('flags mod+shift+n as incognito', () => {
    const [step] = parseHotkey('mod+shift+n');
    expect(reservedComboReason(step)).toMatch(/incognito|private/);
  });

  it('does not flag non-reserved combos', () => {
    expect(reservedComboReason(parseHotkey('mod+s')[0])).toBeNull();
    expect(reservedComboReason(parseHotkey('mod+k')[0])).toBeNull();
    expect(reservedComboReason(parseHotkey('mod+a')[0])).toBeNull();
  });

  it('does not flag bare keys without modifiers', () => {
    expect(reservedComboReason(parseHotkey('n')[0])).toBeNull();
    expect(reservedComboReason(parseHotkey('t')[0])).toBeNull();
  });
});
