/**
 * Translation module — dispatches to Google, Microsoft, OpenAI, or offline dictionary.
 */

import { lookupOffline } from './dictionary.js';

const GOOGLE_TRANSLATE_URL = 'https://translate.googleapis.com/translate_a/single';
const MS_AUTH_URL = 'https://edge.microsoft.com/translate/auth';
const MS_TRANSLATE_URL = 'https://api.cognitive.microsofttranslator.com/translate';
const MS_DICT_URL = 'https://api.cognitive.microsofttranslator.com/dictionary/lookup';

let _provider = 'chatgpt';
let _apiKey = '';
let _model = 'gpt-4o-mini';
let _msToken = '';
let _msTokenExpiry = 0;

export function setProvider(p) { _provider = p; }
export function setApiKey(k) { _apiKey = k; }
export function setModel(m) { _model = m; }

// ===== Google Translate =====
async function googleTranslate(text, from, to) {
  const params = new URLSearchParams({ client: 'gtx', sl: from, tl: to, dt: 't', q: text });
  const resp = await window.fetch(GOOGLE_TRANSLATE_URL + '?' + params.toString());
  if (!resp.ok) throw new Error('Google Translate error: ' + resp.status);
  const data = await resp.json();
  if (data && data[0]) {
    return data[0].map(seg => seg[0]).join('');
  }
  throw new Error('Unexpected Google Translate response');
}

async function googleLookupWord(word) {
  const params = new URLSearchParams({ client: 'gtx', sl: 'en', tl: 'zh-CN', hl: 'en', dt: 't', q: word });
  ['bd', 'md', 'rm'].forEach(v => params.append('dt', v));
  const resp = await window.fetch(GOOGLE_TRANSLATE_URL + '?' + params.toString());
  if (!resp.ok) throw new Error('Google Translate error: ' + resp.status);
  const data = await resp.json();

  let pos = '', enDef = '', cnDef = '', pron = '';

  if (data[0] && data[0][0]) cnDef = data[0][0][0] || '';

  if (data[1] && data[1].length > 0) {
    const entry = data[1][0];
    pos = entry[0] || '';
    if (entry[2] && entry[2].length > 0) {
      enDef = entry[2].slice(0, 3).map(e => e[0]).join('; ');
    }
    const allCn = data[1].map(e => e[1] ? e[1].slice(0, 2).join(', ') : '').filter(Boolean);
    if (allCn.length > 0) cnDef = allCn.join('; ');
  }

  if (data[12] && data[12].length > 0) {
    const defEntry = data[12][0];
    if (!pos && defEntry[0]) pos = defEntry[0];
    if (defEntry[1] && defEntry[1].length > 0) enDef = defEntry[1][0][0] || enDef;
  }

  const posAbbrev = { noun: 'n.', verb: 'v.', adjective: 'adj.', adverb: 'adv.',
    pronoun: 'pron.', preposition: 'prep.', conjunction: 'conj.', interjection: 'interj.',
    determiner: 'det.' };
  const posShort = posAbbrev[pos] || (pos ? pos + '.' : '');
  const enLine = posShort ? `(${posShort}) ${enDef || word}` : (enDef || word);
  return `EN: ${enLine}\nCN: ${cnDef || word}`.trim();
}

// ===== Microsoft Translate =====
async function msGetAuthToken() {
  if (_msToken && Date.now() < _msTokenExpiry) return _msToken;
  const resp = await window.fetch(MS_AUTH_URL);
  if (!resp.ok) throw new Error('Microsoft auth error: ' + resp.status);
  _msToken = await resp.text();
  _msTokenExpiry = Date.now() + 8 * 60 * 1000;
  return _msToken;
}

async function microsoftTranslate(text, from, to) {
  const token = await msGetAuthToken();
  const params = new URLSearchParams({ 'api-version': '3.0', from, to });
  const resp = await window.fetch(MS_TRANSLATE_URL + '?' + params.toString(), {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify([{ Text: text }]),
  });
  if (!resp.ok) throw new Error('Microsoft Translate error: ' + resp.status);
  const data = await resp.json();
  if (data && data[0] && data[0].translations && data[0].translations[0]) {
    return data[0].translations[0].text;
  }
  throw new Error('Unexpected Microsoft Translate response');
}

// ===== OpenAI =====
async function callOpenAI(messages) {
  if (!_apiKey) return null;
  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${_apiKey}` },
    body: JSON.stringify({ model: _model, messages, temperature: 0.3 }),
  });
  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({}));
    throw new Error(errData.error?.message || `API error: ${resp.status}`);
  }
  const data = await resp.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Unexpected API response format');
  return content.trim();
}

function buildDictPrompt(word, sentenceContext) {
  return [
    {
      role: 'system',
      content: `You are a dictionary assistant. Given an English word and the sentence it appears in, provide:
1. The word's part of speech and English definition as used in this context (1-2 concise lines).
2. The Chinese definition (1 line).
3. The IPA pronunciation (1 line).

Format your response exactly as:
EN: [part of speech] [English definition]
CN: [Chinese definition]
PRON: [IPA pronunciation]`,
    },
    { role: 'user', content: `Word: "${word}"\nSentence: "${sentenceContext}"` },
  ];
}

// ===== Public API =====
export async function translateText(text) {
  if (_provider === 'offline') {
    return '[offline mode] Sentence/paragraph translation is not available offline.';
  }
  if (_provider === 'google') {
    return await googleTranslate(text, 'en', 'zh-CN');
  }
  if (_provider === 'microsoft') {
    return await microsoftTranslate(text, 'en', 'zh-Hans');
  }
  // chatgpt
  return await callOpenAI([
    { role: 'system', content: 'You are a translator. Translate the following English text to Chinese. Only output the translation, nothing else.' },
    { role: 'user', content: text },
  ]);
}

export async function lookupWord(word, sentenceContext) {
  if (_provider === 'offline') {
    return await lookupOffline(word);
  }

  try {
    if (_provider === 'google') {
      return await googleLookupWord(word);
    }
    if (_provider === 'microsoft') {
      return await microsoftTranslate(word, 'en', 'zh-Hans');
    }
    // chatgpt
    return await callOpenAI(buildDictPrompt(word, sentenceContext));
  } catch (err) {
    // Network unavailable — try offline dictionary as fallback
    const offlineResult = await lookupOffline(word);
    if (offlineResult) return offlineResult;
    throw err;
  }
}
