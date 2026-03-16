/**
 * TDD Tests for keyboard shortcuts module.
 * Verifies shortcut definitions and registration logic.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let SHORTCUTS, registerAllShortcuts;

beforeEach(async () => {
  vi.resetModules();
  const mod = await import('../src/shortcuts.js');
  SHORTCUTS = mod.SHORTCUTS;
  registerAllShortcuts = mod.registerAllShortcuts;
});

describe('SHORTCUTS definitions', () => {
  test('defines lookup shortcut with correct keybinding', () => {
    const lookup = SHORTCUTS.find(s => s.key === 'eh-lookup');
    expect(lookup).toBeDefined();
    expect(lookup.label).toContain('Lookup');
    expect(lookup.keybinding.binding).toBe('mod+shift+d');
    expect(lookup.keybinding.mode).toBe('global');
  });

  test('defines translate shortcut with correct keybinding', () => {
    const translate = SHORTCUTS.find(s => s.key === 'eh-translate');
    expect(translate).toBeDefined();
    expect(translate.label).toContain('Translate');
    expect(translate.keybinding.binding).toBe('mod+shift+t');
    expect(translate.keybinding.mode).toBe('global');
  });

  test('defines grammar shortcut with correct keybinding', () => {
    const grammar = SHORTCUTS.find(s => s.key === 'eh-grammar');
    expect(grammar).toBeDefined();
    expect(grammar.label).toContain('Grammar');
    expect(grammar.keybinding.binding).toBe('mod+shift+g');
    expect(grammar.keybinding.mode).toBe('global');
  });

  test('defines export-wordlist shortcut with correct keybinding', () => {
    const exp = SHORTCUTS.find(s => s.key === 'eh-export-wordlist');
    expect(exp).toBeDefined();
    expect(exp.label).toContain('Word List');
    expect(exp.keybinding.binding).toBe('mod+shift+w');
    expect(exp.keybinding.mode).toBe('global');
  });

  test('all shortcuts have unique keys', () => {
    const keys = SHORTCUTS.map(s => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test('all shortcuts have unique bindings', () => {
    const bindings = SHORTCUTS.map(s => s.keybinding.binding);
    expect(new Set(bindings).size).toBe(bindings.length);
  });

  test('all shortcuts have a label and handler', () => {
    for (const s of SHORTCUTS) {
      expect(s.label).toBeTruthy();
      expect(typeof s.handler).toBe('function');
    }
  });
});

describe('registerAllShortcuts', () => {
  test('calls registerCommandShortcut for each shortcut', () => {
    const mockRegister = vi.fn();
    const mockLogseq = {
      App: { registerCommandShortcut: mockRegister },
    };

    registerAllShortcuts(mockLogseq);
    expect(mockRegister).toHaveBeenCalledTimes(SHORTCUTS.length);
  });

  test('passes keybinding and action to registerCommandShortcut', () => {
    const mockRegister = vi.fn();
    const mockLogseq = {
      App: { registerCommandShortcut: mockRegister },
    };

    registerAllShortcuts(mockLogseq);

    // Verify first call has correct keybinding shape
    const [keybinding, action, opts] = mockRegister.mock.calls[0];
    expect(keybinding).toHaveProperty('binding');
    expect(keybinding).toHaveProperty('mode');
    expect(typeof action).toBe('function');
    expect(opts).toHaveProperty('key');
    expect(opts).toHaveProperty('label');
  });

  test('each registered action is a function', () => {
    const mockRegister = vi.fn();
    const mockLogseq = {
      App: { registerCommandShortcut: mockRegister },
    };

    registerAllShortcuts(mockLogseq);

    for (const call of mockRegister.mock.calls) {
      expect(typeof call[1]).toBe('function');
    }
  });
});
