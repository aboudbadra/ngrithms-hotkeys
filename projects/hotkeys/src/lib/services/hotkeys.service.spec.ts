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
});
