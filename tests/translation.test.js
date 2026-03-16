/**
 * TDD Tests for translation module.
 * Verifies provider dispatch, API calls, and fallback behavior.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let translateText, lookupWord, setProvider, setApiKey;

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.resetModules();

  // Inject test dictionary for offline fallback
  window._offlineDict = [
    { word: 'run', pos: 'v.', def: 'to move at speed faster than walking', cn: '跑', pron: '/rʌn/' },
  ];

  const mod = await import('../src/translation.js');
  translateText = mod.translateText;
  lookupWord = mod.lookupWord;
  setProvider = mod.setProvider;
  setApiKey = mod.setApiKey;
});

describe('translateText', () => {
  test('returns offline message when provider is offline', async () => {
    setProvider('offline');
    const result = await translateText('Hello world');
    expect(result).toContain('offline');
    expect(result).toContain('not available');
  });

  test('calls Google Translate when provider is google', async () => {
    setProvider('google');
    // Mock fetch
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([[['你好世界', 'Hello world']]]),
    });
    const result = await translateText('Hello world');
    expect(result).toBe('你好世界');
    expect(window.fetch).toHaveBeenCalled();
  });

  test('calls Microsoft Translate when provider is microsoft', async () => {
    setProvider('microsoft');
    window.fetch = vi.fn()
      // First call: auth token
      .mockResolvedValueOnce({ ok: true, text: () => Promise.resolve('fake-token') })
      // Second call: translation
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ translations: [{ text: '你好世界' }] }]),
      });
    const result = await translateText('Hello world');
    expect(result).toBe('你好世界');
  });

  test('calls OpenAI when provider is chatgpt', async () => {
    setProvider('chatgpt');
    setApiKey('sk-test');
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: '你好世界' } }],
      }),
    });
    const result = await translateText('Hello world');
    expect(result).toBe('你好世界');
  });

  test('returns null from OpenAI when no API key set', async () => {
    setProvider('chatgpt');
    // no setApiKey
    const result = await translateText('Hello world');
    expect(result).toBeNull();
  });
});

describe('lookupWord', () => {
  test('returns offline dictionary result when provider is offline', async () => {
    setProvider('offline');
    const result = await lookupWord('run', 'I run every day.');
    expect(result).toContain('EN:');
    expect(result).toContain('CN:');
    expect(result).toContain('PRON:');
  });

  test('returns null for unknown word in offline mode', async () => {
    setProvider('offline');
    const result = await lookupWord('xyzzy', 'The xyzzy was broken.');
    expect(result).toBeNull();
  });

  test('falls back to offline dict on network failure', async () => {
    setProvider('google');
    window.fetch = vi.fn().mockRejectedValue(new Error('Network error'));
    const result = await lookupWord('run', 'I run every day.');
    // Should fall back to offline dictionary
    expect(result).toContain('EN:');
    expect(result).toContain('跑');
  });

  test('calls Google lookup when provider is google', async () => {
    setProvider('google');
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([
        [['跑', 'run']],
        [['verb', ['跑', '运行'], [['run', ['跑', '运行']]]]],
        null, null, null, null, null, null, null, null, null, null,
        [['verb', [['to move at speed faster than walking']]]],
      ]),
    });
    const result = await lookupWord('run', 'I run every day.');
    expect(result).toContain('EN:');
    expect(window.fetch).toHaveBeenCalled();
  });

  test('calls OpenAI with dict prompt for chatgpt provider', async () => {
    setProvider('chatgpt');
    setApiKey('sk-test');
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: 'EN: (v.) to move quickly\nCN: 跑\nPRON: /rʌn/' } }],
      }),
    });
    const result = await lookupWord('run', 'I run every day.');
    expect(result).toContain('EN:');
    expect(result).toContain('CN:');
  });
});
