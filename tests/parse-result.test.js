/**
 * TDD Tests for parsing lookup results (EN/CN/PRON format).
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let parseResult;

beforeEach(async () => {
  vi.resetModules();
  const mod = await import('../src/parse-result.js');
  parseResult = mod.parseResult;
});

describe('parseResult', () => {
  test('parses full EN/CN/PRON result', () => {
    const result = parseResult('EN: (v.) to move quickly\nCN: 跑\nPRON: /rʌn/');
    expect(result.english).toBe('(v.) to move quickly');
    expect(result.chinese).toBe('跑');
    expect(result.pronunciation).toBe('/rʌn/');
  });

  test('parses result without PRON line', () => {
    const result = parseResult('EN: a written work\nCN: 书');
    expect(result.english).toBe('a written work');
    expect(result.chinese).toBe('书');
    expect(result.pronunciation).toBe('');
  });

  test('extracts part of speech', () => {
    const result = parseResult('EN: (adj.) feeling happy\nCN: 快乐的\nPRON: /ˈhæpi/');
    expect(result.pos).toBe('adj.');
    expect(result.englishDef).toBe('feeling happy');
  });

  test('handles no POS', () => {
    const result = parseResult('EN: a word\nCN: 词');
    expect(result.pos).toBe('');
    expect(result.englishDef).toBe('a word');
  });

  test('returns null for null input', () => {
    expect(parseResult(null)).toBeNull();
  });

  test('returns null for empty string', () => {
    expect(parseResult('')).toBeNull();
  });

  test('handles extra whitespace', () => {
    const result = parseResult('  EN:   (n.) book  \n  CN:  书  \n  PRON:  /bʊk/  ');
    expect(result.english).toBe('(n.) book');
    expect(result.chinese).toBe('书');
    expect(result.pronunciation).toBe('/bʊk/');
  });
});
