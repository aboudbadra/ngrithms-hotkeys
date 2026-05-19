import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { _resetPlatformCacheForTests } from '../internal/key-utils';
import { provideHotkeys } from '../providers/provide-hotkeys';
import type { HotkeyConfig } from '../types/hotkey-config';
import { HotkeysService } from './hotkeys.service';

function setup(overrides: HotkeyConfig = {}, platform = 'Win32'): HotkeysService {
  Object.defineProperty(navigator, 'platform', {
    configurable: true,
    get: () => platform,
  });
  _resetPlatformCacheForTests();
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideHotkeys(overrides)] });
  return TestBed.inject(HotkeysService);
}

function press(
  key: string,
  modifiers: { ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; shiftKey?: boolean } = {},
  target?: EventTarget,
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...modifiers,
  });
  if (target !== undefined) {
    Object.defineProperty(event, 'target', { value: target });
  }
  document.dispatchEvent(event);
  return event;
}

describe('HotkeysService', () => {
  describe('register / dispose', () => {
    it('returns a dispose function that removes the binding', () => {
      const svc = setup();
      const dispose = svc.register({ keys: 'mod+s', handler: () => undefined });
      expect(svc.registered()).toHaveLength(1);
      dispose();
      expect(svc.registered()).toHaveLength(0);
    });

    it('does not register on the server platform', () => {
      Object.defineProperty(navigator, 'platform', { configurable: true, get: () => 'Win32' });
      _resetPlatformCacheForTests();
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideHotkeys(), { provide: PLATFORM_ID, useValue: 'server' }],
      });
      const svc = TestBed.inject(HotkeysService);
      const dispose = svc.register({ keys: 'mod+s', handler: () => undefined });
      expect(svc.registered()).toHaveLength(0);
      expect(typeof dispose).toBe('function');
      dispose();
    });
  });

  describe('matching', () => {
    it('fires the handler when the combo matches', () => {
      const svc = setup();
      const handler = vi.fn();
      svc.register({ keys: 'mod+s', handler });
      press('s', { ctrlKey: true });
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('mod resolves to ctrl on Win32 and meta on Mac', () => {
      const winSvc = setup({}, 'Win32');
      const winHandler = vi.fn();
      winSvc.register({ keys: 'mod+s', handler: winHandler });
      press('s', { ctrlKey: true });
      expect(winHandler).toHaveBeenCalledTimes(1);

      const macSvc = setup({}, 'MacIntel');
      const macHandler = vi.fn();
      macSvc.register({ keys: 'mod+s', handler: macHandler });
      press('s', { metaKey: true });
      expect(macHandler).toHaveBeenCalledTimes(1);
    });

    it('does not fire on a near-miss (missing modifier)', () => {
      const svc = setup();
      const handler = vi.fn();
      svc.register({ keys: 'mod+s', handler });
      press('s', {}); // no ctrl
      expect(handler).not.toHaveBeenCalled();
    });

    it('preventDefault is called by default on a match', () => {
      const svc = setup();
      svc.register({ keys: 'mod+s', handler: () => undefined });
      const e = press('s', { ctrlKey: true });
      expect(e.defaultPrevented).toBe(true);
    });

    it('lastTriggered signal reflects the most recent fire', () => {
      const svc = setup();
      svc.register({ keys: 'mod+s', handler: () => undefined });
      press('s', { ctrlKey: true });
      expect(svc.lastTriggered()).toMatchObject({ combo: 'mod+s', scope: 'global' });
    });
  });

  describe('sequences', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('fires after both keys of a sequence within the timeout', () => {
      const svc = setup({ sequenceTimeoutMs: 1000 });
      const handler = vi.fn();
      svc.register({ keys: 'g i', handler });
      press('g');
      expect(handler).not.toHaveBeenCalled();
      vi.advanceTimersByTime(500);
      press('i');
      expect(handler).toHaveBeenCalledTimes(1);
    });

    it('resets the buffer after the timeout expires', () => {
      const svc = setup({ sequenceTimeoutMs: 1000 });
      const handler = vi.fn();
      svc.register({ keys: 'g i', handler });
      press('g');
      vi.advanceTimersByTime(1100);
      press('i');
      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('scope precedence', () => {
    it('scoped binding shadows a global binding with the same combo', () => {
      const svc = setup();
      const globalHandler = vi.fn();
      const modalHandler = vi.fn();
      svc.register({ keys: 'escape', handler: globalHandler });
      svc.register({ keys: 'escape', scope: 'modal', handler: modalHandler });
      svc.pushScope('modal');
      press('escape');
      expect(modalHandler).toHaveBeenCalledTimes(1);
      expect(globalHandler).not.toHaveBeenCalled();
    });

    it('global binding fires once the scope is popped', () => {
      const svc = setup();
      const globalHandler = vi.fn();
      const modalHandler = vi.fn();
      svc.register({ keys: 'escape', handler: globalHandler });
      svc.register({ keys: 'escape', scope: 'modal', handler: modalHandler });
      const release = svc.pushScope('modal');
      release();
      press('escape');
      expect(globalHandler).toHaveBeenCalledTimes(1);
      expect(modalHandler).not.toHaveBeenCalled();
    });
  });

  describe('input filtering', () => {
    it('blocks shortcuts when the target is an input by default', () => {
      const svc = setup();
      const handler = vi.fn();
      svc.register({ keys: 'c', handler });
      const input = document.createElement('input');
      document.body.appendChild(input);
      press('c', {}, input);
      expect(handler).not.toHaveBeenCalled();
      document.body.removeChild(input);
    });

    it('per-binding allowInInputs override fires inside an input', () => {
      const svc = setup();
      const handler = vi.fn();
      svc.register({ keys: 'escape', allowInInputs: true, handler });
      const input = document.createElement('input');
      document.body.appendChild(input);
      press('escape', {}, input);
      expect(handler).toHaveBeenCalledTimes(1);
      document.body.removeChild(input);
    });
  });

  describe('multi-combo bindings', () => {
    it('fires the same handler for any of the registered combos', () => {
      const svc = setup();
      const handler = vi.fn();
      svc.register({ keys: ['mod+s', 'mod+shift+s'], handler });
      press('s', { ctrlKey: true });
      expect(handler).toHaveBeenCalledTimes(1);
      press('s', { ctrlKey: true, shiftKey: true });
      expect(handler).toHaveBeenCalledTimes(2);
    });

    it('lastTriggered reports the specific combo that fired, not the first one', () => {
      const svc = setup();
      svc.register({ keys: ['mod+s', 'mod+shift+s'], handler: () => undefined });
      press('s', { ctrlKey: true, shiftKey: true });
      expect(svc.lastTriggered()?.combo).toBe('mod+shift+s');
    });

    it('exposes the original keys shape via registered()', () => {
      const svc = setup();
      svc.register({ keys: ['mod+s', 'mod+shift+s'], description: 'Save', handler: () => undefined });
      svc.register({ keys: 'mod+k', description: 'Search', handler: () => undefined });
      const list = svc.registered();
      expect(list[0].keys).toEqual(['mod+s', 'mod+shift+s']);
      expect(list[1].keys).toBe('mod+k');
    });
  });

  describe('conflict warning', () => {
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('warns when two bindings share combo + scope', () => {
      const svc = setup();
      svc.register({ keys: 'mod+k', description: 'Palette', handler: () => undefined });
      svc.register({ keys: 'mod+k', description: 'Search', handler: () => undefined });
      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy.mock.calls[0][0]).toMatch(/Two bindings registered for "mod\+k"/);
    });

    it('does NOT warn when same combo is in different scopes (intentional shadow)', () => {
      const svc = setup();
      svc.register({ keys: 'escape', description: 'Global escape', handler: () => undefined });
      svc.register({
        keys: 'escape',
        scope: 'modal',
        description: 'Close modal',
        handler: () => undefined,
      });
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('respects allowDuplicateBindings: true to silence', () => {
      const svc = setup({ allowDuplicateBindings: true });
      svc.register({ keys: 'mod+k', handler: () => undefined });
      svc.register({ keys: 'mod+k', handler: () => undefined });
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('checks each combo of a multi-combo binding for conflicts', () => {
      const svc = setup();
      svc.register({ keys: 'mod+shift+s', description: 'Save as', handler: () => undefined });
      svc.register({
        keys: ['mod+s', 'mod+shift+s'],
        description: 'Save',
        handler: () => undefined,
      });
      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy.mock.calls[0][0]).toMatch(/"mod\+shift\+s"/);
    });
  });

  describe('reserved-shortcut warning', () => {
    let warnSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('warns when registering a reserved combo like mod+n', () => {
      const svc = setup();
      svc.register({ keys: 'mod+n', handler: () => undefined });
      expect(warnSpy).toHaveBeenCalledOnce();
      expect(warnSpy.mock.calls[0][0]).toMatch(/reserved by the browser/);
    });

    it('does not warn for non-reserved combos', () => {
      const svc = setup();
      svc.register({ keys: 'mod+s', handler: () => undefined });
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('respects allowReservedShortcuts: true to silence', () => {
      const svc = setup({ allowReservedShortcuts: true });
      svc.register({ keys: 'mod+n', handler: () => undefined });
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('does not warn for multi-step sequences (g i is fine)', () => {
      const svc = setup();
      svc.register({ keys: 'g i', handler: () => undefined });
      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});
