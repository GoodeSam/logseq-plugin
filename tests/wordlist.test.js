/**
 * TDD Tests for word list / vocabulary tracking module.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let recordWord, getWordList, deleteWord, exportWordListMarkdown;

beforeEach(async () => {
  window.localStorage.clear();
  vi.resetModules();
  const mod = await import('../src/wordlist.js');
  recordWord = mod.recordWord;
  getWordList = mod.getWordList;
  deleteWord = mod.deleteWord;
  exportWordListMarkdown = mod.exportWordListMarkdown;
});

describe('recordWord', () => {
  test('adds a new word to the list', () => {
    recordWord({
      word: 'run',
      englishDef: '(v.) to move quickly',
      chineseDef: '跑',
      pronunciation: '/rʌn/',
      sentenceContext: 'I run every day.',
    });
    const list = getWordList();
    expect(list).toHaveLength(1);
    expect(list[0].word).toBe('run');
    expect(list[0].queryCount).toBe(1);
  });

  test('increments queryCount for existing word', () => {
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '/rʌn/', sentenceContext: 'I run.' });
    recordWord({ word: 'run', englishDef: 'move fast', chineseDef: '跑', pronunciation: '/rʌn/', sentenceContext: 'We run together.' });
    const list = getWordList();
    expect(list).toHaveLength(1);
    expect(list[0].queryCount).toBe(2);
  });

  test('appends unique sentence contexts', () => {
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: 'I run.' });
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: 'I run.' }); // duplicate
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: 'We run.' });
    const list = getWordList();
    expect(list[0].sentenceContext).toEqual(['I run.', 'We run.']);
  });

  test('is case-insensitive for matching', () => {
    recordWord({ word: 'Run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: '' });
    recordWord({ word: 'run', englishDef: 'move fast', chineseDef: '跑步', pronunciation: '', sentenceContext: '' });
    const list = getWordList();
    expect(list).toHaveLength(1);
    expect(list[0].queryCount).toBe(2);
  });

  test('updates definition on re-query', () => {
    recordWord({ word: 'run', englishDef: 'old def', chineseDef: '旧', pronunciation: '', sentenceContext: '' });
    recordWord({ word: 'run', englishDef: 'new def', chineseDef: '新', pronunciation: '/rʌn/', sentenceContext: '' });
    const list = getWordList();
    expect(list[0].englishDef).toBe('new def');
    expect(list[0].chineseDef).toBe('新');
    expect(list[0].pronunciation).toBe('/rʌn/');
  });

  test('persists to localStorage', () => {
    recordWord({ word: 'book', englishDef: 'a written work', chineseDef: '书', pronunciation: '/bʊk/', sentenceContext: '' });
    const raw = window.localStorage.getItem('eh-wordlist');
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].word).toBe('book');
  });
});

describe('deleteWord', () => {
  test('removes a word from the list', () => {
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: '' });
    recordWord({ word: 'book', englishDef: 'written work', chineseDef: '书', pronunciation: '', sentenceContext: '' });
    deleteWord('run');
    const list = getWordList();
    expect(list).toHaveLength(1);
    expect(list[0].word).toBe('book');
  });

  test('is case-insensitive', () => {
    recordWord({ word: 'Run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: '' });
    deleteWord('run');
    expect(getWordList()).toHaveLength(0);
  });
});

describe('exportWordListMarkdown', () => {
  test('returns empty string for empty list', () => {
    const md = exportWordListMarkdown();
    expect(md).toBe('');
  });

  test('exports word list as markdown', () => {
    recordWord({ word: 'run', englishDef: '(v.) to move quickly', chineseDef: '跑', pronunciation: '/rʌn/', sentenceContext: 'I run fast.' });
    recordWord({ word: 'book', englishDef: '(n.) a written work', chineseDef: '书', pronunciation: '/bʊk/', sentenceContext: '' });
    const md = exportWordListMarkdown();
    expect(md).toContain('**run**');
    expect(md).toContain('/rʌn/');
    expect(md).toContain('(v.) to move quickly');
    expect(md).toContain('跑');
    expect(md).toContain('I run fast.');
    expect(md).toContain('**book**');
  });

  test('sorts by query count descending', () => {
    recordWord({ word: 'book', englishDef: 'work', chineseDef: '书', pronunciation: '', sentenceContext: '' });
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: '' });
    recordWord({ word: 'run', englishDef: 'move', chineseDef: '跑', pronunciation: '', sentenceContext: '' });
    const md = exportWordListMarkdown();
    const runIdx = md.indexOf('**run**');
    const bookIdx = md.indexOf('**book**');
    expect(runIdx).toBeLessThan(bookIdx);
  });
});
