/**
 * TDD Tests for offline dictionary module.
 *
 * @vitest-environment happy-dom
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

let loadDict, lookupOffline, getPronunciation;

beforeEach(async () => {
  vi.resetModules();
  // Inject test dictionary data
  window._offlineDict = [
    { word: 'run', pos: 'v.', def: 'to move at speed faster than walking', cn: '跑', pron: '/rʌn/' },
    { word: 'book', pos: 'n.', def: 'a written or printed work', cn: '书', pron: '/bʊk/' },
    { word: 'happy', pos: 'adj.', def: 'feeling or showing pleasure', cn: '快乐的', pron: '/ˈhæpi/' },
    { word: 'the', pos: 'det.', def: 'used to refer to a specific thing', cn: '这，那', pron: '/ðə/' },
  ];
  const mod = await import('../src/dictionary.js');
  loadDict = mod.loadDict;
  lookupOffline = mod.lookupOffline;
  getPronunciation = mod.getPronunciation;
});

describe('loadDict', () => {
  test('loads injected dictionary data', async () => {
    const dict = await loadDict();
    expect(dict.length).toBe(4);
  });

  test('caches dictionary after first load', async () => {
    const d1 = await loadDict();
    const d2 = await loadDict();
    expect(d1).toBe(d2);
  });
});

describe('lookupOffline', () => {
  test('returns formatted result for known word', async () => {
    const result = await lookupOffline('run');
    expect(result).toContain('EN:');
    expect(result).toContain('v.');
    expect(result).toContain('to move at speed faster than walking');
    expect(result).toContain('CN:');
    expect(result).toContain('跑');
    expect(result).toContain('PRON:');
    expect(result).toContain('/rʌn/');
  });

  test('is case-insensitive', async () => {
    const result = await lookupOffline('RUN');
    expect(result).toContain('跑');
  });

  test('returns null for unknown word', async () => {
    const result = await lookupOffline('xyzzy');
    expect(result).toBeNull();
  });

  test('looks up different parts of speech', async () => {
    const noun = await lookupOffline('book');
    expect(noun).toContain('n.');

    const adj = await lookupOffline('happy');
    expect(adj).toContain('adj.');
  });
});

describe('getPronunciation', () => {
  test('returns IPA for known word', async () => {
    const pron = await getPronunciation('book');
    expect(pron).toBe('/bʊk/');
  });

  test('returns empty string for unknown word', async () => {
    const pron = await getPronunciation('xyzzy');
    expect(pron).toBe('');
  });

  test('is case-insensitive', async () => {
    const pron = await getPronunciation('HAPPY');
    expect(pron).toBe('/ˈhæpi/');
  });
});
