/**
 * TDD Tests for word extraction from block content.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let extractWordFromBlock, extractWordAtCursor;

beforeEach(async () => {
  vi.resetModules();
  const mod = await import('../src/word-input.js');
  extractWordFromBlock = mod.extractWordFromBlock;
  extractWordAtCursor = mod.extractWordAtCursor;
});

describe('extractWordFromBlock', () => {
  test('returns single word from a one-word block', () => {
    expect(extractWordFromBlock('hello')).toBe('hello');
  });

  test('returns trimmed word from block with whitespace', () => {
    expect(extractWordFromBlock('  hello  ')).toBe('hello');
  });

  test('returns null for empty block', () => {
    expect(extractWordFromBlock('')).toBeNull();
  });

  test('returns null for whitespace-only block', () => {
    expect(extractWordFromBlock('   ')).toBeNull();
  });

  test('returns first word from multi-word block when no selection', () => {
    expect(extractWordFromBlock('The cat sat on the mat.')).toBe('The');
  });

  test('returns selected text when provided', () => {
    expect(extractWordFromBlock('The cat sat on the mat.', 'cat')).toBe('cat');
  });

  test('trims selected text', () => {
    expect(extractWordFromBlock('The cat sat.', '  cat  ')).toBe('cat');
  });

  test('ignores empty selection and falls back to first word', () => {
    expect(extractWordFromBlock('The cat sat.', '   ')).toBe('The');
  });

  test('strips markdown formatting from block content', () => {
    expect(extractWordFromBlock('**hello**')).toBe('hello');
  });

  test('strips logseq block markers', () => {
    expect(extractWordFromBlock('TODO hello world')).toBe('hello');
    expect(extractWordFromBlock('DONE fix the bug')).toBe('fix');
  });

  test('handles block with only markers', () => {
    expect(extractWordFromBlock('TODO')).toBeNull();
    expect(extractWordFromBlock('DONE')).toBeNull();
  });
});

describe('extractWordAtCursor', () => {
  test('extracts word when cursor is inside a word', () => {
    //                   0123456789...
    expect(extractWordAtCursor('The cat sat on the mat.', 5)).toBe('cat');
  });

  test('extracts word when cursor is at start of word', () => {
    expect(extractWordAtCursor('The cat sat', 4)).toBe('cat');
  });

  test('extracts word when cursor is at end of word', () => {
    expect(extractWordAtCursor('The cat sat', 7)).toBe('cat');
  });

  test('extracts first word when cursor is at position 0', () => {
    expect(extractWordAtCursor('hello world', 0)).toBe('hello');
  });

  test('extracts last word when cursor is at end', () => {
    expect(extractWordAtCursor('hello world', 11)).toBe('world');
  });

  test('extracts word next to punctuation', () => {
    expect(extractWordAtCursor('The cat sat.', 9)).toBe('sat');
  });

  test('extracts word with apostrophe', () => {
    expect(extractWordAtCursor("I don't know", 4)).toBe("don't");
  });

  test('extracts hyphenated word', () => {
    expect(extractWordAtCursor('well-known fact', 6)).toBe('well-known');
  });

  test('returns null for empty content', () => {
    expect(extractWordAtCursor('', 0)).toBeNull();
  });

  test('returns null when cursor is on whitespace between words', () => {
    // cursor on the space between "The" and "cat"
    expect(extractWordAtCursor('The  cat', 4)).toBeNull();
  });

  test('handles cursor beyond content length', () => {
    expect(extractWordAtCursor('hello', 100)).toBe('hello');
  });

  test('handles null pos', () => {
    expect(extractWordAtCursor('hello world', null)).toBe('hello');
  });
});
