/**
 * Storage module — localStorage wrapper for Logseq English Helper.
 * Wraps all storage access in try/catch for SecurityError/quota safety.
 */

const KEYS = {
  translationProvider: 'eh-provider',
  openaiApiKey: 'eh-api-key',
  openaiModel: 'eh-model',
};

const SESSION_KEYS = new Set(['openaiApiKey']);

export const DEFAULT_MODEL = 'gpt-4o-mini';

const DEFAULTS = {
  translationProvider: 'chatgpt',
  openaiApiKey: '',
  openaiModel: DEFAULT_MODEL,
};

const VALID_PROVIDERS = ['chatgpt', 'google', 'microsoft', 'offline'];

let _cache = null;

function safeGetItem(storageKey, settingKey) {
  try {
    const store = SESSION_KEYS.has(settingKey) ? window.sessionStorage : window.localStorage;
    return store.getItem(storageKey);
  } catch (e) {
    console.warn('Storage read failed for', storageKey, e);
    return null;
  }
}

function safeSetItem(storageKey, value, settingKey) {
  try {
    const store = SESSION_KEYS.has(settingKey) ? window.sessionStorage : window.localStorage;
    store.setItem(storageKey, value);
    return true;
  } catch (e) {
    console.warn('Storage write failed for', storageKey, e);
    return false;
  }
}

export function loadSettings() {
  const settings = {};
  for (const [key, storageKey] of Object.entries(KEYS)) {
    const val = safeGetItem(storageKey, key);
    settings[key] = val !== null ? val : DEFAULTS[key];
  }
  _cache = { ...settings };
  return settings;
}

export function saveSettings(obj) {
  if (obj.translationProvider && !VALID_PROVIDERS.includes(obj.translationProvider)) {
    throw new Error('Invalid translation provider: ' + obj.translationProvider);
  }
  for (const [key, storageKey] of Object.entries(KEYS)) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      safeSetItem(storageKey, obj[key], key);
      if (_cache) _cache[key] = obj[key];
    }
  }
}

export function getSettings() {
  if (!_cache) return loadSettings();
  return { ..._cache };
}
