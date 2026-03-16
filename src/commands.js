/**
 * Command handlers — pure logic, no Logseq API dependency.
 * Each handler takes input and returns a result (or null on failure).
 */

import { loadSettings, getSettings } from './storage.js';
import { translateText, lookupWord, setProvider, setApiKey, setModel } from './translation.js';
import { analyzeGrammar } from './grammar.js';
import { recordWord, exportWordListMarkdown } from './wordlist.js';
import { parseResult } from './parse-result.js';
import { playTTS } from './tts.js';

function syncSettingsToTranslation() {
  const s = getSettings();
  setProvider(s.translationProvider);
  setApiKey(s.openaiApiKey);
  setModel(s.openaiModel);
}

function ensureSettings() {
  loadSettings();
  syncSettingsToTranslation();
}

/**
 * Look up a word and record it. Returns { display, recorded } or null.
 */
export async function handleLookup(word, sentenceContext) {
  ensureSettings();

  const result = await lookupWord(word, sentenceContext);
  if (!result) return null;

  const parsed = parseResult(result);
  let recorded = false;
  if (parsed) {
    recordWord({
      word,
      englishDef: parsed.english,
      chineseDef: parsed.chinese,
      pronunciation: parsed.pronunciation,
      sentenceContext,
    });
    recorded = true;
  }

  return { display: formatLookupResult(word, result), recorded, word };
}

/**
 * Translate text EN→ZH. Returns translated string or null.
 */
export async function handleTranslate(text) {
  if (!text || !text.trim()) return null;
  ensureSettings();
  return await translateText(text);
}

/**
 * Analyze grammar of text. Returns analysis string or null.
 */
export async function handleGrammar(text) {
  if (!text || !text.trim()) return null;
  ensureSettings();
  const s = getSettings();
  if (!s.openaiApiKey) return null;
  return await analyzeGrammar(text, s.openaiApiKey, s.openaiModel);
}

/**
 * Pronounce text using TTS. Returns 'ok', error string, or null.
 */
export async function handlePronounce(text) {
  if (!text || !text.trim()) return null;
  ensureSettings();
  const s = getSettings();
  if (!s.openaiApiKey) return null;
  return await playTTS(text, s.openaiApiKey);
}

/**
 * Export word list as markdown. Returns string (empty if no words).
 */
export function handleExportWordList() {
  return exportWordListMarkdown();
}

function formatLookupResult(word, result) {
  const lines = result.split('\n');
  const parts = [];
  parts.push(`📖 **${word}**`);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('EN:')) parts.push(trimmed.replace('EN:', '🇬🇧'));
    else if (trimmed.startsWith('CN:')) parts.push(trimmed.replace('CN:', '🇨🇳'));
    else if (trimmed.startsWith('PRON:')) parts.push(trimmed.replace('PRON:', '🔊'));
    else if (trimmed) parts.push(trimmed);
  }
  return parts.join('\n');
}
