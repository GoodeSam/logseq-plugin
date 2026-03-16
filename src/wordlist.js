/**
 * Word list / vocabulary tracking module.
 * Records looked-up words with frequency, definitions, and sentence contexts.
 */

const STORAGE_KEY = 'eh-wordlist';

function loadList() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveList(list) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function recordWord({ word, englishDef, chineseDef, pronunciation, sentenceContext }) {
  let list = loadList();
  const lowerWord = word.toLowerCase();

  const existing = list.find(w => w.word.toLowerCase() === lowerWord);
  if (existing) {
    existing.queryCount += 1;
    existing.englishDef = englishDef;
    existing.chineseDef = chineseDef;
    existing.pronunciation = pronunciation;
    existing.lastQueried = new Date().toISOString();
    if (!Array.isArray(existing.sentenceContext)) existing.sentenceContext = [];
    if (sentenceContext && !existing.sentenceContext.includes(sentenceContext)) {
      existing.sentenceContext.push(sentenceContext);
    }
  } else {
    list.push({
      word,
      queryCount: 1,
      englishDef,
      chineseDef,
      pronunciation,
      sentenceContext: sentenceContext ? [sentenceContext] : [],
      lastQueried: new Date().toISOString(),
    });
  }

  saveList(list);
}

export function getWordList() {
  return loadList();
}

export function deleteWord(word) {
  let list = loadList();
  list = list.filter(w => w.word.toLowerCase() !== word.toLowerCase());
  saveList(list);
}

export function exportWordListMarkdown() {
  const list = loadList().sort((a, b) => b.queryCount - a.queryCount);
  if (list.length === 0) return '';

  const lines = ['# Word List\n'];
  for (const w of list) {
    lines.push(`- **${w.word}** ${w.pronunciation} (×${w.queryCount})`);
    lines.push(`  ${w.englishDef}`);
    lines.push(`  ${w.chineseDef}`);
    const contexts = w.sentenceContext || [];
    for (const ctx of contexts) {
      lines.push(`  > ${ctx}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
