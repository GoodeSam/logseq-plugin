/**
 * Keyboard shortcuts module.
 * Defines shortcut bindings and registers them with Logseq.
 */

import { handleLookup, handleTranslate, handleGrammar, handleExportWordList, handlePronounce } from './commands.js';
import { extractWordFromBlock, extractWordAtCursor } from './word-input.js';

export const SHORTCUTS = [
  {
    key: 'eh-lookup',
    label: 'English Helper: Lookup Word',
    keybinding: { binding: 'mod+shift+d', mode: 'global' },
    handler: async (logseq) => {
      const block = await logseq.Editor.getCurrentBlock();
      if (!block) return;

      // Try to get the word at cursor position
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
        // Auto-pronounce the word
        handlePronounce(result.word).catch(() => {});
      } catch (err) {
        logseq.UI.showMsg('Lookup error: ' + err.message, 'error');
      }
    },
  },
  {
    key: 'eh-translate',
    label: 'English Helper: Translate to Chinese',
    keybinding: { binding: 'mod+shift+t', mode: 'global' },
    handler: async (logseq) => {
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
        // Auto-pronounce the original English text
        handlePronounce(block.content).catch(() => {});
      } catch (err) {
        logseq.UI.showMsg('Translation error: ' + err.message, 'error');
      }
    },
  },
  {
    key: 'eh-grammar',
    label: 'English Helper: Analyze Grammar',
    keybinding: { binding: 'mod+shift+g', mode: 'global' },
    handler: async (logseq) => {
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
    },
  },
  {
    key: 'eh-export-wordlist',
    label: 'English Helper: Export Word List',
    keybinding: { binding: 'mod+shift+w', mode: 'global' },
    handler: async (logseq) => {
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
    },
  },
];

/**
 * Register all shortcuts with Logseq.
 * @param {object} logseq - The logseq API object
 */
export function registerAllShortcuts(logseq) {
  for (const shortcut of SHORTCUTS) {
    logseq.App.registerCommandShortcut(
      shortcut.keybinding,
      () => shortcut.handler(logseq),
      { key: shortcut.key, label: shortcut.label },
    );
  }
}
