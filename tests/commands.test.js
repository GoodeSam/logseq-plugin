/**
 * TDD Tests for commands module.
 * Verifies command handler logic independently from Logseq API.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let handleLookup, handleTranslate, handleGrammar, handleExportWordList, handlePronounce;

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.resetModules();

  // Inject test dictionary
  window._offlineDict = [
    { word: 'run', pos: 'v.', def: 'to move at speed faster than walking', cn: '跑', pron: '/rʌn/' },
  ];

  const mod = await import('../src/commands.js');
  handleLookup = mod.handleLookup;
  handleTranslate = mod.handleTranslate;
  handleGrammar = mod.handleGrammar;
  handleExportWordList = mod.handleExportWordList;
  handlePronounce = mod.handlePronounce;
});

describe('handleLookup', () => {
  test('returns formatted lookup result for a known word', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    const result = await handleLookup('run', 'I run every day.');
    expect(result).not.toBeNull();
    expect(result.display).toContain('**run**');
    expect(result.display).toContain('跑');
    expect(result.recorded).toBe(true);
  });

  test('returns null for unknown word in offline mode', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    const result = await handleLookup('xyzzy', 'The xyzzy broke.');
    expect(result).toBeNull();
  });

  test('records word in word list on successful lookup', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    await handleLookup('run', 'I run.');
    const { getWordList } = await import('../src/wordlist.js');
    const list = getWordList();
    expect(list).toHaveLength(1);
    expect(list[0].word).toBe('run');
  });
});

describe('handleTranslate', () => {
  test('returns offline message when provider is offline', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    const result = await handleTranslate('Hello world');
    expect(result).toContain('offline');
  });

  test('returns null for empty text', async () => {
    const result = await handleTranslate('');
    expect(result).toBeNull();
  });

  test('returns null for whitespace-only text', async () => {
    const result = await handleTranslate('   ');
    expect(result).toBeNull();
  });

  test('calls provider and returns translation', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'google' });

    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve([[['你好', 'Hello']]]),
    });

    const result = await handleTranslate('Hello');
    expect(result).toBe('你好');
  });
});

describe('handleGrammar', () => {
  test('returns null when no API key is configured', async () => {
    const result = await handleGrammar('The cat sat.');
    expect(result).toBeNull();
  });

  test('returns null for empty text', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ openaiApiKey: 'sk-test' });

    const result = await handleGrammar('');
    expect(result).toBeNull();
  });

  test('calls OpenAI and returns grammar analysis', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ openaiApiKey: 'sk-test', openaiModel: 'gpt-4o-mini' });

    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: '**句子结构**: S + V' } }],
      }),
    });

    const result = await handleGrammar('The cat sat.');
    expect(result).toContain('句子结构');
  });
});

describe('handlePronounce', () => {
  test('returns null when no API key configured', async () => {
    const result = await handlePronounce('hello');
    expect(result).toBeNull();
  });

  test('returns null for empty text', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ openaiApiKey: 'sk-test' });

    const result = await handlePronounce('');
    expect(result).toBeNull();
  });

  test('calls TTS with API key and returns success', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ openaiApiKey: 'sk-test' });

    const mockBlob = new Blob(['audio'], { type: 'audio/mpeg' });
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(mockBlob),
    });
    const mockPlay = vi.fn().mockResolvedValue(undefined);
    window.Audio = class MockAudio {
      constructor() { this.play = mockPlay; this.onended = null; this.onerror = null; }
    };
    URL.createObjectURL = vi.fn(() => 'blob:url');
    URL.revokeObjectURL = vi.fn();

    const result = await handlePronounce('hello');
    expect(result).toBe('ok');
  });
});

describe('handleLookup with pronunciation', () => {
  test('lookup result includes pronunciation text', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    const result = await handleLookup('run', 'I run.');
    expect(result.display).toContain('🔊');
    expect(result.display).toContain('/rʌn/');
  });

  test('lookup result includes the word for TTS', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    const result = await handleLookup('run', 'I run.');
    expect(result.word).toBe('run');
  });
});

describe('handleExportWordList', () => {
  test('returns empty string when no words recorded', () => {
    const result = handleExportWordList();
    expect(result).toBe('');
  });

  test('returns markdown after recording words', async () => {
    const { saveSettings } = await import('../src/storage.js');
    saveSettings({ translationProvider: 'offline' });

    await handleLookup('run', 'I run.');
    const result = handleExportWordList();
    expect(result).toContain('**run**');
    expect(result).toContain('跑');
  });
});
