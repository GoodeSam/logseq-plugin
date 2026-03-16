/**
 * Offline dictionary module.
 * Loads and queries bundled dict-en.json for word definitions.
 */

let _dict = null;
let _dictMap = null;

export async function loadDict() {
  if (_dict) return _dict;

  // Allow test injection
  if (window._offlineDict) {
    _dict = window._offlineDict;
    _dictMap = null;
    return _dict;
  }

  try {
    const resp = await window.fetch('/dict-en.json');
    _dict = await resp.json();
  } catch (e) {
    _dict = [];
  }
  _dictMap = null;
  return _dict;
}

function getDictMap(dict) {
  if (!_dictMap) {
    _dictMap = new Map();
    for (const e of dict) {
      if (e && typeof e.word === 'string') {
        _dictMap.set(e.word.toLowerCase(), e);
      }
    }
  }
  return _dictMap;
}

export async function lookupOffline(word) {
  const dict = await loadDict();
  const dictMap = getDictMap(dict);
  const entry = dictMap.get(word.toLowerCase());
  if (entry) {
    return `EN: (${entry.pos}) ${entry.def}\nCN: ${entry.cn}\nPRON: ${entry.pron}`;
  }
  return null;
}

export async function getPronunciation(word) {
  const dict = await loadDict();
  const dictMap = getDictMap(dict);
  const entry = dictMap.get(word.toLowerCase());
  return (entry && entry.pron) ? entry.pron : '';
}
