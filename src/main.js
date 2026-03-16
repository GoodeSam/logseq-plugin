/**
 * Logseq English Helper Plugin
 *
 * Provides English language learning features:
 * - Word lookup (definition, Chinese translation, pronunciation)
 * - Sentence/block translation (EN → ZH)
 * - Grammar analysis
 * - Vocabulary tracking with export
 *
 * Keyboard shortcuts:
 * - Mod+Shift+D: Lookup word (D for Dictionary)
 * - Mod+Shift+T: Translate block to Chinese
 * - Mod+Shift+G: Analyze grammar
 * - Mod+Shift+W: Export word list
 */

import '@logseq/libs';
import { loadSettings, saveSettings, getSettings } from './storage.js';
import { setProvider, setApiKey, setModel } from './translation.js';
import { registerAllShortcuts } from './shortcuts.js';
import { handleLookup, handleTranslate, handleGrammar, handleExportWordList, handlePronounce } from './commands.js';
import { extractWordFromBlock, extractWordAtCursor } from './word-input.js';

function syncSettingsToTranslation() {
  const s = getSettings();
  setProvider(s.translationProvider);
  setApiKey(s.openaiApiKey);
  setModel(s.openaiModel);
}

function main() {
  loadSettings();
  syncSettingsToTranslation();

  // --- Register keyboard shortcuts ---
  registerAllShortcuts(logseq);

  // --- Slash command: /lookup ---
  logseq.Editor.registerSlashCommand('Lookup Word', async () => {
    const block = await logseq.Editor.getCurrentBlock();
    if (!block) return;

    const cursor = await logseq.Editor.getEditingCursorPosition?.();
    const word = cursor
      ? extractWordAtCursor(block.content, cursor.pos)
      : extractWordFromBlock(block.content);
    if (!word) {
      logseq.UI.showMsg('No word found — place cursor on a word first', 'warning');
      return;
    }

    logseq.UI.showMsg(`Looking up "${word}"...`, 'info');
    try {
      const result = await handleLookup(word, block.content);
      if (!result) {
        logseq.UI.showMsg(`"${word}" not found`, 'warning');
        return;
      }
      await logseq.Editor.insertBlock(block.uuid, result.display, { sibling: false });
      logseq.UI.showMsg(`✓ "${word}" looked up`, 'success');
      handlePronounce(result.word).catch(() => {});
    } catch (err) {
      logseq.UI.showMsg('Lookup error: ' + err.message, 'error');
    }
  });

  // --- Slash command: /translate ---
  logseq.Editor.registerSlashCommand('Translate to Chinese', async () => {
    const block = await logseq.Editor.getCurrentBlock();
    if (!block || !block.content.trim()) return;

    logseq.UI.showMsg('Translating...', 'info');
    try {
      const result = await handleTranslate(block.content);
      if (!result) {
        logseq.UI.showMsg('Translation failed', 'warning');
        return;
      }
      await logseq.Editor.insertBlock(block.uuid, `🌐 ${result}`, { sibling: false });
      logseq.UI.showMsg('✓ Translated', 'success');
      handlePronounce(block.content).catch(() => {});
    } catch (err) {
      logseq.UI.showMsg('Translation error: ' + err.message, 'error');
    }
  });

  // --- Slash command: /grammar ---
  logseq.Editor.registerSlashCommand('Analyze Grammar', async () => {
    const block = await logseq.Editor.getCurrentBlock();
    if (!block || !block.content.trim()) return;

    logseq.UI.showMsg('Analyzing grammar...', 'info');
    try {
      const result = await handleGrammar(block.content);
      if (!result) {
        logseq.UI.showMsg('Grammar analysis failed — check API key in settings', 'warning');
        return;
      }
      await logseq.Editor.insertBlock(block.uuid, `🔬 Grammar Analysis\n${result}`, { sibling: false });
      logseq.UI.showMsg('✓ Grammar analyzed', 'success');
    } catch (err) {
      logseq.UI.showMsg('Grammar error: ' + err.message, 'error');
    }
  });

  // --- Slash command: /wordlist ---
  logseq.Editor.registerSlashCommand('Export Word List', async () => {
    const md = handleExportWordList();
    if (!md) {
      logseq.UI.showMsg('Word list is empty', 'info');
      return;
    }
    const block = await logseq.Editor.getCurrentBlock();
    if (block) {
      await logseq.Editor.insertBlock(block.uuid, md, { sibling: false });
      logseq.UI.showMsg('✓ Word list exported', 'success');
    }
  });

  // --- Plugin settings ---
  logseq.useSettingsSchema([
    {
      key: 'translationProvider',
      type: 'enum',
      default: 'chatgpt',
      title: 'Translation Provider',
      description: 'Choose the translation provider',
      enumChoices: ['chatgpt', 'google', 'microsoft', 'offline'],
      enumPicker: 'select',
    },
    {
      key: 'openaiApiKey',
      type: 'string',
      default: '',
      title: 'OpenAI API Key',
      description: 'Required for ChatGPT translation and grammar analysis',
    },
    {
      key: 'openaiModel',
      type: 'enum',
      default: 'gpt-4o-mini',
      title: 'OpenAI Model',
      description: 'Model for ChatGPT features',
      enumChoices: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo'],
      enumPicker: 'select',
    },
  ]);

  logseq.onSettingsChanged((newSettings) => {
    saveSettings({
      translationProvider: newSettings.translationProvider,
      openaiApiKey: newSettings.openaiApiKey,
      openaiModel: newSettings.openaiModel,
    });
    syncSettingsToTranslation();
  });

  console.log('English Helper plugin loaded');
}

logseq.ready(main).catch(console.error);
