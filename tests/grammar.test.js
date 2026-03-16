/**
 * TDD Tests for grammar analysis module.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let analyzeGrammar, buildGrammarPrompt;

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.resetModules();
  const mod = await import('../src/grammar.js');
  analyzeGrammar = mod.analyzeGrammar;
  buildGrammarPrompt = mod.buildGrammarPrompt;
});

describe('buildGrammarPrompt', () => {
  test('returns messages array with system and user roles', () => {
    const messages = buildGrammarPrompt('The cat sat on the mat.');
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe('system');
    expect(messages[1].role).toBe('user');
    expect(messages[1].content).toBe('The cat sat on the mat.');
  });

  test('system prompt mentions grammar analysis topics', () => {
    const messages = buildGrammarPrompt('test');
    const sys = messages[0].content;
    expect(sys).toContain('句子结构');
    expect(sys).toContain('时态');
    expect(sys).toContain('从句');
    expect(sys).toContain('词性');
  });
});

describe('analyzeGrammar', () => {
  test('calls OpenAI and returns analysis', async () => {
    window.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: '**句子结构**: S + V + O\n...' } }],
      }),
    });
    const result = await analyzeGrammar('The cat sat on the mat.', 'sk-test', 'gpt-4o-mini');
    expect(result).toContain('句子结构');
    expect(window.fetch).toHaveBeenCalledWith(
      'https://api.openai.com/v1/chat/completions',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  test('returns null when no API key provided', async () => {
    const result = await analyzeGrammar('test', '', 'gpt-4o-mini');
    expect(result).toBeNull();
  });

  test('returns error message on API failure', async () => {
    window.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ error: { message: 'Invalid API key' } }),
    });
    const result = await analyzeGrammar('test', 'sk-bad', 'gpt-4o-mini');
    expect(result).toBeNull();
  });
});
