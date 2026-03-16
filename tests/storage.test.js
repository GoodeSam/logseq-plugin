/**
 * TDD Tests for storage module.
 * Settings persistence for the Logseq English Helper plugin.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let loadSettings, saveSettings, getSettings;

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.resetModules();
  const mod = await import('../src/storage.js');
  loadSettings = mod.loadSettings;
  saveSettings = mod.saveSettings;
  getSettings = mod.getSettings;
});

describe('saveSettings', () => {
  test('saves translationProvider to localStorage', () => {
    saveSettings({ translationProvider: 'google' });
    expect(window.localStorage.getItem('eh-provider')).toBe('google');
  });

  test('saves openaiApiKey to sessionStorage (not localStorage)', () => {
    saveSettings({ openaiApiKey: 'sk-test-key' });
    expect(window.sessionStorage.getItem('eh-api-key')).toBe('sk-test-key');
    expect(window.localStorage.getItem('eh-api-key')).toBeNull();
  });

  test('saves openaiModel to localStorage', () => {
    saveSettings({ openaiModel: 'gpt-4o' });
    expect(window.localStorage.getItem('eh-model')).toBe('gpt-4o');
  });

  test('saves multiple settings at once', () => {
    saveSettings({
      translationProvider: 'microsoft',
      openaiApiKey: 'sk-abc',
      openaiModel: 'gpt-4-turbo',
    });
    expect(window.localStorage.getItem('eh-provider')).toBe('microsoft');
    expect(window.sessionStorage.getItem('eh-api-key')).toBe('sk-abc');
    expect(window.localStorage.getItem('eh-model')).toBe('gpt-4-turbo');
  });

  test('ignores unknown keys', () => {
    saveSettings({ unknownKey: 'value' });
    expect(window.localStorage.getItem('unknownKey')).toBeNull();
  });

  test('rejects invalid translation provider', () => {
    expect(() => saveSettings({ translationProvider: 'invalid' })).toThrow('Invalid translation provider');
  });
});

describe('loadSettings', () => {
  test('returns defaults when localStorage is empty', () => {
    const settings = loadSettings();
    expect(settings.translationProvider).toBe('chatgpt');
    expect(settings.openaiApiKey).toBe('');
    expect(settings.openaiModel).toBe('gpt-4o-mini');
  });

  test('loads saved values from storage', () => {
    window.localStorage.setItem('eh-provider', 'google');
    window.sessionStorage.setItem('eh-api-key', 'sk-saved');
    window.localStorage.setItem('eh-model', 'gpt-4o');

    const settings = loadSettings();
    expect(settings.translationProvider).toBe('google');
    expect(settings.openaiApiKey).toBe('sk-saved');
    expect(settings.openaiModel).toBe('gpt-4o');
  });

  test('falls back to defaults for missing keys', () => {
    window.localStorage.setItem('eh-provider', 'microsoft');

    const settings = loadSettings();
    expect(settings.translationProvider).toBe('microsoft');
    expect(settings.openaiApiKey).toBe('');
    expect(settings.openaiModel).toBe('gpt-4o-mini');
  });
});

describe('getSettings', () => {
  test('returns current settings without re-reading localStorage', () => {
    saveSettings({ translationProvider: 'offline' });
    const s = getSettings();
    expect(s.translationProvider).toBe('offline');
  });

  test('returns a copy, not a reference to internal cache', () => {
    loadSettings();
    const s1 = getSettings();
    s1.translationProvider = 'modified';
    const s2 = getSettings();
    expect(s2.translationProvider).toBe('chatgpt');
  });
});
